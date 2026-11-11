import assert from "node:assert/strict";
import express, { type RequestHandler } from "express";
import { createServer } from "node:http";
import test from "node:test";
import { randomUUID } from "node:crypto";
import type { PujaCheckoutStore } from "./puja-checkouts";
import {
  calculatePujaCheckoutSnapshot,
  createPujaCheckoutRouter,
} from "./puja-checkouts";
import {
  decryptProfileSavedAddress,
  encryptProfileSavedAddress,
  type ProfileAddressPayload,
} from "./profile-saved-addresses";
import type { DraftInput } from "./puja-drafts";
import type { PujaCheckoutSession } from "@workspace/db";

const ownerA = "synthetic_checkout_owner_a";
const ownerB = "synthetic_checkout_owner_b";
const checkoutKey = Buffer.alloc(32, 31);
const profileKey = Buffer.alloc(32, 72);

function dateKey(marked: boolean) {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date());
  const key = (name: string) => today.find(part => part.type === name)?.value ?? "";
  const start = new Date(`${key("year")}-${key("month")}-${key("day")}T12:00:00.000Z`);
  for (let offset = 1; offset <= 90; offset += 1) {
    const candidate = new Date(start);
    candidate.setUTCDate(candidate.getUTCDate() + offset);
    if ([2, 6].includes(candidate.getUTCDay()) === marked) return candidate.toISOString().slice(0, 10);
  }
  throw new Error("No test date found.");
}

function makeDraft(overrides: Partial<DraftInput> = {}): DraftInput {
  const packageId = overrides.packageId ?? "single";
  const count = packageId === "single" ? 1 : packageId === "two-persons" ? 2 : packageId === "family" ? 3 : 5;
  const deitySlug = overrides.deitySlug ?? "kali";
  const names = {
    kali: "Kali",
    tara: "Maa Tara",
    bhavatarini: "Maa Bhavatarini",
    adya: "Maa Adya",
    "adya-maa": "Maa Adya",
  } as const;
  return {
    idempotencyKey: randomUUID(),
    privacyNoticeAccepted: true,
    privacyNoticeVersion: "saved-puja-drafts-2026-11-delivery-v1",
    requestDeclarationAccepted: true,
    deitySlug,
    deityName: names[deitySlug],
    category: "Special",
    packageId,
    pujaDate: dateKey(true),
    commonGotra: "Bharadwaja",
    commonGotraOther: "",
    participants: Array.from({ length: count }, (_, index) => ({
      name: `Synthetic devotee ${index + 1}`,
      relationship: index === 0 ? "Self" : "Spouse",
      gotra: "Bharadwaja",
      gotraOverride: null,
      gotraOverrideOther: "",
    })),
    sankalp: "Synthetic test intention",
    fulfilment: "delivered",
    basicArpanQuantity: 2,
    pranamiAmount: "752",
    additionalArpanQuantities: { "red-garland": 2 },
    jeevaSevaSelected: true,
    prasadSevaSelected: false,
    danVikshaAmount: "12.50",
    ...overrides,
  };
}

function draftRow(id: string, data: DraftInput) {
  const now = new Date();
  return {
    id,
    userId: ownerA,
    draftData: data,
    lastActivityAt: now,
    expiresAt: new Date(now.getTime() + 20 * 24 * 60 * 60 * 1000),
  };
}

