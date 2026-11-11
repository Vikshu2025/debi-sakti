import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import express, { type RequestHandler } from "express";
import { createServer } from "node:http";
import test from "node:test";
import {
  createProfileSavedAddressesRouter,
  decryptProfileSavedAddress,
  encryptProfileSavedAddress,
  parseProfileSavedAddressEncryptionKey,
  profileSavedAddressSchema,
  type EncryptedProfileAddress,
  type ProfileSavedAddressStore,
  type ProfileAddressPayload,
  type StoredProfileSavedAddress,
} from "./profile-saved-addresses";

const key = Buffer.alloc(32, 9);
const ownerA = "synthetic_profile_owner_a";
const ownerB = "synthetic_profile_owner_b";
const addressId = "f1a09a04-8881-4cda-b979-dcccf8cb915e";
const validPayload: ProfileAddressPayload = {
  label: "Synthetic Home",
  isPreferred: false,
  address: {
    countryCode: "IN",
    recipientName: "Synthetic Recipient",
    mobile: "9876543210",
    houseNumber: "Test House 0",
    streetAddress: "Synthetic Test Street",
    locality: "Test Area",
    landmark: "",
    city: "Test City",
    state: "Test State",
    pinCode: "110001",
    instructions: "Synthetic instructions only",
  },
};

function makeRow(id: string, userId: string, encrypted: EncryptedProfileAddress, isPreferred = false, now = new Date("2026-11-10T12:00:00Z")): StoredProfileSavedAddress {
  return { id, ...encrypted, isPreferred, createdAt: now, updatedAt: now };
}

function createMemoryStore() {
  const records = new Map<string, { userId: string; row: StoredProfileSavedAddress }>();
  let calls = 0;
  const store: ProfileSavedAddressStore = {
    async listOwned(userId) {
      calls += 1;
      return [...records.values()].filter(record => record.userId === userId).map(record => record.row);
    },
    async createOwned(id, userId, encrypted, isPreferred, now) {
      calls += 1;
      const row = makeRow(id, userId, encrypted, isPreferred, now);
      records.set(id, { userId, row });
      return row;
    },
    async updateOwned(id, userId, encrypted, isPreferred, now) {
      calls += 1;
      const record = records.get(id);
      if (!record || record.userId !== userId) return null;
      const row = { ...record.row, ...encrypted, isPreferred, updatedAt: now };
      records.set(id, { userId, row });
      return row;
    },
    async deleteOwned(id, userId) {
      calls += 1;
      const record = records.get(id);
      if (!record || record.userId !== userId) return false;
      return records.delete(id);
    },
  };
  return { store, records, calls: () => calls };
}

const authenticate: RequestHandler = (req, res, next) => {
  const userId = req.get("x-test-user");
  if (!userId) {
    res.status(401).json({ message: "Sign in to continue." });
    return;
  }
  res.locals.platformUserId = userId;
  next();
};

