import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { once } from "node:events";
import express, { type RequestHandler } from "express";
import { test } from "node:test";
import { and, eq, inArray } from "drizzle-orm";
import {
  db,
  eventRegistrations,
  pujaBookingDrafts,
  pujaBookings,
} from "@workspace/db";
import { calculateQuote, type DraftInput } from "./puja-drafts";
import { createPujaDraftRouter } from "./puja-drafts";
import { createPujaBookingRouter } from "./puja-bookings";

const hash = (value: string) => createHash("sha256").update(value).digest("hex");

function dateKeyInDays(days: number) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function indiaDateKey() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date());
  const get = (name: string) => parts.find(part => part.type === name)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function findDate(marked: boolean) {
  // Avoid timezone-edge ambiguity at midnight when server rules use India time.
  for (let offset = 2; offset <= 90; offset += 1) {
    const candidate = dateKeyInDays(offset);
    const [year, month, day] = candidate.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day, 12));
    if ([2, 6].includes(date.getUTCDay()) === marked) return candidate;
  }
  throw new Error("Could not find a test date in the next 90 days.");
}

function draft(overrides: Partial<DraftInput> = {}): DraftInput {
  return {
    idempotencyKey: randomUUID(),
    privacyNoticeAccepted: true,
    privacyNoticeVersion: "saved-puja-drafts-2026-11-delivery-v1",
    requestDeclarationAccepted: true,
    deitySlug: "kali",
    deityName: "Kali",
    category: "Regular",
    packageId: "single",
    pujaDate: findDate(false),
    commonGotra: "Don't Know",
    commonGotraOther: "",
    participants: [{
      name: "Synthetic Devotee",
      relationship: "Self",
      gotra: "Don't Know",
      gotraOverride: null,
      gotraOverrideOther: "",
    }],
    sankalp: "Synthetic test intention",
    fulfilment: "temple",
    deliveryAddress: null,
    basicArpanSelected: false,
    pranamiAmount: "",
    additionalArpanIds: [],
    jeevaSevaSelected: false,
    prasadSevaSelected: false,
    danVikshaAmount: "",
    ...overrides,
  };
}

const testAuthentication: RequestHandler = (req, res, next) => {
  const userId = req.get("x-test-user");
  if (!userId) {
    res.status(401).json({ message: "Sign in to submit a puja booking request." });
    return;
  }
  res.locals.platformUserId = userId;
  next();
};

