import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createElement } from "react";
import type { Dispatch, SetStateAction } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  ACCESS_TEST_STATES, AvailabilityState, DEITY_SLUGS, OPERATIONAL_ROLES, ROLE_PERMISSIONS,
  SANDBOX_ACTIONS, SYNTHETIC_DELIVERY_FIXTURES, SYNTHETIC_DELIVERY_SOURCE_ORDERS,
  SYNTHETIC_FIXTURES, SYNTHETIC_INVENTORY_FIXTURES,
  SYNTHETIC_SAMAGRI_ORDER_FIXTURES, SyntheticBooking, SyntheticDelivery,
  SyntheticInventoryItem, SyntheticSamagriOrder,
  DELIVERY_STAFF_FIXTURES, DELIVERY_STATUS_TRANSITIONS,
  appendAudit, archiveAuditForReset, adjustInventoryStock, assignSyntheticDelivery,
  canPerform, changeSamagriOrderStatus, changeSyntheticDeliveryStatus, changeSyntheticPayment,
  classifyQueues, confirmBooking, countCapacity, createSyntheticDeliveryFromEligibleOrder, declineBooking,
  capacityKey, createSyntheticFixtures, getAuditHistory, getCapacityAvailability,
  getAvailableSyntheticDeliverySourceIds, getSyntheticDeliveriesForRole, isLowStock,
  proposeAlternativeDates, respondToAlternativeDate, scheduleSyntheticDeliveryRetry, setInventoryLowStockThreshold,
  setDateAvailability, setDateCapacity, setDeityAvailability, setGlobalAvailability,
} from "./puja-admin-operations-model";
import { PujaAdminOperationsSandbox } from "./PujaAdminOperationsSandbox";
import { DeliveryAdminWorkspace } from "./DeliveryAdminWorkspace";
import { SamagriInventoryWorkspace } from "./SamagriInventoryWorkspace";