async function withServer(
  run: (endpoint: string, memory: ReturnType<typeof createMemoryStore>) => Promise<void>,
  options: {
    enabled?: boolean;
    encryptionKey?: Buffer | null;
    userEmailVerified?: boolean;
  } = {},
) {
  const memory = createMemoryStore();
  const app = express();
  app.use(express.json());
  app.use("/api/profile/addresses", createProfileSavedAddressesRouter({
    authenticate,
    verifiedEmailLookup: async () => options.userEmailVerified !== false,
    enabled: options.enabled ?? true,
    encryptionKey: options.encryptionKey === undefined ? key : options.encryptionKey,
    store: memory.store,
  }));
  const server = createServer(app);
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  try {
    await run(`http://127.0.0.1:${address.port}/api/profile/addresses`, memory);
  } finally {
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
}

function ownerHeaders(userId: string, extra: Record<string, string> = {}) {
  return { "x-test-user": userId, ...extra };
}

test("Profile address encryption is authenticated and binds payload to record and owner", () => {
  const encrypted = encryptProfileSavedAddress(validPayload, key, "profile-v1", { id: addressId, userId: ownerA });
  assert.equal(encrypted.nonce.length, 12);
  assert.equal(encrypted.authTag.length, 16);
  assert.equal(encrypted.ciphertext.includes(Buffer.from(validPayload.label)), false);
  assert.equal(encrypted.ciphertext.includes(Buffer.from(validPayload.address.streetAddress)), false);
  assert.deepEqual(
    decryptProfileSavedAddress(encrypted, key, { id: addressId, userId: ownerA }),
    validPayload,
  );
  assert.throws(() => decryptProfileSavedAddress(encrypted, key, { id: addressId, userId: ownerB }));
  assert.throws(() => decryptProfileSavedAddress(encrypted, key, { id: addressId.toUpperCase(), userId: ownerA }));
});

test("Profile address key parser accepts only a canonical 32-byte Base64 key", () => {
  assert.equal(parseProfileSavedAddressEncryptionKey(undefined), null);
  assert.equal(parseProfileSavedAddressEncryptionKey(Buffer.alloc(31, 1).toString("base64")), null);
  assert.equal(parseProfileSavedAddressEncryptionKey(Buffer.alloc(32, 1).toString("base64"))?.length, 32);
});

test("Profile address CRUD supports labels and returns only the authenticated owner's data", async () => {
  await withServer(async endpoint => {
    const create = await fetch(endpoint, {
      method: "POST",
      headers: ownerHeaders(ownerA, { "Content-Type": "application/json" }),
      body: JSON.stringify(validPayload),
    });
    assert.equal(create.status, 201);
    const created = (await create.json() as { address: { id: string; label: string; address: ProfileAddressPayload["address"] } }).address;
    assert.equal(created.label, "Synthetic Home");
    assert.deepEqual(created.address, validPayload.address);

    const second = await fetch(endpoint, {
      method: "POST",
      headers: ownerHeaders(ownerA, { "Content-Type": "application/json" }),
      body: JSON.stringify({ ...validPayload, label: "Synthetic Work" }),
    });
    assert.equal(second.status, 201);

    const otherOwner = await fetch(endpoint, {
      headers: ownerHeaders(ownerB),
    });
    assert.equal(otherOwner.status, 200);
    assert.deepEqual((await otherOwner.json() as { addresses: unknown[] }).addresses, []);

    const list = await fetch(endpoint, { headers: ownerHeaders(ownerA) });
    assert.equal(list.status, 200);
    const addresses = (await list.json() as { addresses: Array<{ id: string; label: string }> }).addresses;
    assert.deepEqual(addresses.map(item => item.label).sort(), ["Synthetic Home", "Synthetic Work"]);

    const updated = await fetch(`${endpoint}/${created.id}`, {
      method: "PATCH",
      headers: ownerHeaders(ownerA, { "Content-Type": "application/json" }),
      body: JSON.stringify({ ...validPayload, label: "Synthetic House" }),
    });
    assert.equal(updated.status, 200);
    assert.equal(((await updated.json()) as { address: { label: string } }).address.label, "Synthetic House");

    const deleted = await fetch(`${endpoint}/${created.id}`, {
      method: "DELETE",
      headers: ownerHeaders(ownerA, { "X-Confirm-Delete": "true" }),
    });
    assert.equal(deleted.status, 204);
    const remaining = await fetch(endpoint, { headers: ownerHeaders(ownerA) });
    assert.deepEqual((await remaining.json() as { addresses: Array<{ label: string }> }).addresses.map(item => item.label), ["Synthetic Work"]);
  });
});

test("Profile CRUD requires sign-in and verified email", async () => {
  await withServer(async endpoint => {
    const signedOut = await fetch(endpoint);
    assert.equal(signedOut.status, 401);
  });
  await withServer(async endpoint => {
    const unverified = await fetch(endpoint, { headers: ownerHeaders(ownerA) });
    assert.equal(unverified.status, 403);
  }, { userEmailVerified: false });
});

test("Profile address API fails closed without its dedicated key or development enable flag", async () => {
  const missingKey = await withServer(async (endpoint, memory) => {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: ownerHeaders(ownerA, { "Content-Type": "application/json" }),
      body: JSON.stringify(validPayload),
    });
    assert.equal(response.status, 503);
    assert.equal(memory.calls(), 0);
  }, { encryptionKey: null });
  assert.equal(missingKey, undefined);

  await withServer(async (endpoint, memory) => {
    const response = await fetch(endpoint, { headers: ownerHeaders(ownerA) });
    assert.equal(response.status, 503);
    assert.equal(memory.calls(), 0);
  }, { enabled: false });
});