function createMemoryStore(): PujaCheckoutStore & {
  drafts: Map<string, ReturnType<typeof draftRow>>;
  sessions: Map<string, PujaCheckoutSession>;
  snapshots: Map<string, Awaited<ReturnType<PujaCheckoutStore["getOwnedSnapshot"]>>>;
  profileAddresses: Map<string, { userId: string; row: Awaited<ReturnType<PujaCheckoutStore["getOwnedProfileAddress"]>> }>;
} {
  const drafts = new Map<string, ReturnType<typeof draftRow>>();
  const sessions = new Map<string, PujaCheckoutSession>();
  const snapshots = new Map<string, Awaited<ReturnType<PujaCheckoutStore["getOwnedSnapshot"]>>>();
  const profileAddresses = new Map<string, {
    userId: string;
    row: Awaited<ReturnType<PujaCheckoutStore["getOwnedProfileAddress"]>>;
  }>();
  const store: PujaCheckoutStore = {
    async createFromOwnedDraft(userId, draftId, keyHash) {
      const draft = drafts.get(draftId);
      if (!draft || draft.userId !== userId || draft.expiresAt <= new Date()) {
        const error = Object.assign(new Error("Saved draft not found or expired."), { status: 404 });
        throw error;
      }
      const snapshot = calculatePujaCheckoutSnapshot(draft);
      const existing = [...sessions.values()].find(item => item.userId === userId && item.idempotencyKeyHash === keyHash);
      if (existing) return { row: existing, created: false, conflict: existing.requestHash !== snapshot.requestHash };
      const row = {
        id: randomUUID(),
        userId,
        idempotencyKeyHash: keyHash,
        ...snapshot,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as PujaCheckoutSession;
      sessions.set(row.id, row);
      return { row, created: true };
    },
    async getOwnedSession(checkoutId, userId) {
      const row = sessions.get(checkoutId);
      return row?.userId === userId && row.expiresAt > new Date() ? row : null;
    },
    async listOwnedProfileAddresses(userId) {
      return [...profileAddresses.values()].filter(record => record.userId === userId).map(record => record.row).filter(Boolean) as NonNullable<Awaited<ReturnType<PujaCheckoutStore["getOwnedProfileAddress"]>>>[];
    },
    async getOwnedProfileAddress(addressId, userId) {
      const record = profileAddresses.get(addressId);
      return record?.userId === userId ? record.row : null;
    },
    async getOwnedSnapshot(checkoutId, userId) {
      const row = snapshots.get(checkoutId);
      return row?.userId === userId ? row : null;
    },
    async confirmSnapshot(input) {
      const existing = snapshots.get(input.checkout.id);
      if (existing) {
        return {
          row: existing,
          created: false,
          conflict: existing.confirmationKeyHash !== input.keyHash || existing.requestHash !== input.requestHash,
        };
      }
      const row = {
        id: randomUUID(),
        checkoutId: input.checkout.id,
        userId: input.userId,
        confirmationKeyHash: input.keyHash,
        requestHash: input.requestHash,
        ...input.encrypted,
        createdAt: new Date(),
        confirmedAt: new Date(),
      } as NonNullable<Awaited<ReturnType<PujaCheckoutStore["getOwnedSnapshot"]>>>;
      snapshots.set(input.checkout.id, row);
      if (input.profileSave) {
        const profileAddress = {
          id: input.profileSave.id,
          userId: input.userId,
          ...input.profileSave.encrypted,
          isPreferred: input.profileSave.isPreferred,
          createdAt: new Date(),
          updatedAt: new Date(),
        } as NonNullable<Awaited<ReturnType<PujaCheckoutStore["getOwnedProfileAddress"]>>>;
        profileAddresses.set(profileAddress.id, { userId: input.userId, row: profileAddress });
      }
      const next = { ...input.checkout, checkoutStatus: "ready_for_payment", updatedAt: new Date() } as PujaCheckoutSession;
      sessions.set(next.id, next);
      return { row, created: true };
    },
  };
  return Object.assign(store, { drafts, sessions, snapshots, profileAddresses });
}

const authenticate: RequestHandler = (req, res, next) => {
  const userId = req.get("x-test-user");
  if (!userId) {
    res.status(401).json({ message: "Sign in required." });
    return;
  }
  res.locals.platformUserId = userId;
  next();
};

async function withServer(
  store: ReturnType<typeof createMemoryStore>,
  run: (baseUrl: string) => Promise<void>,
  options: { enabled?: boolean; addressEnabled?: boolean; verified?: boolean } = {},
) {
  const app = express();
  app.use(express.json());
  app.use("/api/puja-checkouts", createPujaCheckoutRouter({
    enabled: options.enabled ?? true,
    addressEnabled: options.addressEnabled ?? true,
    checkoutEncryptionKey: checkoutKey,
    checkoutKeyVersion: "synthetic-v1",
    profileEncryptionKey: profileKey,
    profileKeyVersion: "synthetic-v1",
    authenticate,
    verifiedEmailLookup: async () => options.verified ?? true,
    store,
  }));
  const server = createServer(app);
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Test server did not start.");
  try {
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
}

function auth(owner = ownerA) {
  return { "content-type": "application/json", "x-test-user": owner };
}

test("server reloads and recalculates a valid checkout snapshot for all four canonical deities", () => {
  for (const [deitySlug, deityName] of [
    ["kali", "Kali"],
    ["tara", "Maa Tara"],
    ["bhavatarini", "Maa Bhavatarini"],
    ["adya", "Maa Adya"],
  ] as const) {
    const data = makeDraft({ deitySlug, deityName });
    const snapshot = calculatePujaCheckoutSnapshot(draftRow(randomUUID(), data));
    assert.equal(snapshot.deitySlug, deitySlug);
    assert.equal(snapshot.deityName, deityName);
    assert.equal(snapshot.bookingStatus, "not_submitted");
    assert.equal(snapshot.paymentStatus, "not_started");
    assert.equal(snapshot.quote.grandTotal, 3_646.5);
    assert.equal(snapshot.quote.arpanItems[0].amount, 554);
  }
});

test("server canonicalizes legacy Adya input before the checkout snapshot", () => {
  const legacy = {
    ...makeDraft({ deitySlug: "adya", deityName: "Maa Adya" }),
    deitySlug: "adya-maa",
  };
  const snapshot = calculatePujaCheckoutSnapshot({
    ...draftRow(randomUUID(), makeDraft({ deitySlug: "adya", deityName: "Maa Adya" })),
    draftData: legacy,
  });
  assert.equal(snapshot.deitySlug, "adya");
});

test("server rejects invalid date, package capacity, gotra, and contribution data", () => {
  const bad = [
    makeDraft({ pujaDate: "2099-01-01" }),
    makeDraft({ packageId: "family", participants: [] }),
    makeDraft({ commonGotra: "Unknown" as DraftInput["commonGotra"] }),
    makeDraft({ pranamiAmount: "1" }),
  ];
  for (const data of bad) {
    assert.throws(() => calculatePujaCheckoutSnapshot(draftRow(randomUUID(), data)));
  }
});

test("server accepts the displayed counts for Single, Couple, Family, and Big Family", () => {
  const packages = [
    { packageId: "single", count: 1 },
    { packageId: "two-persons", count: 2 },
    { packageId: "family", count: 3 },
    { packageId: "large-family", count: 5 },
  ] as const;
  for (const item of packages) {
    const data = makeDraft({ packageId: item.packageId });
    assert.equal(data.participants.length, item.count);
    assert.doesNotThrow(() => calculatePujaCheckoutSnapshot(draftRow(randomUUID(), data)));
  }
});

test("checkout API requires authentication and verified email, and remains disabled by default", async () => {
  const store = createMemoryStore();
  await withServer(store, async baseUrl => {
    const noAuth = await fetch(`${baseUrl}/api/puja-checkouts`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ sourceDraftId: randomUUID(), idempotencyKey: randomUUID() }),
    });
    assert.equal(noAuth.status, 401);
  }, { enabled: true });
  await withServer(store, async baseUrl => {
    const response = await fetch(`${baseUrl}/api/puja-checkouts`, {
      method: "POST", headers: auth(),
      body: JSON.stringify({ sourceDraftId: randomUUID(), idempotencyKey: randomUUID() }),
    });
    assert.equal(response.status, 403);
  }, { enabled: true, verified: false });
  await withServer(store, async baseUrl => {
    const response = await fetch(`${baseUrl}/api/puja-checkouts`, {
      method: "POST", headers: auth(),
      body: JSON.stringify({ sourceDraftId: randomUUID(), idempotencyKey: randomUUID() }),
    });
    assert.equal(response.status, 503);
    assert.match((await response.json() as { message: string }).message, /not enabled/);
  }, { enabled: false });
});

