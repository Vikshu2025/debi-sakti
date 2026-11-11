import { createCipheriv, createDecipheriv, randomBytes, randomUUID } from "node:crypto";
import { Router, type RequestHandler } from "express";
import { and, desc, eq } from "drizzle-orm";
import { db, profileSavedAddresses } from "@workspace/db";
import {
  CreateProfileSavedAddressBody,
  CreateProfileSavedAddressResponse,
  DeleteProfileSavedAddressParams,
  ListProfileSavedAddressesResponse,
  UpdateProfileSavedAddressBody,
  UpdateProfileSavedAddressParams,
  UpdateProfileSavedAddressResponse,
} from "@workspace/api-zod";
import { z } from "zod";
import {
  getPlatformUserId,
  requireVerifiedPlatformEmail,
  type VerifiedEmailLookup,
} from "../lib/platform-identity";

const mobileSyntax = /^\+?[0-9][0-9\s().-]{6,19}$/;
export const profileSavedAddressSchema = z.object({
  label: z.string().trim().min(1).max(40),
  isPreferred: z.boolean().default(false),
  address: z.object({
    countryCode: z.literal("IN").default("IN"),
    recipientName: z.string().trim().min(1).max(120),
    mobile: z.string().trim().max(24).regex(mobileSyntax).refine(value => {
      const digits = value.replace(/\D/g, "").length;
      return digits >= 8 && digits <= 15;
    }, "Enter a valid mobile number with 8 to 15 digits."),
    houseNumber: z.string().trim().min(1).max(100),
    streetAddress: z.string().trim().min(1).max(160),
    locality: z.string().trim().min(1).max(120),
    landmark: z.string().trim().max(120).optional().default(""),
    city: z.string().trim().min(1).max(100),
    state: z.string().trim().min(1).max(100),
    pinCode: z.string().trim().regex(/^[1-9]\d{5}$/, "Enter a valid Indian 6-digit PIN code."),
    instructions: z.string().trim().max(500).optional().default(""),
  }).strict(),
}).strict();

export type ProfileSavedAddressInput = z.infer<typeof profileSavedAddressSchema>;
export type ProfileAddressPayload = ProfileSavedAddressInput;
export type EncryptedProfileAddress = {
  ciphertext: Buffer;
  nonce: Buffer;
  authTag: Buffer;
  keyVersion: string;
};
export type StoredProfileSavedAddress = EncryptedProfileAddress & {
  id: string;
  isPreferred: boolean;
  createdAt: Date;
  updatedAt: Date;
};
export type ProfileSavedAddressStore = {
  listOwned(userId: string): Promise<StoredProfileSavedAddress[]>;
  createOwned(
    id: string,
    userId: string,
    encrypted: EncryptedProfileAddress,
    isPreferred: boolean,
    now: Date,
  ): Promise<StoredProfileSavedAddress>;
  updateOwned(
    id: string,
    userId: string,
    encrypted: EncryptedProfileAddress,
    isPreferred: boolean,
    now: Date,
  ): Promise<StoredProfileSavedAddress | null>;
  deleteOwned(id: string, userId: string): Promise<boolean>;
};

export function parseProfileSavedAddressEncryptionKey(encoded?: string): Buffer | null {
  if (!encoded) return null;
  const value = encoded.trim();
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(value)) return null;
  const key = Buffer.from(value, "base64");
  return key.length === 32 && key.toString("base64") === value ? key : null;
}

export function encryptProfileSavedAddress(
  payload: ProfileAddressPayload,
  key: Buffer,
  keyVersion: string,
  binding: { id: string; userId: string },
): EncryptedProfileAddress {
  if (key.length !== 32) throw new Error("Profile address encryption key must be 32 bytes.");
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, nonce);
  cipher.setAAD(Buffer.from(`${binding.id}:${binding.userId}:${keyVersion}`, "utf8"));
  const ciphertext = Buffer.concat([
    cipher.update(JSON.stringify(payload), "utf8"),
    cipher.final(),
  ]);
  return { ciphertext, nonce, authTag: cipher.getAuthTag(), keyVersion };
}

export function decryptProfileSavedAddress(
  record: EncryptedProfileAddress,
  key: Buffer,
  binding: { id: string; userId: string },
): ProfileAddressPayload {
  if (key.length !== 32) throw new Error("Profile address encryption key must be 32 bytes.");
  const decipher = createDecipheriv("aes-256-gcm", key, record.nonce);
  decipher.setAAD(Buffer.from(`${binding.id}:${binding.userId}:${record.keyVersion}`, "utf8"));
  decipher.setAuthTag(record.authTag);
  const plaintext = Buffer.concat([
    decipher.update(record.ciphertext),
    decipher.final(),
  ]).toString("utf8");
  return profileSavedAddressSchema.parse(JSON.parse(plaintext));
}

