import { createHash } from "node:crypto";
import { Router, type ErrorRequestHandler, type RequestHandler } from "express";
import { and, desc, eq, gt, lte, sql } from "drizzle-orm";
import { db, pujaBookingDrafts } from "@workspace/db";
import { z } from "zod";
import {
  getPlatformUserId,
  requireVerifiedPlatformEmail,
  type VerifiedEmailLookup,
} from "../lib/platform-identity";
import {
  getBasicArpanPricingConfig,
  MAX_ARPAN_ITEM_QUANTITY,
  readBasicArpanExtraUnitPrice,
} from "../lib/puja-arpan-pricing";

const packageCatalog = {
  single: { label: "Single", peopleCount: "1 Person", minParticipants: 1, maxParticipants: 1, price: 999 },
  "two-persons": { label: "Couple", peopleCount: "2 Persons", minParticipants: 2, maxParticipants: 2, price: 1499 },
  family: { label: "Family", peopleCount: "3–4 Persons", minParticipants: 3, maxParticipants: 4, price: 1899 },
  "large-family": { label: "Big Family", peopleCount: "5–6 Persons", minParticipants: 5, maxParticipants: 6, price: 2399 },
} as const;
const arpanCatalog = [
  { id: "red-garland", name: "Red Garland", price: 147 },
  { id: "mustard-oil", name: "Mustard Oil", price: 147 },
  { id: "black-sesame-urad-oil", name: "Black Sesame Seeds, Black Urad & Mustard Oil", price: 147 },
  { id: "coconut", name: "Coconut", price: 147 },
  { id: "fruit-basket", name: "Fruit Basket", price: 258 },
  { id: "sweet-prasad", name: "Sweet Prasad", price: 258 },
  { id: "bhog", name: "Bhog", price: 369 },
  { id: "bastra-shari", name: "Bastra (Shari)", price: 963 },
] as const;
const arpanItemIds = arpanCatalog.map(item => item.id) as [string, ...string[]];
const sevaCatalog = [
  { id: "jeeva-seva", name: "Jeeva Seva", price: 258 },
  { id: "prasad-seva", name: "Prasad Seva", price: 963 },
] as const;
const deityNames = {
  kali: "Kali",
  tara: "Maa Tara",
  bhavatarini: "Maa Bhavatarini",
  adya: "Maa Adya",
} as const;
type CanonicalPujaDeitySlug = keyof typeof deityNames;
export function normalizePujaDeitySlug(slug: string): CanonicalPujaDeitySlug {
  return (slug === "adya-maa" ? "adya" : slug) as CanonicalPujaDeitySlug;
}
const deitySlugInputSchema = z.enum(["kali", "tara", "bhavatarini", "adya", "adya-maa"])
  .transform(normalizePujaDeitySlug);
const gotraOptionSchema = z.enum([
  "Atri",
  "Bharadwaja",
  "Jamadagni (Bhrigu)",
  "Gautama",
  "Kashyapa",
  "Vashistha (Basistha)",
  "Vishwamitra",
  "Agastya",
  "Other",
  "Don't Know",
]);
const arpanQuantitiesSchema = z.record(z.string(), z.number().int().min(0).max(MAX_ARPAN_ITEM_QUANTITY))
  .superRefine((quantities, context) => {
    for (const id of Object.keys(quantities)) {
      if (!arpanItemIds.includes(id)) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Unknown Arpan item quantity.",
          path: [id],
        });
      }
    }
  });

