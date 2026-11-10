import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { Router, type RequestHandler } from "express";
import { and, eq, sql } from "drizzle-orm";
import { db, pujaBookingDeliveryAddresses, pujaBookings } from "@workspace/db";
import { SavePujaBookingDeliveryAddressBody, SavePujaBookingDeliveryAddressResponse } from "@workspace/api-zod";
import { z } from "zod";
import {
  getPlatformUserId,
  requireVerifiedPlatformEmail,
  type VerifiedEmailLookup,
} from "../lib/platform-identity";

const MAX_MOBILE_DIGITS = 15;
const MIN_MOBILE_DIGITS = 8;
const mobileSyntax = /^\+?[0-9][0-9\s().-]{6,19}$/;
const addressSchema = z.object({
  recipientName: z.string().trim().min(1).max(120),
  mobile: z.string().trim().max(24).regex(mobileSyntax).refine(value => {
    const digits = value.replace(/\D/g, "").length;
    return digits >= MIN_MOBILE_DIGITS && digits <= MAX_MOBILE_DIGITS;
  }, "Enter a valid mobile number with 8 to 15 digits."),
  houseNumber: z.string().trim().min(1).max(100),
  streetAddress: z.string().trim().min(1).max(160),
  locality: z.string().trim().min(1).max(120),
  landmark: z.string().trim().max(120).optional().default(""),
  city: z.string().trim().min(1).max(100),
  state: z.string().trim().min(1).max(100),
  pinCode: z.string().trim().regex(/^\d{6}$/, "Enter a valid 6-digit PIN code."),
  instructions: z.string().trim().max(500).optional().default(""),
}).strict();

export type PujaCheckoutDeliveryAddress = z.infer<typeof addressSchema>;
export type EncryptedAddress = {
  ciphertext: Buffer;
  nonce: Buffer;
  authTag: Buffer;
  keyVersion: string;
};
export type DeliveryAddressBooking = {
  id: string;
  bookingStatus: string;
  paymentStatus: string;
  fulfilment: string | null;
};
export type StoredDeliveryAddress = EncryptedAddress & {
  bookingId: string;
  updatedAt: Date;
};

export type PujaDeliveryAddressStore = {
  getOwnedBooking(bookingId: string, userId: string): Promise<DeliveryAddressBooking | null>;
  getOwnedAddress(bookingId: string, userId: string): Promise<StoredDeliveryAddress | null>;
  saveForEligibleBooking(
    bookingId: string,
    userId: string,
    encrypted: EncryptedAddress,
  ): Promise<StoredDeliveryAddress | null>;
};

type HttpFailure = Error & { status: number };
function failure(status: number, message: string): HttpFailure {
  return Object.assign(new Error(message), { status });
}

export function parseDeliveryAddressEncryptionKey(encoded?: string): Buffer | null {
  if (!encoded) return null;
  const value = encoded.trim();
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(value)) return null;
  const key = Buffer.from(value, "base64");
  return key.length === 32 && key.toString("base64") === value ? key : null;
}

export function encryptDeliveryAddress(
  address: PujaCheckoutDeliveryAddress,
  key: Buffer,
  keyVersion: string,
  binding: { bookingId: string; userId: string },
): EncryptedAddress {
  if (key.length !== 32) throw new Error("Delivery-address encryption key must be 32 bytes.");
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, nonce);
  cipher.setAAD(Buffer.from(`${binding.bookingId}:${binding.userId}:${keyVersion}`, "utf8"));
  const ciphertext = Buffer.concat([
    cipher.update(JSON.stringify(address), "utf8"),
    cipher.final(),
  ]);
  return { ciphertext, nonce, authTag: cipher.getAuthTag(), keyVersion };
}

export function decryptDeliveryAddress(
  value: EncryptedAddress,
  key: Buffer,
  binding: { bookingId: string; userId: string },
): PujaCheckoutDeliveryAddress {
  if (key.length !== 32) throw new Error("Delivery-address encryption key must be 32 bytes.");
  const decipher = createDecipheriv("aes-256-gcm", key, value.nonce);
  decipher.setAAD(Buffer.from(`${binding.bookingId}:${binding.userId}:${value.keyVersion}`, "utf8"));
  decipher.setAuthTag(value.authTag);
  const plaintext = Buffer.concat([
    decipher.update(value.ciphertext),
    decipher.final(),
  ]).toString("utf8");
  return addressSchema.parse(JSON.parse(plaintext));
}

