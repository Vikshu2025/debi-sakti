import assert from "node:assert/strict";
import express, { type RequestHandler } from "express";
import { test } from "node:test";
import {
  calculateEffectiveDraftExpiry,
  calculateQuote,
  omitLegacyDeliveryAddress,
  preserveLegacyDeliveryAddress,
  pujaDraftInputSchema,
  pujaStoredDraftSchema,
  validateBusinessRules,
  type DraftInput,
} from "./puja-drafts";
import { createPujaDraftRouter } from "./puja-drafts";

function localDateKey(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(date);
  const get = (name: string) => parts.find(part => part.type === name)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function findDate(marked: boolean) {
  const today = localDateKey(new Date());
  for (let offset = 0; offset <= 90; offset += 1) {
    const candidate = new Date(`${today}T12:00:00.000Z`);
    candidate.setUTCDate(candidate.getUTCDate() + offset);
    const special = [2, 6].includes(candidate.getUTCDay());
    if (special === marked) return candidate.toISOString().slice(0, 10);
  }
  throw new Error("Could not find a test date in the next 90 days.");
}

function draft(overrides: Partial<DraftInput> = {}): DraftInput {
  return {
    idempotencyKey: "e60b02fb-7d5c-4e81-a753-c93b1848e69a",
    privacyNoticeAccepted: true,
    privacyNoticeVersion: "saved-puja-drafts-2026-11-delivery-v1",
    requestDeclarationAccepted: true,
    deitySlug: "kali",
    deityName: "Kali",
    category: "Special",
    packageId: "single",
    pujaDate: findDate(true),
    commonGotra: "Bharadwaja",
    commonGotraOther: "",
    participants: [{
      name: "Devotee",
      relationship: "Self",
      gotra: "Bharadwaja",
      gotraOverride: null,
      gotraOverrideOther: "",
    }],
    sankalp: "",
    fulfilment: "temple",
    basicArpanQuantity: 1,
    pranamiAmount: "752",
    additionalArpanQuantities: { "red-garland": 1 },
    jeevaSevaSelected: true,
    prasadSevaSelected: false,
    danVikshaAmount: "12.50",
    ...overrides,
  };
}

test("server quote applies provisional 150% fixed prices and leaves entered Dan amount unchanged", () => {
  const quote = calculateQuote(draft());
  assert.equal(quote.package.amount, 1499);
  assert.equal(quote.arpanSubtotal, 973); // one complimentary basket + 752 Pranami + 221 garland
  assert.equal(quote.arpanItems[0].amount, 0);
  assert.equal(quote.arpanItems[0].quantity, 1);
  assert.equal(quote.arpanItems[0].complimentaryQuantity, 1);
  assert.equal(quote.sevaSubtotal, 399.5); // 387 Jeeva Seva + Rs.12.50 entered Dan/Viksha
  assert.equal(quote.grandTotal, 2871.5);
});

test("server accepts saved drafts only when both acceptance fields are explicitly true", () => {
  for (const [privacyNoticeAccepted, requestDeclarationAccepted] of [
    [false, false],
    [true, false],
    [false, true],
    [true, true],
  ] as const) {
    const result = pujaDraftInputSchema.safeParse({
      ...draft(),
      privacyNoticeAccepted,
      requestDeclarationAccepted,
    });
    assert.equal(result.success, privacyNoticeAccepted && requestDeclarationAccepted);
  }
});

test("server quote uses regular catalogue rates for Regular Puja", () => {
  const quote = calculateQuote(draft({
    category: "Regular",
    pujaDate: findDate(false),
    pranamiAmount: "501",
  }));
  assert.equal(quote.package.amount, 999);
  assert.equal(quote.arpanSubtotal, 648);
  assert.equal(quote.sevaSubtotal, 270.5);
  assert.equal(quote.grandTotal, 1917.5);
});

test("server rejects Regular category on marked Special Day dates", () => {
  const result = validateBusinessRules(draft({ category: "Regular", pujaDate: findDate(true) }));
  assert.match(result ?? "", /requires explicitly selecting Special Day Puja/);
});

test("server rejects invalid Special Day date, out-of-window date, incomplete participants, and low Pranami", () => {
  assert.match(validateBusinessRules(draft({ pujaDate: findDate(false) })) ?? "", /only on a marked Tuesday or Saturday/);
  assert.match(validateBusinessRules(draft({ pujaDate: "2099-01-01" })) ?? "", /three calendar months/);
  assert.match(validateBusinessRules(draft({ packageId: "family" })) ?? "", /3 or 4 participants/);
  assert.match(validateBusinessRules(draft({ pranamiAmount: "751" })) ?? "", /at least Rs.752/);
});

test("effective draft expiry is the earlier of 90 days idle and the end of the selected puja date", () => {
  const activity = new Date("2026-01-01T12:00:00.000Z");
  assert.equal(
    calculateEffectiveDraftExpiry(activity, "2026-02-15").toISOString(),
    "2026-02-15T18:30:00.000Z",
    "a 15 February puja expires at midnight IST at the start of 16 February",
  );
  assert.equal(
    calculateEffectiveDraftExpiry(activity, "2026-08-01").toISOString(),
    "2026-04-01T12:00:00.000Z",
    "the 90-day inactivity limit wins when the puja date is later",
  );
  assert.equal(
    calculateEffectiveDraftExpiry(activity, "2026-08-01", new Date("2026-03-01T00:00:00.000Z")).toISOString(),
    "2026-03-01T00:00:00.000Z",
    "serialization never extends an already earlier stored expiry",
  );
});

test("server accepts only the displayed package participant counts and quotes the selected count", () => {
  const participantRows = (count: number) => Array.from({ length: count }, (_, index) => ({
    name: `Devotee ${index + 1}`,
    relationship: index === 0 ? "Self" : "Family",
    gotra: "Bharadwaja",
    gotraOverride: null,
    gotraOverrideOther: "",
  }));
  const acceptedCases = [
    { packageId: "single", count: 1 },
    { packageId: "two-persons", count: 2 },
    { packageId: "family", count: 3 },
    { packageId: "family", count: 4 },
    { packageId: "large-family", count: 5 },
    { packageId: "large-family", count: 6 },
  ] as const;

  for (const { packageId, count } of acceptedCases) {
    const input = draft({ packageId, participants: participantRows(count) });
    assert.equal(validateBusinessRules(input), null, `${packageId} should accept ${count} participants`);
    assert.equal(
      calculateQuote(input).package.peopleCount,
      `${count} ${count === 1 ? "Person" : "Persons"}`,
      "the saved quote should keep the actual participant count",
    );
  }

  const rejectedCases = [
    { packageId: "family", count: 2 },
    { packageId: "family", count: 5 },
    { packageId: "large-family", count: 4 },
    { packageId: "large-family", count: 7 },
  ] as const;
  for (const { packageId, count } of rejectedCases) {
    const result = validateBusinessRules(draft({ packageId, participants: participantRows(count) }));
    assert.match(result ?? "", packageId === "family" ? /3 or 4 participants/ : /5 or 6 participants/);
  }
});

test("Single relationship normalizes to Not Applicable; other packages still require relationships", () => {
  const singleWithoutRelationship = draft({
    participants: [{
      name: "Devotee",
      relationship: "",
      gotra: "Bharadwaja",
      gotraOverride: null,
      gotraOverrideOther: "",
    }],
  });
  const singleParsed = pujaDraftInputSchema.safeParse(singleWithoutRelationship);
  assert.equal(singleParsed.success, true);
  if (!singleParsed.success) return;
  assert.equal(singleParsed.data.participants[0].relationship, "Not Applicable");
  assert.equal(validateBusinessRules(singleParsed.data), null);

  for (const packageId of ["two-persons", "family", "large-family"] as const) {
    const participantCount = packageId === "two-persons" ? 2 : packageId === "family" ? 3 : 5;
    const participants = Array.from({ length: participantCount }, (_, index) => ({
      name: `Devotee ${index + 1}`,
      relationship: index === 0 ? "" : "Family",
      gotra: "Bharadwaja",
      gotraOverride: null,
      gotraOverrideOther: "",
    }));
    const parsed = pujaDraftInputSchema.safeParse(draft({ packageId, participants }));
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(parsed.data.participants[0].relationship, "");
      assert.match(validateBusinessRules(parsed.data) ?? "", /Complete each participant’s name and relationship/);
    }
  }
  const familyWithNotApplicable = draft({
    packageId: "family",
    participants: [
      { name: "One", relationship: "Not Applicable", gotra: "Bharadwaja", gotraOverride: null, gotraOverrideOther: "" },
      { name: "Two", relationship: "Spouse", gotra: "Bharadwaja", gotraOverride: null, gotraOverrideOther: "" },
      { name: "Three", relationship: "Child", gotra: "Bharadwaja", gotraOverride: null, gotraOverrideOther: "" },
    ],
  });
  assert.match(validateBusinessRules(familyWithNotApplicable) ?? "", /Complete each participant’s name and relationship/);
});