test("checkout is owner-scoped, replays same idempotency key, and rejects conflicting reuse", async () => {
  const store = createMemoryStore();
  const sourceDraftId = randomUUID();
  store.drafts.set(sourceDraftId, draftRow(sourceDraftId, makeDraft()));
  await withServer(store, async baseUrl => {
    const request = () => fetch(`${baseUrl}/api/puja-checkouts`, {
      method: "POST", headers: auth(),
      body: JSON.stringify({ sourceDraftId, idempotencyKey: "c44b626d-7870-4c70-97dc-392788f3f0b4" }),
    });
    const first = await request();
    assert.equal(first.status, 201);
    const created = await first.json() as { checkout: { id: string; quote: { grandTotal: number }; bookingStatus: string; paymentStatus: string } };
    assert.equal(created.checkout.quote.grandTotal, 3_646.5);
    assert.equal(created.checkout.bookingStatus, "not_submitted");
    assert.equal(created.checkout.paymentStatus, "not_started");
    const retry = await request();
    assert.equal(retry.status, 200);
    assert.equal((await retry.json() as typeof created).checkout.id, created.checkout.id);
    const forged = await fetch(`${baseUrl}/api/puja-checkouts`, {
      method: "POST", headers: auth(),
      body: JSON.stringify({ sourceDraftId, idempotencyKey: "c44b626d-7870-4c70-97dc-392788f3f0b4", grandTotal: 1 }),
    });
    assert.equal(forged.status, 200);
    assert.equal((await forged.json() as typeof created).checkout.quote.grandTotal, 3_646.5);
    const changedDraftId = randomUUID();
    store.drafts.set(changedDraftId, draftRow(changedDraftId, makeDraft({ pranamiAmount: "900" })));
    const conflictingRetry = await fetch(`${baseUrl}/api/puja-checkouts`, {
      method: "POST", headers: auth(),
      body: JSON.stringify({ sourceDraftId: changedDraftId, idempotencyKey: "c44b626d-7870-4c70-97dc-392788f3f0b4" }),
    });
    assert.equal(conflictingRetry.status, 409);
    const crossUser = await fetch(`${baseUrl}/api/puja-checkouts/${created.checkout.id}`, {
      headers: auth(ownerB),
    });
    assert.equal(crossUser.status, 404);
  }, { enabled: true });
});

