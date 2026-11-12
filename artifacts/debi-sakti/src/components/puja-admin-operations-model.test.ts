import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createElement } from "react";
import type { Dispatch, SetStateAction } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  ACCESS_TEST_STATES, AvailabilityState, DEITY_SLUGS, OPERATIONAL_ROLES, ROLE_PERMISSIONS,
  SANDBOX_ACTIONS, SYNTHETIC_COURIER_SHIPMENT_FIXTURES,
  SYNTHETIC_FIXTURES, SYNTHETIC_INVENTORY_FIXTURES, SYNTHETIC_PAYMENT_SOURCE_FIXTURES,
  SYNTHETIC_SAMAGRI_ORDER_FIXTURES, SyntheticBooking, SyntheticCourierShipment,
  SyntheticSamagriPaymentJournalEvent,
  SyntheticInventoryItem, SyntheticSamagriOrder,
  COURIER_OPERATORS, COURIER_SHIPMENT_TRANSITIONS,
  appendAudit, archiveAuditForReset, adjustInventoryStock, assignSyntheticCourierShipment,
  canPerform, changeSamagriOrderStatus, changeSyntheticCourierShipmentStatus, changeSyntheticPayment,
  classifyQueues, confirmBooking, countCapacity, createSyntheticCourierShipmentFromSamagriOrder, declineBooking,
  capacityKey, createSyntheticFixtures, filterSyntheticPaymentJournal, filterSyntheticSamagriPaymentJournal, getAuditHistory, getCapacityAvailability,
  getAvailableSyntheticSamagriOrderIds, getSyntheticCourierShipmentsForRole, isEligibleSamagriCourierOrder, isLowStock,
  proposeAlternativeDates, recordSyntheticCourierTrackingUpdate, respondToAlternativeDate, scheduleSyntheticCourierShipmentRetry, setInventoryLowStockThreshold,
  setDateAvailability, setDateCapacity, setDeityAvailability, setGlobalAvailability,
  recordSyntheticPaymentJournalEvent, recordSyntheticSamagriPaymentJournalEvent, updateSyntheticCourierShipmentDetails,
} from "./puja-admin-operations-model";
import { PujaAdminOperationsSandbox } from "./PujaAdminOperationsSandbox";
import { DeliveryAdminWorkspace } from "./DeliveryAdminWorkspace";
import { SamagriInventoryWorkspace } from "./SamagriInventoryWorkspace";
import { SyntheticPaymentReconciliationJournal } from "./SyntheticPaymentReconciliationJournal";
import { SyntheticSamagriPaymentReconciliationJournal } from "./SyntheticSamagriPaymentReconciliationJournal";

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
    assert.ok(SYNTHETIC_COURIER_SHIPMENT_FIXTURES.every(shipment => shipment.id.startsWith("SIM-SHIP-SAM-")));
    assert.ok(SYNTHETIC_COURIER_SHIPMENT_FIXTURES.every(shipment => shipment.sourceSamagriOrderId.startsWith("SIM-SAM-")));
    assert.ok(SYNTHETIC_COURIER_SHIPMENT_FIXTURES.every(shipment => !("paymentStatus" in shipment)));
    assert.doesNotMatch(JSON.stringify(SYNTHETIC_COURIER_SHIPMENT_FIXTURES), /email|phone|clerkId|profileAddress/i);
    assert.ok(SYNTHETIC_COURIER_SHIPMENT_FIXTURES.every(shipment => shipment.recipientLabel.startsWith("Synthetic recipient")));
    assert.ok(SYNTHETIC_COURIER_SHIPMENT_FIXTURES.every(shipment => shipment.destinationLabel.startsWith("Mock ")));
    assert.ok(SYNTHETIC_COURIER_SHIPMENT_FIXTURES.every(shipment => shipment.trackingNumber?.startsWith("SIM-TRK-")));
    assert.ok(SYNTHETIC_SAMAGRI_ORDER_FIXTURES.every(order => order.id.startsWith("SIM-SAM-")));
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
        change: "Samagri order SIM-SAM-101 status changed from received to preparing",
        reason: "Items checked against the synthetic pick list",
      },
    );
    assert.throws(() => changeSamagriOrderStatus(order, "preparing", "Accounts & Payments", "Finance", timestamp, "Should be denied"));
    assert.equal(changeSamagriOrderStatus(order, "preparing", "Super Administrator", "Synthetic administrator", timestamp, "Administrator rehearsal").status, "preparing");
    assert.throws(() => changeSamagriOrderStatus(order, "preparing", "Samagri & Inventory", "Ops", timestamp, " "));
    assert.throws(() => changeSamagriOrderStatus(order, "completed", "Samagri & Inventory", "Ops", timestamp, "Skip stages"));
    const templeOrder = SYNTHETIC_SAMAGRI_ORDER_FIXTURES.find(entry => entry.fulfillmentChoice === "Offer at Temple")!;
    let templeFlow = changeSamagriOrderStatus(templeOrder, "packing", "Samagri & Inventory", "Synthetic Samagri lead", timestamp, "Pack temple offering");
    templeFlow = changeSamagriOrderStatus(templeFlow, "ready-for-handover", "Samagri & Inventory", "Synthetic Samagri lead", timestamp, "Prepare temple arrangement");
    templeFlow = changeSamagriOrderStatus(templeFlow, "completed", "Samagri & Inventory", "Synthetic Samagri lead", timestamp, "Complete temple arrangement");
    assert.equal(templeFlow.status, "completed");
    assert.equal(templeFlow.paymentStatus, templeOrder.paymentStatus);

    const deliveryOrder = SYNTHETIC_SAMAGRI_ORDER_FIXTURES.find(entry => entry.id === "SIM-SAM-720")!;
    assert.throws(() => changeSamagriOrderStatus(deliveryOrder, "handed-to-carrier", "Samagri & Inventory", "Ops", timestamp, "No shipment yet"));
    const createdShipment = createSyntheticCourierShipmentFromSamagriOrder(
      deliveryOrder.id,
      SYNTHETIC_SAMAGRI_ORDER_FIXTURES,
      [],
      { carrier: "india-post", trackingNumber: "SIM-TRK-TEST-720", dispatchDate: "2026-01-02" },
      COURIER_OPERATORS[0].id,
      "Super Administrator",
      "Synthetic administrator",
      timestamp,
      "Create linked shipment",
    );
    let shipmentFlow = changeSyntheticCourierShipmentStatus(createdShipment, "ready-for-dispatch", "Delivery", COURIER_OPERATORS[0].id, "Synthetic courier", timestamp, "Ready to dispatch");
    shipmentFlow = changeSyntheticCourierShipmentStatus(shipmentFlow, "dispatched", "Delivery", COURIER_OPERATORS[0].id, "Synthetic courier", timestamp, "Carrier handover");
    assert.throws(() => changeSamagriOrderStatus(
      deliveryOrder, "handed-to-carrier", "Samagri & Inventory", "Ops", timestamp, "Missing dispatch evidence",
      { ...shipmentFlow, dispatchRecordedAt: undefined, dispatchTimestamps: [] },
    ), /linked courier shipment has been dispatched/);
    let orderFlow = changeSamagriOrderStatus(deliveryOrder, "handed-to-carrier", "Samagri & Inventory", "Synthetic Samagri lead", timestamp, "Carrier collected parcel", shipmentFlow);
    assert.equal(orderFlow.status, "handed-to-carrier");
    assert.equal(orderFlow.paymentStatus, deliveryOrder.paymentStatus);
    assert.throws(() => changeSamagriOrderStatus(orderFlow, "completed", "Samagri & Inventory", "Ops", timestamp, "Carrier still has parcel", shipmentFlow));
    shipmentFlow = changeSyntheticCourierShipmentStatus(shipmentFlow, "in-transit", "Delivery", COURIER_OPERATORS[0].id, "Synthetic courier", timestamp, "Manual tracking");
    shipmentFlow = changeSyntheticCourierShipmentStatus(shipmentFlow, "out-for-delivery", "Delivery", COURIER_OPERATORS[0].id, "Synthetic courier", timestamp, "Out for delivery");
    shipmentFlow = changeSyntheticCourierShipmentStatus(shipmentFlow, "delivered", "Delivery", COURIER_OPERATORS[0].id, "Synthetic courier", timestamp, "Delivery complete", "Mock receipt confirmed");
    orderFlow = changeSamagriOrderStatus(orderFlow, "completed", "Samagri & Inventory", "Synthetic Samagri lead", timestamp, "Carrier confirmed delivery", shipmentFlow);
    assert.equal(orderFlow.status, "completed");
    assert.equal(orderFlow.paymentStatus, deliveryOrder.paymentStatus);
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
        shipments: SYNTHETIC_COURIER_SHIPMENT_FIXTURES,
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
       assert.match(html, /Handed to carrier/);
       assert.match(html, /Courier shipment status · separate/);
      assert.doesNotMatch(html, /Set synthetic payment outcome/);
    }
    for (const role of ["Puja Booking", "Accounts & Payments", "Delivery"] as const) {
      assert.equal(render(role), "");
    }
  });

  it("scopes courier shipments to assigned synthetic operators", () => {
    const operatorA = COURIER_OPERATORS[0].id;
    const operatorB = COURIER_OPERATORS[1].id;
    const visibleA = getSyntheticCourierShipmentsForRole(SYNTHETIC_COURIER_SHIPMENT_FIXTURES, "Delivery", operatorA);
    const visibleB = getSyntheticCourierShipmentsForRole(SYNTHETIC_COURIER_SHIPMENT_FIXTURES, "Delivery", operatorB);
    assert.equal(getSyntheticCourierShipmentsForRole(SYNTHETIC_COURIER_SHIPMENT_FIXTURES, "Super Administrator", operatorA).length, SYNTHETIC_COURIER_SHIPMENT_FIXTURES.length);
    assert.ok(visibleA.length > 0 && visibleB.length > 0);
    assert.ok(visibleA.every((shipment) => shipment.assignedOperatorId === operatorA));
    assert.ok(visibleB.every((shipment) => shipment.assignedOperatorId === operatorB));
    assert.ok(!visibleA.some((shipment) => visibleB.some((other) => other.id === shipment.id)));
    assert.deepEqual(getSyntheticCourierShipmentsForRole(SYNTHETIC_COURIER_SHIPMENT_FIXTURES, "Accounts & Payments", operatorA), []);
    const shipment = visibleA[0];
    assert.throws(() => changeSyntheticCourierShipmentStatus(
      shipment, "failed-delivery", "Delivery", operatorB, "Wrong operator", timestamp, "Not assigned to me", "Mock attempt",
    ), /assigned courier shipments only/);
    const reassigned = assignSyntheticCourierShipment(
      shipment, operatorB, "Super Administrator", "Synthetic administrator", timestamp, "Reassign rehearsal shipment",
    );
    assert.equal(reassigned.assignedOperatorId, operatorB);
    assert.equal(reassigned.audit.at(-1)?.actor, "Synthetic administrator");
    assert.equal(reassigned.audit.at(-1)?.reason, "Reassign rehearsal shipment");
    assert.ok(!getSyntheticCourierShipmentsForRole([reassigned], "Delivery", operatorA).length);
    assert.equal(getSyntheticCourierShipmentsForRole([reassigned], "Delivery", operatorB)[0].id, reassigned.id);
    assert.throws(() => assignSyntheticCourierShipment(
      shipment, operatorB, "Delivery", "Synthetic courier operator", timestamp, "Specialist cannot assign",
    ), /Only Super Administrator/);
  });

  it("creates linked shipments only for eligible paid Samagri orders and excludes temple offering", () => {
    const available = getAvailableSyntheticSamagriOrderIds(SYNTHETIC_SAMAGRI_ORDER_FIXTURES, SYNTHETIC_COURIER_SHIPMENT_FIXTURES);
    assert.deepEqual(available, ["SIM-SAM-720"]);
    assert.ok(!available.includes("SIM-SAM-204"));
    assert.ok(!available.includes("SIM-SAM-412"));
    assert.ok(!available.includes("SIM-SAM-518"));
    assert.ok(!available.includes("SIM-SAM-623"));
    const temple = SYNTHETIC_SAMAGRI_ORDER_FIXTURES.find(order => order.id === "SIM-SAM-204")!;
    const templeWithDestination = {
      ...temple,
      status: "ready-for-handover" as const,
      deliveryDestination: { kind: "domestic-recipient" as const, label: "Mock Temple Destination · Sample City" },
    };
    const distressedWithoutDestination = {
      ...SYNTHETIC_SAMAGRI_ORDER_FIXTURES.find(order => order.id === "SIM-SAM-412")!,
      status: "ready-for-handover" as const,
    };
    const distressedWithDestination = {
      ...SYNTHETIC_SAMAGRI_ORDER_FIXTURES.find(order => order.id === "SIM-SAM-412")!,
      status: "ready-for-handover" as const,
      deliveryDestination: { kind: "domestic-recipient" as const, label: "Mock Beneficiary · Sample City" },
    };
    assert.equal(isEligibleSamagriCourierOrder(templeWithDestination), false);
    assert.equal(isEligibleSamagriCourierOrder(distressedWithoutDestination), false);
    assert.equal(isEligibleSamagriCourierOrder(distressedWithDestination), true);
    const sourceId = "SIM-SAM-720";
    const sourceOrder = SYNTHETIC_SAMAGRI_ORDER_FIXTURES.find(order => order.id === sourceId)!;
    assert.throws(() => createSyntheticCourierShipmentFromSamagriOrder(
      sourceId, SYNTHETIC_SAMAGRI_ORDER_FIXTURES, [], { carrier: "other-courier" }, COURIER_OPERATORS[0].id,
      "Super Administrator", "Synthetic administrator", timestamp, "Create with missing carrier name",
    ), /Other Courier carrier name/);
    const created = createSyntheticCourierShipmentFromSamagriOrder(
      sourceId,
      SYNTHETIC_SAMAGRI_ORDER_FIXTURES,
      SYNTHETIC_COURIER_SHIPMENT_FIXTURES,
      { carrier: "other-courier", otherCarrierName: "Sample Courier Co", trackingNumber: "SIM-TRK-OTHER-720", dispatchDate: "2026-01-02" },
      COURIER_OPERATORS[0].id,
      "Super Administrator",
      "Synthetic administrator",
      timestamp,
      "Create linked synthetic courier shipment",
    );
    assert.equal(created.id, "SIM-SHIP-SAM-720");
    assert.equal(created.sourceSamagriOrderId, sourceId);
    assert.equal(created.carrier, "other-courier");
    assert.equal(created.carrierName, "Sample Courier Co");
    assert.equal(created.status, "created");
    assert.equal(created.recipientLabel, `Synthetic recipient · ${sourceId}`);
    assert.equal(created.destinationLabel, sourceOrder.deliveryDestination?.label);
    assert.equal(created.audit.at(-1)?.reason, "Create linked synthetic courier shipment");
    assert.throws(() => createSyntheticCourierShipmentFromSamagriOrder(
      "LIVE-ORDER-1", SYNTHETIC_SAMAGRI_ORDER_FIXTURES, [], { carrier: "india-post" }, COURIER_OPERATORS[0].id,
      "Super Administrator", "Synthetic administrator", timestamp, "Reject non-synthetic source",
    ));
    assert.throws(() => createSyntheticCourierShipmentFromSamagriOrder(
      sourceId, SYNTHETIC_SAMAGRI_ORDER_FIXTURES, [], { carrier: "india-post" }, COURIER_OPERATORS[0].id,
      "Delivery", "Synthetic courier operator", timestamp, "Specialist cannot create",
    ));
    assert.throws(() => createSyntheticCourierShipmentFromSamagriOrder(
      sourceId, SYNTHETIC_SAMAGRI_ORDER_FIXTURES, [created], { carrier: "india-post" }, COURIER_OPERATORS[0].id,
      "Super Administrator", "Synthetic administrator", timestamp, "Reject duplicate",
    ));
    assert.throws(() => createSyntheticCourierShipmentFromSamagriOrder(
      sourceId, [{ ...sourceOrder, paymentStatus: "pending" }], [], { carrier: "india-post" }, COURIER_OPERATORS[0].id,
      "Super Administrator", "Synthetic administrator", timestamp, "Reject pending payment",
    ));
  });

  it("supports India Post, Other Courier, mock tracking details and manual tracking updates", () => {
    const order = SYNTHETIC_SAMAGRI_ORDER_FIXTURES.find(entry => entry.id === "SIM-SAM-720")!;
    let shipment = createSyntheticCourierShipmentFromSamagriOrder(
      order.id, [order], [], { carrier: "india-post" }, COURIER_OPERATORS[0].id,
      "Super Administrator", "Synthetic administrator", timestamp, "Create India Post rehearsal",
    );
    assert.equal(shipment.carrierName, "India Post");
    assert.throws(() => updateSyntheticCourierShipmentDetails(
      shipment, { carrier: "other-courier", otherCarrierName: "", trackingNumber: "SIM-TRK-OTHER-01", dispatchDate: "2026-01-02" },
      "Delivery", COURIER_OPERATORS[1].id, "Wrong operator", timestamp, "Not assigned",
    ), /assigned courier shipments only/);
    assert.throws(() => updateSyntheticCourierShipmentDetails(
      shipment, { carrier: "other-courier", otherCarrierName: "", trackingNumber: "SIM-TRK-OTHER-01", dispatchDate: "2026-01-02" },
      "Delivery", COURIER_OPERATORS[0].id, "Synthetic courier", timestamp, "Missing carrier name",
    ), /Other Courier carrier name/);
    assert.throws(() => updateSyntheticCourierShipmentDetails(
      shipment, { carrier: "india-post", trackingNumber: "REAL-CONSIGNMENT-123", dispatchDate: "2026-01-02" },
      "Delivery", COURIER_OPERATORS[0].id, "Synthetic courier", timestamp, "Reject real tracking",
    ), /SIM-TRK-/);
    shipment = updateSyntheticCourierShipmentDetails(
      shipment,
      { carrier: "other-courier", otherCarrierName: "Sample Courier Co", trackingNumber: "SIM-TRK-OTHER-720", dispatchDate: "2026-01-02" },
      "Delivery",
      COURIER_OPERATORS[0].id,
      "Synthetic courier operator A",
      timestamp,
      "Record carrier selection and mock tracking",
    );
    assert.equal(shipment.carrier, "other-courier");
    assert.equal(shipment.carrierName, "Sample Courier Co");
    assert.equal(shipment.trackingNumber, "SIM-TRK-OTHER-720");
    assert.equal(shipment.dispatchDate, "2026-01-02");
    assert.equal(shipment.audit.at(-1)?.actor, "Synthetic courier operator A");
    assert.equal(shipment.audit.at(-1)?.timestamp, timestamp);
    shipment = changeSyntheticCourierShipmentStatus(shipment, "ready-for-dispatch", "Delivery", COURIER_OPERATORS[0].id, "Synthetic courier operator A", timestamp, "Parcel packed by internal Samagri team");
    assert.throws(() => changeSyntheticCourierShipmentStatus(
      { ...shipment, trackingNumber: undefined }, "dispatched", "Delivery", COURIER_OPERATORS[0].id, "Synthetic courier", timestamp, "Tracking not recorded",
    ), /tracking number and dispatch date/);
    shipment = changeSyntheticCourierShipmentStatus(shipment, "dispatched", "Delivery", COURIER_OPERATORS[0].id, "Synthetic courier operator A", timestamp, "Handed to external carrier");
    assert.equal(shipment.dispatchRecordedAt, timestamp);
    assert.equal(shipment.dispatchTimestamps.at(-1)?.timestamp, timestamp);
    shipment = recordSyntheticCourierTrackingUpdate(
      shipment, "Arrived at sorting centre", "Mock carrier tracking update.", "Delivery", COURIER_OPERATORS[0].id,
      "Synthetic courier operator A", timestamp, "Record manual external status",
    );
    assert.equal(shipment.trackingUpdates[0].carrierStatus, "Arrived at sorting centre");
    assert.equal(shipment.trackingUpdates[0].note, "Mock carrier tracking update.");
    assert.equal(shipment.trackingUpdates[0].actor, "Synthetic courier operator A");
    assert.equal(shipment.audit.at(-1)?.action, "shipment.tracking-update");
    assert.throws(() => recordSyntheticCourierTrackingUpdate(
      shipment, "", "Missing status", "Delivery", COURIER_OPERATORS[0].id, "Synthetic courier", timestamp, "Invalid update",
    ));
  });

  it("records failure reasons, retry/reschedule, return, and separate order/payment/shipment states", () => {
    const ordersBefore = JSON.stringify(SYNTHETIC_SAMAGRI_ORDER_FIXTURES);
    const paymentsBefore = SYNTHETIC_SAMAGRI_ORDER_FIXTURES.map(order => order.paymentStatus);
    const failedSeed = SYNTHETIC_COURIER_SHIPMENT_FIXTURES.find(shipment => shipment.status === "failed-delivery")!;
    const outForDelivery = SYNTHETIC_COURIER_SHIPMENT_FIXTURES.find(shipment => shipment.status === "out-for-delivery")!;
    assert.throws(() => changeSyntheticCourierShipmentStatus(
      outForDelivery, "failed-delivery", "Delivery", outForDelivery.assignedOperatorId, "Synthetic courier",
      timestamp, "No attempt note", "",
    ), /delivery attempt or outcome note/);
    assert.throws(() => changeSyntheticCourierShipmentStatus(
      outForDelivery, "failed-delivery", "Delivery", outForDelivery.assignedOperatorId, "Synthetic courier",
      timestamp, " ", "Mock attempt failed",
    ), /Enter a reason for this sensitive action/);
    const failedTransition = changeSyntheticCourierShipmentStatus(
      outForDelivery, "failed-delivery", "Delivery", outForDelivery.assignedOperatorId, "Synthetic courier operator A",
      timestamp, "Mock access issue", "Synthetic delivery attempt could not be completed",
    );
    assert.equal(failedTransition.status, "failed-delivery");
    assert.equal(failedTransition.attempts.at(-1)?.outcome, "failed");
    assert.equal(failedTransition.audit.at(-1)?.reason, "Mock access issue");
    const staffId = failedSeed.assignedOperatorId;
    assert.throws(() => changeSyntheticCourierShipmentStatus(
      failedSeed, "retry-scheduled", "Delivery", staffId, "Synthetic courier", timestamp, "Use explicit retry",
    ), /explicit retry/);
    const retryDate = "2026-01-03T10:00:00.000Z";
    let retry = scheduleSyntheticCourierShipmentRetry(
      failedSeed, retryDate, "Delivery", staffId, "Synthetic courier operator B", timestamp,
      "Mock recipient requested another attempt", "Synthetic retry requested",
    );
    assert.equal(retry.status, "retry-scheduled");
    assert.equal(retry.retryScheduledFor, retryDate);
    assert.equal(retry.sourceSamagriOrderId, failedSeed.sourceSamagriOrderId);
    assert.equal(retry.destinationLabel, failedSeed.destinationLabel);
    assert.equal(retry.assignedOperatorId, failedSeed.assignedOperatorId);
    assert.throws(() => scheduleSyntheticCourierShipmentRetry(
      retry, retryDate, "Delivery", staffId, "Synthetic courier", timestamp, "Same time", "No reschedule change",
    ), /different retry time/);
    assert.throws(() => changeSyntheticCourierShipmentStatus(
      retry, "ready-for-dispatch", "Delivery", staffId, "Synthetic courier", timestamp, "Retry is not due",
    ), /scheduled retry time has not arrived/);
    retry = scheduleSyntheticCourierShipmentRetry(
      retry, "2026-01-04T10:00:00.000Z", "Delivery", staffId, "Synthetic courier operator B", timestamp,
      "Reschedule synthetic attempt", "Second mock retry date",
    );
    assert.equal(retry.retryScheduleHistory.length, 2);
    retry = changeSyntheticCourierShipmentStatus(
      retry, "ready-for-dispatch", "Delivery", staffId, "Synthetic courier operator B", "2026-01-04T10:00:00.000Z", "Retry window reached",
    );
    retry = changeSyntheticCourierShipmentStatus(
      retry, "dispatched", "Delivery", staffId, "Synthetic courier operator B", "2026-01-04T10:05:00.000Z", "Second handover",
    );
    retry = changeSyntheticCourierShipmentStatus(
      retry, "in-transit", "Delivery", staffId, "Synthetic courier operator B", "2026-01-04T10:06:00.000Z", "Manual carrier update",
    );
    retry = changeSyntheticCourierShipmentStatus(
      retry, "out-for-delivery", "Delivery", staffId, "Synthetic courier operator B", "2026-01-04T10:07:00.000Z", "Out for delivery",
    );
    const delivered = changeSyntheticCourierShipmentStatus(
      retry, "delivered", "Delivery", staffId, "Synthetic courier operator B", "2026-01-04T11:00:00.000Z",
      "Mock delivery accepted", "Synthetic receipt confirmed",
    );
    assert.equal(delivered.status, "delivered");
    assert.equal(delivered.deliveredAt, "2026-01-04T11:00:00.000Z");
    assert.equal(delivered.attempts.at(-1)?.outcome, "delivered");
    assert.throws(() => changeSyntheticCourierShipmentStatus(
      delivered, "cancelled", "Super Administrator", staffId, "Synthetic administrator", timestamp, "Terminal status",
    ));
    const returned = changeSyntheticCourierShipmentStatus(
      failedSeed, "returned", "Super Administrator", "", "Synthetic administrator", timestamp,
      "Return mock shipment to depot", "Synthetic return outcome",
    );
    assert.equal(returned.returnedAt, timestamp);
    assert.equal(returned.attempts.at(-1)?.outcome, "returned");
    assert.ok(COURIER_SHIPMENT_TRANSITIONS["failed-delivery"].includes("returned"));
    assert.equal(SYNTHETIC_COURIER_SHIPMENT_FIXTURES[0].status, "out-for-delivery");
    assert.equal(JSON.stringify(SYNTHETIC_SAMAGRI_ORDER_FIXTURES), ordersBefore);
    assert.deepEqual(SYNTHETIC_SAMAGRI_ORDER_FIXTURES.map(order => order.paymentStatus), paymentsBefore);
    assert.equal(delivered.audit.at(-1)?.actor, "Synthetic courier operator B");
    assert.equal(delivered.audit.at(-1)?.timestamp, "2026-01-04T11:00:00.000Z");
    assert.equal(delivered.audit.at(-1)?.reason, "Mock delivery accepted");
  });

  it("renders linked mock courier shipments without payment or personal data for restricted roles", () => {
    const render = (
      role: "Super Administrator" | "Delivery" | "Puja Booking" | "Accounts & Payments" | "Samagri & Inventory",
      operatorId = COURIER_OPERATORS[0].id,
      selectedId?: string,
    ) => {
      const visible = getSyntheticCourierShipmentsForRole(SYNTHETIC_COURIER_SHIPMENT_FIXTURES, role, operatorId);
      const sourceIds = new Set(visible.map(shipment => shipment.sourceSamagriOrderId));
      const summaries = SYNTHETIC_SAMAGRI_ORDER_FIXTURES.filter(order => sourceIds.has(order.id)).map(order => ({
        id: order.id,
        fulfillmentChoice: order.fulfillmentChoice,
        deliveryDestination: order.deliveryDestination,
      }));
      return renderToStaticMarkup(createElement(DeliveryAdminWorkspace, {
        role,
        actor: "Synthetic operator",
        reason: "",
        linkedOrders: summaries,
        shipments: visible,
        availableSamagriOrderIds: role === "Super Administrator"
          ? getAvailableSyntheticSamagriOrderIds(SYNTHETIC_SAMAGRI_ORDER_FIXTURES, SYNTHETIC_COURIER_SHIPMENT_FIXTURES)
          : [],
        activeOperatorId: operatorId,
        setActiveOperatorId: () => {},
        selectedShipmentId: selectedId ?? visible[0]?.id ?? "",
        setSelectedShipmentId: () => {},
        onChangeShipment: () => {},
        onCreateShipment: () => SYNTHETIC_COURIER_SHIPMENT_FIXTURES[0],
        onReasonConsumed: () => {},
        onAudit: () => {},
        onAnnounce: () => {},
      }));
    };
    const operatorA = render("Delivery");
    assert.match(operatorA, /Synthetic recipient/);
    assert.match(operatorA, /Mock House/);
    assert.match(operatorA, /Simulate assigned courier operator/);
    assert.match(operatorA, /manual carrier tracking update/i);
    assert.doesNotMatch(operatorA, /SIM-SHIP-SAM-623|<span>Payment status|paymentStatus|payment outcome|phone number/i);
    assert.doesNotMatch(operatorA, /Create linked shipment/);
    const failedForDelivery = render("Delivery", COURIER_OPERATORS[1].id, "SIM-SHIP-SAM-623");
    assert.match(failedForDelivery, /Retry or reschedule/);
    assert.match(failedForDelivery, /Synthetic delivery could not be completed/);
    const administrator = render("Super Administrator");
    assert.match(administrator, /Create courier shipment/);
    assert.match(administrator, /Other Courier/);
    assert.match(administrator, /India Post/);
    assert.match(administrator, /SIM-SAM-720/);
    assert.match(administrator, /Reassign shipment/);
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

  it("records source-owned fixture metadata and moves only successful eligible requests to confirmation review", () => {
    const source = SYNTHETIC_PAYMENT_SOURCE_FIXTURES.find(item => item.sourceOrderReference === "SIM-BHAV-311")!;
    const bookings = SYNTHETIC_FIXTURES.map(item => ({ ...item, audit: [] }));
    const pending = recordSyntheticPaymentJournalEvent(
      bookings,
      [],
      {
        eventId: "SIM-PAY-EVT-101",
        sourceOrderReference: source.sourceOrderReference,
        paymentStatus: "verification-pending",
        eventTimestamp: timestamp,
        notes: "Synthetic uncertain outcome",
      },
      "Accounts & Payments",
      "Synthetic finance operator",
      "2026-01-02T03:05:00.000Z",
      "Record synthetic verification hold",
    );
    assert.equal(pending.kind, "recorded");
    assert.equal(pending.event.sourceType, "puja-booking");
    assert.equal(pending.event.paymentReference, source.paymentReference);
    assert.equal(pending.event.amountMinor, source.amountMinor);
    assert.equal(pending.event.currency, source.currency);
    assert.equal(pending.event.eventType, "payment-outcome");
    assert.equal(pending.event.actor, "Synthetic finance operator");
    assert.equal(pending.event.role, "Accounts & Payments");
    assert.equal(pending.event.reason, "Record synthetic verification hold");
    assert.equal(pending.event.eventTimestamp, timestamp);
    assert.equal(pending.event.recordedTimestamp, "2026-01-02T03:05:00.000Z");
    assert.equal(pending.booking.paymentStatus, "verification-pending");
    assert.equal(pending.booking.bookingStatus, "payment-verification-pending");

    const successful = recordSyntheticPaymentJournalEvent(
      bookings.map(item => item.id === pending.booking.id ? pending.booking : item),
      pending.events,
      {
        eventId: "SIM-PAY-EVT-102",
        sourceOrderReference: source.sourceOrderReference,
        paymentStatus: "successful",
        eventTimestamp: "2026-01-02T03:06:00.000Z",
      },
      "Accounts & Payments",
      "Synthetic finance operator",
      "2026-01-02T03:07:00.000Z",
      "Record synthetic success outcome",
    );
    assert.equal(successful.kind, "recorded");
    assert.equal(successful.booking.paymentStatus, "successful");
    assert.equal(successful.booking.bookingStatus, "awaiting-confirmation");
    assert.notEqual(successful.booking.bookingStatus, "confirmed");
    assert.deepEqual(classifyQueues([successful.booking]).confirmation, [successful.booking]);
  });

  it("ignores exact event replays and rejects conflicting reuse without applying another payment outcome", () => {
    const sourceOrderReference = "SIM-TARA-208";
    const input = {
      eventId: "SIM-PAY-EVT-201",
      sourceOrderReference,
      paymentStatus: "successful" as const,
      eventTimestamp: timestamp,
      notes: "Synthetic payment outcome",
    };
    const first = recordSyntheticPaymentJournalEvent(
      SYNTHETIC_FIXTURES.map(item => ({ ...item, audit: [] })),
      [],
      input,
      "Accounts & Payments",
      "Finance actor A",
      "2026-01-02T03:05:00.000Z",
      "First recording",
    );
    assert.equal(first.kind, "recorded");
    assert.equal(first.events.length, 1);
    const replay = recordSyntheticPaymentJournalEvent(
      SYNTHETIC_FIXTURES.map(item => item.id === first.booking.id ? first.booking : { ...item, audit: [] }),
      first.events,
      input,
      "Accounts & Payments",
      "Finance actor B",
      "2026-01-02T03:08:00.000Z",
      "Replay attempt",
    );
    assert.equal(replay.kind, "duplicate");
    assert.equal(replay.events.length, 1);
    assert.equal(replay.booking.paymentStatus, "successful");
    assert.equal(replay.booking.bookingStatus, "awaiting-confirmation");
    assert.equal(replay.booking.audit.length, first.booking.audit.length);
    assert.equal(replay.event.recordedTimestamp, first.event.recordedTimestamp);

    const conflict = recordSyntheticPaymentJournalEvent(
      SYNTHETIC_FIXTURES.map(item => item.id === first.booking.id ? first.booking : { ...item, audit: [] }),
      first.events,
      { ...input, paymentStatus: "failed" },
      "Accounts & Payments",
      "Finance actor B",
      "2026-01-02T03:09:00.000Z",
      "Conflicting replay",
    );
    assert.equal(conflict.kind, "conflict");
    assert.equal(conflict.events.length, 1);
    assert.equal(conflict.booking.paymentStatus, "successful");
    assert.equal(conflict.booking.bookingStatus, "awaiting-confirmation");
  });

  it("restricts journal writing to financial roles and filters by source, status, event type and reference", () => {
    const firstInput = {
      eventId: "SIM-PAY-EVT-301",
      sourceOrderReference: "SIM-KALI-104",
      paymentStatus: "pending" as const,
      eventTimestamp: timestamp,
    };
    for (const role of ["Guest", "Unauthorized role", "Puja Booking", "Samagri & Inventory", "Delivery"] as const) {
      assert.throws(() => recordSyntheticPaymentJournalEvent(
        SYNTHETIC_FIXTURES.map(item => ({ ...item, audit: [] })),
        [],
        firstInput,
        role,
        "Synthetic actor",
        timestamp,
        "Must not write finance events",
      ));
    }

    const sourceRef = "SIM-KALI-104";
    let bookings = SYNTHETIC_FIXTURES.map(item => ({ ...item, audit: [] }));
    let events: ReturnType<typeof recordSyntheticPaymentJournalEvent>["events"] = [];
    for (const [index, status] of (["pending", "successful", "refunded"] as const).entries()) {
      const result = recordSyntheticPaymentJournalEvent(
        bookings,
        events,
        {
          eventId: `SIM-PAY-EVT-30${index + 2}`,
          sourceOrderReference: sourceRef,
          paymentStatus: status,
          eventTimestamp: `2026-01-02T03:0${index + 1}:00.000Z`,
        },
        "Super Administrator",
        "Synthetic administrator",
        `2026-01-02T03:1${index}:00.000Z`,
        "Filter fixture events",
      );
      assert.equal(result.kind, "recorded");
      bookings = bookings.map(item => item.id === result.booking.id ? result.booking : item);
      events = result.events;
    }
    const refund = filterSyntheticPaymentJournal(events, {
      sourceType: "puja-booking",
      paymentStatus: "refunded",
      eventType: "refund-outcome",
      reference: "sim-pay-kali-104",
    });
    assert.equal(refund.length, 1);
    assert.equal(refund[0].eventId, "SIM-PAY-EVT-304");
    assert.equal(filterSyntheticPaymentJournal(events, {
      sourceType: "all", paymentStatus: "all", eventType: "payment-outcome", reference: "SIM-PAY-EVT-30",
    }).length, 2);
  });

  it("renders journal details for Accounts & Payments and Super Administrator, but not other roles", () => {
    const recorded = recordSyntheticPaymentJournalEvent(
      SYNTHETIC_FIXTURES.map(item => ({ ...item, audit: [] })),
      [],
      {
        eventId: "SIM-PAY-EVT-401",
        sourceOrderReference: "SIM-KALI-104",
        paymentStatus: "failed",
        eventTimestamp: timestamp,
        notes: "Synthetic decline note",
      },
      "Accounts & Payments",
      "Synthetic finance actor",
      "2026-01-02T03:05:00.000Z",
      "Synthetic journal audit reason",
    );
    assert.equal(recorded.kind, "recorded");
    const baseProps = {
      actor: "Synthetic finance actor",
      reason: "Synthetic journal audit reason",
      sourceFixtures: SYNTHETIC_PAYMENT_SOURCE_FIXTURES,
      events: [recorded.event],
      initialSourceOrderReference: "SIM-KALI-104",
      onRecord: () => null,
    };
    for (const role of ["Accounts & Payments", "Super Administrator"] as const) {
      const markup = renderToStaticMarkup(createElement(SyntheticPaymentReconciliationJournal, { ...baseProps, role }));
      assert.match(markup, /Payment Reconciliation Journal/);
      assert.match(markup, /SIM-PAY-EVT-401/);
      assert.match(markup, /SIM-PAY-KALI-104/);
      assert.match(markup, /Synthetic journal audit reason/);
      assert.match(markup, /no gateway verification/i);
      assert.match(markup, /Puja and Samagri payment journals are separate workflows, each with its own source records and references/i);
      assert.doesNotMatch(markup, /Samagri payment events are a later, separate source extension/i);
    }
    for (const role of ["Puja Booking", "Samagri & Inventory", "Delivery", "Guest", "Unauthorized role"] as const) {
      const markup = renderToStaticMarkup(createElement(SyntheticPaymentReconciliationJournal, { ...baseProps, role }));
      assert.match(markup, /FINANCIAL JOURNAL RESTRICTED/);
      assert.doesNotMatch(markup, /SIM-PAY-EVT-401|Synthetic journal audit reason/);
    }
  });

  it("records separate Samagri fixture outcomes with fixture-owned references and amounts", () => {
    const fixtureOrder = SYNTHETIC_SAMAGRI_ORDER_FIXTURES.find(order => order.id === "SIM-SAM-518")!;
    assert.ok(SYNTHETIC_SAMAGRI_ORDER_FIXTURES.every(order =>
      order.id.startsWith("SIM-SAM-") &&
      order.paymentReference === `SIM-PAY-${order.id.slice(4)}` &&
      Number.isSafeInteger(order.paymentAmountMinor) &&
      order.paymentCurrency === "INR",
    ));
    let orders = SYNTHETIC_SAMAGRI_ORDER_FIXTURES.map(order => ({
      ...order, items: order.items.map(item => ({ ...item })), audit: [],
    }));
    let events: SyntheticSamagriPaymentJournalEvent[] = [];
    const startingOrderStatus = fixtureOrder.status;
    const statuses = ["pending", "verification-pending", "successful", "failed", "refunded"] as const;
    for (const [index, paymentStatus] of statuses.entries()) {
      const result = recordSyntheticSamagriPaymentJournalEvent(
        orders,
        events,
        {
          eventId: `SIM-SAM-PAY-EVT-${String(index + 1).padStart(3, "0")}`,
          sourceOrderReference: fixtureOrder.id,
          paymentStatus,
          eventTimestamp: `2026-01-02T03:0${index}:00.000Z`,
          notes: `Synthetic ${paymentStatus}`,
          // Forged extras must not become the recorded fixture values.
          paymentReference: "FORGED-REFERENCE",
          amountMinor: 1,
          currency: "USD",
        } as never,
        "Accounts & Payments",
        "Synthetic finance operator",
        `2026-01-02T03:1${index}:00.000Z`,
        `Reason for ${paymentStatus}`,
      );
      assert.equal(result.kind, "recorded");
      assert.equal(result.event.sourceType, "samagri-order");
      assert.equal(result.event.sourceOrderReference, fixtureOrder.id);
      assert.equal(result.event.paymentReference, fixtureOrder.paymentReference);
      assert.equal(result.event.amountMinor, fixtureOrder.paymentAmountMinor);
      assert.equal(result.event.currency, fixtureOrder.paymentCurrency);
      assert.equal(result.event.eventType, paymentStatus === "refunded" ? "refund-outcome" : "payment-outcome");
      assert.equal(result.event.paymentStatus, paymentStatus);
      assert.equal(result.event.actor, "Synthetic finance operator");
      assert.equal(result.event.role, "Accounts & Payments");
      assert.equal(result.event.reason, `Reason for ${paymentStatus}`);
      assert.equal(result.event.recordedTimestamp, `2026-01-02T03:1${index}:00.000Z`);
      assert.equal(result.order.paymentStatus, paymentStatus);
      assert.equal(result.order.status, startingOrderStatus);
      assert.deepEqual(result.order.items, fixtureOrder.items);
      orders = orders.map(order => order.id === result.order.id ? result.order : order);
      events = result.events;
    }
    assert.equal(events.length, 5);
    assert.equal(filterSyntheticSamagriPaymentJournal(events, {
      paymentStatus: "refunded", eventType: "refund-outcome", reference: "SIM-PAY-SAM-518",
    }).length, 1);
    assert.equal(filterSyntheticSamagriPaymentJournal(events, {
      paymentStatus: "all", eventType: "payment-outcome", reference: "SIM-SAM-PAY-EVT-00",
    }).length, 4);
  });

  it("ignores Samagri event replays and rejects conflicting event-ID reuse without another status change", () => {
    const orderId = "SIM-SAM-518";
    const input = {
      eventId: "SIM-SAM-PAY-EVT-201",
      sourceOrderReference: orderId,
      paymentStatus: "successful" as const,
      eventTimestamp: timestamp,
      notes: "Synthetic result",
    };
    let orders = SYNTHETIC_SAMAGRI_ORDER_FIXTURES.map(order => ({ ...order, audit: [] }));
    const first = recordSyntheticSamagriPaymentJournalEvent(
      orders, [], input, "Accounts & Payments", "Finance actor A", "2026-01-02T03:05:00.000Z", "Initial reconciliation",
    );
    assert.equal(first.kind, "recorded");
    assert.equal(first.events.length, 1);
    const afterFirst = orders.map(order => order.id === first.order.id ? first.order : order);
    const replay = recordSyntheticSamagriPaymentJournalEvent(
      afterFirst, first.events, input, "Accounts & Payments", "Finance actor B", "2026-01-02T03:08:00.000Z", "Replay attempt",
    );
    assert.equal(replay.kind, "duplicate");
    assert.equal(replay.events.length, 1);
    assert.equal(replay.order.paymentStatus, "successful");
    assert.equal(replay.order.status, first.order.status);
    assert.equal(replay.event.recordedTimestamp, first.event.recordedTimestamp);

    const conflict = recordSyntheticSamagriPaymentJournalEvent(
      afterFirst,
      first.events,
      { ...input, sourceOrderReference: "SIM-SAM-101", paymentStatus: "failed" },
      "Accounts & Payments",
      "Finance actor C",
      "2026-01-02T03:09:00.000Z",
      "Conflicting replay",
    );
    assert.equal(conflict.kind, "conflict");
    assert.equal(conflict.events.length, 1);
    assert.equal(conflict.event.sourceOrderReference, orderId);
    assert.equal(conflict.order.paymentStatus, "successful");
    assert.equal(afterFirst.find(order => order.id === "SIM-SAM-101")?.paymentStatus, "successful");
  });

  it("requires financial roles, a reason, actor, synthetic event ID and valid timestamps for Samagri events", () => {
    const input = {
      eventId: "SIM-SAM-PAY-EVT-301",
      sourceOrderReference: "SIM-SAM-518",
      paymentStatus: "pending" as const,
      eventTimestamp: timestamp,
    };
    for (const role of ["Guest", "Unauthorized role", "Puja Booking", "Samagri & Inventory", "Delivery"] as const) {
      assert.throws(() => recordSyntheticSamagriPaymentJournalEvent(
        SYNTHETIC_SAMAGRI_ORDER_FIXTURES, [], input, role, "Synthetic actor", timestamp, "Unauthorized event",
      ));
    }
    assert.throws(() => recordSyntheticSamagriPaymentJournalEvent(
      SYNTHETIC_SAMAGRI_ORDER_FIXTURES, [], input, "Accounts & Payments", "Synthetic actor", timestamp, " ",
    ), /reason/i);
    assert.throws(() => recordSyntheticSamagriPaymentJournalEvent(
      SYNTHETIC_SAMAGRI_ORDER_FIXTURES, [], input, "Super Administrator", " ", timestamp, "Missing actor",
    ), /actor/i);
    assert.throws(() => recordSyntheticSamagriPaymentJournalEvent(
      SYNTHETIC_SAMAGRI_ORDER_FIXTURES, [], { ...input, eventId: "REAL-EVENT-1" }, "Accounts & Payments", "Actor", timestamp, "Reason",
    ), /SIM-SAM-PAY-EVT/);
    assert.throws(() => recordSyntheticSamagriPaymentJournalEvent(
      SYNTHETIC_SAMAGRI_ORDER_FIXTURES, [], { ...input, eventTimestamp: "not-a-date" }, "Accounts & Payments", "Actor", timestamp, "Reason",
    ), /timestamp/i);
    assert.throws(() => recordSyntheticSamagriPaymentJournalEvent(
      SYNTHETIC_SAMAGRI_ORDER_FIXTURES, [], { ...input, sourceOrderReference: "SIM-KALI-104" }, "Accounts & Payments", "Actor", timestamp, "Reason",
    ), /Samagri payment fixture/);
  });

  it("shows the Samagri journal only to financial roles and keeps it separate from the Puja journal", () => {
    const recorded = recordSyntheticSamagriPaymentJournalEvent(
      SYNTHETIC_SAMAGRI_ORDER_FIXTURES.map(order => ({ ...order, audit: [] })),
      [],
      {
        eventId: "SIM-SAM-PAY-EVT-401",
        sourceOrderReference: "SIM-SAM-101",
        paymentStatus: "failed",
        eventTimestamp: timestamp,
      },
      "Accounts & Payments",
      "Synthetic finance actor",
      "2026-01-02T03:05:00.000Z",
      "Synthetic Samagri journal reason",
    );
    assert.equal(recorded.kind, "recorded");
    const baseProps = {
      actor: "Synthetic finance actor",
      reason: "Synthetic Samagri journal reason",
      orders: SYNTHETIC_SAMAGRI_ORDER_FIXTURES,
      events: [recorded.event],
      initialSourceOrderReference: "SIM-SAM-101",
      onRecord: () => null,
    };
    for (const role of ["Accounts & Payments", "Super Administrator"] as const) {
      const markup = renderToStaticMarkup(createElement(SyntheticSamagriPaymentReconciliationJournal, { ...baseProps, role }));
      assert.match(markup, /Samagri Payment Reconciliation Journal/);
      assert.match(markup, /SIM-SAM-PAY-EVT-401/);
      assert.match(markup, /SIM-PAY-SAM-101/);
      assert.match(markup, /Synthetic Samagri journal reason/);
      assert.match(markup, /no gateway verification/i);
    }
    for (const role of ["Puja Booking", "Samagri & Inventory", "Delivery", "Guest", "Unauthorized role"] as const) {
      const markup = renderToStaticMarkup(createElement(SyntheticSamagriPaymentReconciliationJournal, { ...baseProps, role }));
      assert.match(markup, /FINANCIAL JOURNAL RESTRICTED/);
      assert.doesNotMatch(markup, /SIM-SAM-PAY-EVT-401|Synthetic Samagri journal reason/);
    }
  });

  it("reconciliation changes only Samagri payment status, not order, stock or shipment state", () => {
    const order = SYNTHETIC_SAMAGRI_ORDER_FIXTURES.find(item => item.id === "SIM-SAM-518")!;
    const originalOrder = { ...order, items: order.items.map(item => ({ ...item })), audit: [] };
    const inventoryBefore = JSON.stringify(SYNTHETIC_INVENTORY_FIXTURES);
    const shipmentsBefore = JSON.stringify(SYNTHETIC_COURIER_SHIPMENT_FIXTURES);
    const result = recordSyntheticSamagriPaymentJournalEvent(
      SYNTHETIC_SAMAGRI_ORDER_FIXTURES.map(item => item.id === originalOrder.id ? originalOrder : { ...item, audit: [] }),
      [],
      { eventId: "SIM-SAM-PAY-EVT-501", sourceOrderReference: originalOrder.id, paymentStatus: "successful", eventTimestamp: timestamp },
      "Super Administrator",
      "Synthetic administrator",
      timestamp,
      "Record simulated payment outcome",
    );
    assert.equal(result.kind, "recorded");
    assert.equal(result.order.paymentStatus, "successful");
    assert.equal(result.order.status, originalOrder.status);
    assert.deepEqual(result.order.items, originalOrder.items);
    assert.deepEqual(SYNTHETIC_INVENTORY_FIXTURES.map(item => JSON.stringify(item)), JSON.parse(inventoryBefore).map((item: unknown) => JSON.stringify(item)));
    assert.equal(JSON.stringify(SYNTHETIC_COURIER_SHIPMENT_FIXTURES), shipmentsBefore);
    assert.equal(result.event.sourceType, "samagri-order");
    assert.notEqual(result.event.sourceType, "puja-booking");
  });

  it("keeps Samagri payment action audit append-only with actor, time, action, change and reason", async () => {
    const recorded = appendAudit(
      [],
      "Accounts & Payments",
      "Synthetic finance operator",
      timestamp,
      "samagri.payment-journal-event-recorded",
      "SIM-SAM-PAY-EVT-601 recorded successful for SIM-SAM-518",
      "Synthetic reconciliation rehearsal",
    );
    const replayAudit = appendAudit(
      recorded,
      "Accounts & Payments",
      "Synthetic finance operator",
      "2026-01-02T03:06:00.000Z",
      "samagri.payment-journal-replay-ignored",
      "Duplicate event ignored",
      "Check duplicate replay",
    );
    assert.equal(recorded.length, 1);
    assert.equal(replayAudit.length, 2);
    assert.equal(recorded[0].actor, "Synthetic finance operator");
    assert.equal(recorded[0].timestamp, timestamp);
    assert.equal(recorded[0].action, "samagri.payment-journal-event-recorded");
    assert.match(recorded[0].change, /SIM-SAM-PAY-EVT-601/);
    assert.equal(recorded[0].reason, "Synthetic reconciliation rehearsal");
    assert.equal(replayAudit[0], recorded[0]);
    const fs = await import("node:fs");
    const source = fs.readFileSync(new URL("./PujaAdminOperationsSandbox.tsx", import.meta.url), "utf8");
    assert.match(source, /"samagri\.payment-journal-event-recorded"/);
    assert.match(source, /"samagri\.payment-journal-replay-ignored"/);
    assert.match(source, /"samagri\.payment-journal-event-conflict"/);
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
     assert.match(samagriSource, /no carrier API is connected/);
    assert.doesNotMatch(samagriSource, /deleteAudit|removeAudit|clearAudit|onEditAudit/i);
    const deliverySource = fs.readFileSync(new URL("./DeliveryAdminWorkspace.tsx", import.meta.url), "utf8");
    assert.doesNotMatch(deliverySource, /\b(fetch\s*\(|localStorage|sessionStorage|initiatePayment|paymentApi|registerEvent|bookingApi)\b/i);
    assert.doesNotMatch(deliverySource, /paymentStatus|paymentAmount|customerEmail|customerPhone|profileAddress|bookingAddressSnapshot/i);
    assert.doesNotMatch(deliverySource, /deleteAudit|removeAudit|clearAudit|onEditAudit/i);
     assert.match(deliverySource, /Only shipments assigned to this synthetic logistics identity are shown/);
     assert.match(deliverySource, /Only shipments assigned to this synthetic logistics identity are shown/);
    const journalSource = fs.readFileSync(new URL("./SyntheticPaymentReconciliationJournal.tsx", import.meta.url), "utf8");
    assert.doesNotMatch(journalSource, /\b(fetch\s*\(|localStorage|sessionStorage|initiatePayment|paymentApi|bookingApi)\b/i);
    assert.match(journalSource, /Simulation only — no gateway verification/);
    assert.match(journalSource, /Payment reference · fixture/);
    assert.match(journalSource, /Fixture amount · not a live quote/);
    assert.doesNotMatch(source, /setPaymentJournalEvents\(\s*\[\s*\]/);
    const samagriJournalSource = fs.readFileSync(new URL("./SyntheticSamagriPaymentReconciliationJournal.tsx", import.meta.url), "utf8");
    assert.doesNotMatch(samagriJournalSource, /\b(fetch\s*\(|localStorage|sessionStorage|initiatePayment|paymentApi|bookingApi|carrierApi)\b/i);
    assert.match(samagriJournalSource, /Samagri Payment Reconciliation Journal/);
    assert.match(samagriJournalSource, /does not advance the order, reserve or deduct inventory, create a shipment, or trigger fulfilment/i);
    assert.match(source, /setSamagriPaymentJournalEvents\(result\.events\)/);
    assert.doesNotMatch(source, /setSamagriPaymentJournalEvents\(\s*\[\s*\]/);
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