const pujaDraftFieldsSchema = z.object({
  idempotencyKey: z.string().uuid(),
  privacyNoticeAccepted: z.literal(true),
  privacyNoticeVersion: z.literal("saved-puja-drafts-2026-11-delivery-v1"),
  requestDeclarationAccepted: z.literal(true),
  deitySlug: deitySlugInputSchema,
  deityName: z.enum(["Kali", "Maa Tara", "Maa Bhavatarini", "Maa Adya"]),
  category: z.enum(["Regular", "Special"]),
  packageId: z.enum(["single", "two-persons", "family", "large-family"]),
  pujaDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  commonGotra: gotraOptionSchema.nullable(),
  commonGotraOther: z.string().max(100),
  participants: z.array(z.object({
    name: z.string().trim().min(1).max(100),
    relationship: z.string().trim().max(100),
    gotra: z.string().trim().max(100),
    gotraOverride: gotraOptionSchema.nullable(),
    gotraOverrideOther: z.string().max(100),
  }).strict()).min(1).max(6),
  sankalp: z.string().max(2000),
  fulfilment: z.enum(["delivered", "temple", "distressed"]),
  basicArpanQuantity: z.number().int().min(1).max(MAX_ARPAN_ITEM_QUANTITY).optional(),
  additionalArpanQuantities: arpanQuantitiesSchema.optional(),
  // Accepted only to normalize existing clients/drafts to the canonical model.
  basicArpanSelected: z.boolean().optional(),
  pranamiAmount: z.string().max(16),
  additionalArpanIds: z.array(z.enum(arpanItemIds)).max(8).optional(),
  jeevaSevaSelected: z.boolean(),
  prasadSevaSelected: z.boolean(),
  danVikshaAmount: z.string().max(16),
}).strict();

type RawPujaDraft = z.infer<typeof pujaDraftFieldsSchema>;
type RawArpanFields = Pick<RawPujaDraft,
  "basicArpanQuantity" | "additionalArpanQuantities" | "basicArpanSelected" | "additionalArpanIds">;

function normalizeDraftArpanQuantities<T extends RawArpanFields>(input: T) {
  const {
    basicArpanSelected: _legacyBasketSelected,
    additionalArpanIds: legacyAdditionalIds,
    basicArpanQuantity,
    additionalArpanQuantities,
    ...fields
  } = input;
  const quantities = additionalArpanQuantities ?? Object.fromEntries(
    (legacyAdditionalIds ?? []).map(id => [id, 1]),
  );
  return {
    ...fields,
    basicArpanQuantity: basicArpanQuantity ?? 1,
    additionalArpanQuantities: Object.fromEntries(
      Object.entries(quantities).filter(([, quantity]) => quantity > 0),
    ) as Partial<Record<(typeof arpanCatalog)[number]["id"], number>>,
  };
}

function normalizeSingleParticipantRelationship<T extends {
  packageId: string;
  participants: { relationship: string }[];
}>(input: T) {
  return input.packageId === "single"
    ? {
      ...input,
      participants: input.participants.map(person => ({
        ...person,
        relationship: "Not Applicable",
      })),
    }
    : input;
}

/** New draft requests intentionally contain no recipient/address fields. */
function validateArpanInputShape(input: RawArpanFields, context: z.RefinementCtx) {
    const hasCanonical = input.basicArpanQuantity !== undefined || input.additionalArpanQuantities !== undefined;
    const hasLegacy = input.basicArpanSelected !== undefined || input.additionalArpanIds !== undefined;
    if (hasCanonical && hasLegacy) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Use either Arpan quantities or legacy selections, not both.",
      });
    }
    if (input.additionalArpanIds && new Set(input.additionalArpanIds).size !== input.additionalArpanIds.length) {
      context.addIssue({ code: z.ZodIssueCode.custom, message: "Each legacy Arpan offering can be selected only once." });
    }
}

export const pujaDraftQuoteInputSchema = pujaDraftFieldsSchema
  .omit({
    idempotencyKey: true,
    privacyNoticeAccepted: true,
    privacyNoticeVersion: true,
    requestDeclarationAccepted: true,
  })
  .superRefine(validateArpanInputShape)
  .transform(input => normalizeSingleParticipantRelationship(normalizeDraftArpanQuantities(input)));

export const pujaDraftInputSchema = pujaDraftFieldsSchema
  .superRefine(validateArpanInputShape)
  .transform(input => normalizeSingleParticipantRelationship(normalizeDraftArpanQuantities(input)));

/**
 * Existing JSONB drafts may still contain a legacy deliveryAddress. Accept it
 * only when parsing stored data, then omit it from all public/booking payloads.
 */
