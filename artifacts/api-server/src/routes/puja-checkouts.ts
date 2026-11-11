import { createCipheriv, createDecipheriv, createHash, randomBytes, randomUUID } from "node:crypto";
import { Router, type RequestHandler } from "express";
import { and, eq, gt } from "drizzle-orm";
import {
  ConfirmPujaCheckoutDeliveryAddressBody,
  ConfirmPujaCheckoutDeliveryAddressResponse,
  CreatePujaCheckoutBody,
  CreatePujaCheckoutResponse,
  GetPujaCheckoutDeliveryAddressResponse,
  GetPujaCheckoutParams,
  GetPujaCheckoutResponse,
  ListPujaCheckoutSavedAddressesParams,
  ListPujaCheckoutSavedAddressesResponse,
} from "@workspace/api-zod";
import {
  db,
  profileSavedAddresses,
  pujaBookingDrafts,
  pujaCheckoutDeliveryAddresses,
  pujaCheckoutSessions,
} from "@workspace/db";
import { z } from "zod";
import { getPlatformUserId, requireVerifiedPlatformEmail, type VerifiedEmailLookup } from "../lib/platform-identity";
import { encryptProfileSavedAddress, decryptProfileSavedAddress } from "./profile-saved-addresses";
import {
  calculateEffectiveDraftExpiry,
  calculateQuote,
  normalizePujaDeitySlug,
  pujaStoredDraftSchema,
  validateBusinessRules,
} from "./puja-drafts";

const PRICING_VERSION = "puja-catalog-2026-11-arpan-quantity-v2";
const RULES_VERSION = "puja-booking-rules-2026-11-v1";
const domesticAddressSchema = z.object({
  countryCode: z.literal("IN"),
  recipientName: z.string().trim().min(1).max(120),
  mobile: z.string().trim().max(24).regex(/^\+?[0-9][0-9\s().-]{6,19}$/)
    .refine(value => value.replace(/\D/g, "").length >= 8 && value.replace(/\D/g, "").length <= 15),
  houseNumber: z.string().trim().min(1).max(100),
  streetAddress: z.string().trim().min(1).max(160),
  locality: z.string().trim().min(1).max(120),
  landmark: z.string().trim().max(120).optional().default(""),
  city: z.string().trim().min(1).max(100),
  state: z.string().trim().min(1).max(100),
  pinCode: z.string().trim().regex(/^[1-9]\d{5}$/, "Enter a valid Indian 6-digit PIN code."),
  instructions: z.string().trim().max(500).optional().default(""),
}).strict();
const profileAddressPayloadSchema = z.object({
  label: z.string().trim().min(1).max(40),
  isPreferred: z.boolean(),
  address: domesticAddressSchema,
}).strict();
type DomesticAddress = z.infer<typeof domesticAddressSchema>;
type CheckoutRow = typeof pujaCheckoutSessions.$inferSelect;
type StoredAddress = typeof pujaCheckoutDeliveryAddresses.$inferSelect;
type SavedAddressRow = typeof profileSavedAddresses.$inferSelect;
type HttpFailure = Error & { status: number };