test("delivery checkout requires explicit confirmation, encrypts the address, and cannot overwrite its snapshot", async () => {
  const store = createMemoryStore();
  const sourceDraftId = randomUUID();
  store.drafts.set(sourceDraftId, draftRow(sourceDraftId, makeDraft({ fulfilment: "delivered" })));
  await withServer(store, async baseUrl => {
    const created = await fetch(`${baseUrl}/api/puja-checkouts`, {
      method: "POST", headers: auth(),
      body: JSON.stringify({ sourceDraftId, idempotencyKey: randomUUID() }),
    });
    assert.equal(created.status, 201);
    const { checkout } = await created.json() as { checkout: { id: string; checkoutStatus: string } };
    assert.equal(checkout.checkoutStatus, "awaiting_address");
    const noConfirmation = await fetch(`${baseUrl}/api/puja-checkouts/${checkout.id}/delivery-address`, {
      method: "POST", headers: auth(),
      body: JSON.stringify({
        mode: "one_time",
        confirmationKey: randomUUID(),
        confirmForTransaction: false,
        saveAsProfileAddress: false,
        address: { countryCode: "IN", recipientName: "Test", mobile: "9876543210", houseNumber: "1", streetAddress: "Road", locality: "Area", city: "Kolkata", state: "West Bengal", pinCode: "700001" },
      }),
    });
    assert.equal(noConfirmation.status, 400);
    const confirmationKey = "ac9ab27c-e4f9-4e3c-88ba-e24f8f473ce2";
    const address = { countryCode: "IN", recipientName: "Synthetic recipient", mobile: "9876543210", houseNumber: "1A", streetAddress: "Test Road", locality: "Test locality", city: "Kolkata", state: "West Bengal", pinCode: "700001" };
    const confirm = () => fetch(`${baseUrl}/api/puja-checkouts/${checkout.id}/delivery-address`, {
      method: "POST", headers: auth(),
      body: JSON.stringify({
        mode: "one_time",
        confirmationKey,
        confirmForTransaction: true,
        saveAsProfileAddress: true,
        profileLabel: "Synthetic checkout",
        address,
      }),
    });
    const saved = await confirm();
    assert.equal(saved.status, 201);
    const persisted = [...store.snapshots.values()][0]!;
    assert.notEqual(persisted.ciphertext.toString("utf8"), JSON.stringify(address));
    const savedProfile = [...store.profileAddresses.values()][0]?.row;
    assert.ok(savedProfile);
    assert.equal(savedProfile.userId, ownerA);
    assert.equal(savedProfile.isPreferred, false);
    assert.deepEqual(
      decryptProfileSavedAddress(savedProfile, profileKey, { id: savedProfile.id, userId: ownerA }).address.pinCode,
      address.pinCode,
    );
    const read = await fetch(`${baseUrl}/api/puja-checkouts/${checkout.id}/delivery-address`, { headers: auth() });
    assert.equal(read.status, 200);
    assert.deepEqual((await read.json() as { deliveryAddress: unknown }).deliveryAddress, { ...address, landmark: "", instructions: "" });
    assert.equal(store.sessions.get(checkout.id)?.checkoutStatus, "ready_for_payment");
    assert.ok(store.snapshots.has(checkout.id));
    const conflict = await fetch(`${baseUrl}/api/puja-checkouts/${checkout.id}/delivery-address`, {
      method: "POST", headers: auth(),
      body: JSON.stringify({ mode: "one_time", confirmationKey: randomUUID(), confirmForTransaction: true, saveAsProfileAddress: false, address: { ...address, city: "Different City" } }),
    });
    assert.equal(conflict.status, 409);
    const payment = store.sessions.get(checkout.id);
    assert.equal(payment?.paymentStatus, "not_started");
    assert.equal(payment?.bookingStatus, "not_submitted");
  }, { enabled: true, addressEnabled: true });
});

