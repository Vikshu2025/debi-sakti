import { createHmac, randomBytes } from "node:crypto";
import express, { Router, type ErrorRequestHandler, type Request, type RequestHandler } from "express";
import {
  AdaptCommunitySocialCaptionBody,
  AdaptCommunitySocialCaptionResponse,
} from "@workspace/api-zod";
import {
  adaptSocialCaption,
  SevakBudget,
  type SocialCaptionInput,
} from "../lib/sevak-service";
import {
  configured,
  loadSevakConfig,
  type SevakConfig,
} from "../lib/sevak-providers";
import {
  getPlatformUserId,
  requireVerifiedPlatformEmail,
  type VerifiedEmailLookup,
} from "../lib/platform-identity";

const requireUser: RequestHandler = (req, res, next) => {
  const userId = getPlatformUserId(req);
  if (!userId) {
    res.status(401).json({ code: "AUTHENTICATION_REQUIRED", message: "Sign in to continue." });
    return;
  }
  res.locals.platformUserId = userId;
  next();
};

function actorId(req: Request): string {
  return String(req.res?.locals.platformUserId ?? "");
}

const requireSameOriginJson: RequestHandler = (req, res, next) => {
  if (req.get("sec-fetch-site") === "cross-site" || !req.is("application/json")) {
    res.status(400).json({ message: "Use the signed-in Satsang page to request caption assistance." });
    return;
  }
  next();
};

export function createCommunitySocialCaptionRouter(options: {
  enabled?: boolean;
  authenticate?: RequestHandler;
  verifiedEmailLookup?: VerifiedEmailLookup;
  captionConfig?: () => SevakConfig;
  captionAdapter?: typeof adaptSocialCaption;
  budget?: SevakBudget;
} = {}) {
  const router = Router();
  const enabled = options.enabled === true;
  const authenticate = options.authenticate ?? requireUser;
  const verified = [authenticate, requireVerifiedPlatformEmail(options.verifiedEmailLookup)];
  const config = options.captionConfig ?? loadSevakConfig;
  const adapt = options.captionAdapter ?? adaptSocialCaption;
  const budget = options.budget ?? new SevakBudget();
  const salt = randomBytes(32);

  router.use((_req, res, next) => {
    res.set("Cache-Control", "no-store").set("X-Content-Type-Options", "nosniff");
    next();
  });
  router.use(express.json({ limit: "8kb", strict: true, inflate: false }));

  router.post("/", ...verified, requireSameOriginJson, (req, res, next) => {
    if (!enabled) {
      res.status(503).json({ message: "Satsang caption assistance is not enabled. Nothing was saved or shared." });
      return;
    }
    next();
  }, async (req, res): Promise<void> => {
    const parsed = AdaptCommunitySocialCaptionBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: "Provide a short caption and supported social platform." });
      return;
    }
    const currentConfig = config();
    if (!configured(currentConfig)) {
      res.status(503).json({ message: "AI Sevak is not configured. No caption was generated." });
      return;
    }
    const userBudgetKey = createHmac("sha256", salt).update(actorId(req)).digest("hex");
    if (!budget.acquire(userBudgetKey)) {
      res.set("Retry-After", "600").status(429).json({ message: "AI Sevak caption assistance limit reached. Please try later." });
      return;
    }
    try {
      const input: SocialCaptionInput = parsed.data;
      res.json(AdaptCommunitySocialCaptionResponse.parse(await adapt(input, currentConfig)));
    } catch {
      res.status(503).json({ message: "AI Sevak could not safely adapt this caption. Your draft was not saved or shared." });
    } finally {
      budget.release();
    }
  });

  const parserError: ErrorRequestHandler = (error, _req, res, _next) => {
    res.status(error?.type === "entity.too.large" ? 413 : 400)
      .json({ message: "Caption request could not be read." });
  };
  router.use(parserError);
  router.all("/", (_req, res) => {
    res.set("Allow", "POST").status(405).json({ message: "Method not available." });
  });
  return router;
}