test("server validates the common Gotra, Don't Know, and independent participant overrides", () => {
  const inherited = draft({
    commonGotra: "Bharadwaja",
    commonGotraOther: "",
    packageId: "family",
    participants: [
      { name: "One", relationship: "Self", gotra: "Bharadwaja", gotraOverride: null, gotraOverrideOther: "" },
      { name: "Two", relationship: "Spouse", gotra: "Atri", gotraOverride: "Atri", gotraOverrideOther: "" },
      { name: "Three", relationship: "Child", gotra: "Nandi", gotraOverride: "Other", gotraOverrideOther: "Nandi" },
    ],
  });
  assert.equal(validateBusinessRules(inherited), null);
  assert.deepEqual(inherited.participants.map(person => person.gotra), ["Bharadwaja", "Atri", "Nandi"]);

  assert.equal(validateBusinessRules(draft({
    commonGotra: "Don't Know",
    commonGotraOther: "",
    participants: [{ name: "Devotee", relationship: "Self", gotra: "Don't Know", gotraOverride: null, gotraOverrideOther: "" }],
  })), null, "Don't Know is a complete and valid selection");

  assert.equal(validateBusinessRules(draft({
    commonGotra: "Other",
    commonGotraOther: "Family lineage",
    participants: [{ name: "Devotee", relationship: "Self", gotra: "Family lineage", gotraOverride: null, gotraOverrideOther: "" }],
  })), null);

  assert.match(validateBusinessRules(draft({
    commonGotra: "Other",
    commonGotraOther: " ",
    participants: [{ name: "Devotee", relationship: "Self", gotra: "", gotraOverride: null, gotraOverrideOther: "" }],
  })) ?? "", /Enter the common Gotra/);
  assert.match(validateBusinessRules(draft({
    participants: [{ name: "Devotee", relationship: "Self", gotra: "Bharadwaja", gotraOverride: "Other", gotraOverrideOther: "" }],
  })) ?? "", /individual override is Other/);
  assert.match(validateBusinessRules(draft({
    participants: [{ name: "Devotee", relationship: "Self", gotra: "Bharadwaja", gotraOverride: "Atri", gotraOverrideOther: "" }],
  })) ?? "", /effective Gotra must match/);
});

