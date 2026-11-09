import assert from "node:assert/strict";
import { test } from "node:test";
import { calculateQuote, validateBusinessRules, type DraftInput } from "./puja-drafts";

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
    requestDeclarationAccepted: true,
    deitySlug: "kali",
    deityName: "Kali",
    category: "Special",
    packageId: "single",
    pujaDate: findDate(true),
    participants: [{ name: "Devotee", relationship: "Self", gotra: "Bharadwaj" }],
    sankalp: "",
    fulfilment: "temple",
    basicArpanSelected: true,
    pranamiAmount: "752",
    additionalArpanIds: ["red-garland"],
    jeevaSevaSelected: true,
    prasadSevaSelected: false,
    danVikshaAmount: "12.50",
    ...overrides,
  };
}

test("server quote applies provisional 150% fixed prices and leaves entered Dan amount unchanged", () => {
  const quote = calculateQuote(draft());
  assert.equal(quote.package.amount, 1499);
  assert.equal(quote.arpanSubtotal, 1527); // 554 basket + 752 Pranami + 221 garland
  assert.equal(quote.sevaSubtotal, 399.5); // 387 Jeeva Seva + Rs.12.50 entered Dan/Viksha
  assert.equal(quote.grandTotal, 3425.5);
});

test("server quote uses regular catalogue rates for Regular Puja", () => {
  const quote = calculateQuote(draft({
    category: "Regular",
    pujaDate: findDate(false),
    pranamiAmount: "501",
  }));
  assert.equal(quote.package.amount, 999);
  assert.equal(quote.arpanSubtotal, 1017);
  assert.equal(quote.sevaSubtotal, 270.5);
  assert.equal(quote.grandTotal, 2286.5);
});

test("server rejects Regular category on marked Special Day dates", () => {
  const result = validateBusinessRules(draft({ category: "Regular", pujaDate: findDate(true) }));
  assert.match(result ?? "", /requires explicitly selecting Special Day Puja/);
});

test("server rejects invalid Special Day date, out-of-window date, incomplete participants, and low Pranami", () => {
  assert.match(validateBusinessRules(draft({ pujaDate: findDate(false) })) ?? "", /only on a marked Tuesday or Saturday/);
  assert.match(validateBusinessRules(draft({ pujaDate: "2099-01-01" })) ?? "", /three calendar months/);
  assert.match(validateBusinessRules(draft({ packageId: "family" })) ?? "", /exactly 4 participant entries/);
  assert.match(validateBusinessRules(draft({ pranamiAmount: "751" })) ?? "", /at least Rs.752/);
});

test("server rejects repeated offering IDs and negative or malformed Dan/Viksha", () => {
  assert.match(validateBusinessRules(draft({ additionalArpanIds: ["red-garland", "red-garland"] })) ?? "", /only once/);
  assert.match(validateBusinessRules(draft({ danVikshaAmount: "-1" })) ?? "", /non-negative/);
  assert.match(validateBusinessRules(draft({ danVikshaAmount: "1.234" })) ?? "", /non-negative/);
});