test("booking submission is fail-closed until privacy approvals enable it", async () => {
  const app = express();
  app.use(express.json());
  app.use("/api/puja-bookings", createPujaBookingRouter(
    testAuthentication,
    () => true,
    async () => true,
  ));
  const server = app.listen(0);
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");

  try {
    const response = await fetch(`http://127.0.0.1:${address.port}/api/puja-bookings`, {
      method: "POST",
      headers: { "x-test-user": "verified-test-user", "content-type": "application/json" },
      body: JSON.stringify({
        sourceDraftId: randomUUID(),
        idempotencyKey: randomUUID(),
        submissionAcknowledged: true,
      }),
    });
    assert.equal(response.status, 503);
    assert.match((await response.json() as { message: string }).message, /not enabled yet/);
  } finally {
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});

type JsonResponse = {
  booking?: {
    id: string;
    reference: string;
    sourceDraftId: string | null;
    deitySlug: string;
    deityName: string;
    category: string;
    details: Record<string, unknown>;
    quote: { grandTotal: number };
    bookingStatus: string;
    paymentStatus: string;
    pricingVersion: string;
    rulesVersion: string;
  };
  message?: string;
};

test("authenticated puja booking submission, ownership, validation, and idempotency", {
  // This integration test writes synthetic rows. Require an explicit opt-in so
  // running the ordinary test suite cannot mutate a configured database.
  skip: process.env.RUN_PUJA_BOOKING_DB_TESTS !== "1" || !process.env.DATABASE_URL,
}, async t => {
  const app = express();
  app.use(express.json({ limit: "32kb" }));
  app.use("/api/puja-bookings", createPujaBookingRouter(testAuthentication, () => true, async () => true, true));
  app.use("/api/puja-drafts", createPujaDraftRouter(testAuthentication, async () => true));
  const server = app.listen(0);
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const endpoint = `http://127.0.0.1:${address.port}/api/puja-bookings`;
  const draftsEndpoint = `http://127.0.0.1:${address.port}/api/puja-drafts`;
  const owners = new Set<string>();
  const draftIds = new Set<string>();
  const testEventEmail = `booking-isolation-${randomUUID()}@example.invalid`;

  const addOwner = () => {
    const owner = `test-user-${randomUUID()}`;
    owners.add(owner);
    return owner;
  };

  const insertDraft = async (
    owner: string,
    data: unknown,
    quote: unknown = { grandTotal: -999_999, currency: "FORGED" },
  ) => {
    const savedAt = new Date();
    const [row] = await db.insert(pujaBookingDrafts).values({
      userId: owner,
      idempotencyKeyHash: hash(randomUUID()),
      draftData: data as Record<string, unknown>,
      quote: quote as Record<string, unknown>,
      createdAt: savedAt,
      lastActivityAt: savedAt,
      expiresAt: new Date(savedAt.getTime() + 90 * 24 * 60 * 60 * 1000),
    }).returning({ id: pujaBookingDrafts.id });
    draftIds.add(row.id);
    return row.id;
  };

  const request = async (
    owner: string | null,
    method: "POST" | "GET" | "PATCH",
    body?: unknown,
    id?: string,
  ) => {
    const response = await fetch(id ? `${endpoint}/${id}` : endpoint, {
      method,
      headers: {
        ...(owner ? { "x-test-user": owner } : {}),
        ...(body === undefined ? {} : { "content-type": "application/json" }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    return {
      status: response.status,
      body: await response.json() as JsonResponse,
    };
  };

  const submit = (owner: string, sourceDraftId: string, idempotencyKey = randomUUID(), extra: object = {}) =>
    request(owner, "POST", {
      sourceDraftId,
      idempotencyKey,
      submissionAcknowledged: true,
      ...extra,
    });

  try {
    await t.test("rejects unauthenticated submission", async () => {
      const response = await request(null, "POST", {
        sourceDraftId: randomUUID(),
        idempotencyKey: randomUUID(),
        submissionAcknowledged: true,
      });
      assert.equal(response.status, 401);
    });

    await t.test("submits canonical requests for all four deity slugs", async () => {
      const supported = [
        ["kali", "Kali"],
        ["tara", "Maa Tara"],
        ["bhavatarini", "Maa Bhavatarini"],
        ["adya", "Maa Adya"],
      ] as const;
      const references = new Set<string>();
      for (const [deitySlug, deityName] of supported) {
        const owner = addOwner();
        const data = draft({ deitySlug, deityName });
        const sourceDraftId = await insertDraft(owner, data);
        const response = await submit(owner, sourceDraftId);
        assert.equal(response.status, 201, response.body.message);
        const booking = response.body.booking!;
        assert.equal(booking.deitySlug, deitySlug);
        assert.equal(booking.deityName, deityName);
        assert.equal(booking.bookingStatus, "pending_verification");
        assert.equal(booking.paymentStatus, "not_started");
        assert.equal(booking.quote.grandTotal, calculateQuote(data).grandTotal);
        assert.match(booking.reference, /^DS-PUJA-\d{4}-[A-F0-9]{12}$/);
        assert.ok(!references.has(booking.reference), "reference should be unique");
        references.add(booking.reference);
        assert.match(response.body.message ?? "", /availability has not been checked; no payment was taken/i);

        const [unchangedDraft] = await db.select().from(pujaBookingDrafts)
          .where(eq(pujaBookingDrafts.id, sourceDraftId)).limit(1);
        assert.deepEqual(unchangedDraft.draftData, data, "submission must not mutate the source draft");
      }
    });

    await t.test("legacy Adya drafts remain retrievable and submissions normalize to canonical adya", async () => {
      const owner = addOwner();
      const canonicalData = draft({ deitySlug: "adya", deityName: "Maa Adya" });
      const legacyData = { ...canonicalData, deitySlug: "adya-maa" };
      const sourceDraftId = await insertDraft(owner, legacyData, calculateQuote(canonicalData));
      const listResponse = await fetch(draftsEndpoint, {
        headers: { "x-test-user": owner },
      });
      assert.equal(listResponse.status, 200);
      const listBody = await listResponse.json() as {
        drafts?: Array<{ id: string; data?: Record<string, unknown> }>;
      };
      const listedLegacyDraft = listBody.drafts?.find(item => item.id === sourceDraftId);
      assert.equal(listedLegacyDraft?.data?.deitySlug, "adya");

      const savedDraftResponse = await fetch(`${draftsEndpoint}/${sourceDraftId}`, {
        headers: { "x-test-user": owner },
      });
      assert.equal(savedDraftResponse.status, 200);
      const savedDraftBody = await savedDraftResponse.json() as {
        draft?: { data?: Record<string, unknown> };
      };
      assert.equal(savedDraftBody.draft?.data?.deitySlug, "adya");
      assert.equal(savedDraftBody.draft?.data?.deityName, "Maa Adya");
      assert.equal(savedDraftBody.draft?.data?.sankalp, canonicalData.sankalp);
      assert.deepEqual(savedDraftBody.draft?.data?.participants, canonicalData.participants);

      const result = await submit(owner, sourceDraftId);
      assert.equal(result.status, 201);
      assert.equal(result.body.booking?.deitySlug, "adya");
      assert.equal(result.body.booking?.deityName, "Maa Adya");
      assert.equal(result.body.booking?.details.deitySlug, "adya");
    });

    await t.test("new Adya drafts are stored with the canonical slug", async () => {
      const owner = addOwner();
      const data = draft({ deitySlug: "adya", deityName: "Maa Adya" });
      const response = await fetch(draftsEndpoint, {
        method: "POST",
        headers: { "x-test-user": owner, "content-type": "application/json" },
        body: JSON.stringify(data),
      });
      assert.equal(response.status, 201);
      const body = await response.json() as {
        draft?: { id: string; data?: Record<string, unknown> };
      };
      assert.equal(body.draft?.data?.deitySlug, "adya");
      draftIds.add(body.draft!.id);
      const [stored] = await db.select({ draftData: pujaBookingDrafts.draftData })
        .from(pujaBookingDrafts).where(eq(pujaBookingDrafts.id, body.draft!.id)).limit(1);
      assert.equal(stored.draftData.deitySlug, "adya");
    });

    await t.test("recalculates the snapshot from draft details, not a stale draft quote or client quote", async () => {
      const owner = addOwner();
      const data = draft({ basicArpanSelected: true, pranamiAmount: "501" });
      const sourceDraftId = await insertDraft(owner, data, { grandTotal: 1, arpanSubtotal: 0 });
      const response = await submit(owner, sourceDraftId);
      assert.equal(response.status, 201);
      assert.equal(response.body.booking?.quote.grandTotal, calculateQuote(data).grandTotal);
      assert.equal(response.body.booking?.quote.grandTotal, 1869);

      const forged = await submit(owner, await insertDraft(owner, draft()), randomUUID(), {
        quote: { grandTotal: 1 },
        total: 1,
      });
      assert.equal(forged.status, 400, "unknown client totals must not be accepted");
    });

    await t.test("rejects mismatched deity, invalid dates, package capacity, Gotra, and contributions", async () => {
      const markedDate = findDate(true);
      const invalidCases: Array<{ data: unknown; message: RegExp }> = [
        { data: draft({ deitySlug: "tara", deityName: "Kali" }), message: /selected deity is invalid/i },
        { data: draft({ pujaDate: `${indiaDateKey().slice(0, 7)}-32` }), message: /valid calendar date/i },
        { data: draft({ pujaDate: "2099-01-01" }), message: /three calendar months/i },
        { data: draft({ packageId: "family" }), message: /requires 3 or 4 participants/i },
        { data: draft({ participants: [{ name: "Synthetic", relationship: "Self", gotra: "Atri", gotraOverride: null, gotraOverrideOther: "" }] }), message: /effective Gotra must match/i },
        {
          data: draft({
            category: "Special",
            pujaDate: markedDate,
            pranamiAmount: "751",
          }),
          message: /at least Rs\.752/i,
        },
        { data: draft({ danVikshaAmount: "-1" }), message: /non-negative amount/i },
        { data: draft({ danVikshaAmount: "10000000000" }), message: /supported booking amount limit/i },
        { data: draft({ fulfilment: "delivered", deliveryAddress: null }), message: /delivery destination details/i },
      ];
      for (const { data, message } of invalidCases) {
        const owner = addOwner();
        const sourceDraftId = await insertDraft(owner, data);
        const response = await submit(owner, sourceDraftId);
        assert.equal(response.status, 400, response.body.message);
        assert.match(response.body.message ?? "", message);
      }

      const owner = addOwner();
      const invalidShape = await insertDraft(owner, { ...draft(), packageId: "not-a-package" });
      const invalidShapeResponse = await submit(owner, invalidShape);
      assert.equal(invalidShapeResponse.status, 409);
      assert.match(invalidShapeResponse.body.message ?? "", /reviewed and saved again/i);
    });

    await t.test("returns original result on same-key retry and conflicts on key or source reuse", async () => {
      const owner = addOwner();
      const sourceDraftId = await insertDraft(owner, draft());
      const key = randomUUID();
      const first = await submit(owner, sourceDraftId, key);
      const retry = await submit(owner, sourceDraftId, key);
      assert.equal(first.status, 201);
      assert.equal(retry.status, 200);
      assert.equal(retry.body.booking?.id, first.body.booking?.id);
      assert.equal(retry.body.booking?.reference, first.body.booking?.reference);

      const otherSource = await insertDraft(owner, draft());
      const keyConflict = await submit(owner, otherSource, key);
      assert.equal(keyConflict.status, 409);
      assert.match(keyConflict.body.message ?? "", /idempotency key/i);

      const sourceConflict = await submit(owner, sourceDraftId, randomUUID());
      assert.equal(sourceConflict.status, 409);
      assert.match(sourceConflict.body.message ?? "", /already been submitted/i);
    });

    await t.test("concurrent same-key submissions create and return one booking", async () => {
      const owner = addOwner();
      const sourceDraftId = await insertDraft(owner, draft());
      const key = randomUUID();
      const responses = await Promise.all([
        submit(owner, sourceDraftId, key),
        submit(owner, sourceDraftId, key),
      ]);
      assert.deepEqual(responses.map(response => response.status).sort(), [200, 201]);
      assert.equal(responses[0].body.booking?.id, responses[1].body.booking?.id);
      assert.equal(responses[0].body.booking?.reference, responses[1].body.booking?.reference);
      const rows = await db.select({ id: pujaBookings.id }).from(pujaBookings).where(and(
        eq(pujaBookings.userId, owner),
        eq(pujaBookings.sourceDraftId, sourceDraftId),
      ));
      assert.equal(rows.length, 1);
    });

    await t.test("retrieval is owner-only and the booking price snapshot stays immutable", async () => {
      const owner = addOwner();
      const otherOwner = addOwner();
      const data = draft({ basicArpanSelected: true });
      const sourceDraftId = await insertDraft(owner, data);
      const response = await submit(owner, sourceDraftId);
      assert.equal(response.status, 201);
      const booking = response.body.booking!;

      const forbidden = await request(otherOwner, "GET", undefined, booking.id);
      assert.equal(forbidden.status, 404);
      const retrieved = await request(owner, "GET", undefined, booking.id);
      assert.equal(retrieved.status, 200);
      assert.equal(retrieved.body.booking?.quote.grandTotal, calculateQuote(data).grandTotal);

      await db.update(pujaBookingDrafts).set({
        draftData: { ...data, basicArpanSelected: false, sankalp: "Edited after submission" },
        quote: { grandTotal: 1 },
      }).where(eq(pujaBookingDrafts.id, sourceDraftId));
      const afterDraftEdit = await request(owner, "GET", undefined, booking.id);
      assert.equal(afterDraftEdit.body.booking?.quote.grandTotal, calculateQuote(data).grandTotal);
      assert.equal(afterDraftEdit.body.booking?.details.sankalp, data.sankalp);

      const updateAttempt = await request(owner, "PATCH", { quote: { grandTotal: 1 } }, booking.id);
      assert.equal(updateAttempt.status, 405);
    });

    await t.test("does not touch the independent event-registration route or records", async () => {
      const before = await db.select({ id: eventRegistrations.id }).from(eventRegistrations)
        .where(eq(eventRegistrations.email, testEventEmail));
      const response = await fetch(`${endpoint.replace("/api/puja-bookings", "/api/event-registration")}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: testEventEmail }),
      });
      assert.equal(response.status, 404);
      const after = await db.select({ id: eventRegistrations.id }).from(eventRegistrations)
        .where(eq(eventRegistrations.email, testEventEmail));
      assert.deepEqual(after, before);
    });
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
    const ownerList = [...owners];
    const draftList = [...draftIds];
    if (ownerList.length) {
      await db.delete(pujaBookings).where(inArray(pujaBookings.userId, ownerList));
      await db.delete(pujaBookingDrafts).where(inArray(pujaBookingDrafts.userId, ownerList));
    }
    if (draftList.length) {
      await db.delete(pujaBookingDrafts).where(inArray(pujaBookingDrafts.id, draftList));
    }
  }
});