test("server rejects repeated legacy offering IDs and negative or malformed Dan/Viksha", () => {
  const legacy = {
    ...draft(),
    basicArpanQuantity: undefined,
    additionalArpanQuantities: undefined,
    basicArpanSelected: false,
    additionalArpanIds: ["red-garland", "red-garland"],
  };
  assert.equal(pujaDraftInputSchema.safeParse(legacy).success, false);
  assert.match(validateBusinessRules(draft({ danVikshaAmount: "-1" })) ?? "", /non-negative/);
  assert.match(validateBusinessRules(draft({ danVikshaAmount: "1.234" })) ?? "", /non-negative/);
});

test("one complimentary Basic Basket and paid extras calculate for all packages and quantities", () => {
  const cases = [
    { packageId: "single", count: 1, packagePrice: 999 },
    { packageId: "two-persons", count: 2, packagePrice: 1499 },
    { packageId: "family", count: 3, packagePrice: 1899 },
    { packageId: "large-family", count: 5, packagePrice: 2399 },
  ] as const;
  for (const item of cases) {
    for (const quantity of [1, 2, 3]) {
      const participants = Array.from({ length: item.count }, (_, index) => ({
        name: `Devotee ${index + 1}`,
        relationship: index === 0 ? "Self" : "Family",
        gotra: "Bharadwaja",
        gotraOverride: null,
        gotraOverrideOther: "",
      }));
      const quote = calculateQuote(draft({
        category: "Regular",
        pujaDate: findDate(false),
        packageId: item.packageId,
        participants,
        basicArpanQuantity: quantity,
        pranamiAmount: "",
        additionalArpanQuantities: {},
        jeevaSevaSelected: false,
        danVikshaAmount: "",
      }));
      assert.equal(quote.arpanItems[0].quantity, quantity);
      assert.equal(quote.arpanItems[0].complimentaryQuantity, 1);
      assert.equal(quote.arpanItems[0].amount, (quantity - 1) * 369);
      assert.equal(quote.arpanSubtotal, (quantity - 1) * 369);
      assert.equal(quote.grandTotal, item.packagePrice + (quantity - 1) * 369);
    }
  }
});