export const pujaStoredDraftSchema = pujaDraftFieldsSchema.extend({
  deliveryAddress: z.unknown().optional(),
}).strict()
  .superRefine((input, context) => {
    const hasCanonical = input.basicArpanQuantity !== undefined || input.additionalArpanQuantities !== undefined;
    const hasLegacy = input.basicArpanSelected !== undefined || input.additionalArpanIds !== undefined;
    if (hasCanonical && hasLegacy) {
      context.addIssue({ code: z.ZodIssueCode.custom, message: "Ambiguous Arpan quantity data." });
    }
    if (input.additionalArpanIds && new Set(input.additionalArpanIds).size !== input.additionalArpanIds.length) {
      context.addIssue({ code: z.ZodIssueCode.custom, message: "Repeated legacy Arpan offering." });
    }
  })
  .transform(({ deliveryAddress: _legacyAddress, ...input }) => (
    normalizeSingleParticipantRelationship(normalizeDraftArpanQuantities(input))
  ));

export type DraftInput = z.output<typeof pujaDraftInputSchema>;
type OfferingLine = {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number | null;
  complimentaryQuantity?: number;
  amount: number;
};
type Quote = {
  package: { id: string; name: string; peopleCount: string; amount: number };
  arpanItems: OfferingLine[];
  arpanSubtotal: number;
  sevaItems: OfferingLine[];
  sevaSubtotal: number;
  grandTotal: number;
  currency: "INR";
};

const DAY_MS = 24 * 60 * 60 * 1000;
const RETENTION_DAYS = 90;
const INDIA_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const limiter = new Map<string, { count: number; expiresAt: number }>();
const pujaDateExpiryExpression = sql`(((${pujaBookingDrafts.draftData}->>'pujaDate')::date + 1)::timestamp AT TIME ZONE 'Asia/Kolkata')`;
const effectiveDraftExpiryExpression = sql`LEAST(${pujaBookingDrafts.expiresAt}, ${pujaDateExpiryExpression})`;

function rateLimit(key: string, limit: number) {
  const now = Date.now();
  const current = limiter.get(key);
  if (!current || current.expiresAt <= now) {
    limiter.set(key, { count: 1, expiresAt: now + 60_000 });
    return true;
  }
  if (current.count >= limit) return false;
  current.count += 1;
  return true;
}

const requireUser: RequestHandler = (req, res, next) => {
  const userId = getPlatformUserId(req);
  if (!userId) {
    res.status(401).json({ message: "Sign in to access your saved puja drafts." });
    return;
  }
  res.locals.platformUserId = userId;
  next();
};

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

function indiaDateKey(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  const part = (type: string) => parts.find(value => value.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

function addMonthsClamped(dateKey: string, months: number) {
  const [year, month, day] = dateKey.split("-").map(Number);
  const first = new Date(Date.UTC(year, month - 1 + months, 1, 12));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0, 12)).getUTCDate();
  return `${first.getUTCFullYear()}-${String(first.getUTCMonth() + 1).padStart(2, "0")}-${String(Math.min(day, last)).padStart(2, "0")}`;
}

function pujaDateExpiryAt(pujaDate: string) {
  const [year, month, day] = pujaDate.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day, 12));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(pujaDate) || date.toISOString().slice(0, 10) !== pujaDate) return null;
  // Expiry is exclusive: the draft remains available through the selected
  // puja date and expires at 00:00 Asia/Kolkata on the following date.
  return new Date(Date.UTC(year, month - 1, day + 1) - INDIA_OFFSET_MS);
}

export function calculateEffectiveDraftExpiry(lastActivityAt: Date, pujaDate: string, storedExpiryAt?: Date) {
  const expiryCandidates = [
    lastActivityAt.getTime() + RETENTION_DAYS * DAY_MS,
    pujaDateExpiryAt(pujaDate)?.getTime() ?? Number.POSITIVE_INFINITY,
    storedExpiryAt?.getTime() ?? Number.POSITIVE_INFINITY,
  ];
  return new Date(Math.min(...expiryCandidates));
}