const databaseStore: PujaDeliveryAddressStore = {
  async getOwnedBooking(bookingId, userId) {
    const [row] = await db.select({
      id: pujaBookings.id,
      bookingStatus: pujaBookings.bookingStatus,
      paymentStatus: pujaBookings.paymentStatus,
      fulfilment: sql<string | null>`${pujaBookings.bookingDetails}->>'fulfilment'`,
    }).from(pujaBookings).where(and(
      eq(pujaBookings.id, bookingId),
      eq(pujaBookings.userId, userId),
    )).limit(1);
    return row ?? null;
  },
  async getOwnedAddress(bookingId, userId) {
    const [row] = await db.select({
      bookingId: pujaBookingDeliveryAddresses.bookingId,
      ciphertext: pujaBookingDeliveryAddresses.ciphertext,
      nonce: pujaBookingDeliveryAddresses.nonce,
      authTag: pujaBookingDeliveryAddresses.authTag,
      keyVersion: pujaBookingDeliveryAddresses.keyVersion,
      updatedAt: pujaBookingDeliveryAddresses.updatedAt,
    }).from(pujaBookingDeliveryAddresses).where(and(
      eq(pujaBookingDeliveryAddresses.bookingId, bookingId),
      eq(pujaBookingDeliveryAddresses.userId, userId),
    )).limit(1);
    return row ?? null;
  },
  async saveForEligibleBooking(bookingId, userId, encrypted) {
    return db.transaction(async tx => {
      const [booking] = await tx.select({
        id: pujaBookings.id,
        bookingStatus: pujaBookings.bookingStatus,
        paymentStatus: pujaBookings.paymentStatus,
        fulfilment: sql<string | null>`${pujaBookings.bookingDetails}->>'fulfilment'`,
      }).from(pujaBookings).where(and(
        eq(pujaBookings.id, bookingId),
        eq(pujaBookings.userId, userId),
      )).for("update").limit(1);
      if (!booking) return null;
      assertBookingCanAcceptAddress(booking);
      const now = new Date();
      const [saved] = await tx.insert(pujaBookingDeliveryAddresses).values({
        bookingId,
        userId,
        ...encrypted,
        createdAt: now,
        updatedAt: now,
      }).onConflictDoUpdate({
        target: pujaBookingDeliveryAddresses.bookingId,
        set: { userId, ...encrypted, updatedAt: now },
      }).returning({
        bookingId: pujaBookingDeliveryAddresses.bookingId,
        ciphertext: pujaBookingDeliveryAddresses.ciphertext,
        nonce: pujaBookingDeliveryAddresses.nonce,
        authTag: pujaBookingDeliveryAddresses.authTag,
        keyVersion: pujaBookingDeliveryAddresses.keyVersion,
        updatedAt: pujaBookingDeliveryAddresses.updatedAt,
      });
      return saved ?? null;
    });
  },
};

function assertBookingCanAcceptAddress(booking: DeliveryAddressBooking) {
  if (booking.bookingStatus !== "confirmed" || booking.fulfilment !== "delivered") {
    throw failure(409, "Delivery details are available only for a confirmed booking marked Delivered to you.");
  }
  if (booking.paymentStatus !== "not_started") {
    throw failure(409, "Delivery details can no longer be changed after payment has started.");
  }
}

function validUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function serializeAddress(
  bookingId: string,
  address: PujaCheckoutDeliveryAddress,
  updatedAt: Date,
) {
  return SavePujaBookingDeliveryAddressResponse.parse({
    bookingId,
    deliveryAddress: address,
    updatedAt: updatedAt.toISOString(),
  });
}

function eligibleForAddressRead(booking: DeliveryAddressBooking) {
  return booking.bookingStatus === "confirmed" && booking.fulfilment === "delivered";
}

