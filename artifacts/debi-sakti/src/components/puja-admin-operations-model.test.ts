import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  AvailabilityState, DEITY_SLUGS, ROLE_PERMISSIONS, SYNTHETIC_FIXTURES, SyntheticBooking,
  canPerform, changeSyntheticPayment, classifyQueues, confirmBooking, countCapacity, declineBooking,
  capacityKey, createSyntheticFixtures, getAuditHistory, getCapacityAvailability,
  proposeAlternativeDates, respondToAlternativeDate,
  setDateAvailability, setDateCapacity, setDeityAvailability, setGlobalAvailability,
} from "./puja-admin-operations-model";
import { PujaAdminOperationsSandbox } from "./PujaAdminOperationsSandbox";

const paid = (): SyntheticBooking => ({ ...SYNTHETIC_FIXTURES[0], audit: [] });
const unconfigured: AvailabilityState = { globalOpen: true, deityOpen: {}, dateOpen: {}, capacities: {} };
const timestamp = "2026-01-02T03:04:05.000Z";

describe("puja operations sandbox model", () => {
  it("denies guest and unauthorized roles; reflects the owner-review permission matrix", () => {
    for (const role of ["Guest", "Unauthorized role"] as const) {
      assert.equal(canPerform(role, "view-bookings"), false);
      assert.equal(canPerform(role, "view-payments"), false);
      assert.equal(canPerform(role, "confirm-booking"), false);
      assert.equal(canPerform(role, "change-payment"), false);
    }
    assert.equal(canPerform("Puja Booking", "confirm-booking"), true);
    assert.equal(canPerform("Puja Booking", "change-payment"), false);
    assert.equal(canPerform("Accounts & Payments", "change-payment"), true);
    assert.equal(canPerform("Accounts & Payments", "confirm-booking"), false);
    assert.equal(canPerform("Super Administrator", "manage-availability"), true);
    assert.deepEqual(ROLE_PERMISSIONS.Guest, []);
  });

  it("uses in-memory synthetic-only fixtures with canonical deity slugs and no personal records", () => {
    assert.deepEqual(DEITY_SLUGS, ["kali", "tara", "bhavatarini", "adya"]);
    assert.ok(SYNTHETIC_FIXTURES.every(record => record.id.startsWith("SIM-")));
    assert.doesNotMatch(JSON.stringify(SYNTHETIC_FIXTURES), /address|email|phone|customerName/i);
    assert.ok(SYNTHETIC_FIXTURES.every(record => record.audit.length === 0));
  });

  it("records synthetic actor and exact supplied timestamp in audit history", () => {
    const updated = confirmBooking(paid(), "Puja Booking", "Rehearsal operator", timestamp);
    assert.deepEqual(
      { actor: updated.audit[0].actor, role: updated.audit[0].role, timestamp: updated.audit[0].timestamp },
      { actor: "Rehearsal operator", role: "Puja Booking", timestamp },
    );
    assert.ok(getAuditHistory([updated])[0].detail.includes(updated.id));
  });

  it("records a decline separately from its successful payment and blocks Puja Booking role from payment edits", () => {
    const declined = declineBooking(paid(), "Puja Booking", "Rehearsal operator", timestamp);
    assert.equal(declined.bookingStatus, "declined");
    assert.equal(declined.paymentStatus, "successful");
    assert.throws(() => changeSyntheticPayment(paid(), "refunded", "Puja Booking", "Ops", timestamp));
  });

  it("separates readiness from payment state; only successful awaiting requests reach confirmation", () => {
    const queues = classifyQueues(SYNTHETIC_FIXTURES);
    assert.deepEqual(queues.confirmation.map(item => item.id), ["SIM-KALI-104"]);
    assert.deepEqual(queues.notReady.map(item => item.id), ["SIM-TARA-208", "SIM-BHAV-311", "SIM-ADYA-407"]);
    for (const item of queues.notReady) {
      assert.throws(() => confirmBooking(item, "Super Administrator", "Ops", timestamp));
    }
    const pending = { ...paid(), paymentStatus: "pending" as const };
    const verification = { ...paid(), paymentStatus: "verification-pending" as const };
    assert.throws(() => confirmBooking(pending, "Puja Booking", "Ops", timestamp));
    assert.throws(() => confirmBooking(verification, "Puja Booking", "Ops", timestamp));
  });

  it("moves a synthetic request into the admin queue only after a reconciled successful outcome", () => {
    const pending = SYNTHETIC_FIXTURES.find(item => item.id === "SIM-TARA-208")!;
    assert.equal(classifyQueues([pending]).confirmation.length, 0);
    const reconciled = changeSyntheticPayment(
      pending, "successful", "Accounts & Payments", "Accounts rehearsal", timestamp,
    );
    assert.equal(reconciled.paymentStatus, "successful");
    assert.equal(reconciled.bookingStatus, "awaiting-confirmation");
    assert.deepEqual(classifyQueues([reconciled]).confirmation, [reconciled]);
    assert.notEqual(reconciled.bookingStatus, "confirmed");
  });

  it("counts paid bookings, active holds, expiries and exclusions independently", () => {
    const testDate = "2026-06-18";
    const records: SyntheticBooking[] = [
      { ...paid(), date: testDate, bookingStatus: "confirmed" },
      { ...paid(), id: "SIM-KALI-HOLD", date: testDate, paymentStatus: "pending", holdExpiresAt: "2026-02-01T00:00:00Z" },
      { ...paid(), id: "SIM-KALI-GRACE", date: testDate, paymentStatus: "verification-pending", verificationGraceUntil: "2026-02-01T00:00:00Z" },
      { ...paid(), id: "SIM-KALI-OLD", date: testDate, paymentStatus: "pending", holdExpiresAt: "2025-01-01T00:00:00Z" },
      { ...paid(), id: "SIM-KALI-REFUND", date: testDate, paymentStatus: "refunded" },
      { ...paid(), id: "SIM-KALI-CANCEL", date: testDate, bookingStatus: "cancelled" },
    ];
    assert.deepEqual(countCapacity(records, "kali", "2026-06-18", timestamp), { booked: 1, activePaymentHolds: 2 });
    const configured = setDateCapacity(unconfigured, "kali", "2026-06-18", 5, "Super Administrator");
    assert.equal(getCapacityAvailability(configured, records, "kali", "2026-06-18", timestamp).remaining, 2);
    assert.equal(getCapacityAvailability(configured, records, "tara", "2026-06-18", timestamp).configured, false);
  });

  it("supports global, deity, date and integer capacity overrides; unset remains unconfigured", () => {
    let state = setGlobalAvailability(unconfigured, false, "Super Administrator");
    assert.equal(getCapacityAvailability(state, [], "kali", "2026-06-18").isOpen, false);
    state = setGlobalAvailability(state, true, "Super Administrator");
    state = setDeityAvailability(state, "tara", false, "Super Administrator");
    assert.equal(getCapacityAvailability(state, [], "tara", "2026-06-18").isOpen, false);
    state = setDateAvailability(state, "2026-06-18", false, "Super Administrator");
    assert.equal(getCapacityAvailability(state, [], "kali", "2026-06-18").isOpen, false);
    assert.deepEqual(getCapacityAvailability(unconfigured, [], "kali", "2026-06-18"), {
      booked: 0, activePaymentHolds: 0, remaining: null, capacity: null, isOpen: true, configured: false,
    });
    assert.throws(() => setDateCapacity(state, "kali", "2026-06-18", 1.5, "Super Administrator"));
    assert.throws(() => setDateCapacity(state, "kali", "2026-02-31", 3, "Super Administrator"));
    assert.throws(() => setDateCapacity(state, "kali", "2026-06-18", Number.MAX_SAFE_INTEGER + 1, "Super Administrator"));
    assert.throws(() => setDateAvailability(state, "not-a-date", false, "Super Administrator"));
    assert.equal(setDateCapacity(state, "kali", "2026-06-18", 0, "Super Administrator").capacities[capacityKey("kali", "2026-06-18")], 0);
    assert.throws(() => setGlobalAvailability(state, false, "Puja Booking"));
    assert.throws(() => setDateCapacity(state, "tara", "2026-06-18", 4, "Accounts & Payments"));
  });

  it("keeps original date until explicit acceptance and cancels only on decline-all", () => {
    const nextDay = (offset: number) => {
      const date = new Date(`${paid().date}T00:00:00.000Z`);
      date.setUTCDate(date.getUTCDate() + offset);
      return date.toISOString().slice(0, 10);
    };
    const alternatives = [1, 2, 3, 4].map(nextDay);
    const offered = proposeAlternativeDates(paid(), alternatives, "Puja Booking", "Ops", timestamp);
    assert.equal(offered.date, paid().date);
    assert.equal(offered.alternativeDates.length, 4);
    const accepted = respondToAlternativeDate(offered, alternatives[2], timestamp);
    assert.equal(accepted.date, alternatives[2]);
    assert.equal(accepted.bookingStatus, "awaiting-confirmation");
    const cancelled = respondToAlternativeDate(offered, "decline-all", timestamp);
    assert.equal(cancelled.bookingStatus, "cancelled");
    assert.equal(cancelled.paymentStatus, "successful");
    assert.throws(() => respondToAlternativeDate({ ...offered, paymentStatus: "verification-pending" }, alternatives[0], timestamp));
    const unpaid = { ...paid(), paymentStatus: "pending" as const };
    assert.throws(() => proposeAlternativeDates(unpaid, alternatives, "Puja Booking", "Ops", timestamp));
    assert.throws(() => proposeAlternativeDates(paid(), ["2026-02-31"], "Puja Booking", "Ops", timestamp));
  });

  it("changes synthetic payment without changing booking state", () => {
    const booking = { ...paid(), bookingStatus: "confirmed" as const };
    const updated = changeSyntheticPayment(booking, "refunded", "Accounts & Payments", "Accounts rehearsal", timestamp);
    assert.equal(updated.paymentStatus, "refunded");
    assert.equal(updated.bookingStatus, "confirmed");
    assert.throws(() => changeSyntheticPayment(booking, "failed", "Puja Booking", "Ops", timestamp));
  });

  it("contains no persistence, API, payment-provider, booking submission, address or event-registration calls", async () => {
    const fs = await import("node:fs");
    const source = fs.readFileSync(new URL("./PujaAdminOperationsSandbox.tsx", import.meta.url), "utf8");
    assert.doesNotMatch(source, /\b(fetch\s*\(|localStorage|sessionStorage|submitBooking|initiatePayment|registerEvent|paymentApi|bookingApi)\b/i);
    assert.doesNotMatch(source, /\b(address|eventRegistration)\s*[:.(]/i);
  });

  it("defaults to guest denial without rendering synthetic booking identifiers", () => {
    const html = renderToStaticMarkup(createElement(PujaAdminOperationsSandbox));
    assert.ok(html.includes("NO SANDBOX ACCESS FOR THIS ROLE"));
    assert.ok(!html.includes("SIM-KALI-104"));
    assert.ok(!html.includes("SIM-TARA-208"));
  });

  it("registers this sandbox route only in development", async () => {
    const fs = await import("node:fs");
    const source = fs.readFileSync(new URL("../App.tsx", import.meta.url), "utf8");
    assert.match(source, /import\.meta\.env\.DEV && path === '\/_dev\/puja-admin-operations-preview'/);
    assert.match(source, /import\.meta\.env\.DEV\?\[[\s\S]*?\/_dev\/puja-admin-operations-preview/);
  });

  it("seeds future synthetic dates and expiring holds rather than stale sample dates", () => {
    const now = new Date("2026-11-11T12:00:00.000Z");
    const fixtures = createSyntheticFixtures(now);
    assert.ok(fixtures.every(item => item.date > "2026-11-11"));
    assert.equal(fixtures.find(item => item.paymentStatus === "pending")?.holdExpiresAt, "2026-11-11T12:15:00.000Z");
    assert.equal(fixtures.find(item => item.paymentStatus === "verification-pending")?.verificationGraceUntil, "2026-11-11T12:30:00.000Z");
  });
});