function isMarkedSpecialDate(dateKey: string) {
  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day, 12));
  return date.toISOString().slice(0, 10) === dateKey && [2, 6].includes(date.getUTCDay());
}

function amountValue(input: string, { minimum = 0, allowBlank = true, maxDecimals = 2 } = {}) {
  const value = input.trim();
  if (!value) return allowBlank ? 0 : null;
  const pattern = maxDecimals === 0 ? /^\d+$/ : /^\d+(?:\.\d{1,2})?$/;
  if (!pattern.test(value)) return null;
  const amount = Number(value);
  return Number.isFinite(amount) && amount >= minimum ? amount : null;
}

function specialPrice(amount: number, category: DraftInput["category"]) {
  return category === "Special" ? Math.ceil(amount * 1.5) : amount;
}

export function calculateQuote(input: DraftInput): Quote {
  const pkg = packageCatalog[input.packageId];
  const participantCountLabel = `${input.participants.length} ${input.participants.length === 1 ? "Person" : "Persons"}`;
  const arpanItems: OfferingLine[] = [];
  const basicBasketUnitPrice = specialPrice(readBasicArpanExtraUnitPrice(), input.category);
  const paidBasicBasketQuantity = input.basicArpanQuantity - 1;
  arpanItems.push({
    id: "basic-arpan",
    name: "DEBI SAKTI Basic Arpan Basket",
    quantity: input.basicArpanQuantity,
    unitPrice: basicBasketUnitPrice,
    complimentaryQuantity: 1,
    amount: paidBasicBasketQuantity * basicBasketUnitPrice,
  });
  const pranami = amountValue(input.pranamiAmount, { minimum: specialPrice(501, input.category), maxDecimals: 0 });
  if (input.pranamiAmount.trim()) {
    arpanItems.push({
      id: "first-pranami",
      name: "Pranami Arpan to Pujariji",
      quantity: 1,
      unitPrice: pranami!,
      amount: pranami!,
    });
  }
  for (const item of arpanCatalog) {
    const quantity = input.additionalArpanQuantities[item.id] ?? 0;
    if (quantity > 0) {
      const unitPrice = specialPrice(item.price, input.category);
      arpanItems.push({
        id: item.id,
        name: item.name,
        quantity,
        unitPrice,
        amount: quantity * unitPrice,
      });
    }
  }
  const sevaItems: OfferingLine[] = [];
  if (input.jeevaSevaSelected) sevaItems.push({
    ...sevaCatalog[0],
    quantity: 1,
    unitPrice: specialPrice(sevaCatalog[0].price, input.category),
    amount: specialPrice(sevaCatalog[0].price, input.category),
  });
  if (input.prasadSevaSelected) sevaItems.push({
    ...sevaCatalog[1],
    quantity: 1,
    unitPrice: specialPrice(sevaCatalog[1].price, input.category),
    amount: specialPrice(sevaCatalog[1].price, input.category),
  });
  const dan = amountValue(input.danVikshaAmount);
  if (input.danVikshaAmount.trim() && dan! > 0) {
    sevaItems.push({ id: "dan-viksha", name: "Dan/ Viksha", quantity: 1, unitPrice: dan!, amount: dan! });
  }
  const arpanSubtotal = arpanItems.reduce((sum, item) => sum + item.amount, 0);
  const sevaSubtotal = sevaItems.reduce((sum, item) => sum + item.amount, 0);
  return {
    package: { id: input.packageId, name: pkg.label, peopleCount: participantCountLabel, amount: specialPrice(pkg.price, input.category) },
    arpanItems,
    arpanSubtotal,
    sevaItems,
    sevaSubtotal,
    grandTotal: specialPrice(pkg.price, input.category) + arpanSubtotal + sevaSubtotal,
    currency: "INR",
  };
}