export function createPujaDeliveryAddressRouter(options: {
  authenticate?: RequestHandler;
  verifiedEmailLookup?: VerifiedEmailLookup;
  enabled?: boolean;
  encryptionKey?: Buffer | null;
  keyVersion?: string;
  store?: PujaDeliveryAddressStore;
} = {}) {
  const router = Router();
  const authenticate = options.authenticate ?? ((req, res, next) => {
    const userId = getPlatformUserId(req);
    if (!userId) {
      res.status(401).json({ code: "AUTHENTICATION_REQUIRED", message: "Sign in to continue." });
      return;
    }
    res.locals.platformUserId = userId;
    next();
  });
  const enabled = options.enabled === true;
  const encryptionKey = options.encryptionKey ?? null;
  const keyVersion = options.keyVersion ?? "v1";
  const store = options.store ?? databaseStore;
  const requestCounts = new Map<string, { count: number; until: number }>();

  router.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    res.set("Pragma", "no-cache");
    res.set("X-Content-Type-Options", "nosniff");
    next();
  });
  router.use(authenticate, requireVerifiedPlatformEmail(options.verifiedEmailLookup), (req, res, next) => {
    const userId = String(res.locals.platformUserId ?? "");
    const now = Date.now();
    const current = requestCounts.get(userId);
    if (!current || current.until <= now) {
      requestCounts.set(userId, { count: 1, until: now + 60_000 });
    } else if (current.count >= 8) {
      res.set("Retry-After", "60").status(429).json({ message: "Too many delivery-address requests. Please wait and try again." });
      return;
    } else {
      current.count += 1;
    }
    if (req.get("sec-fetch-site") === "cross-site"
      || (["PUT"].includes(req.method) && !req.is("application/json"))) {
      res.status(400).json({ message: "Please use the signed-in checkout flow." });
      return;
    }
    next();
  });

  router.get("/:bookingId/delivery-address", async (req, res): Promise<void> => {
    if (!enabled || !encryptionKey) {
      res.status(503).json({ code: "DELIVERY_ADDRESS_STORAGE_DISABLED", message: "Checkout address storage is not enabled." });
      return;
    }
    if (!validUuid(req.params.bookingId)) {
      res.status(404).json({ message: "Booking not found." });
      return;
    }
    const userId = String(res.locals.platformUserId ?? "");
    try {
      const booking = await store.getOwnedBooking(req.params.bookingId, userId);
      if (!booking) {
        res.status(404).json({ message: "Booking not found." });
        return;
      }
      if (!eligibleForAddressRead(booking)) {
        res.status(409).json({ message: "Delivery details are available only for a confirmed booking marked Delivered to you." });
        return;
      }
      const encrypted = await store.getOwnedAddress(req.params.bookingId, userId);
      if (!encrypted) {
        res.status(404).json({ message: "Delivery details have not been provided." });
        return;
      }
      const deliveryAddress = decryptDeliveryAddress(encrypted, encryptionKey, {
        bookingId: req.params.bookingId,
        userId,
      });
      res.json(serializeAddress(req.params.bookingId, deliveryAddress, encrypted.updatedAt));
    } catch {
      res.status(503).json({ message: "Delivery details are temporarily unavailable." });
    }
  });

  router.put("/:bookingId/delivery-address", async (req, res): Promise<void> => {
    if (!enabled || !encryptionKey) {
      res.status(503).json({ code: "DELIVERY_ADDRESS_STORAGE_DISABLED", message: "Checkout address storage is not enabled." });
      return;
    }
    if (!validUuid(req.params.bookingId)) {
      res.status(404).json({ message: "Booking not found." });
      return;
    }
    const generatedContract = SavePujaBookingDeliveryAddressBody.safeParse(req.body);
    const parsed = z.object({ deliveryAddress: addressSchema }).strict().safeParse(req.body);
    if (!generatedContract.success || !parsed.success) {
      res.status(400).json({ message: "Enter the required delivery details using the requested formats." });
      return;
    }
    const userId = String(res.locals.platformUserId ?? "");
    try {
      const booking = await store.getOwnedBooking(req.params.bookingId, userId);
      if (!booking) {
        res.status(404).json({ message: "Booking not found." });
        return;
      }
      assertBookingCanAcceptAddress(booking);
      const encrypted = encryptDeliveryAddress(
        parsed.data.deliveryAddress,
        encryptionKey,
        keyVersion,
        { bookingId: req.params.bookingId, userId },
      );
      const saved = await store.saveForEligibleBooking(req.params.bookingId, userId, encrypted);
      if (!saved) {
        res.status(404).json({ message: "Booking not found." });
        return;
      }
      const deliveryAddress = decryptDeliveryAddress(saved, encryptionKey, {
        bookingId: req.params.bookingId,
        userId,
      });
      res.json(serializeAddress(req.params.bookingId, deliveryAddress, saved.updatedAt));
    } catch (error) {
      const status = Number((error as Partial<HttpFailure>)?.status);
      if (status >= 400 && status < 500) {
        res.status(status).json({ message: (error as Error).message });
        return;
      }
      res.status(503).json({ message: "Delivery details could not be saved right now. No payment or fulfilment action was started." });
    }
  });

  router.all("/:bookingId/delivery-address", (_req, res) => {
    res.set("Allow", "GET, PUT").status(405).json({ message: "Method not available." });
  });
  return router;
}

