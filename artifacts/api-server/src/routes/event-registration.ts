import express, { Router, type ErrorRequestHandler } from "express";
import {
  persistRegistration, validateRegistration, RegistrationLimiter, PRIVACY_VERSION,
  REGISTRATION_UNAVAILABLE, RECEIVED_MESSAGE, type RegistrationStore,
} from "../lib/registration-service";

export function createRegistrationRouter(store: RegistrationStore, developmentOnly: boolean, limiter = new RegistrationLimiter()) {
  const router = Router();
  router.use((_req, res, next) => {
    res.set("Cache-Control", "no-store");
    res.set("X-Content-Type-Options", "nosniff");
    next();
  });
  router.get("/", async (_req, res) => {
    let enabled = developmentOnly;
    if (enabled) try { await store.ready(); } catch { enabled = false; }
    res.json({ enabled, developmentOnly: true, privacyVersion: PRIVACY_VERSION,
      message: enabled
        ? "Development testing only. Use synthetic contact details. Production registration is blocked pending owner-confirmed privacy, retention and deletion arrangements."
        : REGISTRATION_UNAVAILABLE });
  });
  router.post("/", (req, res, next) => {
    if (!developmentOnly) { res.status(503).json({ message: REGISTRATION_UNAVAILABLE }); return; }
    if (req.get("sec-fetch-site") === "cross-site" || !req.is("application/json")) {
      res.status(400).json({ message: "Please submit this form from the event page using JSON." }); return;
    }
    // Never trust arbitrary X-Forwarded-For; a reverse proxy may share the quota.
    if (!limiter.allow("all", 100, 60000) ||
        !limiter.allow(`peer:${req.socket.remoteAddress ?? "unknown"}`, 12, 60000)) {
      res.set("Retry-After", "60").status(429).json({ message: "Too many requests. Please wait a minute before retrying." }); return;
    }
    next();
  }, express.json({ limit: "4kb", strict: true, inflate: false }), async (req, res) => {
    const input = validateRegistration(req.body);
    if (!input) { res.status(400).json({ message: "Check your email, required consent and form fields. No confirmation has been issued." }); return; }
    if (!limiter.allow(`contact:${input.email}`, 5, 3600000)) {
      res.set("Retry-After", "3600").status(429).json({ message: "Please wait before submitting again. Keep any earlier confirmation reference." }); return;
    }
    try {
      const result = await persistRegistration(store, input);
      if (result.kind === "conflict") {
        res.status(409).json({ message: "This submission token cannot be reused with different details. Start a new request only if you intend to change details." }); return;
      }
      if (result.kind === "duplicate") {
        res.status(202).json({ message: RECEIVED_MESSAGE }); return;
      }
      res.status(201).json({ status: "persisted", reference: result.reference,
        message: "Development test registration saved privately in PostgreSQL. Save this reference. No email, payment, booking or ritual confirmation is provided." });
    } catch {
      // No database exception, SQL, email or token in logs or response.
      res.status(503).json({ message: REGISTRATION_UNAVAILABLE });
    }
  });
  const parseError: ErrorRequestHandler = (error, _req, res, _next) => {
    const oversized = error?.type === "entity.too.large";
    res.status(oversized ? 413 : 400).json({ message: oversized
      ? "Request is too large. No confirmation has been issued."
      : "The request could not be read. No confirmation has been issued." });
  };
  router.use(parseError);
  // Do not fall through to the legacy global CORS middleware for preflights.
  router.all("/", (_req, res) => {
    res.set("Allow", "GET, POST").status(405).json({ message: "Method not available." });
  });
  return router;
}