export function validateBusinessRules(input: DraftInput) {
  if (input.deityName !== deityNames[input.deitySlug]) return "The selected deity is invalid.";
  const today = indiaDateKey();
  const maximum = addMonthsClamped(today, 3);
  if (input.pujaDate < today) return "Past dates are not accepted; choose today or a future date.";
  if (input.pujaDate > maximum) return `The puja date cannot be more than three calendar months ahead. Choose a date on or before ${maximum}.`;
  const [year, month, day] = input.pujaDate.split("-").map(Number);
  if (new Date(Date.UTC(year, month - 1, day, 12)).toISOString().slice(0, 10) !== input.pujaDate) {
    return "Choose a valid calendar date.";
  }
  const marked = isMarkedSpecialDate(input.pujaDate);
  if (marked && input.category !== "Special") return "A marked Tuesday or Saturday requires explicitly selecting Special Day Puja.";
  if (input.category === "Special" && !marked) return "Special Day Puja is available only on a marked Tuesday or Saturday.";
  const participantRange = packageCatalog[input.packageId];
  if (input.participants.length < participantRange.minParticipants || input.participants.length > participantRange.maxParticipants) {
    const allowed = participantRange.minParticipants === participantRange.maxParticipants
      ? `${participantRange.minParticipants}`
      : `${participantRange.minParticipants} or ${participantRange.maxParticipants}`;
    const noun = participantRange.maxParticipants === 1 ? "participant" : "participants";
    return `This package requires ${allowed} ${noun}.`;
  }
  if (!input.participants.every(person => person.name.trim())
    || (input.packageId !== "single" && !input.participants.every(person =>
      person.relationship.trim() && person.relationship !== "Not Applicable",
    ))) {
    return "Complete each participant’s name and relationship.";
  }
  if (!input.commonGotra) return "Choose a Common Gotra, or select Don't Know if it is unknown.";
  if (input.commonGotra === "Other" && !input.commonGotraOther.trim()) {
    return "Enter the common Gotra selected as Other.";
  }
  const commonGotraValue = input.commonGotra === "Other"
    ? input.commonGotraOther.trim()
    : input.commonGotra;
  for (const person of input.participants) {
    let effectiveGotra = commonGotraValue;
    if (person.gotraOverride === "Other") {
      effectiveGotra = person.gotraOverrideOther.trim();
      if (!effectiveGotra) return "Enter the Gotra for each participant whose individual override is Other.";
    } else if (person.gotraOverride) {
      effectiveGotra = person.gotraOverride;
    }
    if (!effectiveGotra) return "Complete the common Gotra or individual Gotra overrides.";
    if (person.gotra.trim() !== effectiveGotra) {
      return "Each participant’s effective Gotra must match the Common Gotra or their individual override.";
    }
  }
  if (!Number.isInteger(input.basicArpanQuantity)
    || input.basicArpanQuantity < 1
    || input.basicArpanQuantity > MAX_ARPAN_ITEM_QUANTITY) {
    return `Basic Arpan Basket quantity must be a whole number from 1 to ${MAX_ARPAN_ITEM_QUANTITY}; one basket is included automatically.`;
  }
  for (const [id, quantity] of Object.entries(input.additionalArpanQuantities)) {
    if (!arpanItemIds.includes(id) || !Number.isInteger(quantity) || quantity < 0 || quantity > MAX_ARPAN_ITEM_QUANTITY) {
      return `Each Arpan quantity must be a whole number from 0 to ${MAX_ARPAN_ITEM_QUANTITY}.`;
    }
  }
  if (input.pranamiAmount.trim() && amountValue(input.pranamiAmount, { minimum: specialPrice(501, input.category), maxDecimals: 0 }) === null) {
    return `Pranami must be at least Rs.${specialPrice(501, input.category)}/- using whole rupees, or left blank.`;
  }
  if (input.danVikshaAmount.trim() && amountValue(input.danVikshaAmount) === null) {
    return "Dan/Viksha must be a non-negative amount with up to two decimal places.";
  }
  return null;
}

export function omitLegacyDeliveryAddress(data: Record<string, unknown>) {
  const { deliveryAddress: _legacyAddress, ...safeData } = data;
  return safeData;
}