const paid = (): SyntheticBooking => ({ ...SYNTHETIC_FIXTURES[0], audit: [] });
const unconfigured: AvailabilityState = { globalOpen: true, deityOpen: {}, dateOpen: {}, capacities: {} };
const timestamp = "2026-01-02T03:04:05.000Z";
const noOrdersChange: Dispatch<SetStateAction<SyntheticSamagriOrder[]>> = () => {};
const noInventoryChange: Dispatch<SetStateAction<SyntheticInventoryItem[]>> = () => {};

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
    assert.equal(canPerform("Puja Booking", "view-samagri"), false);
    assert.equal(canPerform("Puja Booking", "view-inventory"), false);
    assert.equal(canPerform("Puja Booking", "manage-delivery"), false);
    assert.equal(canPerform("Puja Booking", "manage-staff-permissions"), false);
    assert.equal(canPerform("Puja Booking", "view-staff-permissions"), false);
    assert.equal(canPerform("Accounts & Payments", "change-payment"), true);
    assert.equal(canPerform("Accounts & Payments", "manage-financial-operations"), true);
    assert.equal(canPerform("Accounts & Payments", "confirm-booking"), false);
    assert.equal(canPerform("Accounts & Payments", "manage-samagri"), false);
    assert.equal(canPerform("Accounts & Payments", "view-samagri"), false);
    assert.equal(canPerform("Accounts & Payments", "view-inventory"), false);
    assert.equal(canPerform("Accounts & Payments", "manage-inventory"), false);
    assert.equal(canPerform("Accounts & Payments", "manage-delivery"), false);
    assert.equal(canPerform("Accounts & Payments", "manage-staff-permissions"), false);
    assert.equal(canPerform("Samagri & Inventory", "manage-samagri"), true);
    assert.equal(canPerform("Samagri & Inventory", "view-inventory"), true);
    assert.equal(canPerform("Samagri & Inventory", "manage-inventory"), true);
    assert.equal(canPerform("Samagri & Inventory", "change-payment"), false);
    assert.equal(canPerform("Samagri & Inventory", "manage-delivery"), false);
    assert.equal(canPerform("Samagri & Inventory", "manage-staff-permissions"), false);
    assert.equal(canPerform("Delivery", "manage-delivery"), true);
    assert.equal(canPerform("Delivery", "assign-delivery"), false);
    assert.equal(canPerform("Delivery", "manage-samagri"), false);
    assert.equal(canPerform("Delivery", "view-samagri"), false);
    assert.equal(canPerform("Delivery", "confirm-booking"), false);
    assert.equal(canPerform("Delivery", "manage-staff-permissions"), false);
    assert.ok(SANDBOX_ACTIONS.every(action => canPerform("Super Administrator", action)));
    assert.equal(canPerform("Super Administrator", "assign-delivery"), true);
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
      "view-samagri", "manage-samagri", "view-inventory", "manage-inventory", "view-audit",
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
    assert.ok(SYNTHETIC_SAMAGRI_ORDER_FIXTURES.every(order => order.id.startsWith("SIM-SAM-")));
    assert.ok(SYNTHETIC_INVENTORY_FIXTURES.every(item => item.id.startsWith("SIM-INV-")));
    assert.doesNotMatch(JSON.stringify([SYNTHETIC_SAMAGRI_ORDER_FIXTURES, SYNTHETIC_INVENTORY_FIXTURES]), /address|email|phone|customerName/i);
    assert.ok(SYNTHETIC_SAMAGRI_ORDER_FIXTURES.every(order => order.audit.length === 0));
    assert.ok(SYNTHETIC_INVENTORY_FIXTURES.every(item => item.audit.length === 0));
    assert.ok(SYNTHETIC_DELIVERY_FIXTURES.every(delivery => delivery.id.startsWith("SIM-DEL-")));
    assert.ok(SYNTHETIC_DELIVERY_SOURCE_ORDERS.every(order => order.id.startsWith("SIM-ORDER-DEL-")));
    assert.ok(SYNTHETIC_DELIVERY_SOURCE_ORDERS.every(order => order.eligibleForDelivery === true));
    assert.ok(SYNTHETIC_DELIVERY_FIXTURES.every(delivery => !("paymentStatus" in delivery)));
    assert.doesNotMatch(JSON.stringify(SYNTHETIC_DELIVERY_FIXTURES), /email|phone|clerkId|profileAddress/i);
    assert.ok(SYNTHETIC_DELIVERY_FIXTURES.every(delivery => delivery.recipientLabel.startsWith("Synthetic recipient")));
    assert.ok(SYNTHETIC_DELIVERY_FIXTURES.every(delivery => delivery.destinationLabel.includes("Mock House")));
    assert.ok(SYNTHETIC_DELIVERY_SOURCE_ORDERS.every(order => !("paymentStatus" in order)));
  });

  it("enforces Samagri order transitions, role limits, reasons and separate payment status", () => {
    const order = SYNTHETIC_SAMAGRI_ORDER_FIXTURES[0];
    let updated = changeSamagriOrderStatus(order, "preparing", "Samagri & Inventory", "Synthetic Samagri lead", timestamp, "Items checked against the synthetic pick list");
    assert.equal(updated.status, "preparing");
    assert.equal(updated.paymentStatus, order.paymentStatus);
    assert.deepEqual(
      {
        actor: updated.audit[0].actor,
        timestamp: updated.audit[0].timestamp,
        action: updated.audit[0].action,
        change: updated.audit[0].change,
        reason: updated.audit[0].reason,
      },
      {
        actor: "Synthetic Samagri lead",
        timestamp,
        action: "samagri.order-status",
        change: "Order status changed from received to preparing",
        reason: "Items checked against the synthetic pick list",
      },
    );
    assert.throws(() => changeSamagriOrderStatus(order, "preparing", "Accounts & Payments", "Finance", timestamp, "Should be denied"));
    assert.equal(changeSamagriOrderStatus(order, "preparing", "Super Administrator", "Synthetic administrator", timestamp, "Administrator rehearsal").status, "preparing");
    assert.throws(() => changeSamagriOrderStatus(order, "preparing", "Samagri & Inventory", "Ops", timestamp, " "));
    assert.throws(() => changeSamagriOrderStatus(order, "completed", "Samagri & Inventory", "Ops", timestamp, "Skip stages"));
    for (const status of ["packing", "ready-for-handover", "handed-over", "completed"] as const) {
      updated = changeSamagriOrderStatus(updated, status, "Samagri & Inventory", "Synthetic Samagri lead", timestamp, `Advance to ${status}`);
    }
    assert.equal(updated.status, "completed");
    assert.equal(updated.paymentStatus, order.paymentStatus);
    let dispatchFlow = changeSamagriOrderStatus(order, "preparing", "Super Administrator", "Synthetic administrator", timestamp, "Begin dispatch rehearsal");
    dispatchFlow = changeSamagriOrderStatus(dispatchFlow, "packing", "Super Administrator", "Synthetic administrator", timestamp, "Pack synthetic order");
    dispatchFlow = changeSamagriOrderStatus(dispatchFlow, "ready-for-handover", "Super Administrator", "Synthetic administrator", timestamp, "Prepare dispatch");
    dispatchFlow = changeSamagriOrderStatus(dispatchFlow, "dispatched", "Super Administrator", "Synthetic administrator", timestamp, "Simulate dispatch status");
    assert.equal(changeSamagriOrderStatus(dispatchFlow, "completed", "Super Administrator", "Synthetic administrator", timestamp, "Complete dispatch rehearsal").status, "completed");
    assert.equal(changeSamagriOrderStatus(order, "cancelled", "Samagri & Inventory", "Synthetic Samagri lead", timestamp, "Cancel synthetic order").status, "cancelled");
    const pendingOrder = SYNTHETIC_SAMAGRI_ORDER_FIXTURES.find(entry => entry.paymentStatus === "pending")!;
    assert.throws(() => changeSamagriOrderStatus(pendingOrder, "preparing", "Samagri & Inventory", "Ops", timestamp, "Payment still pending"));
    assert.equal(changeSamagriOrderStatus(pendingOrder, "cancelled", "Samagri & Inventory", "Ops", timestamp, "Cancel unpaid order").paymentStatus, "pending");
  });

  it("audits inventory stock and threshold changes and recalculates low-stock state", () => {
    const item = SYNTHETIC_INVENTORY_FIXTURES.find(entry => entry.id === "SIM-INV-02")!;
    assert.equal(isLowStock(item), true);
    const added = adjustInventoryStock(item, "add", 4, "Samagri & Inventory", "Synthetic stockkeeper", timestamp, "Sample shipment received");
    assert.equal(adjustInventoryStock(item, "add", 1, "Super Administrator", "Synthetic administrator", timestamp, "Administrator stock rehearsal").stockOnHand, item.stockOnHand + 1);
    assert.equal(added.stockOnHand, 11);
    assert.equal(isLowStock(added), false);
    const removed = adjustInventoryStock(added, "remove", 2, "Samagri & Inventory", "Synthetic stockkeeper", timestamp, "Broken sample units");
    assert.equal(removed.stockOnHand, 9);
    assert.equal(removed.audit[0].actor, "Synthetic stockkeeper");
    assert.equal(removed.audit[0].timestamp, timestamp);
    assert.equal(removed.audit.at(-1)?.reason, "Broken sample units");
    assert.throws(() => adjustInventoryStock(item, "remove", 8, "Super Administrator", "Admin", timestamp, "Too many"));
    assert.throws(() => adjustInventoryStock(item, "add", 1.5, "Super Administrator", "Admin", timestamp, "Fraction"));
    assert.throws(() => adjustInventoryStock(item, "add", 1, "Puja Booking", "Ops", timestamp, "Wrong scope"));
    assert.throws(() => adjustInventoryStock(item, "add", 1, "Accounts & Payments", "Finance", timestamp, "No Samagri access"));
    assert.throws(() => adjustInventoryStock(item, "add", 1, "Delivery", "Delivery", timestamp, "No Samagri access"));
    assert.throws(() => adjustInventoryStock(item, "add", 0, "Super Administrator", "Admin", timestamp, "Zero adjustment"));
    assert.throws(() => adjustInventoryStock(item, "add", 1, "Samagri & Inventory", "Ops", timestamp, " "));
    const thresholdChanged = setInventoryLowStockThreshold(added, 11, "Super Administrator", "Admin rehearsal", timestamp, "Adjust low-stock alert");
    assert.equal(isLowStock(thresholdChanged), true);
    assert.equal(thresholdChanged.audit.at(-1)?.action, "inventory.threshold-change");
    assert.equal(thresholdChanged.audit.at(-1)?.reason, "Adjust low-stock alert");
    assert.throws(() => setInventoryLowStockThreshold(item, 1.25, "Samagri & Inventory", "Ops", timestamp, "Invalid threshold"));
    assert.throws(() => setInventoryLowStockThreshold(item, -1, "Samagri & Inventory", "Ops", timestamp, "Negative threshold"));
    assert.throws(() => setInventoryLowStockThreshold(item, 5, "Samagri & Inventory", "Ops", timestamp, " "));
    assert.throws(() => setInventoryLowStockThreshold(item, 5, "Accounts & Payments", "Finance", timestamp, "Wrong scope"));
  });

  it("renders synthetic Samagri queue and detail only for Super Administrator and Samagri roles", () => {
    const render = (role: "Super Administrator" | "Samagri & Inventory" | "Puja Booking" | "Accounts & Payments" | "Delivery") =>
      renderToStaticMarkup(createElement(SamagriInventoryWorkspace, {
        role,
        actor: "Synthetic operator",
        reason: "",
        orders: SYNTHETIC_SAMAGRI_ORDER_FIXTURES,
        setOrders: noOrdersChange,
        inventory: SYNTHETIC_INVENTORY_FIXTURES,
        setInventory: noInventoryChange,
        selectedOrderId: "SIM-SAM-101",
        setSelectedOrderId: () => {},
        onReasonConsumed: () => {},
        onAudit: () => {},
        onAnnounce: () => {},
      }));
    for (const role of ["Super Administrator", "Samagri & Inventory"] as const) {
      const html = render(role);
      assert.match(html, /Synthetic order queue/);
      assert.match(html, /SIM-SAM-101/);
      assert.match(html, /Payment status · separate/);
      assert.match(html, /Inventory catalogue/);
      assert.match(html, /separate Delivery sandbox/);
      assert.doesNotMatch(html, /Set synthetic payment outcome/);
    }
    for (const role of ["Puja Booking", "Accounts & Payments", "Delivery"] as const) {
      assert.equal(render(role), "");
    }
  });

  it("scopes Delivery queue and updates to assigned synthetic staff", () => {
    const staffA = DELIVERY_STAFF_FIXTURES[0].id;
    const staffB = DELIVERY_STAFF_FIXTURES[1].id;
    const visibleA = getSyntheticDeliveriesForRole(SYNTHETIC_DELIVERY_FIXTURES, "Delivery", staffA);
    const visibleB = getSyntheticDeliveriesForRole(SYNTHETIC_DELIVERY_FIXTURES, "Delivery", staffB);
    assert.equal(getSyntheticDeliveriesForRole(SYNTHETIC_DELIVERY_FIXTURES, "Super Administrator", staffA).length, SYNTHETIC_DELIVERY_FIXTURES.length);
    assert.ok(visibleA.length > 0 && visibleB.length > 0);
    assert.ok(visibleA.every((delivery) => delivery.assignedStaffId === staffA));
    assert.ok(visibleB.every((delivery) => delivery.assignedStaffId === staffB));
    assert.ok(!visibleA.some((delivery) => visibleB.some((other) => other.id === delivery.id)));
    assert.deepEqual(getSyntheticDeliveriesForRole(SYNTHETIC_DELIVERY_FIXTURES, "Accounts & Payments", staffA), []);

    const delivery = visibleA.find((item) => item.status === "assigned")!;
    assert.throws(() => changeSyntheticDeliveryStatus(
      delivery, "ready-for-dispatch", "Delivery", staffB, "Wrong staff", timestamp, "Not assigned to me",
    ));
    const updated = assignSyntheticDelivery(
      delivery, staffB, "Super Administrator", "Synthetic administrator", timestamp, "Reassign test delivery",
    );
    assert.equal(updated.assignedStaffId, staffB);
    assert.equal(updated.audit.at(-1)?.actor, "Synthetic administrator");
    assert.equal(updated.audit.at(-1)?.reason, "Reassign test delivery");
    assert.ok(!getSyntheticDeliveriesForRole([updated], "Delivery", staffA).length);
    assert.equal(getSyntheticDeliveriesForRole([updated], "Delivery", staffB)[0].id, updated.id);
    assert.throws(() => assignSyntheticDelivery(
      delivery, staffB, "Delivery", "Synthetic delivery staff", timestamp, "Staff cannot assign",
    ));
  });

  it("creates deliveries only from explicit synthetic eligible-order references", () => {
    const sourceId = "SIM-ORDER-DEL-720";
    assert.ok(getAvailableSyntheticDeliverySourceIds(SYNTHETIC_DELIVERY_FIXTURES).includes(sourceId));
    const created = createSyntheticDeliveryFromEligibleOrder(
      sourceId, SYNTHETIC_DELIVERY_FIXTURES, DELIVERY_STAFF_FIXTURES[0].id,
      "Super Administrator", "Synthetic administrator", timestamp, "Create synthetic rehearsal delivery",
    );
    assert.equal(created.id, "SIM-DEL-720");
    assert.equal(created.status, "assigned");
    assert.equal(created.sourceSyntheticOrderId, sourceId);
    assert.match(created.recipientLabel, /^Synthetic recipient/);
    assert.match(created.destinationLabel, /Mock House/);
    assert.equal(created.audit.at(-1)?.reason, "Create synthetic rehearsal delivery");
    assert.throws(() => createSyntheticDeliveryFromEligibleOrder(
      "LIVE-ORDER-1", [], DELIVERY_STAFF_FIXTURES[0].id,
      "Super Administrator", "Synthetic administrator", timestamp, "Reject non-synthetic source",
    ));
    assert.throws(() => createSyntheticDeliveryFromEligibleOrder(
      sourceId, SYNTHETIC_DELIVERY_FIXTURES, DELIVERY_STAFF_FIXTURES[0].id,
      "Delivery", "Synthetic delivery staff", timestamp, "Delivery staff cannot create",
    ));
    assert.throws(() => createSyntheticDeliveryFromEligibleOrder(
      sourceId, [...SYNTHETIC_DELIVERY_FIXTURES, created], DELIVERY_STAFF_FIXTURES[0].id,
      "Super Administrator", "Synthetic administrator", timestamp, "Reject duplicate",
    ));
  });

  it("records delivery states, dispatch/delivery times, failed reasons, and explicit retries", () => {
    const samagriBefore = JSON.stringify(SYNTHETIC_SAMAGRI_ORDER_FIXTURES);
    const original = SYNTHETIC_DELIVERY_FIXTURES.find((item) => item.status === "assigned")!;
    const staffId = original.assignedStaffId;
    let delivery = changeSyntheticDeliveryStatus(
      original, "ready-for-dispatch", "Delivery", staffId, "Synthetic staff", timestamp, "Packed for rehearsal",
    );
    delivery = changeSyntheticDeliveryStatus(
      delivery, "dispatched", "Delivery", staffId, "Synthetic staff", timestamp, "Mock dispatch",
    );
    assert.equal(delivery.dispatchTimestamps.at(-1)?.timestamp, timestamp);
    delivery = changeSyntheticDeliveryStatus(
      delivery, "out-for-delivery", "Delivery", staffId, "Synthetic staff", timestamp, "Begin test route",
    );
    assert.throws(() => changeSyntheticDeliveryStatus(
      delivery, "failed-delivery", "Delivery", staffId, "Synthetic staff", timestamp, "No attempt note", "",
    ));
    assert.throws(() => changeSyntheticDeliveryStatus(
      delivery, "failed-delivery", "Delivery", staffId, "Synthetic staff", timestamp, " ", "Synthetic failure note",
    ));
    const failed = changeSyntheticDeliveryStatus(
      delivery, "failed-delivery", "Delivery", staffId, "Synthetic staff", timestamp,
      "Mock address unavailable", "Synthetic doorstep attempt not completed",
    );
    assert.equal(failed.status, "failed-delivery");
    assert.deepEqual(
      {
        actor: failed.audit.at(-1)?.actor,
        timestamp: failed.audit.at(-1)?.timestamp,
        action: failed.audit.at(-1)?.action,
        change: failed.audit.at(-1)?.change,
        reason: failed.audit.at(-1)?.reason,
      },
      {
        actor: "Synthetic staff",
        timestamp,
        action: "delivery.status.failed-delivery",
        change: "Delivery status changed from out-for-delivery to failed-delivery",
        reason: "Mock address unavailable",
      },
    );
    assert.deepEqual(
      { outcome: failed.attempts.at(-1)?.outcome, note: failed.attempts.at(-1)?.note, reason: failed.attempts.at(-1)?.reason },
      { outcome: "failed", note: "Synthetic doorstep attempt not completed", reason: "Mock address unavailable" },
    );
    const retryDate = "2026-01-03T10:00:00.000Z";
    const retry = scheduleSyntheticDeliveryRetry(
      failed, retryDate, "Delivery", staffId, "Synthetic staff", timestamp,
      "Recipient requested another attempt", "Synthetic retry requested",
    );
    assert.equal(retry.status, "retry-scheduled");
    assert.equal(retry.retryScheduledFor, retryDate);
    assert.equal(retry.sourceSyntheticOrderId, original.sourceSyntheticOrderId);
    assert.equal(retry.destinationLabel, original.destinationLabel);
    assert.equal(retry.recipientLabel, original.recipientLabel);
    assert.equal(retry.assignedStaffId, original.assignedStaffId);
    assert.equal(retry.attempts.length, 1);
    assert.equal(retry.retryScheduleHistory.length, 1);
    assert.equal(retry.audit.at(-1)?.reason, "Recipient requested another attempt");
    const rescheduled = scheduleSyntheticDeliveryRetry(
      retry, "2026-01-04T10:00:00.000Z", "Delivery", staffId, "Synthetic staff", timestamp,
      "Reschedule after recipient request", "Second synthetic retry date",
    );
    assert.equal(rescheduled.retryScheduleHistory.length, 2);
    assert.equal(rescheduled.sourceSyntheticOrderId, original.sourceSyntheticOrderId);
    assert.equal(rescheduled.destinationLabel, original.destinationLabel);
    assert.equal(rescheduled.assignedStaffId, original.assignedStaffId);
    assert.throws(() => scheduleSyntheticDeliveryRetry(
      rescheduled, "2026-01-04T10:00:00.000Z", "Delivery", staffId, "Synthetic staff", timestamp,
      "Same date", "No actual change",
    ));
    assert.throws(() => changeSyntheticDeliveryStatus(
      rescheduled, "ready-for-dispatch", "Delivery", staffId, "Synthetic staff", timestamp, "Too early",
    ));
    let ready = changeSyntheticDeliveryStatus(
      rescheduled, "ready-for-dispatch", "Delivery", staffId, "Synthetic staff", "2026-01-04T10:00:00.000Z", "Retry window reached",
    );
    ready = changeSyntheticDeliveryStatus(
      ready, "dispatched", "Delivery", staffId, "Synthetic staff", "2026-01-03T10:05:00.000Z", "Second mock dispatch",
    );
    ready = changeSyntheticDeliveryStatus(
      ready, "out-for-delivery", "Delivery", staffId, "Synthetic staff", "2026-01-03T10:06:00.000Z", "Second attempt starts",
    );
    const delivered = changeSyntheticDeliveryStatus(
      ready, "delivered", "Delivery", staffId, "Synthetic staff", "2026-01-03T11:00:00.000Z",
      "Mock recipient accepted", "Synthetic handoff confirmed",
    );
    assert.equal(delivered.status, "delivered");
    assert.equal(delivered.deliveredAt, "2026-01-03T11:00:00.000Z");
    assert.equal(delivered.dispatchTimestamps.length, 2);
    assert.equal(delivered.attempts.at(-1)?.outcome, "delivered");
    assert.throws(() => changeSyntheticDeliveryStatus(
      delivered, "cancelled", "Super Administrator", staffId, "Admin", timestamp, "Terminal status",
    ));
    const returned = changeSyntheticDeliveryStatus(
      failed, "returned", "Super Administrator", "", "Synthetic administrator", timestamp, "Return mock shipment",
    );
    assert.equal(returned.returnedAt, timestamp);
    const cancelled = changeSyntheticDeliveryStatus(
      original, "cancelled", "Delivery", staffId, "Synthetic staff", timestamp, "Cancel synthetic delivery",
    );
    assert.equal(cancelled.cancelledAt, timestamp);
    assert.ok(DELIVERY_STATUS_TRANSITIONS["failed-delivery"].includes("returned"));
    assert.equal(JSON.stringify(SYNTHETIC_SAMAGRI_ORDER_FIXTURES), samagriBefore);
  });

  it("renders only assigned mock deliveries and does not expose payment details", () => {
    const render = (
      role: "Super Administrator" | "Delivery" | "Puja Booking" | "Accounts & Payments" | "Samagri & Inventory",
      staffId = DELIVERY_STAFF_FIXTURES[0].id,
      selectedId?: string,
    ) => {
      const visible = getSyntheticDeliveriesForRole(SYNTHETIC_DELIVERY_FIXTURES, role, staffId);
      return renderToStaticMarkup(createElement(DeliveryAdminWorkspace, {
        role,
        actor: "Synthetic operator",
        reason: "",
        deliveries: visible,
        availableSourceOrderIds: role === "Super Administrator" ? getAvailableSyntheticDeliverySourceIds(SYNTHETIC_DELIVERY_FIXTURES) : [],
        activeStaffId: staffId,
        setActiveStaffId: () => {},
        selectedDeliveryId: selectedId ?? visible[0]?.id ?? "",
        setSelectedDeliveryId: () => {},
        onChangeDelivery: () => {},
        onCreateDelivery: () => {},
        onReasonConsumed: () => {},
        onAudit: () => {},
        onAnnounce: () => {},
      }));
    };
    const staffA = render("Delivery");
    assert.match(staffA, /Synthetic recipient/);
    assert.match(staffA, /Mock House/);
    assert.match(staffA, /Simulate assigned staff identity/);
    assert.doesNotMatch(staffA, /SIM-DEL-204|SIM-DEL-412|Payment status|paymentStatus|Successful/);
    assert.doesNotMatch(staffA, /Create synthetic delivery/);
    const outForDelivery = render("Delivery", DELIVERY_STAFF_FIXTURES[0].id, "SIM-DEL-309");
    assert.match(outForDelivery, /Delivery attempt note/);
    assert.match(outForDelivery, /failed attempt requires both this note and a reason/);
    const failedForDelivery = render("Delivery", DELIVERY_STAFF_FIXTURES[1].id, "SIM-DEL-412");
    assert.match(failedForDelivery, /Retry or reschedule/);
    assert.match(failedForDelivery, /Synthetic delivery could not be completed/);
    const administrator = render("Super Administrator");
    assert.match(administrator, /Create synthetic delivery/);
    assert.match(administrator, /Reassign delivery/);
    assert.match(administrator, /Simulated audit history/);
    for (const role of ["Puja Booking", "Accounts & Payments", "Samagri & Inventory"] as const) {
      assert.equal(render(role), "");
    }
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
    const samagriSource = fs.readFileSync(new URL("./SamagriInventoryWorkspace.tsx", import.meta.url), "utf8");
    assert.doesNotMatch(samagriSource, /\b(fetch\s*\(|localStorage|sessionStorage|initiatePayment|paymentApi|registerEvent|bookingApi)\b/i);
    assert.match(samagriSource, /Payment status was not changed/);
    assert.match(samagriSource, /no payment, delivery, or dispatch integration/);
    assert.doesNotMatch(samagriSource, /deleteAudit|removeAudit|clearAudit|onEditAudit/i);
    const deliverySource = fs.readFileSync(new URL("./DeliveryAdminWorkspace.tsx", import.meta.url), "utf8");
    assert.doesNotMatch(deliverySource, /\b(fetch\s*\(|localStorage|sessionStorage|initiatePayment|paymentApi|registerEvent|bookingApi)\b/i);
    assert.doesNotMatch(deliverySource, /paymentStatus|paymentAmount|customerEmail|customerPhone|profileAddress|bookingAddressSnapshot/i);
    assert.doesNotMatch(deliverySource, /deleteAudit|removeAudit|clearAudit|onEditAudit/i);
    assert.match(deliverySource, /getSyntheticDeliveriesForRole/);
    assert.match(deliverySource, /Only deliveries assigned to this synthetic staff identity are shown/);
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
