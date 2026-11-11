import { createHash, randomBytes } from "node:crypto";
import { Router, type ErrorRequestHandler, type RequestHandler } from "express";
import { and, eq, gt } from "drizzle-orm";
import { db, pujaBookingDrafts, pujaBookings } from "@workspace/db";
import { z } from "zod";
import {
  getPlatformUserId,
  requireVerifiedPlatformEmail,
  type VerifiedEmailLookup,
} from "../lib/platform-identity";
import {
  calculateEffectiveDraftExpiry,
  calculateQuote,
  normalizePujaDeitySlug,
  pujaStoredDraftSchema,
  validateBusinessRules,
} from "./puja-drafts";

const submitInputSchema = z.object({
  sourceDraftId: z.string().uuid(),
  idempotencyKey: z.string().uuid(),
  submissionAcknowledged: z.literal(true),
}).strict();

const PRICING_VERSION = "puja-catalog-2026-11-arpan-quantity-v2";
const RULES_VERSION = "puja-booking-rules-2026-11-v1";
const MAX_SUPPORTED_TOTAL = 9_999_999_999.99; // numeric(12,2) storage limit
const requestLimiter = new Map<string, { count: number; expiresAt: number }>();

type HttpFailure = Error & { status: number };
type SubmissionInput = z.infer<typeof submitInputSchema>;
type StoredBooking = typeof pujaBookings.$inferSelect;

function failure(status: number, message: string): HttpFailure {
  return Object.assign(new Error(message), { status });
}

function hash(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, item]) => item !== undefined)
      .sort(([left], [right]) => left.localeCompare(right));
    return `{${entries.map(([key, item]) => `${JSON.stringify(key)}:${stableJson(item)}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

function allowRequest(key: string) {
  const now = Date.now();
  const current = requestLimiter.get(key);
  if (!current || current.expiresAt <= now) {
    requestLimiter.set(key, { count: 1, expiresAt: now + 60_000 });
    return true;
  }
  if (current.count >= 10) return false;
  current.count += 1;
  return true;
}

const requireUser: RequestHandler = (req, res, next) => {
  const userId = getPlatformUserId(req);
  if (!userId) {
    res.status(401).json({ message: "Sign in to submit a puja booking request." });
    return;
  }
  res.locals.platformUserId = userId;
  next();
};