function failure(status: number, message: string): HttpFailure {
  return Object.assign(new Error(message), { status });
}
function hash(value: string) {
  return createHash("sha256").update(value).digest("hex");
}
function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.entries(value as Record<string, unknown>)
      .filter(([, item]) => item !== undefined)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, item]) => `${JSON.stringify(key)}:${stableJson(item)}`).join(",")}}`;
  }
  return JSON.stringify(value);
}
function validUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
function parseEncryptionKey(encoded?: string): Buffer | null {
  if (!encoded || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded.trim())) return null;
  const key = Buffer.from(encoded.trim(), "base64");
  return key.length === 32 && key.toString("base64") === encoded.trim() ? key : null;
}
function encryptAddress(address: DomesticAddress, key: Buffer, keyVersion: string, checkoutId: string, userId: string) {
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, nonce);
  cipher.setAAD(Buffer.from(`${checkoutId}:${userId}:${keyVersion}`, "utf8"));
  const ciphertext = Buffer.concat([cipher.update(JSON.stringify(address), "utf8"), cipher.final()]);
  return { ciphertext, nonce, authTag: cipher.getAuthTag(), keyVersion };
}
function decryptAddress(record: StoredAddress, key: Buffer) {
  const decipher = createDecipheriv("aes-256-gcm", key, record.nonce);
  decipher.setAAD(Buffer.from(`${record.checkoutId}:${record.userId}:${record.keyVersion}`, "utf8"));
  decipher.setAuthTag(record.authTag);
  const value = Buffer.concat([decipher.update(record.ciphertext), decipher.final()]).toString("utf8");
  return domesticAddressSchema.parse(JSON.parse(value));
}

export function calculatePujaCheckoutSnapshot(
  draft: {
    id: string;
    draftData: unknown;
    lastActivityAt: Date;
    expiresAt: Date;
  },
  now = new Date(),
) {
  const parsed = pujaStoredDraftSchema.safeParse(draft.draftData);
  if (!parsed.success) throw failure(409, "This draft needs to be reviewed and saved again.");
  const data = parsed.data;
  const issue = validateBusinessRules(data);
  if (issue) throw failure(400, issue);
  const quote = calculateQuote(data);
  const expiresAt = calculateEffectiveDraftExpiry(draft.lastActivityAt, data.pujaDate, draft.expiresAt);
  if (expiresAt.getTime() <= now.getTime()) throw failure(404, "Saved draft not found or expired.");
  return {
    sourceDraftId: draft.id,
    requestHash: hash(stableJson({ draftId: draft.id, data, quote, pricingVersion: PRICING_VERSION, rulesVersion: RULES_VERSION })),
    deitySlug: normalizePujaDeitySlug(data.deitySlug),
    deityName: data.deityName,
    category: data.category,
    packageId: data.packageId,
    pujaDate: data.pujaDate,
    fulfilment: data.fulfilment,
    quote,
    grandTotal: quote.grandTotal,
    currency: quote.currency,
    pricingVersion: PRICING_VERSION,
    rulesVersion: RULES_VERSION,
    checkoutStatus: data.fulfilment === "delivered" ? "awaiting_address" as const : "ready_for_payment" as const,
    bookingStatus: "not_submitted" as const,
    paymentStatus: "not_started" as const,
    expiresAt,
  };
}

const requireUser: RequestHandler = (req, res, next) => {
  const userId = getPlatformUserId(req);
  if (!userId) {
    res.status(401).json({ message: "Sign in to continue to Puja checkout." });
    return;
  }
  res.locals.platformUserId = userId;
  next();
};

export type PujaCheckoutStore = {
  createFromOwnedDraft(userId: string, draftId: string, keyHash: string): Promise<{
    row: CheckoutRow;
    created: boolean;
    conflict?: boolean;
  }>;
  getOwnedSession(checkoutId: string, userId: string): Promise<CheckoutRow | null>;
  listOwnedProfileAddresses(userId: string): Promise<SavedAddressRow[]>;
  getOwnedProfileAddress(addressId: string, userId: string): Promise<SavedAddressRow | null>;
  getOwnedSnapshot(checkoutId: string, userId: string): Promise<StoredAddress | null>;
  confirmSnapshot(input: {
    checkout: CheckoutRow;
    userId: string;
    keyHash: string;
    requestHash: string;
    encrypted: ReturnType<typeof encryptAddress>;
    profileSave?: { id: string; encrypted: ReturnType<typeof encryptProfileSavedAddress>; isPreferred: boolean };
  }): Promise<{ row: StoredAddress; created: boolean; conflict?: boolean }>;
};

const databaseStore: PujaCheckoutStore = {
  async createFromOwnedDraft(userId, draftId, keyHash) {
    return db.transaction(async tx => {
      const [draft] = await tx.select().from(pujaBookingDrafts).where(and(
        eq(pujaBookingDrafts.id, draftId),
        eq(pujaBookingDrafts.userId, userId),
        gt(pujaBookingDrafts.expiresAt, new Date()),
      )).for("update").limit(1);
      if (!draft) throw failure(404, "Saved draft not found or expired.");
      const snapshot = calculatePujaCheckoutSnapshot(draft);
      const requestHash = snapshot.requestHash;
      const [existing] = await tx.select().from(pujaCheckoutSessions).where(and(
        eq(pujaCheckoutSessions.userId, userId),
        eq(pujaCheckoutSessions.idempotencyKeyHash, keyHash),
      )).limit(1);
      if (existing) return { row: existing, created: false, conflict: existing.requestHash !== requestHash };
      const [row] = await tx.insert(pujaCheckoutSessions).values({
        userId,
        idempotencyKeyHash: keyHash,
        ...snapshot,
      }).onConflictDoNothing().returning();
      if (row) return { row, created: true };
      const [winner] = await tx.select().from(pujaCheckoutSessions).where(and(
        eq(pujaCheckoutSessions.userId, userId),
        eq(pujaCheckoutSessions.idempotencyKeyHash, keyHash),
      )).limit(1);
      if (!winner) throw failure(503, "Checkout could not be created safely. Retry the same request.");
      return { row: winner, created: false, conflict: winner.requestHash !== requestHash };
    });
  },
  async getOwnedSession(checkoutId, userId) {
    const [row] = await db.select().from(pujaCheckoutSessions).where(and(
      eq(pujaCheckoutSessions.id, checkoutId),
      eq(pujaCheckoutSessions.userId, userId),
      gt(pujaCheckoutSessions.expiresAt, new Date()),
    )).limit(1);
    return row ?? null;
  },
  async listOwnedProfileAddresses(userId) {
    return db.select().from(profileSavedAddresses).where(eq(profileSavedAddresses.userId, userId));
  },
  async getOwnedProfileAddress(addressId, userId) {
    const [row] = await db.select().from(profileSavedAddresses).where(and(
      eq(profileSavedAddresses.id, addressId),
      eq(profileSavedAddresses.userId, userId),
    )).limit(1);
    return row ?? null;
  },
  async getOwnedSnapshot(checkoutId, userId) {
    const [row] = await db.select().from(pujaCheckoutDeliveryAddresses).where(and(
      eq(pujaCheckoutDeliveryAddresses.checkoutId, checkoutId),
      eq(pujaCheckoutDeliveryAddresses.userId, userId),
    )).limit(1);
    return row ?? null;
  },
  async confirmSnapshot(input) {
    return db.transaction(async tx => {
      const [session] = await tx.select().from(pujaCheckoutSessions).where(and(
        eq(pujaCheckoutSessions.id, input.checkout.id),
        eq(pujaCheckoutSessions.userId, input.userId),
        gt(pujaCheckoutSessions.expiresAt, new Date()),
      )).for("update").limit(1);
      if (!session) throw failure(404, "Checkout not found or expired.");
      if (session.fulfilment !== "delivered") throw failure(409, "This fulfilment choice does not require a delivery address.");
      const [existing] = await tx.select().from(pujaCheckoutDeliveryAddresses).where(and(
        eq(pujaCheckoutDeliveryAddresses.checkoutId, session.id),
        eq(pujaCheckoutDeliveryAddresses.userId, input.userId),
      )).limit(1);
      if (existing) {
        const sameRetry = existing.confirmationKeyHash === input.keyHash && existing.requestHash === input.requestHash;
        return { row: existing, created: false, conflict: !sameRetry };
      }
      if (input.profileSave) {
        if (input.profileSave.isPreferred) {
          await tx.update(profileSavedAddresses).set({ isPreferred: false })
            .where(eq(profileSavedAddresses.userId, input.userId));
        }
        await tx.insert(profileSavedAddresses).values({
          id: input.profileSave.id,
          userId: input.userId,
          isPreferred: input.profileSave.isPreferred,
          ...input.profileSave.encrypted,
        });
      }
      const [row] = await tx.insert(pujaCheckoutDeliveryAddresses).values({
        checkoutId: session.id,
        userId: input.userId,
        confirmationKeyHash: input.keyHash,
        requestHash: input.requestHash,
        ...input.encrypted,
        createdAt: new Date(),
        confirmedAt: new Date(),
      }).returning();
      if (!row) throw new Error("Address snapshot was not stored.");
      await tx.update(pujaCheckoutSessions).set({
        checkoutStatus: "ready_for_payment",
        updatedAt: new Date(),
      }).where(and(eq(pujaCheckoutSessions.id, session.id), eq(pujaCheckoutSessions.userId, input.userId)));
      return { row, created: true };
    });
  },
};

function serializeCheckout(row: CheckoutRow, addressCollectionEnabled: boolean) {
  return {
    id: row.id,
    sourceDraftId: row.sourceDraftId,
    deitySlug: normalizePujaDeitySlug(row.deitySlug),
    deityName: row.deityName,
    category: row.category === "Special" ? "Special" : "Regular",
    packageId: row.packageId,
    pujaDate: row.pujaDate,
    fulfilment: row.fulfilment,
    quote: row.quote,
    checkoutStatus: row.checkoutStatus,
    bookingStatus: "not_submitted" as const,
    paymentStatus: "not_started" as const,
    paymentEnabled: false as const,
    addressCollectionEnabled,
    createdAt: row.createdAt.toISOString(),
    expiresAt: row.expiresAt.toISOString(),
  };
}

export function createPujaCheckoutRouter(options: {
  authenticate?: RequestHandler;
  verifiedEmailLookup?: VerifiedEmailLookup;
  enabled?: boolean;
  addressEnabled?: boolean;
  checkoutEncryptionKey?: Buffer | null;
  checkoutKeyVersion?: string;
  profileEncryptionKey?: Buffer | null;
  profileKeyVersion?: string;
  store?: PujaCheckoutStore;
} = {}) {
  const router = Router();
  const enabled = options.enabled === true;
  const addressEnabled = options.addressEnabled === true
    && options.checkoutEncryptionKey?.length === 32
    && options.profileEncryptionKey?.length === 32;
  const checkoutKey = options.checkoutEncryptionKey ?? null;
  const profileKey = options.profileEncryptionKey ?? null;
  const store = options.store ?? databaseStore;
  router.use((_req, res, next) => {
    res.set("Cache-Control", "no-store");
    res.set("Pragma", "no-cache");
    res.set("X-Content-Type-Options", "nosniff");
    next();
  }, options.authenticate ?? requireUser, requireVerifiedPlatformEmail(options.verifiedEmailLookup));

  router.post("/", async (req, res): Promise<void> => {
    if (!enabled) {
      res.status(503).json({ message: "Puja checkout is not enabled. No booking or payment was created." });
      return;
    }
    const parsed = CreatePujaCheckoutBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: "A saved draft and idempotency key are required to begin checkout." });
      return;
    }
    try {
      const result = await store.createFromOwnedDraft(
        String(res.locals.platformUserId),
        parsed.data.sourceDraftId,
        hash(parsed.data.idempotencyKey),
      );
      if (result.conflict) {
        res.status(409).json({ message: "This checkout retry key is linked to different draft details." });
        return;
      }
      const payload = CreatePujaCheckoutResponse.parse({
        checkout: serializeCheckout(result.row, addressEnabled && result.row.fulfilment === "delivered"),
        message: "Pre-payment checkout prepared. The booking is not submitted and payment initiation is disabled.",
      });
      res.status(result.created ? 201 : 200).json(payload);
    } catch (error) {
      const status = Number((error as Partial<HttpFailure>)?.status);
      res.status(status >= 400 && status < 600 ? status : 503).json({
        message: status ? (error as Error).message : "Checkout could not be prepared. No booking or payment was created.",
      });
    }
  });

  router.get("/:checkoutId", async (req, res): Promise<void> => {
    if (!enabled) {
      res.status(503).json({ message: "Puja checkout is not enabled." });
      return;
    }
    const params = GetPujaCheckoutParams.safeParse(req.params);
    if (!params.success) {
      res.status(404).json({ message: "Checkout not found." });
      return;
    }
    const checkout = await store.getOwnedSession(params.data.checkoutId, String(res.locals.platformUserId));
    if (!checkout) {
      res.status(404).json({ message: "Checkout not found or expired." });
      return;
    }
    res.json(GetPujaCheckoutResponse.parse({
      checkout: serializeCheckout(checkout, addressEnabled && checkout.fulfilment === "delivered"),
      message: "Checkout is not a submitted or confirmed booking. Payment initiation is disabled.",
    }));
  });

  router.get("/:checkoutId/saved-addresses", async (req, res): Promise<void> => {
    if (!enabled || !addressEnabled || !checkoutKey || !profileKey) {
      res.status(503).json({ message: "Saved-address checkout is disabled. No address was retrieved." });
      return;
    }
    const params = ListPujaCheckoutSavedAddressesParams.safeParse(req.params);
    if (!params.success) {
      res.status(404).json({ message: "Checkout not found." });
      return;
    }
    const userId = String(res.locals.platformUserId);
    const checkout = await store.getOwnedSession(params.data.checkoutId, userId);
    if (!checkout) {
      res.status(404).json({ message: "Checkout not found or expired." });
      return;
    }
    if (checkout.fulfilment !== "delivered") {
      res.status(409).json({ message: "This fulfilment choice does not require a delivery address." });
      return;
    }
    try {
      const addresses = await store.listOwnedProfileAddresses(userId);
      res.json(ListPujaCheckoutSavedAddressesResponse.parse({
        addresses: addresses.map(row => ({
          ...decryptProfileSavedAddress(row, profileKey, { id: row.id, userId }),
          id: row.id,
          isPreferred: row.isPreferred,
          createdAt: row.createdAt.toISOString(),
          updatedAt: row.updatedAt.toISOString(),
        })),
      }));
    } catch {
      res.status(503).json({ message: "Saved addresses are unavailable. No address was selected." });
    }
  });

  router.get("/:checkoutId/delivery-address", async (req, res): Promise<void> => {
    if (!enabled || !addressEnabled || !checkoutKey) {
      res.status(503).json({ message: "Checkout address storage is disabled." });
      return;
    }
    const params = GetPujaCheckoutParams.safeParse({ checkoutId: req.params.checkoutId });
    if (!params.success) {
      res.status(404).json({ message: "Checkout not found." });
      return;
    }
    const userId = String(res.locals.platformUserId);
    const checkout = await store.getOwnedSession(params.data.checkoutId, userId);
    if (!checkout || checkout.fulfilment !== "delivered") {
      res.status(404).json({ message: "Checkout address not found." });
      return;
    }
    const row = await store.getOwnedSnapshot(checkout.id, userId);
    if (!row) {
      res.status(404).json({ message: "No address has been confirmed for this checkout." });
      return;
    }
    try {
      const payload = GetPujaCheckoutDeliveryAddressResponse.parse({
        checkoutId: checkout.id,
        deliveryAddress: decryptAddress(row, checkoutKey),
        confirmedAt: row.confirmedAt.toISOString(),
      });
      res.json(payload);
    } catch {
      res.status(503).json({ message: "The confirmed address is temporarily unavailable." });
    }
  });

  router.post("/:checkoutId/delivery-address", async (req, res): Promise<void> => {
    if (!enabled || !addressEnabled || !checkoutKey || !profileKey) {
      res.status(503).json({ message: "Address collection and storage are disabled. No address was saved." });
      return;
    }
    const params = GetPujaCheckoutParams.safeParse({ checkoutId: req.params.checkoutId });
    const parsed = ConfirmPujaCheckoutDeliveryAddressBody.safeParse(req.body);
    if (!params.success || !parsed.success) {
      res.status(400).json({ message: "Confirm a valid domestic delivery address for this transaction." });
      return;
    }
    const userId = String(res.locals.platformUserId);
    try {
      const checkout = await store.getOwnedSession(params.data.checkoutId, userId);
      if (!checkout) {
        res.status(404).json({ message: "Checkout not found or expired." });
        return;
      }
      if (checkout.fulfilment !== "delivered" || checkout.checkoutStatus !== "awaiting_address") {
        res.status(409).json({ message: "This checkout does not accept a new delivery address." });
        return;
      }
      let address: DomesticAddress;
      let profileSave: Parameters<PujaCheckoutStore["confirmSnapshot"]>[0]["profileSave"];
      if (parsed.data.mode === "saved") {
        if (!validUuid(parsed.data.savedAddressId)) {
          res.status(400).json({ message: "Select a valid saved address." });
          return;
        }
        const saved = await store.getOwnedProfileAddress(parsed.data.savedAddressId, userId);
        if (!saved) {
          res.status(404).json({ message: "Saved address not found for this account." });
          return;
        }
        const profilePayload = profileAddressPayloadSchema.parse(
          decryptProfileSavedAddress(saved, profileKey, { id: saved.id, userId }),
        );
        address = profilePayload.address;
      } else {
        address = domesticAddressSchema.parse(parsed.data.address);
        if (parsed.data.saveAsProfileAddress) {
          const label = parsed.data.profileLabel?.trim();
          if (!label) {
            res.status(400).json({ message: "Enter a label to save this address to your Profile." });
            return;
          }
          const id = randomUUID();
          profileSave = {
            id,
            isPreferred: false,
            encrypted: encryptProfileSavedAddress({
              label,
              isPreferred: false,
              address,
            }, profileKey, options.profileKeyVersion ?? "v1", { id, userId }),
          };
        }
      }
      if (parsed.data.confirmForTransaction !== true) {
        res.status(400).json({ message: "Explicit confirmation is required for this checkout." });
        return;
      }
      const requestHash = hash(stableJson({ mode: parsed.data.mode, address }));
      const encrypted = encryptAddress(
        address, checkoutKey, options.checkoutKeyVersion ?? "v1", checkout.id, userId,
      );
      const result = await store.confirmSnapshot({
        checkout, userId, keyHash: hash(parsed.data.confirmationKey), requestHash, encrypted, profileSave,
      });
      if (result.conflict) {
        res.status(409).json({ message: "An address is already confirmed for this checkout. Start a new checkout to change it." });
        return;
      }
      res.status(result.created ? 201 : 200).json(ConfirmPujaCheckoutDeliveryAddressResponse.parse({
        checkoutId: checkout.id,
        deliveryAddress: address,
        confirmedAt: result.row.confirmedAt.toISOString(),
      }));
    } catch (error) {
      const status = Number((error as Partial<HttpFailure>)?.status);
      res.status(status >= 400 && status < 600 ? status : 400).json({
        message: status ? (error as Error).message : "Address confirmation failed. No payment or fulfilment was started.",
      });
    }
  });

  return router;
}

export { parseEncryptionKey as parsePujaCheckoutEncryptionKey };