const databaseStore: ProfileSavedAddressStore = {
  async listOwned(userId) {
    return db.select({
      id: profileSavedAddresses.id,
      ciphertext: profileSavedAddresses.ciphertext,
      nonce: profileSavedAddresses.nonce,
      authTag: profileSavedAddresses.authTag,
      keyVersion: profileSavedAddresses.keyVersion,
      isPreferred: profileSavedAddresses.isPreferred,
      createdAt: profileSavedAddresses.createdAt,
      updatedAt: profileSavedAddresses.updatedAt,
    }).from(profileSavedAddresses)
      .where(eq(profileSavedAddresses.userId, userId))
      .orderBy(desc(profileSavedAddresses.updatedAt));
  },
  async createOwned(id, userId, encrypted, isPreferred, now) {
    return db.transaction(async tx => {
      if (isPreferred) {
        await tx.update(profileSavedAddresses).set({ isPreferred: false })
          .where(eq(profileSavedAddresses.userId, userId));
      }
      const [saved] = await tx.insert(profileSavedAddresses).values({
        id, userId, ...encrypted, isPreferred, createdAt: now, updatedAt: now,
      }).returning({
        id: profileSavedAddresses.id,
        ciphertext: profileSavedAddresses.ciphertext,
        nonce: profileSavedAddresses.nonce,
        authTag: profileSavedAddresses.authTag,
        keyVersion: profileSavedAddresses.keyVersion,
        isPreferred: profileSavedAddresses.isPreferred,
        createdAt: profileSavedAddresses.createdAt,
        updatedAt: profileSavedAddresses.updatedAt,
      });
      if (!saved) throw new Error("Profile address was not stored.");
      return saved;
    });
  },
  async updateOwned(id, userId, encrypted, isPreferred, now) {
    return db.transaction(async tx => {
      const [owned] = await tx.select({ id: profileSavedAddresses.id })
        .from(profileSavedAddresses).where(and(
          eq(profileSavedAddresses.id, id),
          eq(profileSavedAddresses.userId, userId),
        )).for("update").limit(1);
      if (!owned) return null;
      if (isPreferred) {
        await tx.update(profileSavedAddresses).set({ isPreferred: false })
          .where(eq(profileSavedAddresses.userId, userId));
      }
      const [saved] = await tx.update(profileSavedAddresses).set({
        ...encrypted, isPreferred, updatedAt: now,
      }).where(and(
        eq(profileSavedAddresses.id, id),
        eq(profileSavedAddresses.userId, userId),
      )).returning({
        id: profileSavedAddresses.id,
        ciphertext: profileSavedAddresses.ciphertext,
        nonce: profileSavedAddresses.nonce,
        authTag: profileSavedAddresses.authTag,
        keyVersion: profileSavedAddresses.keyVersion,
        isPreferred: profileSavedAddresses.isPreferred,
        createdAt: profileSavedAddresses.createdAt,
        updatedAt: profileSavedAddresses.updatedAt,
      });
      return saved ?? null;
    });
  },
  async deleteOwned(id, userId) {
    const deleted = await db.delete(profileSavedAddresses).where(and(
      eq(profileSavedAddresses.id, id),
      eq(profileSavedAddresses.userId, userId),
    )).returning({ id: profileSavedAddresses.id });
    return deleted.length > 0;
  },
};

function validUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function assertEnabled(enabled: boolean, key: Buffer | null): key is Buffer {
  return enabled && key !== null;
}

function serialize(
  id: string,
  payload: ProfileAddressPayload,
  isPreferred: boolean,
  createdAt: Date,
  updatedAt: Date,
) {
  return {
    id,
    label: payload.label,
    address: payload.address,
    isPreferred,
    createdAt: createdAt.toISOString(),
    updatedAt: updatedAt.toISOString(),
  };
}