test("saved address ID is resolved for its owner; non-delivery never accepts an address", async () => {
  const store = createMemoryStore();
  const sourceDraftId = randomUUID();
  store.drafts.set(sourceDraftId, draftRow(sourceDraftId, makeDraft({ fulfilment: "delivered" })));
  const savedId = randomUUID();
  const profilePayload: ProfileAddressPayload = {
    label: "Synthetic home",
    isPreferred: true,
    address: {
      countryCode: "IN", recipientName: "Synthetic recipient", mobile: "9876543210",
      houseNumber: "1A", streetAddress: "Test Road", locality: "Test area",
      landmark: "", city: "Kolkata", state: "West Bengal", pinCode: "700001", instructions: "",
    },
  };
  const encryptedProfile = encryptProfileSavedAddress(profilePayload, profileKey, "synthetic-v1", { id: savedId, userId: ownerA });
  store.profileAddresses.set(savedId, {
    userId: ownerA,
    row: { id: savedId, userId: ownerA, ...encryptedProfile, isPreferred: true, createdAt: new Date(), updatedAt: new Date() },
  });
  await withServer(store, async baseUrl => {
    const created = await fetch(`${baseUrl}/api/puja-checkouts`, {
      method: "POST", headers: auth(),
      body: JSON.stringify({ sourceDraftId, idempotencyKey: randomUUID() }),
    });
    const { checkout } = await created.json() as { checkout: { id: string } };
    const list = await fetch(`${baseUrl}/api/puja-checkouts/${checkout.id}/saved-addresses`, { headers: auth() });
    assert.equal(list.status, 200);
    const result = await list.json() as { addresses: Array<{ id: string; isPreferred: boolean }> };
    assert.equal(result.addresses[0]?.id, savedId);
    assert.equal(result.addresses[0]?.isPreferred, true);
    const confirm = await fetch(`${baseUrl}/api/puja-checkouts/${checkout.id}/delivery-address`, {
      method: "POST", headers: auth(ownerB),
      body: JSON.stringify({ mode: "saved", savedAddressId: savedId, confirmationKey: randomUUID(), confirmForTransaction: true }),
    });
    assert.equal(confirm.status, 404);
  }, { enabled: true, addressEnabled: true });

  const noAddressDraft = randomUUID();
  store.drafts.set(noAddressDraft, draftRow(noAddressDraft, makeDraft({ fulfilment: "temple" })));
  await withServer(store, async baseUrl => {
    const created = await fetch(`${baseUrl}/api/puja-checkouts`, {
      method: "POST", headers: auth(),
      body: JSON.stringify({ sourceDraftId: noAddressDraft, idempotencyKey: randomUUID() }),
    });
    const { checkout } = await created.json() as { checkout: { id: string; checkoutStatus: string; addressCollectionEnabled: boolean } };
    assert.equal(checkout.checkoutStatus, "ready_for_payment");
    assert.equal(checkout.addressCollectionEnabled, false);
    const list = await fetch(`${baseUrl}/api/puja-checkouts/${checkout.id}/saved-addresses`, { headers: auth() });
    assert.equal(list.status, 409);
  }, { enabled: true, addressEnabled: true });
});
