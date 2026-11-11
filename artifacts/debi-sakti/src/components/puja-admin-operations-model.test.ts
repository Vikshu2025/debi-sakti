import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  ACCESS_TEST_STATES, AvailabilityState, DEITY_SLUGS, OPERATIONAL_ROLES, ROLE_PERMISSIONS,
  SANDBOX_ACTIONS, SYNTHETIC_FIXTURES, SyntheticBooking,
  appendAudit, archiveAuditForReset,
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
    assert.equal(canPerform("Puja Booking", "manage-samagri"), false);
    assert.equal(canPerform("Puja Booking", "manage-delivery"), false);
    assert.equal(canPerform("Puja Booking", "manage-staff-permissions"), false);
    assert.equal(canPerform("Puja Booking", "view-staff-permissions"), false);
    assert.equal(canPerform("Accounts & Payments", "change-payment"), true);
    assert.equal(canPerform("Accounts & Payments", "manage-financial-operations"), true);
    assert.equal(canPerform("Accounts & Payments", "confirm-booking"), false);
    assert.equal(canPerform("Accounts & Payments", "manage-samagri"), false);
    assert.equal(canPerform("Accounts & Payments", "manage-delivery"), false);
    assert.equal(canPerform("Accounts & Payments", "manage-staff-permissions"), false);
    assert.equal(canPerform("Samagri & Inventory", "manage-samagri"), true);
    assert.equal(canPerform("Samagri & Inventory", "change-payment"), false);
    assert.equal(canPerform("Samagri & Inventory", "manage-delivery"), false);
    assert.equal(canPerform("Samagri & Inventory", "manage-staff-permissions"), false);
    assert.equal(canPerform("Delivery", "manage-delivery"), true);
    assert.equal(canPerform("Delivery", "manage-samagri"), false);
    assert.equal(canPerform("Delivery", "confirm-booking"), false);
    assert.equal(canPerform("Delivery", "manage-staff-permissions"), false);
    assert.ok(SANDBOX_ACTIONS.every(action => canPerform("Super Administrator", action)));
    assert.equal(canPerform("Super Administrator", "view-staff-permissions"), true);
    assert.equal(canPerform("Super Administrator", "manage-staff-permissions"), true);
    assert.deepEqual(OPERATIONAL_ROLES, [
      "Puja Booking", "Accounts & Payments", "Samagri & Inventory", "Delivery", "Super Administrator",
    ]);
    assert.deepEqual(ACCESS_TEST_STATES, ["Guest", "Unauthorized role"]);
    assert.equal(SANDBOX_ACTIONS.some(action => action.includes("audit") && action !== "view-audit"), false);
    assert.deepEqual(ROLE_PERMISSIONS["Puja Booking"], [
      "view-bookings", "propose-alternatives", "confirm-booking", "decline-booking", "view-audit",
    ]);
    assert.deepEqual(ROLE_PERMISSIONS["Accounts & Payments"], [
      "view-payments", "manage-financial-operations", "change-payment", "view-audit",
    ]);
    assert.deepEqual(ROLE_PERMISSIONS["Samagri & Inventory"], [
      "view-samagri", "manage-samagri", "view-audit",
    ]);
    assert.deepEqual(ROLE_PERMISSIONS.Delivery, [
      "view-delivery", "manage-delivery", "view-audit",
    ]);
    assert.deepEqual(ROLE_PERMISSIONS.Guest, []);
  });

  it("uses in-memory synthetic-only fixtures with canonical deity slugs and no personal records", () => {
    assert.deepEqual(DEITY_SLUGS, ["kali", "tara", "bhavatarini", "adya"]);
    assert.ok(SYNTHETIC_FIXTURES.every(record => record.id.startsWith("SIM-")));
    assert.doesNotMatch(JSON.stringify(SYNTHETIC_FIXTURES), /address|email|phone|customerName/i);
    assert.ok(SYNTHETIC_FIXTURES.every(record => record.audit.length === 0));
  });

  it("records synthetic actor and exact supplied timestamp in audit history", () => {
    const updated = confirmBooking(paid(), "Puja Booking", "Rehearsal operator", timestamp, "Date and payment reviewed");
    assert.deepEqual(
      {
        actor: updated.audit[0].actor,
        role: updated.audit[0].role,
        timestamp: updated.audit[0].timestamp,
        action: updated.audit[0].action,
        change: updated.audit[0].change,
        reason: updated.audit[0].reason,
      },
      {
        actor: "Rehearsal operator",
        role: "Puja Booking",
        timestamp,
        action: "booking.confirm",
        change: "Status changed to confirmed",
        reason: "Date and payment reviewed",
      },
    );
    assert.ok(getAuditHistory([updated])[0].detail.includes(updated.id));
    assert.throws(() => confirmBooking(paid(), "Puja Booking", "Rehearsal operator", timestamp, "  "));
  });

  it("keeps audit entries append-only across a sandbox reset", () => {
    const prior = confirmBooking(paid(), "Puja Booking", "Booking operator", timestamp, "Prior action");
    const priorLog = prior.audit[0];
    const priorSandboxLog = appendAudit([], "Super Administrator", "Admin rehearsal", timestamp, "availability.global", "Closed globally", "Maintenance window")[0];
    const archived = archiveAuditForReset(
      [priorSandboxLog],
      [prior],
      "Super Administrator",
      "Admin rehearsal",
      "2026-01-02T03:05:00.000Z",
      "Reset only local fixtures",
    );
    assert.equal(archived.length, 3);
    assert.equal(archived[0].id, priorSandboxLog.id);
    assert.ok(archived.some(entry => entry.action === priorLog.action && entry.change === priorLog.change));
    const resetEntry = archived.at(-1)!;
    assert.equal(resetEntry.action, "sandbox.reset");
    assert.equal(resetEntry.reason, "Reset only local fixtures");
    assert.ok(resetEntry.actor && resetEntry.timestamp && resetEntry.change);
  });

  it("records a decline separately from its successful payment and blocks Puja Booking role from payment edits", () => {
    const declined = declineBooking(paid(), "Puja Booking", "Rehearsal operator", timestamp, "Synthetic decline reason");
    assert.equal(declined.bookingStatus, "declined");
    assert.equal(declined.paymentStatus, "successful");
    assert.throws(() => changeSyntheticPayment(paid(), "refunded", "Puja Booking", "Ops", timestamp, "not allowed"));
  });

  it("separates readiness from payment state; only successful awaiting requests reach confirmation", () => {
    const queues = classifyQueues(SYNTHETIC_FIXTURES);
    assert.deepEqual(queues.confirmation.map(item => item.id), ["SIM-KALI-104"]);
    assert.deepEqual(queues.notReady.map(item => item.id), ["SIM-TARA-208", "SIM-BHAV-311", "SIM-ADYA-407"]);
    for (const item of queues.notReady) {
      assert.throws(() => confirmBooking(item, "Super Administrator", "Ops", timestamp, "Attempted before successful payment"));
    }
    const pending = { ...paid(), paymentStatus: "pending" as const };
    const verification = { ...paid(), paymentStatus: "verification-pending" as const };
    assert.throws(() => confirmBooking(pending, "Puja Booking", "Ops", timestamp, "Still pending"));
    assert.throws(() => confirmBooking(verification, "Puja Booking", "Ops", timestamp, "Uncertain outcome"));
  });

  it("moves a synthetic request into the admin queue only after a reconciled successful outcome", () => {
    const pending = SYNTHETIC_FIXTURES.find(item => item.id === "SIM-TARA-208")!;
    assert.equal(classifyQueues([pending]).confirmation.length, 0);
    const reconciled = changeSyntheticPayment(
      pending, "successful", "Accounts & Payments", "Accounts rehearsal", timestamp, "Synthetic reconciliation test",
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
    const configured = setDateCapacity(unconfigured, "kali", "2026-06-18", 5, "Super Administrator", "Synthetic capacity setup");
    assert.equal(getCapacityAvailability(configured, records, "kali", "2026-06-18", timestamp).remaining, 2);
    assert.equal(getCapacityAvailability(configured, records, "tara", "2026-06-18", timestamp).configured, false);
  });

  it("supports global, deity, date and integer capacity overrides; unset remains unconfigured", () => {
    let state = setGlobalAvailability(unconfigured, false, "Super Administrator", "Test global closure");
    assert.equal(getCapacityAvailability(state, [], "kali", "2026-06-18").isOpen, false);
    state = setGlobalAvailability(state, true, "Super Administrator", "Test global reopening");
    state = setDeityAvailability(state, "tara", false, "Super Administrator", "Test deity closure");
    assert.equal(getCapacityAvailability(state, [], "tara", "2026-06-18").isOpen, false);
    state = setDateAvailability(state, "2026-06-18", false, "Super Administrator", "Test date closure");
    assert.equal(getCapacityAvailability(state, [], "kali", "2026-06-18").isOpen, false);
    assert.deepEqual(getCapacityAvailability(unconfigured, [], "kali", "2026-06-18"), {
      booked: 0, activePaymentHolds: 0, remaining: null, capacity: null, isOpen: true, configured: false,
    });
    assert.throws(() => setDateCapacity(state, "kali", "2026-06-18", 1.5, "Super Administrator", "Invalid fraction"));
    assert.throws(() => setDateCapacity(state, "kali", "2026-02-31", 3, "Super Administrator", "Invalid date"));
    assert.throws(() => setDateCapacity(state, "kali", "2026-06-18", Number.MAX_SAFE_INTEGER + 1, "Super Administrator", "Unreasonable value"));
    assert.throws(() => setDateAvailability(state, "not-a-date", false, "Super Administrator", "Invalid date"));
    assert.equal(setDateCapacity(state, "kali", "2026-06-18", 0, "Super Administrator", "Test zero capacity").capacities[capacityKey("kali", "2026-06-18")], 0);
    assert.throws(() => setGlobalAvailability(state, false, "Puja Booking", "Not permitted"));
    assert.throws(() => setDateCapacity(state, "tara", "2026-06-18", 4, "Accounts & Payments", "Not permitted"));
    assert.throws(() => setGlobalAvailability(state, false, "Super Administrator", " "));
    assert.throws(() => setDateCapacity(state, "kali", "2026-06-18", 3, "Super Administrator", " "));
  });

  it("keeps original date until explicit acceptance and cancels only on decline-all", () => {
    const nextDay = (offset: number) => {
      const date = new Date(`${paid().date}T00:00:00.000Z`);
      date.setUTCDate(date.getUTCDate() + offset);
      return date.toISOString().slice(0, 10);
    };
    const alternatives = [1, 2, 3, 4].map(nextDay);
    const offered = proposeAlternativeDates(paid(), alternatives, "Puja Booking", "Ops", timestamp, "Requested date unavailable");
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
    assert.throws(() => proposeAlternativeDates(unpaid, alternatives, "Puja Booking", "Ops", timestamp, "Not paid"));
    assert.throws(() => proposeAlternativeDates(paid(), ["2026-02-31"], "Puja Booking", "Ops", timestamp, "Invalid date"));
    assert.throws(() => proposeAlternativeDates(paid(), alternatives, "Puja Booking", "Ops", timestamp, " "));
  });

  it("changes synthetic payment without changing booking state", () => {
    const booking = { ...paid(), bookingStatus: "confirmed" as const };
    const updated = changeSyntheticPayment(booking, "refunded", "Accounts & Payments", "Accounts rehearsal", timestamp, "Synthetic refund status test");
    assert.equal(updated.paymentStatus, "refunded");
    assert.equal(updated.bookingStatus, "confirmed");
    assert.throws(() => changeSyntheticPayment(booking, "failed", "Puja Booking", "Ops", timestamp, "Not permitted"));
    assert.throws(() => changeSyntheticPayment(booking, "failed", "Accounts & Payments", "Ops", timestamp, " "));
  });

  it("contains no persistence, API, payment-provider, booking submission, address or event-registration calls", async () => {
    const fs = await import("node:fs");
    const source = fs.readFileSync(new URL("./PujaAdminOperationsSandbox.tsx", import.meta.url), "utf8");
    assert.doesNotMatch(source, /\b(fetch\s*\(|localStorage|sessionStorage|submitBooking|initiatePayment|registerEvent|paymentApi|bookingApi)\b/i);
    assert.doesNotMatch(source, /\b(address|eventRegistration)\s*[:.(]/i);
    assert.doesNotMatch(source, /setSandboxAudit\(\s*\[\s*\]/);
    assert.match(source, /Proposed role model · development sandbox only/);
    assert.match(source, /Super Administrator has every listed scope and can act personally/);
    assert.match(source, /Sensitive staff actions require an audit reason/);
    assert.match(source, /recordAdminAction\(actionName, change, reason\)/);
    assert.match(source, /Reason: \{entry.reason\}/);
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