export function createProfileSavedAddressesRouter(options: {
  authenticate?: RequestHandler;
  verifiedEmailLookup?: VerifiedEmailLookup;
  enabled?: boolean;
  encryptionKey?: Buffer | null;
  keyVersion?: string;
  store?: ProfileSavedAddressStore;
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
    } else if (current.count >= 12) {
      res.set("Retry-After", "60").status(429).json({ message: "Too many address requests. Please wait and try again." });
      return;
    } else {
      current.count += 1;
    }
    if (req.get("sec-fetch-site") === "cross-site"
      || (["POST", "PATCH"].includes(req.method) && !req.is("application/json"))) {
      res.status(400).json({ message: "Please use the signed-in Profile page." });
      return;
    }
    next();
  });

  router.get("/", async (_req, res): Promise<void> => {
    if (!assertEnabled(enabled, encryptionKey)) {
      res.status(503).json({ code: "PROFILE_ADDRESS_STORAGE_DISABLED", message: "Saved address storage is not available in this development preview." });
      return;
    }
    const userId = String(res.locals.platformUserId ?? "");
    try {
      const rows = await store.listOwned(userId);
      const addresses = rows.map(row => serialize(
        row.id,
        decryptProfileSavedAddress(row, encryptionKey, { id: row.id, userId }),
        row.isPreferred,
        row.createdAt,
        row.updatedAt,
      ));
      res.json(ListProfileSavedAddressesResponse.parse({ addresses }));
    } catch {
      res.status(503).json({ message: "Saved addresses are temporarily unavailable." });
    }
  });

  router.post("/", async (req, res): Promise<void> => {
    if (!assertEnabled(enabled, encryptionKey)) {
      res.status(503).json({ code: "PROFILE_ADDRESS_STORAGE_DISABLED", message: "Saved address storage is not available in this development preview." });
      return;
    }
    const generated = CreateProfileSavedAddressBody.safeParse(req.body);
    const parsed = profileSavedAddressSchema.safeParse(req.body);
    if (!generated.success || !parsed.success) {
      res.status(400).json({ message: "Check the saved address label and required address fields." });
      return;
    }
    const userId = String(res.locals.platformUserId ?? "");
    const id = randomUUID();
    const now = new Date();
    try {
      const encrypted = encryptProfileSavedAddress(parsed.data, encryptionKey, keyVersion, { id, userId });
      const saved = await store.createOwned(id, userId, encrypted, parsed.data.isPreferred, now);
      const address = serialize(
        saved.id,
        decryptProfileSavedAddress(saved, encryptionKey, { id: saved.id, userId }),
        saved.isPreferred,
        saved.createdAt,
        saved.updatedAt,
      );
      res.status(201).json(CreateProfileSavedAddressResponse.parse({ address }));
    } catch {
      res.status(503).json({ message: "The address could not be saved right now." });
    }
  });

  router.patch("/:addressId", async (req, res): Promise<void> => {
    if (!assertEnabled(enabled, encryptionKey)) {
      res.status(503).json({ code: "PROFILE_ADDRESS_STORAGE_DISABLED", message: "Saved address storage is not available in this development preview." });
      return;
    }
    const params = UpdateProfileSavedAddressParams.safeParse(req.params);
    const generated = UpdateProfileSavedAddressBody.safeParse(req.body);
    const parsed = profileSavedAddressSchema.safeParse(req.body);
    if (!params.success || !validUuid(req.params.addressId)
      || !generated.success || !parsed.success) {
      res.status(400).json({ message: "Check the saved address label and required address fields." });
      return;
    }
    const userId = String(res.locals.platformUserId ?? "");
    try {
      const encrypted = encryptProfileSavedAddress(parsed.data, encryptionKey, keyVersion, {
        id: params.data.addressId,
        userId,
      });
      const saved = await store.updateOwned(
        params.data.addressId, userId, encrypted, parsed.data.isPreferred, new Date(),
      );
      if (!saved) {
        res.status(404).json({ message: "Saved address not found." });
        return;
      }
      const address = serialize(
        saved.id,
        decryptProfileSavedAddress(saved, encryptionKey, { id: saved.id, userId }),
        saved.isPreferred,
        saved.createdAt,
        saved.updatedAt,
      );
      res.json(UpdateProfileSavedAddressResponse.parse({ address }));
    } catch {
      res.status(503).json({ message: "The address could not be updated right now." });
    }
  });

  router.delete("/:addressId", async (req, res): Promise<void> => {
    if (!assertEnabled(enabled, encryptionKey)) {
      res.status(503).json({ code: "PROFILE_ADDRESS_STORAGE_DISABLED", message: "Saved address storage is not available in this development preview." });
      return;
    }
    const params = DeleteProfileSavedAddressParams.safeParse(req.params);
    if (!params.success || !validUuid(req.params.addressId)) {
      res.status(404).json({ message: "Saved address not found." });
      return;
    }
    if (req.get("X-Confirm-Delete") !== "true") {
      res.status(400).json({ message: "Confirm permanent deletion of this saved address." });
      return;
    }
    const userId = String(res.locals.platformUserId ?? "");
    try {
      const deleted = await store.deleteOwned(params.data.addressId, userId);
      if (!deleted) {
        res.status(404).json({ message: "Saved address not found." });
        return;
      }
      res.sendStatus(204);
    } catch {
      res.status(503).json({ message: "The address could not be deleted right now." });
    }
  });

  return router;
}