export function preserveLegacyDeliveryAddress(
  nextData: DraftInput,
  existingData: Record<string, unknown>,
): Record<string, unknown> {
  if (!Object.prototype.hasOwnProperty.call(existingData, "deliveryAddress")) return nextData;
  return { ...nextData, deliveryAddress: existingData.deliveryAddress };
}

function serializeDraft(row: typeof pujaBookingDrafts.$inferSelect) {
  const parsedData = pujaStoredDraftSchema.safeParse(row.draftData);
  if (!parsedData.success) throw new Error("Stored draft data could not be normalized.");
  const data = parsedData.data;
  const pujaDate = typeof data.pujaDate === "string" ? data.pujaDate : "";
  const { idempotencyKey: _draftKey, ...publicData } = data;
  return {
    id: row.id,
    data: {
      ...publicData,
      deitySlug: normalizePujaDeitySlug(String(data.deitySlug)),
    },
    quote: calculateQuote(data),
    createdAt: row.createdAt.toISOString(),
    lastActivityAt: row.lastActivityAt.toISOString(),
    expiresAt: calculateEffectiveDraftExpiry(row.lastActivityAt, pujaDate, row.expiresAt).toISOString(),
  };
}

async function deleteExpiredDrafts() {
  await db.delete(pujaBookingDrafts).where(lte(effectiveDraftExpiryExpression, new Date()));
}

const expiryTimer = setInterval(() => {
  void deleteExpiredDrafts().catch(() => undefined);
}, 60 * 60 * 1000);
expiryTimer.unref();

