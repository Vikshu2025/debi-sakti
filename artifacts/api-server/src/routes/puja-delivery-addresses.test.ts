import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import express, { type RequestHandler } from "express";
import { createServer } from "node:http";
import test from "node:test";
import {
  decryptDeliveryAddress,
  encryptDeliveryAddress,
  parseDeliveryAddressEncryptionKey,
  type DeliveryAddressBooking,
  type EncryptedAddress,
  type PujaDeliveryAddressStore,
  type StoredDeliveryAddress,
  createPujaDeliveryAddressRouter,
} from "./puja-delivery-addresses";

const key = Buffer.alloc(32, 7);
const ownerId = "user_stage1_delivery_test";
const bookingId = "9ab8a147-3a6e-4864-9e2f-e5d4e6f12111";

const address = {
  recipientName: "Synthetic Recipient",
  mobile: "00000000",
  houseNumber: "Test House 0",
  streetAddress: "Synthetic Test Street",
  locality: "Test Area",
  landmark: "",
  city: "Test City",
  state: "Test State",
  pinCode: "000000",
  instructions: "Synthetic instructions only",
};

function booking(overrides: Partial<DeliveryAddressBooking> = {}): DeliveryAddressBooking {
  return {
    id: bookingId,
    bookingStatus: "confirmed",
    paymentStatus: "not_started",
    fulfilment: "delivered",
    ...overrides,
  };
}