test("server multiplies other Arpan quantities and applies the provisional Special rate", () => {
  const regular = calculateQuote(draft({
    category: "Regular",
    pujaDate: findDate(false),
    basicArpanQuantity: 1,
    pranamiAmount: "",
    additionalArpanQuantities: { "red-garland": 3, coconut: 2 },
    jeevaSevaSelected: false,
    danVikshaAmount: "",
  }));
  assert.deepEqual(regular.arpanItems.map(item => [item.id, item.quantity, item.amount]), [
    ["basic-arpan", 1, 0],
    ["red-garland", 3, 441],
    ["coconut", 2, 294],
  ]);
  assert.equal(regular.arpanSubtotal, 735);

  const special = calculateQuote(draft({
    category: "Special",
    basicArpanQuantity: 3,
    pranamiAmount: "",
    additionalArpanQuantities: {},
    jeevaSevaSelected: false,
    danVikshaAmount: "",
  }));
  assert.equal(special.arpanItems[0].unitPrice, 554);
  assert.equal(special.arpanSubtotal, 1108);
});

test("quantity input rejects zero basket count, fractional, negative, excessive and unknown item quantities", () => {
  const invalidInputs = [
    draft({ basicArpanQuantity: 0 }),
    draft({ basicArpanQuantity: 1.5 }),
    draft({ basicArpanQuantity: 21 }),
    draft({ additionalArpanQuantities: { coconut: -1 } }),
    draft({ additionalArpanQuantities: { coconut: 1.5 } }),
    draft({ additionalArpanQuantities: { coconut: 21 } }),
    draft({ additionalArpanQuantities: { mystery: 1 } as never }),
  ];
  for (const input of invalidInputs) {
    assert.equal(pujaDraftInputSchema.safeParse(input).success, false);
  }
  assert.match(
    validateBusinessRules(draft({ basicArpanQuantity: 0 })) ?? "",
    /quantity must be a whole number/,
    "business validation rejects a malformed quantity too",
  );
  assert.match(
    validateBusinessRules({ ...draft(), basicArpanQuantity: 0 }) ?? "",
    /quantity must be a whole number/,
    "business validation also rejects tampered in-memory data",
  );
});