function serializeBooking(row: StoredBooking) {
  const details = row.bookingDetails && typeof row.bookingDetails === "object"
    ? row.bookingDetails as Record<string, unknown>
    : {};
  return {
    id: row.id,
    reference: row.bookingReference,
    sourceDraftId: row.sourceDraftId,
    deitySlug: normalizePujaDeitySlug(row.deitySlug),
    deityName: row.deityName,
    category: row.category === "Special" ? "Special Day Puja" : "Regular Puja",
    packageId: row.packageId,
    pujaDate: row.pujaDate,
    details: typeof details.deitySlug === "string" && details.deitySlug === "adya-maa"
      ? { ...details, deitySlug: normalizePujaDeitySlug(details.deitySlug) }
      : details,
    quote: row.quote,
    grandTotal: row.grandTotal,
    currency: row.currency,
    pricingVersion: row.pricingVersion,
    rulesVersion: row.rulesVersion,
    bookingStatus: row.bookingStatus,
    paymentStatus: row.paymentStatus,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function replayOrConflict(
  existing: StoredBooking,
  sourceDraftId: string,
  reason: "idempotency" | "source",
) {
  if (existing.sourceDraftId === sourceDraftId && reason === "idempotency") {
    return { kind: "replay" as const, booking: existing };
  }
  return {
    kind: "conflict" as const,
    message: reason === "source"
      ? "This saved draft has already been submitted. Start a new draft to submit changed details."
      : "This idempotency key is already linked to a different booking request.",
  };
}

async function persistBookingRequest(userId: string, input: SubmissionInput) {
  const idempotencyKeyHash = hash(input.idempotencyKey);
  return db.transaction(async tx => {
    const [existingByKey] = await tx.select().from(pujaBookings).where(and(
      eq(pujaBookings.userId, userId),
      eq(pujaBookings.idempotencyKeyHash, idempotencyKeyHash),
    )).limit(1);
    if (existingByKey) return replayOrConflict(existingByKey, input.sourceDraftId, "idempotency");

    const now = new Date();
    const [draft] = await tx.select().from(pujaBookingDrafts).where(and(
      eq(pujaBookingDrafts.id, input.sourceDraftId),
      eq(pujaBookingDrafts.userId, userId),
      gt(pujaBookingDrafts.expiresAt, now),
    )).for("update").limit(1);
    if (!draft) throw failure(404, "Saved draft not found or expired.");

    const parsedDraft = pujaStoredDraftSchema.safeParse(draft.draftData);
    if (!parsedDraft.success) {
      throw failure(409, "This saved draft needs to be reviewed and saved again before submission.");
    }
    const draftData = parsedDraft.data;
    if (calculateEffectiveDraftExpiry(
      draft.lastActivityAt,
      draftData.pujaDate,
      draft.expiresAt,
    ).getTime() <= now.getTime()) {
      throw failure(404, "Saved draft not found or expired.");
    }
    const businessError = validateBusinessRules(draftData);
    if (businessError) throw failure(400, businessError);

    // Submission takes a fresh server quote. Neither the browser nor the draft's
    // stored quote is authoritative at the time the request is submitted.
    const quote = calculateQuote(draftData);
    if (!Number.isFinite(quote.grandTotal) || quote.grandTotal > MAX_SUPPORTED_TOTAL) {
      throw failure(400, "The calculated total exceeds the supported booking amount limit.");
    }
    const { idempotencyKey: _draftKey, ...details } = draftData;
    const snapshotHash = hash(stableJson({
      sourceDraftId: draft.id,
      details,
      quote,
      pricingVersion: PRICING_VERSION,
      rulesVersion: RULES_VERSION,
    }));
    const year = new Date().getUTCFullYear();

    // Both unique constraints are enforced by PostgreSQL. ON CONFLICT handles
    // simultaneous submissions without a check-then-insert race. A reference
    // collision is retried; a key or source-draft collision resolves to its
    // already-persisted booking or a clear conflict.
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const bookingReference = `DS-PUJA-${year}-${randomBytes(6).toString("hex").toUpperCase()}`;
      const [created] = await tx.insert(pujaBookings).values({
        bookingReference,
        userId,
        sourceDraftId: draft.id,
        idempotencyKeyHash,
        deitySlug: draftData.deitySlug,
        deityName: draftData.deityName,
        category: draftData.category,
        packageId: draftData.packageId,
        pujaDate: draftData.pujaDate,
        bookingDetails: details,
        quote,
        grandTotal: quote.grandTotal,
        currency: quote.currency,
        pricingVersion: PRICING_VERSION,
        rulesVersion: RULES_VERSION,
        snapshotHash,
        bookingStatus: "pending_verification",
        paymentStatus: "not_started",
        submissionAcknowledgedAt: now,
        createdAt: now,
        updatedAt: now,
      }).onConflictDoNothing().returning();
      if (created) return { kind: "created" as const, booking: created };

      const [keyWinner] = await tx.select().from(pujaBookings).where(and(
        eq(pujaBookings.userId, userId),
        eq(pujaBookings.idempotencyKeyHash, idempotencyKeyHash),
      )).limit(1);
      if (keyWinner) return replayOrConflict(keyWinner, draft.id, "idempotency");

      const [sourceWinner] = await tx.select().from(pujaBookings).where(and(
        eq(pujaBookings.userId, userId),
        eq(pujaBookings.sourceDraftId, draft.id),
      )).limit(1);
      if (sourceWinner) return replayOrConflict(sourceWinner, draft.id, "source");
    }
    throw failure(503, "The request could not be persisted safely. Please retry with the same request key.");
  });
}

export function createPujaBookingRouter(
  authenticate: RequestHandler = requireUser,
  requestAllowed: (key: string) => boolean = allowRequest,
  verifiedEmailLookup?: VerifiedEmailLookup,
  submissionEnabled = false,
) {
  const router = Router();
  router.use((_req, res, next) => {
    res.set("Cache-Control", "no-store");
    res.set("X-Content-Type-Options", "nosniff");
    next();
  });
  router.use(authenticate, requireVerifiedPlatformEmail(verifiedEmailLookup), (req, res, next) => {
    const userId = String(res.locals.platformUserId ?? "");
    const peer = req.socket.remoteAddress ?? "unknown";
    if (!userId || !requestAllowed(`user:${userId}`) || !requestAllowed(`peer:${peer}`)) {
      res.set("Retry-After", "60").status(429).json({ message: "Too many booking requests. Please wait and try again." });
      return;
    }
    if (req.get("sec-fetch-site") === "cross-site"
      || (["POST"].includes(req.method) && !req.is("application/json"))) {
      res.status(400).json({ message: "Please submit this request from the signed-in booking flow." });
      return;
    }
    next();
  });

  router.post("/", async (req, res) => {
    if (!submissionEnabled) {
      res.status(503).json({
        code: "BOOKING_SUBMISSION_DISABLED",
        message: "Booking submission is not enabled yet. Your review and saved draft remain available; no booking was submitted and no payment was taken.",
      });
      return;
    }
    const parsed = submitInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: "A saved draft, unique retry key, and explicit submission acknowledgment are required." });
      return;
    }
    try {
      const result = await persistBookingRequest(String(res.locals.platformUserId), parsed.data);
      if (result.kind === "conflict") {
        res.status(409).json({ message: result.message });
        return;
      }
      const replayed = result.kind === "replay";
      res.status(replayed ? 200 : 201).json({
        booking: serializeBooking(result.booking),
        message: replayed
          ? "This booking request was already submitted. No additional request or payment was created."
          : "Booking request submitted and pending verification. Availability has not been checked; no payment was taken.",
      });
    } catch (error) {
      const status = Number((error as Partial<HttpFailure>)?.status);
      if (status >= 400 && status < 500) {
        res.status(status).json({ message: (error as Error).message });
        return;
      }
      res.status(503).json({ message: "Booking request could not be saved right now. Retry using the same request key." });
    }
  });

  router.get("/:id", async (req, res) => {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(req.params.id)) {
      res.status(404).json({ message: "Booking request not found." });
      return;
    }
    try {
      const [booking] = await db.select().from(pujaBookings).where(and(
        eq(pujaBookings.id, req.params.id),
        eq(pujaBookings.userId, String(res.locals.platformUserId)),
      )).limit(1);
      if (!booking) {
        res.status(404).json({ message: "Booking request not found." });
        return;
      }
      res.json({ booking: serializeBooking(booking) });
    } catch {
      res.status(503).json({ message: "Booking request is temporarily unavailable." });
    }
  });
  router.all("/", (_req, res) => res.set("Allow", "POST").status(405).json({ message: "Method not available." }));
  router.all("/:id", (_req, res) => res.set("Allow", "GET").status(405).json({ message: "Method not available." }));

  const parseError: ErrorRequestHandler = (error, _req, res, _next) => {
    res.status(error?.type === "entity.too.large" ? 413 : 400).json({
      message: error?.type === "entity.too.large"
        ? "Booking submission request is too large."
        : "Booking submission request could not be read.",
    });
  };
  router.use(parseError);
  return router;
}
