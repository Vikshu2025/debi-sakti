import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { Router, type Request } from "express";
import express from "express";
import { z } from "zod";
import { getPlatformUserId } from "../lib/platform-identity";
import { MAX_ARPAN_ITEM_QUANTITY } from "../lib/puja-arpan-pricing";

const COOKIE = "puja_auth_handoff";
const TTL = 60 * 60 * 1000;
const PATH = "/api/puja-auth-handoff";
const deities = new Set(["kali", "tara", "bhavatarini", "adya"]);
const text = z.string().max(2000);
const option = z.enum(["single", "two-persons", "family", "large-family"]);
const gotra = z.enum(["Atri", "Bharadwaja", "Jamadagni (Bhrigu)", "Gautama", "Kashyapa",
  "Vashistha (Basistha)", "Vishwamitra", "Agastya", "Other", "Don't Know", ""]);
// Partial editor state is deliberately allowed. It is NOT trusted booking input;
// the existing draft API still performs all validation and price calculation.
const arpanItemIds = [
  "red-garland", "mustard-oil", "black-sesame-urad-oil", "coconut",
  "fruit-basket", "sweet-prasad", "bhog", "bastra-shari",
] as const;
const snapshotArpanQuantities = z.record(
  z.string(),
  z.number().int().min(0).max(MAX_ARPAN_ITEM_QUANTITY),
);
const rawSnapshotSchema = z.object({
  deitySlug: z.enum(["kali", "tara", "bhavatarini", "adya"]),
  pujaCategory: z.enum(["Regular", "Special"]),
  selectedPujaOptionId: option.nullable(), selectedPujaDate: text,
  devoteeDetails: z.array(z.object({
    name: text, relationship: text, gotraOverride: gotra, gotraOverrideOther: text,
  }).strict()).max(6),
  selectedParticipantCount: z.number().int().min(0).max(6),
  participantCountsByOption: z.object({
    single: z.number().int().min(1).max(1).optional(),
    "two-persons": z.number().int().min(2).max(2).optional(),
    family: z.number().int().min(3).max(4).optional(),
    "large-family": z.number().int().min(5).max(6).optional(),
  }).strict(),
  commonGotra: gotra, commonGotraOther: text, sankalpText: text,
  completedPujaOptionId: option.nullable(), detailsDialogOptionId: option.nullable(),
  dialogStep: z.enum(["details", "arpan", "seva"]),
  basicArpanQuantity: z.number().int().min(1).max(MAX_ARPAN_ITEM_QUANTITY).optional(),
  additionalArpanQuantities: snapshotArpanQuantities.optional(),
  // Read older sealed guest handoffs without turning the old selected basket
  // into a newly chargeable extra. It normalizes to the one included basket.
  basicArpanSelected: z.boolean().optional(),
  additionalArpanSelections: z.record(z.string().max(100), z.boolean()).optional(),
  pranamiAmount: text,
  arpanFulfilment: z.enum(["delivered", "temple", "distressed"]).nullable(),
  jeevaSevaSelected: z.boolean(), prasadSevaSelected: z.boolean(), danVikshaAmount: text,
  requestDeclarationAccepted: z.boolean(), privacyNoticeAccepted: z.boolean(),
  reviewStage: z.boolean(), savedDraftId: z.string().uuid().nullable(),
}).strict();

function normalizeSnapshotArpan(snapshot: z.infer<typeof rawSnapshotSchema>) {
  const {
    basicArpanQuantity,
    additionalArpanQuantities,
    basicArpanSelected: _legacyBasicSelected,
    additionalArpanSelections: legacySelections,
    ...rest
  } = snapshot;
  const quantities = additionalArpanQuantities ?? Object.fromEntries(
    Object.entries(legacySelections ?? {})
      .filter(([id, selected]) => selected && arpanItemIds.includes(id as (typeof arpanItemIds)[number]))
      .map(([id]) => [id, 1]),
  );
  return {
    ...rest,
    basicArpanQuantity: basicArpanQuantity ?? 1,
    additionalArpanQuantities: Object.fromEntries(
      Object.entries(quantities).filter(([, quantity]) => quantity > 0),
    ),
  };
}

const validateAndNormalizeSnapshot = rawSnapshotSchema.superRefine((snapshot, context) => {
  const hasCanonical = snapshot.basicArpanQuantity !== undefined
    || snapshot.additionalArpanQuantities !== undefined;
  const hasLegacy = snapshot.basicArpanSelected !== undefined
    || snapshot.additionalArpanSelections !== undefined;
  if (hasCanonical && hasLegacy) {
    context.addIssue({ code: z.ZodIssueCode.custom, message: "Ambiguous Arpan handoff state." });
  }
  for (const id of Object.keys(snapshot.additionalArpanQuantities ?? {})) {
    if (!arpanItemIds.includes(id as (typeof arpanItemIds)[number])) {
      context.addIssue({ code: z.ZodIssueCode.custom, message: "Unknown Arpan item quantity.", path: ["additionalArpanQuantities", id] });
    }
  }
}).transform(normalizeSnapshotArpan);
const snapshotSchema = validateAndNormalizeSnapshot;
const legacyRestoreSnapshotSchema = rawSnapshotSchema.extend({
  // Old sealed handoffs can contain an address; accept it only to redact it.
  deliveryAddress: z.unknown().optional(),
}).strict().superRefine((snapshot, context) => {
  const hasCanonical = snapshot.basicArpanQuantity !== undefined
    || snapshot.additionalArpanQuantities !== undefined;
  const hasLegacy = snapshot.basicArpanSelected !== undefined
    || snapshot.additionalArpanSelections !== undefined;
  if (hasCanonical && hasLegacy) {
    context.addIssue({ code: z.ZodIssueCode.custom, message: "Ambiguous Arpan handoff state." });
  }
  for (const id of Object.keys(snapshot.additionalArpanQuantities ?? {})) {
    if (!arpanItemIds.includes(id as (typeof arpanItemIds)[number])) {
      context.addIssue({ code: z.ZodIssueCode.custom, message: "Unknown Arpan item quantity." });
    }
  }
}).transform(({ deliveryAddress: _legacyAddress, ...snapshot }) => normalizeSnapshotArpan(snapshot));