test("quantity data round-trips through saved drafts and legacy checkbox data normalizes safely", () => {
  const current = draft({
    basicArpanQuantity: 3,
    additionalArpanQuantities: { coconut: 2, "red-garland": 1 },
  });
  const saved = pujaStoredDraftSchema.safeParse(current);
  assert.equal(saved.success, true);
  if (saved.success) {
    assert.equal(saved.data.basicArpanQuantity, 3);
    assert.deepEqual(saved.data.additionalArpanQuantities, { coconut: 2, "red-garland": 1 });
  }

  const legacyBase = {
    ...draft(),
    basicArpanQuantity: undefined,
    additionalArpanQuantities: undefined,
  };
  const legacySelected = pujaStoredDraftSchema.safeParse({
    ...legacyBase,
    basicArpanSelected: true,
    additionalArpanIds: ["coconut"],
  });
  const legacyUnselected = pujaStoredDraftSchema.safeParse({
    ...legacyBase,
    basicArpanSelected: false,
    additionalArpanIds: [],
  });
  assert.equal(legacySelected.success, true);
  assert.equal(legacyUnselected.success, true);
  if (legacySelected.success && legacyUnselected.success) {
    assert.equal(legacySelected.data.basicArpanQuantity, 1);
    assert.equal(legacyUnselected.data.basicArpanQuantity, 1);
    const selectedQuote = calculateQuote(legacySelected.data);
    const unselectedQuote = calculateQuote(legacyUnselected.data);
    assert.equal(selectedQuote.arpanItems[0].amount, 0);
    assert.equal(unselectedQuote.arpanItems[0].amount, 0);
    assert.equal(selectedQuote.arpanSubtotal - unselectedQuote.arpanSubtotal, 221,
      "the legacy selected Coconut remains one paid Special Day item; the basket is not recharged");
    assert.deepEqual(legacySelected.data.additionalArpanQuantities, { coconut: 1 });
  }
});

test("guest server quote endpoint uses canonical quantities before the authenticated draft routes", async t => {
  let authenticatedRequests = 0;
  const requireTestAuth: RequestHandler = (_req, res) => {
    authenticatedRequests += 1;
    res.status(401).json({ message: "Sign in required." });
  };
  const app = express();
  app.use(express.json());
  app.use("/api/puja-drafts", createPujaDraftRouter(requireTestAuth));
  const server = app.listen(0);
  await new Promise<void>(resolve => server.once("listening", resolve));
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const origin = `http://127.0.0.1:${address.port}`;
  t.after(() => new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve())));

  const pricingResponse = await fetch(`${origin}/api/puja-drafts/arpan-pricing`);
  assert.equal(pricingResponse.status, 200);
  const pricing = await pricingResponse.json() as { basicArpanExtraUnitPrice: number; maxItemQuantity: number; currency: string };
  assert.equal(pricing.basicArpanExtraUnitPrice, 369);
  assert.equal(pricing.maxItemQuantity, 20);
  assert.equal(pricing.currency, "INR");

  const data = draft({
    category: "Regular",
    pujaDate: findDate(false),
    packageId: "family",
    participants: [
      { name: "One", relationship: "Self", gotra: "Bharadwaja", gotraOverride: null, gotraOverrideOther: "" },
      { name: "Two", relationship: "Spouse", gotra: "Bharadwaja", gotraOverride: null, gotraOverrideOther: "" },
      { name: "Three", relationship: "Child", gotra: "Bharadwaja", gotraOverride: null, gotraOverrideOther: "" },
    ],
    basicArpanQuantity: 3,
    pranamiAmount: "",
    additionalArpanQuantities: { coconut: 2 },
    jeevaSevaSelected: false,
    prasadSevaSelected: false,
    danVikshaAmount: "",
  });
  const {
    idempotencyKey: _key,
    privacyNoticeAccepted: _privacy,
    privacyNoticeVersion: _version,
    requestDeclarationAccepted: _declaration,
    ...quoteInput
  } = data;
  const response = await fetch(`${origin}/api/puja-drafts/quote`, {
    method: "POST",
    headers: { "Content-Type": "application/json", origin },
    body: JSON.stringify(quoteInput),
  });
  assert.equal(response.status, 200);
  const body = await response.json() as { quote: ReturnType<typeof calculateQuote> };
  assert.equal(body.quote.arpanItems[0].amount, 738);
  assert.equal(body.quote.arpanItems[0].quantity, 3);
  assert.equal(body.quote.arpanSubtotal, 1032);
  assert.equal(authenticatedRequests, 0, "anonymous preview quote does not invoke draft authentication");
});