test("server validation rejects malformed, missing, or client-supplied owner fields", async () => {
  const invalidBodies = [
    { ...validPayload, label: "   " },
    { ...validPayload, address: { ...validPayload.address, mobile: "nope" } },
    { ...validPayload, address: { ...validPayload.address, pinCode: "12345" } },
    { ...validPayload, address: { ...validPayload.address, city: " " } },
    { ...validPayload, userId: ownerB },
    { ...validPayload, address: { ...validPayload.address, extra: "not allowed" } },
  ];
  for (const body of invalidBodies) {
    const parsed = profileSavedAddressSchema.safeParse(body);
    assert.equal(parsed.success, false);
  }
  await withServer(async endpoint => {
    for (const body of invalidBodies) {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: ownerHeaders(ownerA, { "Content-Type": "application/json" }),
        body: JSON.stringify(body),
      });
      assert.equal(response.status, 400);
    }
  });
});

test("updates and deletes cannot access another owner's saved address", async () => {
  await withServer(async (endpoint, memory) => {
    const encrypted = encryptProfileSavedAddress(validPayload, key, "v1", { id: addressId, userId: ownerA });
    await memory.store.createOwned(addressId, ownerA, encrypted, false, new Date("2026-11-10T12:00:00Z"));

    const update = await fetch(`${endpoint}/${addressId}`, {
      method: "PATCH",
      headers: ownerHeaders(ownerB, { "Content-Type": "application/json" }),
      body: JSON.stringify({ ...validPayload, label: "Intruder" }),
    });
    assert.equal(update.status, 404);

    const deleteWithoutConfirmation = await fetch(`${endpoint}/${addressId}`, {
      method: "DELETE",
      headers: ownerHeaders(ownerA),
    });
    assert.equal(deleteWithoutConfirmation.status, 400);
    const foreignDelete = await fetch(`${endpoint}/${addressId}`, {
      method: "DELETE",
      headers: ownerHeaders(ownerB, { "X-Confirm-Delete": "true" }),
    });
    assert.equal(foreignDelete.status, 404);
    const ownList = await fetch(endpoint, { headers: ownerHeaders(ownerA) });
    assert.equal((await ownList.json() as { addresses: unknown[] }).addresses.length, 1);
  });
});

test("Profile address route stays development-only and does not connect to drafts or checkout snapshots", () => {
  const app = readFileSync("artifacts/api-server/src/app.ts", "utf8");
  const route = readFileSync("artifacts/api-server/src/routes/profile-saved-addresses.ts", "utf8");
  const draftTypes = readFileSync("artifacts/debi-sakti/src/components/puja-draft-types.ts", "utf8");
  const profilePage = readFileSync("artifacts/debi-sakti/src/components/PersonalPage.tsx", "utf8");
  assert.match(app, /process\.env\.NODE_ENV === "development"\s*&& process\.env\.PROFILE_SAVED_ADDRESSES_ENABLED === "true"/);
  assert.match(app, /PROFILE_SAVED_ADDRESS_ENCRYPTION_KEY/);
  assert.match(app, /PROFILE_SAVED_ADDRESS_ENCRYPTION_KEY_VERSION/);
  assert.doesNotMatch(route, /pujaBookingDeliveryAddresses|pujaBookingDrafts|eventRegistrations/);
  assert.doesNotMatch(draftTypes.slice(draftTypes.indexOf("export type PujaDraftData"), draftTypes.indexOf("export type PujaDraftQuote")), /address:/);
  assert.match(profilePage, /import\.meta\.env\.DEV && <ProfileSavedAddresses \/>/);
  assert.doesNotMatch(profilePage, /localStorage|sessionStorage/);
});
