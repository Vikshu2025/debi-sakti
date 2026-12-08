import express, { Router, type ErrorRequestHandler, type Request } from "express";
import {
  VerifyTelegramMiniAppInitDataBody,
  VerifyTelegramMiniAppInitDataResponse,
} from "@workspace/api-zod";
import { verifyTelegramInitData } from "../lib/telegram-init-data";

function isSameOriginRequest(req: Request): boolean {
  const origin = req.get("origin");
  const host = req.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host.toLowerCase() === host.toLowerCase();
  } catch {
    return false;
  }
}

export function createTelegramMiniAppRouter(options: { botToken?: string } = {}) {
  const router = Router();
  router.use((_req, res, next) => {
    res.set("Cache-Control", "no-store").set("X-Content-Type-Options", "nosniff");
    next();
  });
  router.use(express.json({ limit: "8kb", strict: true, inflate: false }));

  router.post("/verify-init-data", (req, res): void => {
    if (!isSameOriginRequest(req)) {
      res.status(403).json({ message: "Same-origin request required." });
      return;
    }
    if (!options.botToken) {
      res.status(503).json({ message: "Telegram verification is not configured." });
      return;
    }
    const parsed = VerifyTelegramMiniAppInitDataBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: "Invalid Telegram verification request." });
      return;
    }
    const verification = verifyTelegramInitData(parsed.data.initData, options.botToken);
    if (!verification) {
      res.status(401).json({ message: "Telegram launch data could not be verified." });
      return;
    }
    res.json(VerifyTelegramMiniAppInitDataResponse.parse(verification));
  });

  const parserError: ErrorRequestHandler = (error, _req, res, _next) => {
    res.status(error?.type === "entity.too.large" ? 413 : 400)
      .json({ message: "Telegram verification request could not be read." });
  };
  router.use(parserError);
  router.all("/verify-init-data", (_req, res) => {
    res.set("Allow", "POST").status(405).json({ message: "Method not available." });
  });
  return router;
}