function bindingFrom(req: Request) {
  return req.get("cookie")?.split(";").map(part => part.trim())
    .find(part => part.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
}

function keyFor(secret: string, binding: string) {
  return createHash("sha256").update(`puja-auth-handoff-v1:${secret}:${binding}`).digest();
}

export function sealHandoff(value: unknown, secret: string, binding: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", keyFor(secret, binding), iv);
  const data = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64url");
}

export function openHandoff(token: string, secret: string, binding: string) {
  const bytes = Buffer.from(token, "base64url");
  if (bytes.length < 29) throw new Error("Invalid handoff");
  const decipher = createDecipheriv("aes-256-gcm", keyFor(secret, binding), bytes.subarray(0, 12));
  decipher.setAuthTag(bytes.subarray(12, 28));
  return JSON.parse(Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString("utf8"));
}

/** No database records or plaintext browser storage. This is not a saved draft. */
export function createPujaAuthHandoffRouter(
  identity: (req: Request) => string | null = getPlatformUserId,
  secretLookup = () => process.env.SESSION_SECRET,
  now = () => Date.now(),
) {
  const router = Router();
  const limits = new Map<string, { count: number; until: number }>();
  router.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    res.set("X-Content-Type-Options", "nosniff");
    const origin = req.get("origin");
    const host = req.get("x-forwarded-host")?.split(",")[0].trim() ?? req.get("host");
    let originAllowed = false;
    try { originAllowed = Boolean(origin && new URL(origin).host === host); } catch { /* reject */ }
    if (!originAllowed || req.get("sec-fetch-site") === "cross-site" || !req.is("application/json")) {
      res.status(403).json({ message: "Use the booking page to continue signing in." });
      return;
    }
    for (const [key, entry] of limits) if (entry.until <= now()) limits.delete(key);
    const peer = req.socket.remoteAddress ?? "unknown";
    const entry = limits.get(peer) ?? { count: 0, until: now() + 60_000 };
    if (entry.count >= 120 || limits.size > 5000) {
      res.status(429).json({ message: "Please wait a minute before trying again." });
      return;
    }
    entry.count++;
    limits.set(peer, entry);
    const secret = secretLookup();
    if (!secret || secret.length < 32) {
      res.status(503).json({ message: "Secure sign-in handoff is unavailable. Your details remain on this page." });
      return;
    }
    res.locals.handoffSecret = secret;
    next();
  });
  router.use(express.json({ limit: "64kb" }));
  router.post("/", (req, res) => {
    const parsed = snapshotSchema.safeParse(req.body?.snapshot);
    if (!parsed.success || JSON.stringify(parsed.data).length > 24_000) {
      res.status(400).json({ message: "The booking handoff is invalid or too large." });
      return;
    }
    const snapshot = parsed.data;
    const oldBinding = bindingFrom(req);
    const binding = oldBinding && /^[a-f0-9]{64}$/.test(oldBinding)
      ? oldBinding : randomBytes(32).toString("hex");
    const expiresAt = now() + TTL;
    const value = { snapshot, ownerId: identity(req) || null, expiresAt };
    res.cookie(COOKIE, binding, {
      httpOnly: true, sameSite: "lax", path: PATH, maxAge: TTL,
      secure: process.env.NODE_ENV === "production" || req.secure
        || req.get("x-forwarded-proto")?.split(",")[0] === "https",
    });
    res.json({ token: sealHandoff(value, res.locals.handoffSecret, binding), expiresAt });
  });
  router.post("/restore", (req, res) => {
    try {
      const binding = bindingFrom(req);
      if (!binding || !/^[a-f0-9]{64}$/.test(binding)
        || typeof req.body?.token !== "string" || req.body.token.length > 48_000) throw new Error();
      const value = openHandoff(req.body.token, res.locals.handoffSecret, binding);
      const parsedSnapshot = legacyRestoreSnapshotSchema.safeParse(value.snapshot);
      const ownerId = identity(req) || null;
      if (!Number.isFinite(value.expiresAt) || value.expiresAt <= now()
        || !parsedSnapshot.success
        || !deities.has(parsedSnapshot.data.deitySlug)
        || (value.ownerId && value.ownerId !== ownerId)) throw new Error();
      // Bind the handoff to the authenticated Clerk subject and ensure older
      // sealed snapshots never return their historical address to the browser.
      const claimed = {
        ...value,
        snapshot: parsedSnapshot.data,
        ownerId: value.ownerId ?? ownerId,
      };
      res.json({
        snapshot: claimed.snapshot,
        token: sealHandoff(claimed, res.locals.handoffSecret, binding),
        expiresAt: claimed.expiresAt,
      });
    } catch {
      res.status(410).json({
        message: "Your in-progress booking could not be recovered because the secure sign-in handoff expired or is invalid. It was not saved as an account draft. Re-enter the details, or open Account to resume a previously saved draft.",
      });
    }
  });
  router.use(((error, _req, res, _next) => {
    res.status(error?.type === "entity.too.large" ? 413 : 400).json({ message: "Invalid sign-in handoff request." });
  }) as express.ErrorRequestHandler);
  return router;
}