export function createPujaDraftRouter(
  authenticate: RequestHandler = requireUser,
  verifiedEmailLookup?: VerifiedEmailLookup,
) {
  const router = Router();
  router.use((_req, res, next) => {
    res.set("Cache-Control", "no-store");
    res.set("X-Content-Type-Options", "nosniff");
    next();
  });
  // Public price metadata is non-sensitive and is needed for anonymous preview.
  // All user/draft APIs below remain authenticated and verified-email protected.
  router.get("/arpan-pricing", (_req, res): void => {
    try {
      res.json(getBasicArpanPricingConfig());
    } catch {
      res.status(503).json({ message: "Arpan pricing is temporarily unavailable." });
    }
  });
  router.post("/quote", (req, res): void => {
    const origin = req.get("origin");
    const host = req.get("x-forwarded-host")?.split(",")[0].trim() ?? req.get("host");
    let sameOrigin = false;
    try { sameOrigin = Boolean(origin && new URL(origin).host === host); } catch { /* reject */ }
    if (!sameOrigin || req.get("sec-fetch-site") === "cross-site" || !req.is("application/json")) {
      res.status(403).json({ message: "Use the puja page to request a quote." });
      return;
    }
    const peer = req.socket.remoteAddress ?? "unknown";
    if (!rateLimit(`quote:${peer}`, 40)) {
      res.set("Retry-After", "60").status(429).json({ message: "Too many quote requests. Please wait and try again." });
      return;
    }
    const parsed = pujaDraftQuoteInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: "Complete the puja and Arpan details to calculate a server quote." });
      return;
    }
    // These acceptance markers exist only to satisfy the shared business-rule
    // type; quote requests are not stored and do not represent consent.
    const input: DraftInput = {
      ...parsed.data,
      idempotencyKey: "00000000-0000-4000-8000-000000000000",
      privacyNoticeAccepted: true,
      privacyNoticeVersion: "saved-puja-drafts-2026-11-delivery-v1",
      requestDeclarationAccepted: true,
    };
    const businessError = validateBusinessRules(input);
    if (businessError) {
      res.status(400).json({ message: businessError });
      return;
    }
    try {
      res.json({ quote: calculateQuote(input) });
    } catch {
      res.status(503).json({ message: "Arpan pricing is temporarily unavailable." });
    }
  });
  router.use(authenticate, requireVerifiedPlatformEmail(verifiedEmailLookup), (req, res, next) => {
    const peer = req.socket.remoteAddress ?? "unknown";
    const userId = String(res.locals.platformUserId);
    if (!rateLimit(`peer:${peer}`, 60) || !rateLimit(`user:${userId}`, 30)) {
      res.set("Retry-After", "60").status(429).json({ message: "Too many draft requests. Please wait and try again." });
      return;
    }
    if (["POST", "PATCH", "DELETE"].includes(req.method)
      && (req.get("sec-fetch-site") === "cross-site"
        || (["POST", "PATCH"].includes(req.method) && !req.is("application/json")))) {
      res.status(400).json({ message: "Please use the signed-in account page to change saved drafts." });
      return;
    }
    next();
  });
  router.get("/", async (_req, res) => {
    try {
      await deleteExpiredDrafts();
      const rows = await db.select().from(pujaBookingDrafts)
        .where(and(eq(pujaBookingDrafts.userId, String(res.locals.platformUserId)), gt(effectiveDraftExpiryExpression, new Date())))
        .orderBy(desc(pujaBookingDrafts.lastActivityAt));
      res.json({ drafts: rows.map(serializeDraft) });
    } catch {
      res.status(503).json({ message: "Saved drafts are temporarily unavailable." });
    }
  });
  router.post("/", async (req, res) => {
    if (req.body && typeof req.body === "object" && "deliveryAddress" in req.body) {
      res.status(400).json({
        message: "Delivery contact and address details are not collected or saved with puja drafts.",
      });
      return;
    }
    const parsed = pujaDraftInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: "Check the required draft fields and privacy consent before saving." });
      return;
    }
    const input = parsed.data;
    const businessError = validateBusinessRules(input);
    if (businessError) {
      res.status(400).json({ message: businessError });
      return;
    }
    const userId = String(res.locals.platformUserId);
    const idempotencyKeyHash = hash(input.idempotencyKey);
    const data = input;
    const quote = calculateQuote(input);
    try {
      await deleteExpiredDrafts();
      const existing = await db.select().from(pujaBookingDrafts).where(and(
        eq(pujaBookingDrafts.userId, userId),
        eq(pujaBookingDrafts.idempotencyKeyHash, idempotencyKeyHash),
      )).limit(1);
      if (existing[0]) {
        const stored = pujaStoredDraftSchema.safeParse(existing[0].draftData);
        if (!stored.success || stableJson(stored.data) !== stableJson(data)) {
          res.status(409).json({ message: "This retry token is already linked to different draft details. Save again to begin a new draft." });
          return;
        }
        res.status(200).json({ draft: serializeDraft(existing[0]), message: "Draft already saved; retry was safely recognized." });
        return;
      }
      const now = new Date();
      const [row] = await db.insert(pujaBookingDrafts).values({
        userId,
        idempotencyKeyHash,
        draftData: data,
        quote,
        createdAt: now,
        lastActivityAt: now,
        expiresAt: calculateEffectiveDraftExpiry(now, input.pujaDate),
      }).returning();
      res.status(201).json({ draft: serializeDraft(row), message: "Draft saved to your account. No booking was submitted and no payment was taken." });
    } catch {
      res.status(503).json({ message: "Draft could not be saved right now. Your entered details are still on this page; retry when service returns." });
    }
  });
  router.get("/:id", async (req, res) => {
    try {
      await deleteExpiredDrafts();
      const [row] = await db.select().from(pujaBookingDrafts).where(and(
        eq(pujaBookingDrafts.id, req.params.id),
        eq(pujaBookingDrafts.userId, String(res.locals.platformUserId)),
        gt(effectiveDraftExpiryExpression, new Date()),
      )).limit(1);
      if (!row) {
        res.status(404).json({ message: "Saved draft not found or expired." });
        return;
      }
      const now = new Date();
      const [active] = await db.update(pujaBookingDrafts).set({
        lastActivityAt: now,
        expiresAt: calculateEffectiveDraftExpiry(now, String(row.draftData.pujaDate ?? "")),
      }).where(and(
        eq(pujaBookingDrafts.id, row.id),
        eq(pujaBookingDrafts.userId, String(res.locals.platformUserId)),
        gt(effectiveDraftExpiryExpression, now),
      )).returning();
      if (!active) {
        res.status(404).json({ message: "Saved draft not found or expired." });
        return;
      }
      res.json({ draft: serializeDraft(active) });
    } catch {
      res.status(503).json({ message: "Saved draft is temporarily unavailable." });
    }
  });
  router.patch("/:id", async (req, res) => {
    if (req.body && typeof req.body === "object" && "deliveryAddress" in req.body) {
      res.status(400).json({
        message: "Delivery contact and address details are not collected or saved with puja drafts.",
      });
      return;
    }
    const parsed = pujaDraftInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: "Check the required draft fields and privacy consent before saving." });
      return;
    }
    const input = parsed.data;
    const businessError = validateBusinessRules(input);
    if (businessError) {
      res.status(400).json({ message: businessError });
      return;
    }
    try {
      const now = new Date();
      const row = await db.transaction(async tx => {
        const [existing] = await tx.select().from(pujaBookingDrafts).where(and(
          eq(pujaBookingDrafts.id, req.params.id),
          eq(pujaBookingDrafts.userId, String(res.locals.platformUserId)),
          gt(effectiveDraftExpiryExpression, now),
        )).for("update").limit(1);
        if (!existing) return null;

        const draftData = preserveLegacyDeliveryAddress(input, existing.draftData);
        const [updated] = await tx.update(pujaBookingDrafts).set({
          draftData,
          quote: calculateQuote(input),
          lastActivityAt: now,
          expiresAt: calculateEffectiveDraftExpiry(now, input.pujaDate),
        }).where(and(
          eq(pujaBookingDrafts.id, existing.id),
          eq(pujaBookingDrafts.userId, String(res.locals.platformUserId)),
          gt(effectiveDraftExpiryExpression, now),
        )).returning();
        return updated ?? null;
      });
      if (!row) {
        res.status(404).json({ message: "Saved draft not found or expired." });
        return;
      }
      res.json({ draft: serializeDraft(row), message: "Draft updated. No booking was submitted and no payment was taken." });
    } catch {
      res.status(503).json({ message: "Draft could not be updated. Your entered details are still on this page; retry when service returns." });
    }
  });
  router.delete("/:id", async (req, res) => {
    if (req.get("X-Confirm-Delete") !== "true") {
      res.status(400).json({ message: "Confirm permanent deletion before continuing." });
      return;
    }
    try {
      const removed = await db.delete(pujaBookingDrafts).where(and(
        eq(pujaBookingDrafts.id, req.params.id),
        eq(pujaBookingDrafts.userId, String(res.locals.platformUserId)),
      )).returning({ id: pujaBookingDrafts.id });
      if (!removed.length) {
        res.status(404).json({ message: "Saved draft not found." });
        return;
      }
      res.json({ message: "Saved draft permanently deleted." });
    } catch {
      res.status(503).json({ message: "Draft could not be deleted right now." });
    }
  });
  router.delete("/", async (req, res) => {
    if (req.get("X-Confirm-Delete") !== "true") {
      res.status(400).json({ message: "Confirm permanent deletion of all saved drafts before continuing." });
      return;
    }
    try {
      await db.delete(pujaBookingDrafts).where(eq(pujaBookingDrafts.userId, String(res.locals.platformUserId)));
      res.json({ message: "All saved puja drafts were permanently deleted." });
    } catch {
      res.status(503).json({ message: "Saved drafts could not be deleted right now." });
    }
  });
  const parseError: ErrorRequestHandler = (error, _req, res, _next) => {
    res.status(error?.type === "entity.too.large" ? 413 : 400).json({
      message: error?.type === "entity.too.large" ? "Draft request is too large." : "Draft request could not be read.",
    });
  };
  router.use(parseError);
  router.all("/", (_req, res) => res.set("Allow", "GET, POST, DELETE").status(405).json({ message: "Method not available." }));
  return router;
}