function createMemoryStore(
  initial = booking(),
): { store: PujaDeliveryAddressStore; saved: () => StoredDeliveryAddress | null } {
  const bookings = new Map([[`${ownerId}:${bookingId}`, initial]]);
  let record: StoredDeliveryAddress | null = null;
  const store: PujaDeliveryAddressStore = {
    async getOwnedBooking(id, userId) {
      return bookings.get(`${userId}:${id}`) ?? null;
    },
    async getOwnedAddress(id, userId) {
      return record?.bookingId === id && userId === ownerId ? record : null;
    },
    async saveForEligibleBooking(id, userId, encrypted: EncryptedAddress) {
      const current = bookings.get(`${userId}:${id}`);
      if (!current) return null;
      if (current.bookingStatus !== "confirmed"
        || current.paymentStatus !== "not_started"
        || current.fulfilment !== "delivered") {
        throw Object.assign(new Error("Booking is not eligible."), { status: 409 });
      }
      record = {
        bookingId: id,
        ...encrypted,
        updatedAt: new Date("2026-11-10T12:00:00.000Z"),
      };
      return record;
    },
  };
  return { store, saved: () => record };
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
  run: (endpoint: string, store: ReturnType<typeof createMemoryStore>) => Promise<void>,
  options: { enabled?: boolean; userEmailVerified?: boolean; initial?: DeliveryAddressBooking } = {},
) {
  const memory = createMemoryStore(options.initial);
  const app = express();
  app.use(express.json());
  app.use("/api/puja-bookings", createPujaDeliveryAddressRouter({
    authenticate,
    verifiedEmailLookup: async () => options.userEmailVerified !== false,
    enabled: options.enabled ?? true,
    encryptionKey: key,
    store: memory.store,
  }));
  const server = createServer(app);
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  const addressInfo = server.address();
  assert.ok(addressInfo && typeof addressInfo !== "string");
  try {
    await run(`http://127.0.0.1:${addressInfo.port}/api/puja-bookings/${bookingId}/delivery-address`, memory);
  } finally {
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
}

test("delivery address encryption binds ciphertext to its booking owner and key version", () => {
  const encrypted = encryptDeliveryAddress(address, key, "v1", { bookingId, userId: ownerId });
  assert.notEqual(encrypted.ciphertext.toString("utf8").includes(address.recipientName), true);
  assert.deepEqual(
    decryptDeliveryAddress(encrypted, key, { bookingId, userId: ownerId }),
    address,
  );
  assert.throws(() => decryptDeliveryAddress(encrypted, key, {
    bookingId,
    userId: "another_owner",
  }));
});

test("delivery encryption key parser accepts only a canonical 32-byte base64 key", () => {
  assert.equal(parseDeliveryAddressEncryptionKey(undefined), null);
  assert.equal(parseDeliveryAddressEncryptionKey(Buffer.alloc(31, 4).toString("base64")), null);
  assert.equal(parseDeliveryAddressEncryptionKey(Buffer.alloc(32, 4).toString("base64"))?.length, 32);
});

test("checkout address endpoint is closed unless explicitly enabled with a key", async () => {
  await withServer(async endpoint => {
    const response = await fetch(endpoint, {
      headers: { "x-test-user": ownerId },
    });
    assert.equal(response.status, 503);
    assert.equal(response.headers.get("cache-control"), "no-store");
  }, { enabled: false });
});

test("checkout address endpoint requires authentication and verified email", async () => {
  await withServer(async endpoint => {
    const signedOut = await fetch(endpoint);
    assert.equal(signedOut.status, 401);

    const unverified = await fetch(endpoint, {
      headers: { "x-test-user": ownerId },
    });
    assert.equal(unverified.status, 403);
  }, { userEmailVerified: false });
});

test("only an owner can save and retrieve an address for a confirmed delivered booking", async () => {
  await withServer(async (endpoint, memory) => {
    const otherOwner = await fetch(endpoint, {
      method: "PUT",
      headers: { "content-type": "application/json", "x-test-user": "different_user" },
      body: JSON.stringify({ deliveryAddress: address }),
    });
    assert.equal(otherOwner.status, 404);
    assert.equal(memory.saved(), null);
    const hiddenRead = await fetch(endpoint, {
      headers: { "x-test-user": "different_user" },
    });
    assert.equal(hiddenRead.status, 404);

    const saved = await fetch(endpoint, {
      method: "PUT",
      headers: { "content-type": "application/json", "x-test-user": ownerId },
      body: JSON.stringify({ deliveryAddress: address }),
    });
    assert.equal(saved.status, 200);
    assert.equal(saved.headers.get("cache-control"), "no-store");
    const savedBody = await saved.json() as { bookingId: string; deliveryAddress: typeof address };
    assert.equal(savedBody.bookingId, bookingId);
    assert.deepEqual(savedBody.deliveryAddress, address);

    const stored = memory.saved();
    assert.ok(stored);
    assert.equal(JSON.stringify(stored).includes(address.recipientName), false);
    assert.equal(JSON.stringify(stored).includes(address.mobile), false);

    const fetched = await fetch(endpoint, { headers: { "x-test-user": ownerId } });
    assert.equal(fetched.status, 200);
    assert.deepEqual((await fetched.json() as { deliveryAddress: typeof address }).deliveryAddress, address);
  });
});

test("checkout address save rejects pending, non-delivery and payment-started bookings", async t => {
  const cases: Array<[string, Partial<DeliveryAddressBooking>]> = [
    ["unconfirmed", { bookingStatus: "pending_verification" }],
    ["temple fulfilment", { fulfilment: "temple" }],
    ["distressed fulfilment", { fulfilment: "distressed" }],
    ["payment already started", { paymentStatus: "pending" }],
  ];
  for (const [label, overrides] of cases) {
    await t.test(label, async () => {
      await withServer(async endpoint => {
        const response = await fetch(endpoint, {
          method: "PUT",
          headers: { "content-type": "application/json", "x-test-user": ownerId },
          body: JSON.stringify({ deliveryAddress: address }),
        });
        assert.equal(response.status, 409);
      }, { initial: booking(overrides) });
    });
  }
});

test("checkout address payload is server-validated and rejects extra fields", async t => {
  const invalidCases: unknown[] = [
    { ...address, mobile: "12" },
    { ...address, pinCode: "12345" },
    { ...address, recipientName: "   " },
    { ...address, houseNumber: "" },
    { ...address, extra: "must not be stored" },
  ];
  for (const invalid of invalidCases) {
    await t.test(JSON.stringify(invalid).slice(0, 30), async () => {
      await withServer(async endpoint => {
        const response = await fetch(endpoint, {
          method: "PUT",
          headers: { "content-type": "application/json", "x-test-user": ownerId },
          body: JSON.stringify({ deliveryAddress: invalid }),
        });
        assert.equal(response.status, 400);
      });
    });
  }
});

test("address retries update the one booking-scoped encrypted row without creating duplicates", async () => {
  await withServer(async (endpoint, memory) => {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const response = await fetch(endpoint, {
        method: "PUT",
        headers: { "content-type": "application/json", "x-test-user": ownerId },
        body: JSON.stringify({ deliveryAddress: address }),
      });
      assert.equal(response.status, 200);
    }
    assert.equal(memory.saved()?.bookingId, bookingId);
    assert.ok(memory.saved()?.ciphertext.length);
  });
});

test("disabled API has no access to booking submission state or event registration route", () => {
  const appSource = readFileSync("artifacts/api-server/src/app.ts", "utf8");
  const addressSource = readFileSync("artifacts/api-server/src/routes/puja-delivery-addresses.ts", "utf8");
  const migration = readFileSync("lib/db/migrations/0002_puja_booking_delivery_addresses.sql", "utf8");
  assert.match(appSource, /createPujaDeliveryAddressRouter/);
  assert.match(appSource, /process\.env\.NODE_ENV === "development"/);
  assert.match(appSource, /PUJA_DELIVERY_ADDRESS_ENABLED/);
  assert.match(appSource, /PUJA_DELIVERY_ADDRESS_ENCRYPTION_KEY/);
  assert.match(appSource, /createPujaBookingRouter\(\)/);
  assert.match(appSource, /createRegistrationRouter/);
  assert.doesNotMatch(addressSource, /event_registrations|createRegistrationRouter/);
  const migrationSql = migration.replace(/^--.*$/gm, "");
  assert.doesNotMatch(migrationSql, /^\s*(INSERT|UPDATE|DELETE|DROP|TRUNCATE)\b/im);
});