test("Delivered to you drafts validate without collecting an address", () => {
  const deliveredDraft = draft({ fulfilment: "delivered" });
  assert.equal(validateBusinessRules(deliveredDraft), null);
  assert.equal(pujaDraftInputSchema.safeParse(deliveredDraft).success, true);
});

test("new draft input rejects delivery address fields", () => {
  const parsed = pujaDraftInputSchema.safeParse({
    ...draft({ fulfilment: "delivered" }),
    deliveryAddress: {
      recipientName: "Synthetic Recipient",
      mobile: "9000000000",
      houseNumber: "Test 1",
      streetAddress: "Test Street",
      locality: "Test Area",
      landmark: "",
      city: "Test City",
      state: "Test State",
      pinCode: "700001",
      instructions: "",
    },
  });
  assert.equal(parsed.success, false);
});

test("legacy saved draft parsing omits address while preserving other fields", () => {
  const legacyAddress = {
    recipientName: "Synthetic Recipient",
    mobile: "9000000000",
    houseNumber: "Test 1",
  };
  const parsed = pujaStoredDraftSchema.safeParse({
    ...draft({ fulfilment: "delivered" }),
    deliveryAddress: legacyAddress,
  });
  assert.equal(parsed.success, true);
  if (parsed.success) {
    assert.equal("deliveryAddress" in parsed.data, false);
    assert.equal(parsed.data.fulfilment, "delivered");
    assert.equal(parsed.data.pujaDate, draft({ fulfilment: "delivered" }).pujaDate);
  }
});

test("legacy addresses are redacted from responses and preserved during draft updates", () => {
  const existingData = {
    ...draft({ fulfilment: "delivered" }),
    deliveryAddress: { recipientName: "Synthetic Recipient", streetAddress: "Legacy Test Street" },
  };
  const safeResponse = omitLegacyDeliveryAddress(existingData);
  assert.equal("deliveryAddress" in safeResponse, false);
  assert.equal("deliveryAddress" in existingData, true);

  const nextData = draft({ fulfilment: "delivered", sankalp: "Updated synthetic intention" });
  const updatedStoredData = preserveLegacyDeliveryAddress(nextData, existingData);
  assert.deepEqual(updatedStoredData.deliveryAddress, existingData.deliveryAddress);
  assert.equal(updatedStoredData.sankalp, "Updated synthetic intention");
  assert.equal("deliveryAddress" in preserveLegacyDeliveryAddress(nextData, nextData), false);
});

test("shared draft validation accepts each launch deity with its matching display name", () => {
  const cases = [
    ["kali", "Kali"],
    ["tara", "Maa Tara"],
    ["bhavatarini", "Maa Bhavatarini"],
    ["adya", "Maa Adya"],
  ] as const;
  for (const [deitySlug, deityName] of cases) {
    assert.equal(validateBusinessRules(draft({ deitySlug, deityName })), null);
  }
  assert.match(validateBusinessRules(draft({ deitySlug: "tara", deityName: "Kali" })) ?? "", /selected deity is invalid/);
});

test("legacy Adya draft input normalizes to the canonical slug before validation", () => {
  const canonicalDraft = draft({ deitySlug: "adya", deityName: "Maa Adya" });
  const parsed = pujaDraftInputSchema.safeParse({ ...canonicalDraft, deitySlug: "adya-maa" });
  assert.equal(parsed.success, true);
  if (!parsed.success) return;
  assert.equal(parsed.data.deitySlug, "adya");
  assert.equal(parsed.data.deityName, "Maa Adya");
  assert.equal(validateBusinessRules(parsed.data), null);
});
