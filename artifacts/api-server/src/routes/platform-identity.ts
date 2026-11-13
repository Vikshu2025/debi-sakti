import { Router, type Request, type RequestHandler } from "express";
import {
  ResolvePlatformIdentityResponse,
  UpdatePlatformProfileNameBody,
  UpdatePlatformProfileNameResponse,
} from "@workspace/api-zod";
import {
  getPlatformUserId,
  requireVerifiedPlatformEmail,
  type VerifiedEmailLookup,
} from "../lib/platform-identity";
import {
  IdentityLinkConflictError,
  normalizeProfileName,
  formatDsId,
  type IdentityPublicRecord,
} from "../lib/platform-identity-domain";
import type { PlatformIdentityStore } from "../lib/platform-identity-store";

const defaultStore: PlatformIdentityStore = {
  async resolveOrCreatePerson() { throw new Error("Identity storage is not available."); },
  async updateProfileName() { throw new Error("Identity storage is not available."); },
};

function requireCurrentClerkUser(req: Request, res: Parameters<RequestHandler>[1], next: Parameters<RequestHandler>[2]) {
  const subject = getPlatformUserId(req);
  if (!subject) {
    res.status(401).json({ code: "AUTHENTICATION_REQUIRED", message: "Sign in to continue." });
    return;
  }
  res.locals.platformUserId = subject;
  next();
}

function publicIdentity(record: IdentityPublicRecord) {
  return {
    dsId: formatDsId(record.dsNumber),
    profileName: record.profileName,
  };
}

function isSameOriginRequest(req: Request) {
  if (req.get("sec-fetch-site") === "cross-site") return false;
  const origin = req.get("origin");
  const host = req.get("x-forwarded-host")?.split(",")[0].trim() ?? req.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function createPlatformIdentityRouter(options: {
  authenticate?: RequestHandler;
  verifiedEmailLookup?: VerifiedEmailLookup;
  store?: PlatformIdentityStore;
  enabled?: boolean;
  identity?: (req: Request) => string | null;
} = {}) {
  const router = Router();
  const enabled = options.enabled === true;
  const store = options.store ?? defaultStore;
  const identity = options.identity ?? getPlatformUserId;
  const authenticate = options.authenticate ?? requireCurrentClerkUser;
  const verified = options.verifiedEmailLookup
    ? [authenticate, requireVerifiedPlatformEmail(options.verifiedEmailLookup)]
    : [authenticate, requireVerifiedPlatformEmail()];

  router.use((_req, res, next) => {
    res.set("Cache-Control", "no-store");
    res.set("X-Content-Type-Options", "nosniff");
    if (!enabled) {
      res.status(503).json({
        code: "PLATFORM_IDENTITY_NOT_READY",
        message: "Your DEBI SAKTI identity is not available yet.",
      });
      return;
    }
    next();
  });

  router.post("/me", ...verified, async (req, res): Promise<void> => {
    if (!isSameOriginRequest(req)) {
      res.status(400).json({ code: "SAME_ORIGIN_REQUIRED", message: "Please use the signed-in DEBI SAKTI page." });
      return;
    }
    const subject = identity(req);
    if (!subject) {
      res.status(401).json({ code: "AUTHENTICATION_REQUIRED", message: "Sign in to continue." });
      return;
    }
    try {
      const result = await store.resolveOrCreatePerson("clerk", subject);
      res.json(ResolvePlatformIdentityResponse.parse({ identity: publicIdentity(result) }));
    } catch (error) {
      if (error instanceof IdentityLinkConflictError) {
        res.status(409).json({ code: "IDENTITY_MAPPING_CONFLICT", message: error.message });
        return;
      }
      res.status(503).json({
        code: "PLATFORM_IDENTITY_UNAVAILABLE",
        message: "Your DEBI SAKTI identity could not be loaded. Please try again later.",
      });
    }
  });

  router.patch("/me/profile-name", ...verified, async (req, res): Promise<void> => {
    if (!isSameOriginRequest(req) || !req.is("application/json")) {
      res.status(400).json({ code: "SAME_ORIGIN_REQUIRED", message: "Please use the signed-in DEBI SAKTI Profile page." });
      return;
    }
    const subject = identity(req);
    if (!subject) {
      res.status(401).json({ code: "AUTHENTICATION_REQUIRED", message: "Sign in to continue." });
      return;
    }
    const parsed = UpdatePlatformProfileNameBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ code: "INVALID_PROFILE_NAME", message: "Profile Name must be between 1 and 80 characters." });
      return;
    }
    try {
      const profileName = normalizeProfileName(parsed.data.profileName);
      const result = await store.updateProfileName("clerk", subject, profileName);
      res.json(UpdatePlatformProfileNameResponse.parse({ identity: publicIdentity(result) }));
    } catch (error) {
      if (error instanceof IdentityLinkConflictError) {
        res.status(409).json({ code: "IDENTITY_MAPPING_CONFLICT", message: error.message });
        return;
      }
      if (error instanceof Error && error.message.includes("Profile Name")) {
        res.status(400).json({ code: "INVALID_PROFILE_NAME", message: error.message });
        return;
      }
      res.status(503).json({
        code: "PLATFORM_IDENTITY_UNAVAILABLE",
        message: "Your Profile Name could not be saved. Please try again later.",
      });
    }
  });

  return router;
}
