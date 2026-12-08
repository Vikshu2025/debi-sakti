import express, { Router, type ErrorRequestHandler } from "express";
import {
  GetEventRegistrationStatusResponse,
  SubmitEventRegistrationBody,
} from "@workspace/api-zod";

export const REGISTRATION_PRIVACY_VERSION = "development-test-2026-10-20";
const unavailableMessage = "Registration is unavailable. No confirmation has been issued. Please try again later.";

export function createEventRegistrationRouter() {
  const router = Router();
  router.use((_req, res, next) => {
    res.set("Cache-Control", "no-store").set("X-Content-Type-Options", "nosniff");
    next();
  });

  router.get("/", (_req, res): void => {
    res.json(GetEventRegistrationStatusResponse.parse({
      enabled: false,
      developmentOnly: true,
      privacyVersion: REGISTRATION_PRIVACY_VERSION,
      message: unavailableMessage,
    }));
  });

  router.post("/", (req, res, next) => {
    if (req.get("sec-fetch-site") === "cross-site" || !req.is("application/json")) {
      res.status(400).json({ message: "Please submit this form from the event page using JSON." });
      return;
    }
    next();
  }, express.json({ limit: "4kb", strict: true, inflate: false }), (req, res): void => {
    if (!SubmitEventRegistrationBody.strict().safeParse(req.body).success) {
      res.status(400).json({ message: "Check the request fields. No confirmation has been issued." });
      return;
    }
    res.status(503).json({ message: unavailableMessage });
  });

  const parserError: ErrorRequestHandler = (error, _req, res, _next) => {
    const oversized = error?.type === "entity.too.large";
    res.status(oversized ? 413 : 400).json({
      message: oversized
        ? "Request is too large. No confirmation has been issued."
        : "The request could not be read. No confirmation has been issued.",
    });
  };
  router.use(parserError);
  router.all("/", (_req, res) => {
    res.set("Allow", "GET, POST").status(405).json({ message: "Method not available." });
  });
  return router;
}
