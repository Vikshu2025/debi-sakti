export const DEITY_SLUGS = ["kali", "tara", "bhavatarini", "adya"] as const;
export type DeitySlug = (typeof DEITY_SLUGS)[number];
export type SandboxRole =
  | "Guest"
  | "Unauthorized role"
  | "Puja Booking"
  | "Accounts & Payments"
  | "Samagri & Inventory"
  | "Delivery"
  | "Super Administrator";
export type PaymentStatus =
  | "successful"
  | "pending"
  | "not-started"
  | "verification-pending"
  | "failed"
  | "refunded";
export type SyntheticPaymentEventStatus = Exclude<PaymentStatus, "not-started">;
export type SyntheticPaymentEventType = "payment-outcome" | "refund-outcome";
export type BookingStatus =
  | "awaiting-payment"
  | "payment-verification-pending"
  | "awaiting-confirmation"
  | "confirmed"
  | "alternatives-offered"
  | "declined"
  | "cancelled";
export type SamagriOrderStatus =
  | "received"
  | "preparing"
  | "packing"
  | "ready-for-handover"
  | "handed-to-carrier"
  | "completed"
  | "cancelled";
export type ShipmentStatus =
  | "created"
  | "ready-for-dispatch"
  | "dispatched"
  | "in-transit"
  | "out-for-delivery"
  | "delivered"
  | "failed-delivery"
  | "retry-scheduled"
  | "returned"
  | "cancelled";
export type SandboxAction =
  | "view-bookings"
  | "view-payments"
  | "manage-financial-operations"
  | "view-samagri"
  | "manage-samagri"
  | "view-inventory"
  | "manage-inventory"
  | "view-delivery"
  | "manage-delivery"
  | "assign-delivery"
  | "propose-alternatives"
  | "confirm-booking"
  | "decline-booking"
  | "change-payment"
  | "manage-availability"
  | "view-staff-permissions"
  | "manage-staff-permissions"
  | "view-audit";

export interface AuditEntry {
  id: string;
  actor: string;
  role: SandboxRole;
  timestamp: string;
  action: string;
  change: string;
  reason?: string;
  detail: string;
}

export interface SyntheticBooking {
  id: string;
  deity: DeitySlug;
  date: string;
  bookingStatus: BookingStatus;
  paymentStatus: PaymentStatus;
  holdExpiresAt?: string;
  verificationGraceUntil?: string;
  alternativeDates: string[];
  audit: AuditEntry[];
}

export interface SyntheticPaymentSourceFixture {
  sourceType: "puja-booking";
  sourceOrderReference: string;
  paymentReference: string;
  amountMinor: number;
  currency: "INR";
}

export interface SyntheticPaymentJournalEvent {
  eventId: string;
  sourceType: "puja-booking";
  sourceOrderReference: string;
  paymentReference: string;
  eventType: SyntheticPaymentEventType;
  paymentStatus: SyntheticPaymentEventStatus;
  amountMinor: number;
  currency: "INR";
  eventTimestamp: string;
  recordedTimestamp: string;
  actor: string;
  role: SandboxRole;
  reason: string;
  notes?: string;
}

export interface SyntheticPaymentJournalInput {
  eventId: string;
  sourceOrderReference: string;
  paymentStatus: SyntheticPaymentEventStatus;
  eventTimestamp: string;
  notes?: string;
}

export type SyntheticPaymentJournalResult =
  | { kind: "recorded"; event: SyntheticPaymentJournalEvent; booking: SyntheticBooking; events: SyntheticPaymentJournalEvent[] }
  | { kind: "duplicate"; event: SyntheticPaymentJournalEvent; booking: SyntheticBooking; events: SyntheticPaymentJournalEvent[] }
  | { kind: "conflict"; event: SyntheticPaymentJournalEvent; booking: SyntheticBooking; events: SyntheticPaymentJournalEvent[] };

export interface SyntheticSamagriOrder {
  id: string;
  status: SamagriOrderStatus;
  paymentStatus: PaymentStatus;
  paymentReference: string;
  paymentAmountMinor: number;
  paymentCurrency: "INR";
  fulfillmentChoice: "Delivered to you" | "Offer at Temple" | "Distressed People";
  deliveryDestination?: { kind: "domestic-recipient"; label: string };
  createdAt: string;
  items: { inventoryItemId: string; quantity: number }[];
  audit: AuditEntry[];
}

export interface SyntheticSamagriPaymentJournalEvent {
  eventId: string;
  sourceType: "samagri-order";
  sourceOrderReference: string;
  paymentReference: string;
  eventType: SyntheticPaymentEventType;
  paymentStatus: SyntheticPaymentEventStatus;
  amountMinor: number;
  currency: "INR";
  eventTimestamp: string;
  recordedTimestamp: string;
  actor: string;
  role: SandboxRole;
  reason: string;
  notes?: string;
}

export interface SyntheticSamagriPaymentJournalInput {
  eventId: string;
  sourceOrderReference: string;
  paymentStatus: SyntheticPaymentEventStatus;
  eventTimestamp: string;
  notes?: string;
}

export type SyntheticSamagriPaymentJournalResult =
  | { kind: "recorded"; event: SyntheticSamagriPaymentJournalEvent; order: SyntheticSamagriOrder; events: SyntheticSamagriPaymentJournalEvent[] }
  | { kind: "duplicate"; event: SyntheticSamagriPaymentJournalEvent; order: SyntheticSamagriOrder; events: SyntheticSamagriPaymentJournalEvent[] }
  | { kind: "conflict"; event: SyntheticSamagriPaymentJournalEvent; order: SyntheticSamagriOrder; events: SyntheticSamagriPaymentJournalEvent[] };

export interface SyntheticSamagriPaymentJournalFilters {
  paymentStatus: "all" | SyntheticPaymentEventStatus;
  eventType: "all" | SyntheticPaymentEventType;
  reference: string;
}

export interface SyntheticInventoryItem {
  id: string;
  name: string;
  unit: string;
  stockOnHand: number;
  lowStockThreshold: number;
  audit: AuditEntry[];
}

export interface SyntheticCourierOperator {
  id: string;
  label: string;
}

export interface SyntheticCourierAttempt {
  id: string;
  attemptedAt: string;
  outcome: "delivered" | "failed" | "returned";
  note: string;
  reason?: string;
  actor: string;
  role: SandboxRole;
}

export interface SyntheticCourierTrackingUpdate {
  id: string;
  carrierStatus: string;
  note: string;
  recordedAt: string;
  actor: string;
  role: SandboxRole;
  reason: string;
}

export interface SyntheticCourierShipment {
  id: string;
  sourceSamagriOrderId: string;
  status: ShipmentStatus;
  assignedOperatorId: string;
  carrier: "india-post" | "other-courier";
  carrierName: string;
  trackingNumber?: string;
  dispatchDate?: string;
  dispatchRecordedAt?: string;
  recipientLabel: string;
  destinationLabel: string;
  dispatchTimestamps: { timestamp: string; actor: string; role: SandboxRole; reason: string }[];
  deliveredAt?: string;
  returnedAt?: string;
  cancelledAt?: string;
  retryScheduledFor?: string;
  retryScheduleHistory: { scheduledFor: string; timestamp: string; actor: string; role: SandboxRole; reason: string; note: string }[];
  trackingUpdates: SyntheticCourierTrackingUpdate[];
  attempts: SyntheticCourierAttempt[];
  audit: AuditEntry[];
}

export interface CourierShipmentDetailsInput {
  carrier: "india-post" | "other-courier";
  otherCarrierName?: string;
  trackingNumber?: string;
  dispatchDate?: string;
}

export interface AvailabilityState {
  globalOpen: boolean;
  deityOpen: Partial<Record<DeitySlug, boolean>>;
  dateOpen: Record<string, boolean>;
  capacities: Record<string, number>;
}

export interface CapacitySummary {
  booked: number;
  activePaymentHolds: number;
  remaining: number | null;
  capacity: number | null;
  isOpen: boolean;
  configured: boolean;
}

export const ACCESS_TEST_STATES: SandboxRole[] = ["Guest", "Unauthorized role"];

export const OPERATIONAL_ROLES: SandboxRole[] = [
  "Puja Booking",
  "Accounts & Payments",
  "Samagri & Inventory",
  "Delivery",
  "Super Administrator",
];

export const ROLES: SandboxRole[] = [...ACCESS_TEST_STATES, ...OPERATIONAL_ROLES];

export const ROLE_PERMISSIONS: Record<SandboxRole, SandboxAction[]> = {
  Guest: [],
  "Unauthorized role": [],
  "Puja Booking": [
    "view-bookings",
    "propose-alternatives",
    "confirm-booking",
    "decline-booking",
    "view-audit",
  ],
  "Accounts & Payments": ["view-payments", "manage-financial-operations", "change-payment", "view-audit"],
  "Samagri & Inventory": ["view-samagri", "manage-samagri", "view-inventory", "manage-inventory", "view-audit"],
  Delivery: ["view-delivery", "manage-delivery", "view-audit"],
  "Super Administrator": [
    "view-bookings",
    "view-payments",
    "manage-financial-operations",
    "view-samagri",
    "manage-samagri",
    "view-inventory",
    "manage-inventory",
    "view-delivery",
    "manage-delivery",
    "assign-delivery",
    "propose-alternatives",
    "confirm-booking",
    "decline-booking",
    "change-payment",
    "manage-availability",
    "view-staff-permissions",
    "manage-staff-permissions",
    "view-audit",
  ],
};

export const SANDBOX_ACTIONS: SandboxAction[] = [
  "view-bookings",
  "view-payments",
  "manage-financial-operations",
  "view-samagri",
  "manage-samagri",
  "view-inventory",
  "manage-inventory",
  "view-delivery",
  "manage-delivery",
  "assign-delivery",
  "propose-alternatives",
  "confirm-booking",
  "decline-booking",
  "change-payment",
  "manage-availability",
  "view-staff-permissions",
  "manage-staff-permissions",
  "view-audit",
];

function addUtcDays(date: Date, days: number) {
  const result = new Date(date);
  result.setUTCHours(12, 0, 0, 0);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

function isCalendarDate(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

export function capacityKey(deity: DeitySlug, date: string) {
  return `${deity}:${date}`;
}

export function createSyntheticFixtures(now: Date = new Date()): SyntheticBooking[] {
  const futureInstant = (minutes: number) => new Date(now.getTime() + minutes * 60_000).toISOString();
  const firstDate = addUtcDays(now, 15);
  return [
      {
        id: "SIM-KALI-104",
        deity: "kali",
        date: firstDate,
        bookingStatus: "awaiting-confirmation",
        paymentStatus: "successful",
        alternativeDates: [],
        audit: [],
      },
      {
        id: "SIM-TARA-208",
        deity: "tara",
        date: addUtcDays(now, 16),
        bookingStatus: "awaiting-payment",
        paymentStatus: "pending",
        holdExpiresAt: futureInstant(15),
        alternativeDates: [],
        audit: [],
      },
      {
        id: "SIM-BHAV-311",
        deity: "bhavatarini",
        date: addUtcDays(now, 17),
        bookingStatus: "payment-verification-pending",
        paymentStatus: "verification-pending",
        verificationGraceUntil: futureInstant(30),
        alternativeDates: [],
        audit: [],
      },
      {
        id: "SIM-ADYA-407",
        deity: "adya",
        date: addUtcDays(now, 18),
        bookingStatus: "awaiting-payment",
        paymentStatus: "not-started",
        alternativeDates: [],
        audit: [],
      },
      {
        id: "SIM-KALI-512",
        deity: "kali",
        date: firstDate,
        bookingStatus: "confirmed",
        paymentStatus: "successful",
        alternativeDates: [],
        audit: [],
      },
  ];
}

export const SYNTHETIC_FIXTURES: SyntheticBooking[] = createSyntheticFixtures();

// Illustrative source-owned values for the development journal only; never user-entered or live prices.
export const SYNTHETIC_PAYMENT_SOURCE_FIXTURES: SyntheticPaymentSourceFixture[] = [
  { sourceType: "puja-booking", sourceOrderReference: "SIM-KALI-104", paymentReference: "SIM-PAY-KALI-104", amountMinor: 10_100, currency: "INR" },
  { sourceType: "puja-booking", sourceOrderReference: "SIM-TARA-208", paymentReference: "SIM-PAY-TARA-208", amountMinor: 20_800, currency: "INR" },
  { sourceType: "puja-booking", sourceOrderReference: "SIM-BHAV-311", paymentReference: "SIM-PAY-BHAV-311", amountMinor: 31_100, currency: "INR" },
  { sourceType: "puja-booking", sourceOrderReference: "SIM-ADYA-407", paymentReference: "SIM-PAY-ADYA-407", amountMinor: 40_700, currency: "INR" },
  { sourceType: "puja-booking", sourceOrderReference: "SIM-KALI-512", paymentReference: "SIM-PAY-KALI-512", amountMinor: 51_200, currency: "INR" },
];

export const SYNTHETIC_INVENTORY_FIXTURES: SyntheticInventoryItem[] = [
  { id: "SIM-INV-01", name: "Incense sticks", unit: "pack", stockOnHand: 24, lowStockThreshold: 8, audit: [] },
  { id: "SIM-INV-02", name: "Cotton wicks", unit: "bundle", stockOnHand: 7, lowStockThreshold: 10, audit: [] },
  { id: "SIM-INV-03", name: "Camphor tablets", unit: "box", stockOnHand: 18, lowStockThreshold: 5, audit: [] },
  { id: "SIM-INV-04", name: "Offering cloth", unit: "piece", stockOnHand: 3, lowStockThreshold: 3, audit: [] },
];

export const SYNTHETIC_SAMAGRI_ORDER_FIXTURES: SyntheticSamagriOrder[] = [
  {
    id: "SIM-SAM-101",
    status: "received",
    paymentStatus: "successful",
    paymentReference: "SIM-PAY-SAM-101",
    paymentAmountMinor: 36900,
    paymentCurrency: "INR",
    fulfillmentChoice: "Delivered to you",
    deliveryDestination: { kind: "domestic-recipient", label: "Mock House 101 · Demo Lane · Sample City · 000000" },
    createdAt: "2026-11-09T09:15:00.000Z",
    items: [{ inventoryItemId: "SIM-INV-01", quantity: 2 }, { inventoryItemId: "SIM-INV-02", quantity: 1 }],
    audit: [],
  },
  {
    id: "SIM-SAM-204",
    status: "preparing",
    paymentStatus: "successful",
    paymentReference: "SIM-PAY-SAM-204",
    paymentAmountMinor: 20400,
    paymentCurrency: "INR",
    fulfillmentChoice: "Offer at Temple",
    createdAt: "2026-11-09T11:40:00.000Z",
    items: [{ inventoryItemId: "SIM-INV-03", quantity: 1 }, { inventoryItemId: "SIM-INV-04", quantity: 1 }],
    audit: [],
  },
  {
    id: "SIM-SAM-309",
    status: "handed-to-carrier",
    paymentStatus: "successful",
    paymentReference: "SIM-PAY-SAM-309",
    paymentAmountMinor: 30900,
    paymentCurrency: "INR",
    fulfillmentChoice: "Delivered to you",
    deliveryDestination: { kind: "domestic-recipient", label: "Mock House 309 · Demo Lane · Sample City · 000000" },
    createdAt: "2026-11-10T07:20:00.000Z",
    items: [{ inventoryItemId: "SIM-INV-02", quantity: 2 }],
    audit: [],
  },
  {
    id: "SIM-SAM-412",
    status: "ready-for-handover",
    paymentStatus: "successful",
    paymentReference: "SIM-PAY-SAM-412",
    paymentAmountMinor: 41200,
    paymentCurrency: "INR",
    fulfillmentChoice: "Distressed People",
    createdAt: "2026-11-10T13:05:00.000Z",
    items: [{ inventoryItemId: "SIM-INV-01", quantity: 1 }, { inventoryItemId: "SIM-INV-04", quantity: 2 }],
    audit: [],
  },
  {
    id: "SIM-SAM-518",
    status: "received",
    paymentStatus: "pending",
    paymentReference: "SIM-PAY-SAM-518",
    paymentAmountMinor: 51800,
    paymentCurrency: "INR",
    fulfillmentChoice: "Delivered to you",
    deliveryDestination: { kind: "domestic-recipient", label: "Mock House 518 · Demo Lane · Sample City · 000000" },
    createdAt: "2026-11-11T08:30:00.000Z",
    items: [{ inventoryItemId: "SIM-INV-03", quantity: 1 }],
    audit: [],
  },
  {
    id: "SIM-SAM-623",
    status: "handed-to-carrier",
    paymentStatus: "successful",
    paymentReference: "SIM-PAY-SAM-623",
    paymentAmountMinor: 62300,
    paymentCurrency: "INR",
    fulfillmentChoice: "Distressed People",
    deliveryDestination: { kind: "domestic-recipient", label: "Mock Beneficiary Destination 623 · Sample City · 000000" },
    createdAt: "2026-11-11T09:00:00.000Z",
    items: [{ inventoryItemId: "SIM-INV-03", quantity: 1 }],
    audit: [],
  },
  {
    id: "SIM-SAM-720",
    status: "ready-for-handover",
    paymentStatus: "successful",
    paymentReference: "SIM-PAY-SAM-720",
    paymentAmountMinor: 72000,
    paymentCurrency: "INR",
    fulfillmentChoice: "Delivered to you",
    deliveryDestination: { kind: "domestic-recipient", label: "Mock House 720 · Demo Lane · Sample City · 000000" },
    createdAt: "2026-11-11T09:15:00.000Z",
    items: [{ inventoryItemId: "SIM-INV-01", quantity: 1 }],
    audit: [],
  },
];

export const SAMAGRI_ORDER_TRANSITIONS: Record<SamagriOrderStatus, SamagriOrderStatus[]> = {
  received: ["preparing", "cancelled"],
  preparing: ["packing", "cancelled"],
  packing: ["ready-for-handover", "cancelled"],
  "ready-for-handover": ["handed-to-carrier", "completed", "cancelled"],
  "handed-to-carrier": ["completed"],
  completed: [],
  cancelled: [],
};

export const COURIER_OPERATORS: SyntheticCourierOperator[] = [
  { id: "SIM-COURIER-OPS-01", label: "Synthetic courier operator A" },
  { id: "SIM-COURIER-OPS-02", label: "Synthetic courier operator B" },
];

export const COURIER_SHIPMENT_TRANSITIONS: Record<ShipmentStatus, ShipmentStatus[]> = {
  created: ["ready-for-dispatch", "cancelled"],
  "ready-for-dispatch": ["dispatched", "cancelled"],
  dispatched: ["in-transit", "out-for-delivery", "failed-delivery", "returned"],
  "in-transit": ["out-for-delivery", "failed-delivery", "returned"],
  "out-for-delivery": ["delivered", "failed-delivery", "returned"],
  delivered: [],
  "failed-delivery": ["retry-scheduled", "returned", "cancelled"],
  "retry-scheduled": ["ready-for-dispatch", "cancelled"],
  returned: [],
  cancelled: [],
};

function createCourierShipmentFixture(
  sourceSamagriOrderId: string,
  status: ShipmentStatus,
  assignedOperatorId: string,
  carrier: "india-post" | "other-courier",
  carrierName: string,
  trackingNumber: string,
  dispatchDate: string,
  extra: Partial<SyntheticCourierShipment> = {},
): SyntheticCourierShipment {
  const source = SYNTHETIC_SAMAGRI_ORDER_FIXTURES.find((order) => order.id === sourceSamagriOrderId);
  if (!source?.deliveryDestination || !isEligibleSamagriCourierFixture(source)) {
    // Historical simulated shipments can refer to an order already handed to the
    // carrier; the helper validates the fulfilment/destination/payment invariants.
    throw new Error("Courier shipment fixture must reference a synthetic domestic-delivery Samagri order");
  }
  const suffix = sourceSamagriOrderId.replace(/^SIM-SAM-/, "");
  return {
    id: `SIM-SHIP-SAM-${suffix}`,
    sourceSamagriOrderId,
    status,
    assignedOperatorId,
    carrier,
    carrierName,
    trackingNumber,
    dispatchDate,
    dispatchRecordedAt: `${dispatchDate}T08:00:00.000Z`,
    recipientLabel: `Synthetic recipient · ${sourceSamagriOrderId}`,
    destinationLabel: source.deliveryDestination.label,
    dispatchTimestamps: [{ timestamp: `${dispatchDate}T08:00:00.000Z`, actor: "Synthetic Samagri operator", role: "Samagri & Inventory", reason: "Seeded synthetic carrier handover" }],
    retryScheduleHistory: [],
    trackingUpdates: [],
    attempts: [],
    audit: [],
    ...extra,
  };
}

function isEligibleSamagriCourierFixture(order: SyntheticSamagriOrder) {
  return order.paymentStatus === "successful" &&
    (order.fulfillmentChoice === "Delivered to you" || order.fulfillmentChoice === "Distressed People");
}

export const SYNTHETIC_COURIER_SHIPMENT_FIXTURES: SyntheticCourierShipment[] = [
  createCourierShipmentFixture(
    "SIM-SAM-309",
    "out-for-delivery",
    "SIM-COURIER-OPS-01",
    "india-post",
    "India Post",
    "SIM-TRK-IN-0309",
    "2026-11-10",
    {
      trackingUpdates: [{
        id: "SIM-TRACKING-SIM-SHIP-SAM-309-1",
        carrierStatus: "Out for delivery",
        note: "Mock carrier update for rehearsal.",
        recordedAt: "2026-11-10T09:00:00.000Z",
        actor: "Synthetic courier operator A",
        role: "Delivery",
        reason: "Seeded synthetic carrier tracking update",
      }],
    },
  ),
  createCourierShipmentFixture(
    "SIM-SAM-623",
    "failed-delivery",
    "SIM-COURIER-OPS-02",
    "other-courier",
    "Sample Courier Co",
    "SIM-TRK-OT-0623",
    "2026-11-11",
    {
      dispatchTimestamps: [{ timestamp: "2026-11-11T08:00:00.000Z", actor: "Synthetic Samagri operator", role: "Samagri & Inventory", reason: "Seeded synthetic carrier handover" }],
      attempts: [{
        id: "SIM-ATTEMPT-SIM-SHIP-SAM-623-1",
        attemptedAt: "2026-11-11T09:00:00.000Z",
        outcome: "failed",
        note: "Mock recipient unavailable during simulated attempt.",
        reason: "Synthetic delivery could not be completed",
        actor: "Synthetic courier operator B",
        role: "Delivery",
      }],
    },
  ),
];

function isTerminalShipmentStatus(status: ShipmentStatus) {
  return ["delivered", "returned", "cancelled"].includes(status);
}

function assertShipmentScope(shipment: SyntheticCourierShipment, role: SandboxRole, operatorId: string) {
  if (!canPerform(role, "manage-delivery")) throw new Error("Role cannot manage courier shipments");
  if (role === "Delivery" && shipment.assignedOperatorId !== operatorId) {
    throw new Error("Delivery staff can update assigned courier shipments only");
  }
  if (role === "Delivery" && !COURIER_OPERATORS.some((operator) => operator.id === operatorId)) {
    throw new Error("Select a valid synthetic courier operator");
  }
}

export function getSyntheticCourierShipmentsForRole(
  shipments: SyntheticCourierShipment[],
  role: SandboxRole,
  operatorId: string,
): SyntheticCourierShipment[] {
  if (!canPerform(role, "view-delivery")) return [];
  if (role === "Super Administrator") return shipments;
  if (role !== "Delivery" || !COURIER_OPERATORS.some((operator) => operator.id === operatorId)) return [];
  return shipments.filter((shipment) => shipment.assignedOperatorId === operatorId);
}

export function isEligibleSamagriCourierOrder(order: SyntheticSamagriOrder): boolean {
  if (
    !order.id.startsWith("SIM-SAM-") ||
    order.status !== "ready-for-handover" ||
    order.paymentStatus !== "successful" ||
    !order.deliveryDestination ||
    order.deliveryDestination.kind !== "domestic-recipient" ||
    !order.deliveryDestination.label.startsWith("Mock ")
  ) return false;
  // Temple offering must never create a courier shipment. A Distressed People
  // order qualifies only when a domestic recipient destination is explicitly recorded.
  return order.fulfillmentChoice !== "Offer at Temple" &&
    (order.fulfillmentChoice === "Delivered to you" || order.fulfillmentChoice === "Distressed People");
}

export function getAvailableSyntheticSamagriOrderIds(
  orders: SyntheticSamagriOrder[],
  shipments: SyntheticCourierShipment[],
): string[] {
  const alreadyLinked = new Set(shipments.map((shipment) => shipment.sourceSamagriOrderId));
  return orders.filter((order) => isEligibleSamagriCourierOrder(order) && !alreadyLinked.has(order.id))
    .map((order) => order.id);
}

function validateSyntheticTrackingNumber(value?: string) {
  const trackingNumber = value?.trim() ?? "";
  if (trackingNumber && !/^SIM-TRK-[A-Z0-9-]{1,40}$/i.test(trackingNumber)) {
    throw new Error("Use a synthetic tracking number beginning SIM-TRK-; never enter a real consignment number");
  }
  return trackingNumber || undefined;
}

function validateDispatchDate(value?: string) {
  const dispatchDate = value?.trim() ?? "";
  if (dispatchDate && !/^\d{4}-\d{2}-\d{2}$/.test(dispatchDate)) {
    throw new Error("Enter a valid synthetic dispatch date");
  }
  if (dispatchDate) {
    const parsed = new Date(`${dispatchDate}T00:00:00.000Z`);
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== dispatchDate) {
      throw new Error("Enter a valid synthetic dispatch date");
    }
  }
  return dispatchDate || undefined;
}

function resolveCarrierDetails(input: CourierShipmentDetailsInput) {
  if (!["india-post", "other-courier"].includes(input.carrier)) throw new Error("Choose India Post or Other Courier");
  const carrierName = input.carrier === "india-post" ? "India Post" : input.otherCarrierName?.trim();
  if (!carrierName) throw new Error("Enter the Other Courier carrier name");
  if (carrierName.length > 80) throw new Error("Carrier name must be 80 characters or fewer");
  return {
    carrier: input.carrier,
    carrierName,
    trackingNumber: validateSyntheticTrackingNumber(input.trackingNumber),
    dispatchDate: validateDispatchDate(input.dispatchDate),
  };
}

export function createSyntheticCourierShipmentFromSamagriOrder(
  sourceOrderId: string,
  orders: SyntheticSamagriOrder[],
  existing: SyntheticCourierShipment[],
  details: CourierShipmentDetailsInput,
  assignedOperatorId: string,
  role: SandboxRole,
  actor: string,
  timestamp: string,
  reason: string,
): SyntheticCourierShipment {
  if (!canPerform(role, "assign-delivery")) throw new Error("Only Super Administrator can create and assign courier shipments");
  const actionReason = requireActionReason(reason);
  const source = orders.find((order) => order.id === sourceOrderId);
  const isKnownSyntheticOrder = SYNTHETIC_SAMAGRI_ORDER_FIXTURES.some((order) => order.id === sourceOrderId);
  if (!isKnownSyntheticOrder || !source || !isEligibleSamagriCourierOrder(source)) {
    throw new Error("A courier shipment can be created only from a paid, ready, synthetic Samagri order with an eligible domestic destination");
  }
  if (existing.some((shipment) => shipment.sourceSamagriOrderId === sourceOrderId)) {
    throw new Error("This synthetic Samagri order already has a courier shipment");
  }
  if (!COURIER_OPERATORS.some((operator) => operator.id === assignedOperatorId)) {
    throw new Error("Choose a valid synthetic courier operator");
  }
  const carrierDetails = resolveCarrierDetails(details);
  const suffix = sourceOrderId.replace(/^SIM-SAM-/, "");
  const shipment: SyntheticCourierShipment = {
    id: `SIM-SHIP-SAM-${suffix}`,
    sourceSamagriOrderId: source.id,
    status: "created",
    assignedOperatorId,
    ...carrierDetails,
    recipientLabel: `Synthetic recipient · ${source.id}`,
    destinationLabel: source.deliveryDestination!.label,
    dispatchTimestamps: [],
    retryScheduleHistory: [],
    trackingUpdates: [],
    attempts: [],
    audit: [],
  };
  return {
    ...shipment,
    audit: appendAudit(
      shipment.audit,
      role,
      actor,
      timestamp,
      "shipment.create",
      `Created ${shipment.id} for linked Samagri order ${source.id}; assigned to ${assignedOperatorId}`,
      actionReason,
    ),
  };
}

export function assignSyntheticCourierShipment(
  shipment: SyntheticCourierShipment,
  assignedOperatorId: string,
  role: SandboxRole,
  actor: string,
  timestamp: string,
  reason: string,
): SyntheticCourierShipment {
  if (!canPerform(role, "assign-delivery")) throw new Error("Only Super Administrator can reassign courier shipments");
  const actionReason = requireActionReason(reason);
  if (isTerminalShipmentStatus(shipment.status)) throw new Error("Delivered, returned, or cancelled shipment cannot be reassigned");
  if (!COURIER_OPERATORS.some((operator) => operator.id === assignedOperatorId)) {
    throw new Error("Choose a valid synthetic courier operator");
  }
  if (shipment.assignedOperatorId === assignedOperatorId) throw new Error("Shipment is already assigned to this operator");
  return {
    ...shipment,
    assignedOperatorId,
    audit: appendAudit(
      shipment.audit,
      role,
      actor,
      timestamp,
      "shipment.assignment",
      `Assigned ${shipment.id} to courier operator ${assignedOperatorId}`,
      actionReason,
    ),
  };
}

export function updateSyntheticCourierShipmentDetails(
  shipment: SyntheticCourierShipment,
  details: CourierShipmentDetailsInput,
  role: SandboxRole,
  operatorId: string,
  actor: string,
  timestamp: string,
  reason: string,
): SyntheticCourierShipment {
  assertShipmentScope(shipment, role, operatorId);
  const actionReason = requireActionReason(reason);
  if (!["created", "ready-for-dispatch"].includes(shipment.status)) {
    throw new Error("Carrier, tracking number, and dispatch date cannot be edited after dispatch");
  }
  const carrierDetails = resolveCarrierDetails(details);
  return {
    ...shipment,
    ...carrierDetails,
    audit: appendAudit(
      shipment.audit,
      role,
      actor,
      timestamp,
      "shipment.details",
      `Updated carrier or dispatch details for ${shipment.id}`,
      actionReason,
    ),
  };
}

export function recordSyntheticCourierTrackingUpdate(
  shipment: SyntheticCourierShipment,
  carrierStatus: string,
  note: string,
  role: SandboxRole,
  operatorId: string,
  actor: string,
  timestamp: string,
  reason: string,
): SyntheticCourierShipment {
  assertShipmentScope(shipment, role, operatorId);
  const actionReason = requireActionReason(reason);
  const statusText = carrierStatus.trim();
  const updateNote = note.trim();
  if (!statusText || statusText.length > 80) throw new Error("Enter a carrier status update (80 characters or fewer)");
  if (!updateNote || updateNote.length > 500) throw new Error("Enter a tracking note (500 characters or fewer)");
  const update: SyntheticCourierTrackingUpdate = {
    id: `SIM-TRACKING-${shipment.id}-${shipment.trackingUpdates.length + 1}`,
    carrierStatus: statusText,
    note: updateNote,
    recordedAt: timestamp,
    actor,
    role,
    reason: actionReason,
  };
  return {
    ...shipment,
    trackingUpdates: [...shipment.trackingUpdates, update],
    audit: appendAudit(
      shipment.audit,
      role,
      actor,
      timestamp,
      "shipment.tracking-update",
      `Recorded manual carrier update for ${shipment.id}: ${statusText}`,
      actionReason,
    ),
  };
}

export function changeSyntheticCourierShipmentStatus(
  shipment: SyntheticCourierShipment,
  status: ShipmentStatus,
  role: SandboxRole,
  operatorId: string,
  actor: string,
  timestamp: string,
  reason: string,
  attemptNote = "",
): SyntheticCourierShipment {
  assertShipmentScope(shipment, role, operatorId);
  const actionReason = requireActionReason(reason);
  if (!COURIER_SHIPMENT_TRANSITIONS[shipment.status].includes(status)) {
    throw new Error(`Shipment cannot move from ${shipment.status} to ${status}`);
  }
  if (status === "retry-scheduled") throw new Error("Use the explicit retry/reschedule action");
  if (
    shipment.status === "retry-scheduled" &&
    status === "ready-for-dispatch" &&
    (!shipment.retryScheduledFor || new Date(timestamp).getTime() < new Date(shipment.retryScheduledFor).getTime())
  ) {
    throw new Error("The scheduled retry time has not arrived");
  }
  if (status === "dispatched") {
    if (!shipment.trackingNumber || !shipment.dispatchDate) {
      throw new Error("Record a synthetic tracking number and dispatch date before marking Handed to carrier / Dispatched");
    }
  }
  const note = attemptNote.trim();
  if ((status === "failed-delivery" || status === "delivered" || status === "returned") && !note) {
    throw new Error("Record a delivery attempt or outcome note");
  }
  if (status === "failed-delivery" && !actionReason) {
    throw new Error("A reason is required for failed delivery");
  }
  const attempt: SyntheticCourierAttempt | null =
    status === "failed-delivery" || status === "delivered" || status === "returned"
      ? {
          id: `SIM-ATTEMPT-${shipment.id}-${shipment.attempts.length + 1}`,
          attemptedAt: timestamp,
          outcome: status === "delivered" ? "delivered" : status === "returned" ? "returned" : "failed",
          note,
          ...(status === "failed-delivery" ? { reason: actionReason } : {}),
          actor,
          role,
        }
      : null;
  const dispatchTimestamps = status === "dispatched"
    ? [...shipment.dispatchTimestamps, { timestamp, actor, role, reason: actionReason }]
    : shipment.dispatchTimestamps;
  return {
    ...shipment,
    status,
    ...(status === "dispatched" ? { dispatchRecordedAt: timestamp, retryScheduledFor: undefined } : {}),
    ...(status === "ready-for-dispatch" ? { retryScheduledFor: undefined } : {}),
    ...(status === "delivered" ? { deliveredAt: timestamp } : {}),
    ...(status === "returned" ? { returnedAt: timestamp } : {}),
    ...(status === "cancelled" ? { cancelledAt: timestamp } : {}),
    dispatchTimestamps,
    attempts: attempt ? [...shipment.attempts, attempt] : shipment.attempts,
    audit: appendAudit(
      shipment.audit,
      role,
      actor,
      timestamp,
      `shipment.status.${status}`,
      `Shipment ${shipment.id} status changed from ${shipment.status} to ${status}`,
      actionReason,
    ),
  };
}

export function scheduleSyntheticCourierShipmentRetry(
  shipment: SyntheticCourierShipment,
  scheduledFor: string,
  role: SandboxRole,
  operatorId: string,
  actor: string,
  timestamp: string,
  reason: string,
  note: string,
): SyntheticCourierShipment {
  assertShipmentScope(shipment, role, operatorId);
  const actionReason = requireActionReason(reason);
  const attemptNote = note.trim();
  if (!["failed-delivery", "retry-scheduled"].includes(shipment.status)) {
    throw new Error("Only failed courier shipments can be retried or rescheduled");
  }
  const parsedSchedule = new Date(scheduledFor).getTime();
  const now = new Date(timestamp).getTime();
  if (!Number.isFinite(parsedSchedule) || parsedSchedule <= now) {
    throw new Error("Choose a retry date and time in the future");
  }
  if (
    shipment.status === "retry-scheduled" &&
    shipment.retryScheduledFor &&
    new Date(shipment.retryScheduledFor).getTime() === parsedSchedule
  ) {
    throw new Error("Choose a different retry time to reschedule");
  }
  if (!attemptNote) throw new Error("Add a note for the retry or reschedule");
  const scheduleEntry = { scheduledFor, timestamp, actor, role, reason: actionReason, note: attemptNote };
  return {
    ...shipment,
    status: "retry-scheduled",
    retryScheduledFor: scheduledFor,
    retryScheduleHistory: [...shipment.retryScheduleHistory, scheduleEntry],
    audit: appendAudit(
      shipment.audit,
      role,
      actor,
      timestamp,
      "shipment.retry-scheduled",
      `${shipment.id} retry scheduled for ${scheduledFor}; linked Samagri order and mock destination retained`,
      actionReason,
    ),
  };
}

export function canPerform(role: SandboxRole, action: SandboxAction): boolean {
  return ROLE_PERMISSIONS[role]?.includes(action) ?? false;
}

export function isLowStock(item: Pick<SyntheticInventoryItem, "stockOnHand" | "lowStockThreshold">): boolean {
  return item.stockOnHand <= item.lowStockThreshold;
}

export function changeSamagriOrderStatus(
  order: SyntheticSamagriOrder,
  status: SamagriOrderStatus,
  role: SandboxRole,
  actor: string,
  timestamp: string,
  reason: string,
  linkedShipment?: SyntheticCourierShipment,
): SyntheticSamagriOrder {
  if (!canPerform(role, "manage-samagri")) throw new Error("Role cannot manage Samagri orders");
  const actionReason = requireActionReason(reason);
  if (!SAMAGRI_ORDER_TRANSITIONS[order.status].includes(status)) {
    throw new Error(`Order cannot move from ${order.status} to ${status}`);
  }
  if (status !== "cancelled" && order.paymentStatus !== "successful") {
    throw new Error("Only a successful synthetic payment can enter or continue fulfilment");
  }
  if (status === "handed-to-carrier") {
    if (
      !linkedShipment ||
      linkedShipment.sourceSamagriOrderId !== order.id ||
      !linkedShipment.dispatchRecordedAt ||
      linkedShipment.dispatchTimestamps.length === 0 ||
      !["dispatched", "in-transit", "out-for-delivery", "delivered", "failed-delivery", "retry-scheduled", "returned"].includes(linkedShipment.status)
    ) {
      throw new Error("Mark Handed to carrier only after the linked courier shipment has been dispatched");
    }
  }
  const needsCourierDelivery = order.fulfillmentChoice === "Delivered to you" ||
    (order.fulfillmentChoice === "Distressed People" && Boolean(order.deliveryDestination));
  if (status === "completed" && needsCourierDelivery && linkedShipment?.status !== "delivered") {
    throw new Error("Complete this domestic-delivery Samagri order only after its linked shipment is delivered");
  }
  return {
    ...order,
    status,
    audit: appendAudit(
      order.audit,
      role,
      actor,
      timestamp,
      "samagri.order-status",
      `Samagri order ${order.id} status changed from ${order.status} to ${status}`,
      actionReason,
    ),
  };
}

export function adjustInventoryStock(
  item: SyntheticInventoryItem,
  direction: "add" | "remove",
  quantity: number,
  role: SandboxRole,
  actor: string,
  timestamp: string,
  reason: string,
): SyntheticInventoryItem {
  if (!canPerform(role, "manage-inventory")) throw new Error("Role cannot adjust inventory");
  const actionReason = requireActionReason(reason);
  if (!Number.isSafeInteger(quantity) || quantity <= 0) throw new Error("Stock adjustment must be a positive whole number");
  const adjustment = direction === "add" ? quantity : -quantity;
  const stockOnHand = item.stockOnHand + adjustment;
  if (!Number.isSafeInteger(stockOnHand) || stockOnHand < 0) {
    throw new Error("Stock adjustment cannot make stock negative or exceed the safe integer limit");
  }
  return {
    ...item,
    stockOnHand,
    audit: appendAudit(
      item.audit,
      role,
      actor,
      timestamp,
      "inventory.stock-adjustment",
      `${direction === "add" ? "Added" : "Removed"} ${quantity} ${item.unit}; stock is now ${stockOnHand}`,
      actionReason,
    ),
  };
}

export function setInventoryLowStockThreshold(
  item: SyntheticInventoryItem,
  threshold: number,
  role: SandboxRole,
  actor: string,
  timestamp: string,
  reason: string,
): SyntheticInventoryItem {
  if (!canPerform(role, "manage-inventory")) throw new Error("Role cannot change inventory thresholds");
  const actionReason = requireActionReason(reason);
  if (!Number.isSafeInteger(threshold) || threshold < 0) {
    throw new Error("Low-stock threshold must be a whole number zero or greater");
  }
  if (threshold === item.lowStockThreshold) throw new Error("The low-stock threshold is unchanged");
  return {
    ...item,
    lowStockThreshold: threshold,
    audit: appendAudit(
      item.audit,
      role,
      actor,
      timestamp,
      "inventory.threshold-change",
      `Low-stock threshold changed from ${item.lowStockThreshold} to ${threshold}`,
      actionReason,
    ),
  };
}

export function classifyQueues(
  bookings: SyntheticBooking[],
): { confirmation: SyntheticBooking[]; notReady: SyntheticBooking[]; resolved: SyntheticBooking[] } {
  const ready: SyntheticBooking[] = [];
  const notReady: SyntheticBooking[] = [];
  const resolved: SyntheticBooking[] = [];
  bookings.forEach((booking) => {
    if (
      booking.paymentStatus === "successful" &&
      booking.bookingStatus === "awaiting-confirmation"
    ) ready.push(booking);
    else if (["confirmed", "declined", "cancelled"].includes(booking.bookingStatus)) resolved.push(booking);
    else notReady.push(booking);
  });
  return { confirmation: ready, notReady, resolved };
}

export function countCapacity(
  bookings: SyntheticBooking[],
  deity: DeitySlug,
  date: string,
  now: Date | string = new Date(),
): { booked: number; activePaymentHolds: number } {
  const instant = new Date(now).getTime();
  const matching = bookings.filter((booking) => booking.deity === deity && booking.date === date);
  const booked = matching.filter((booking) =>
    booking.paymentStatus === "successful" &&
    !["cancelled", "declined"].includes(booking.bookingStatus),
  ).length;
  const activePaymentHolds = matching.filter((booking) => {
    if (booking.bookingStatus === "cancelled" || booking.bookingStatus === "declined") return false;
    if (booking.paymentStatus === "pending") {
      return !!booking.holdExpiresAt && new Date(booking.holdExpiresAt).getTime() > instant;
    }
    if (booking.paymentStatus === "verification-pending") {
      return !!booking.verificationGraceUntil &&
        new Date(booking.verificationGraceUntil).getTime() > instant;
    }
    return false;
  }).length;
  return { booked, activePaymentHolds };
}

export function getCapacityAvailability(
  availability: AvailabilityState,
  bookings: SyntheticBooking[],
  deity: DeitySlug,
  date: string,
  now: Date | string = new Date(),
): CapacitySummary {
  const counts = countCapacity(bookings, deity, date, now);
  const capacity = availability.capacities[capacityKey(deity, date)];
  const configured = Number.isInteger(capacity) && capacity >= 0;
  const remaining = configured
    ? Math.max(0, capacity - counts.booked - counts.activePaymentHolds)
    : null;
  return {
    ...counts,
    capacity: configured ? capacity : null,
    configured,
    remaining,
    isOpen: availability.globalOpen &&
      availability.deityOpen[deity] !== false &&
      availability.dateOpen[date] !== false &&
      (!configured || (remaining ?? 0) > 0),
  };
}

export function appendAudit(
  existing: AuditEntry[],
  role: SandboxRole,
  actor: string,
  timestamp: string,
  action: string,
  change: string,
  reason?: string,
): AuditEntry[] {
  const normalizedReason = reason?.trim();
  return [...existing, {
    id: `SIM-AUDIT-${existing.length + 1}`,
    actor: actor.trim() || "Development operator",
    role,
    timestamp,
    action,
    change,
    ...(normalizedReason ? { reason: normalizedReason } : {}),
    detail: `${action}: ${change}`,
  }];
}

function requireActionReason(reason: string) {
  const normalized = reason.trim();
  if (!normalized) throw new Error("Enter a reason for this sensitive action");
  return normalized;
}

export function proposeAlternativeDates(
  booking: SyntheticBooking,
  dates: string[],
  role: SandboxRole,
  actor: string,
  timestamp: string,
  reason: string,
): SyntheticBooking {
  if (!canPerform(role, "propose-alternatives")) throw new Error("Role cannot propose alternatives");
  const actionReason = requireActionReason(reason);
  if (booking.paymentStatus !== "successful" || booking.bookingStatus !== "awaiting-confirmation") {
    throw new Error("Only successful synthetic payment outcomes awaiting confirmation can receive alternatives");
  }
  if (dates.some(date => !isCalendarDate(date) || date === booking.date)) {
    throw new Error("Every alternative must be a valid calendar date different from the requested date");
  }
  const options = [...new Set(dates)];
  if (!options.length) throw new Error("Add at least one valid option date");
  return {
    ...booking,
    alternativeDates: options,
    bookingStatus: "alternatives-offered",
    audit: appendAudit(booking.audit, role, actor, timestamp, "booking.propose-alternatives", `Offered ${options.length} date(s)`, actionReason),
  };
}

export function respondToAlternativeDate(
  booking: SyntheticBooking,
  response: string | "decline-all",
  timestamp: string,
): SyntheticBooking {
  if (booking.bookingStatus !== "alternatives-offered") throw new Error("No alternative offer is awaiting a response");
  if (booking.paymentStatus !== "successful") throw new Error("A successful payment outcome is required to respond to date alternatives");
  if (response === "decline-all") {
    return {
      ...booking,
      bookingStatus: "cancelled",
      alternativeDates: [],
      audit: appendAudit(booking.audit, "Guest", "Synthetic devotee", timestamp, "booking.alternatives-declined", "Booking marked cancelled", "Devotee declined all offered dates"),
    };
  }
  if (!booking.alternativeDates.includes(response)) throw new Error("Response must match an offered date");
  return {
    ...booking,
    date: response,
    bookingStatus: "awaiting-confirmation",
    alternativeDates: [],
    audit: appendAudit(booking.audit, "Guest", "Synthetic devotee", timestamp, "booking.alternative-accepted", `Date changed to ${response}`, "Devotee explicitly selected this offered date"),
  };
}

export function confirmBooking(
  booking: SyntheticBooking,
  role: SandboxRole,
  actor: string,
  timestamp: string,
  reason: string,
): SyntheticBooking {
  if (!canPerform(role, "confirm-booking")) throw new Error("Role cannot confirm puja");
  const actionReason = requireActionReason(reason);
  if (booking.paymentStatus !== "successful" || booking.bookingStatus !== "awaiting-confirmation") {
    throw new Error("Only successful synthetic payment outcomes awaiting confirmation can be confirmed");
  }
  return {
    ...booking,
    bookingStatus: "confirmed",
    audit: appendAudit(booking.audit, role, actor, timestamp, "booking.confirm", "Status changed to confirmed", actionReason),
  };
}

export function declineBooking(
  booking: SyntheticBooking,
  role: SandboxRole,
  actor: string,
  timestamp: string,
  reason: string,
): SyntheticBooking {
  if (!canPerform(role, "decline-booking")) throw new Error("Role cannot decline puja");
  const actionReason = requireActionReason(reason);
  if (booking.paymentStatus !== "successful" || booking.bookingStatus !== "awaiting-confirmation") {
    throw new Error("Only ready synthetic requests can be declined");
  }
  return {
    ...booking,
    bookingStatus: "declined",
    audit: appendAudit(booking.audit, role, actor, timestamp, "booking.decline", "Status changed to declined", actionReason),
  };
}

export function changeSyntheticPayment(
  booking: SyntheticBooking,
  paymentStatus: PaymentStatus,
  role: SandboxRole,
  actor: string,
  timestamp: string,
  reason: string,
): SyntheticBooking {
  if (!canPerform(role, "change-payment")) throw new Error("Role cannot change synthetic payment outcomes");
  const actionReason = requireActionReason(reason);
  const bookingStatus = paymentStatus === "successful" &&
    ["awaiting-payment", "payment-verification-pending"].includes(booking.bookingStatus)
    ? "awaiting-confirmation"
    : booking.bookingStatus;
  return {
    ...booking,
    paymentStatus,
    bookingStatus,
    audit: appendAudit(booking.audit, role, actor, timestamp, "payment.synthetic-status-change", `Payment status changed to ${paymentStatus}`, actionReason),
  };
}

function isValidTimestamp(value: string): boolean {
  return value.trim() !== "" && Number.isFinite(new Date(value).getTime());
}

function samePaymentEventPayload(
  existing: SyntheticPaymentJournalEvent,
  candidate: SyntheticPaymentJournalEvent,
): boolean {
  return existing.eventId === candidate.eventId &&
    existing.sourceType === candidate.sourceType &&
    existing.sourceOrderReference === candidate.sourceOrderReference &&
    existing.paymentReference === candidate.paymentReference &&
    existing.eventType === candidate.eventType &&
    existing.paymentStatus === candidate.paymentStatus &&
    existing.amountMinor === candidate.amountMinor &&
    existing.currency === candidate.currency &&
    existing.eventTimestamp === candidate.eventTimestamp &&
    existing.notes === candidate.notes;
}

export function recordSyntheticPaymentJournalEvent(
  bookings: SyntheticBooking[],
  events: SyntheticPaymentJournalEvent[],
  input: SyntheticPaymentJournalInput,
  role: SandboxRole,
  actor: string,
  recordedTimestamp: string,
  reason: string,
): SyntheticPaymentJournalResult {
  if (!canPerform(role, "change-payment")) {
    throw new Error("Role cannot record synthetic payment events");
  }
  const actionReason = requireActionReason(reason);
  const cleanActor = actor.trim();
  if (!cleanActor) throw new Error("A simulated actor label is required");
  if (!/^SIM-PAY-EVT-[A-Za-z0-9][A-Za-z0-9-]{0,35}$/.test(input.eventId)) {
    throw new Error("Use a synthetic event ID beginning SIM-PAY-EVT-");
  }
  if (!["pending", "verification-pending", "successful", "failed", "refunded"].includes(input.paymentStatus)) {
    throw new Error("Unsupported synthetic payment outcome");
  }
  if (!isValidTimestamp(input.eventTimestamp) || !isValidTimestamp(recordedTimestamp)) {
    throw new Error("Event and recorded timestamps must be valid");
  }
  const source = SYNTHETIC_PAYMENT_SOURCE_FIXTURES.find(
    item => item.sourceOrderReference === input.sourceOrderReference,
  );
  if (!source) throw new Error("Choose an existing synthetic Puja payment fixture");
  const booking = bookings.find(item => item.id === source.sourceOrderReference);
  if (!booking) throw new Error("The synthetic Puja source record is unavailable");

  const candidate: SyntheticPaymentJournalEvent = {
    eventId: input.eventId.trim(),
    sourceType: source.sourceType,
    sourceOrderReference: source.sourceOrderReference,
    paymentReference: source.paymentReference,
    eventType: input.paymentStatus === "refunded" ? "refund-outcome" : "payment-outcome",
    paymentStatus: input.paymentStatus,
    amountMinor: source.amountMinor,
    currency: source.currency,
    eventTimestamp: new Date(input.eventTimestamp).toISOString(),
    recordedTimestamp: new Date(recordedTimestamp).toISOString(),
    actor: cleanActor,
    role,
    reason: actionReason,
    notes: input.notes?.trim() || undefined,
  };

  const existing = events.find(event => event.eventId === candidate.eventId);
  if (existing) {
    return {
      kind: samePaymentEventPayload(existing, candidate) ? "duplicate" : "conflict",
      event: existing,
      booking,
      events,
    };
  }

  const updatedBooking = changeSyntheticPayment(
    booking,
    candidate.paymentStatus,
    role,
    cleanActor,
    candidate.recordedTimestamp,
    actionReason,
  );
  return {
    kind: "recorded",
    event: candidate,
    booking: updatedBooking,
    events: [...events, candidate],
  };
}

export interface SyntheticPaymentJournalFilters {
  sourceType: "all" | "puja-booking";
  paymentStatus: "all" | SyntheticPaymentEventStatus;
  eventType: "all" | SyntheticPaymentEventType;
  reference: string;
}

export function filterSyntheticPaymentJournal(
  events: SyntheticPaymentJournalEvent[],
  filters: SyntheticPaymentJournalFilters,
): SyntheticPaymentJournalEvent[] {
  const reference = filters.reference.trim().toLowerCase();
  return events.filter(event =>
    (filters.sourceType === "all" || event.sourceType === filters.sourceType) &&
    (filters.paymentStatus === "all" || event.paymentStatus === filters.paymentStatus) &&
    (filters.eventType === "all" || event.eventType === filters.eventType) &&
    (!reference || [
      event.eventId,
      event.sourceOrderReference,
      event.paymentReference,
    ].some(value => value.toLowerCase().includes(reference))),
  );
}

function sameSamagriPaymentEventPayload(
  existing: SyntheticSamagriPaymentJournalEvent,
  candidate: SyntheticSamagriPaymentJournalEvent,
): boolean {
  return existing.eventId === candidate.eventId &&
    existing.sourceType === candidate.sourceType &&
    existing.sourceOrderReference === candidate.sourceOrderReference &&
    existing.paymentReference === candidate.paymentReference &&
    existing.eventType === candidate.eventType &&
    existing.paymentStatus === candidate.paymentStatus &&
    existing.amountMinor === candidate.amountMinor &&
    existing.currency === candidate.currency &&
    existing.eventTimestamp === candidate.eventTimestamp &&
    existing.notes === candidate.notes;
}

export function recordSyntheticSamagriPaymentJournalEvent(
  orders: SyntheticSamagriOrder[],
  events: SyntheticSamagriPaymentJournalEvent[],
  input: SyntheticSamagriPaymentJournalInput,
  role: SandboxRole,
  actor: string,
  recordedTimestamp: string,
  reason: string,
): SyntheticSamagriPaymentJournalResult {
  if (!canPerform(role, "change-payment")) {
    throw new Error("Role cannot record synthetic Samagri payment events");
  }
  const actionReason = requireActionReason(reason);
  const cleanActor = actor.trim();
  if (!cleanActor) throw new Error("A simulated actor label is required");
  const eventId = input.eventId.trim();
  if (!/^SIM-SAM-PAY-EVT-[A-Za-z0-9][A-Za-z0-9-]{0,35}$/.test(eventId)) {
    throw new Error("Use a synthetic event ID beginning SIM-SAM-PAY-EVT-");
  }
  if (!["pending", "verification-pending", "successful", "failed", "refunded"].includes(input.paymentStatus)) {
    throw new Error("Unsupported synthetic Samagri payment outcome");
  }
  if (!isValidTimestamp(input.eventTimestamp) || !isValidTimestamp(recordedTimestamp)) {
    throw new Error("Event and recorded timestamps must be valid");
  }

  const sourceOrderReference = input.sourceOrderReference.trim();
  const sourceFixture = SYNTHETIC_SAMAGRI_ORDER_FIXTURES.find(
    item => item.id === sourceOrderReference && item.id.startsWith("SIM-SAM-"),
  );
  if (!sourceFixture) throw new Error("Choose an existing synthetic Samagri payment fixture");
  const order = orders.find(item => item.id === sourceFixture.id);
  if (!order) throw new Error("The synthetic Samagri source order is unavailable");

  const candidate: SyntheticSamagriPaymentJournalEvent = {
    eventId,
    sourceType: "samagri-order",
    sourceOrderReference: sourceFixture.id,
    paymentReference: sourceFixture.paymentReference,
    eventType: input.paymentStatus === "refunded" ? "refund-outcome" : "payment-outcome",
    paymentStatus: input.paymentStatus,
    amountMinor: sourceFixture.paymentAmountMinor,
    currency: sourceFixture.paymentCurrency,
    eventTimestamp: new Date(input.eventTimestamp).toISOString(),
    recordedTimestamp: new Date(recordedTimestamp).toISOString(),
    actor: cleanActor,
    role,
    reason: actionReason,
    notes: input.notes?.trim() || undefined,
  };

  const existing = events.find(event => event.eventId === candidate.eventId);
  if (existing) {
    const existingOrder = orders.find(item => item.id === existing.sourceOrderReference);
    if (!existingOrder) throw new Error("The original synthetic Samagri source order is unavailable");
    return {
      kind: sameSamagriPaymentEventPayload(existing, candidate) ? "duplicate" : "conflict",
      event: existing,
      order: existingOrder,
      events,
    };
  }

  // This reconciliation changes only the source order's payment status. Its
  // order, stock, courier shipment, and fulfilment states are not coupled here.
  const updatedOrder: SyntheticSamagriOrder = {
    ...order,
    paymentStatus: candidate.paymentStatus,
  };
  return {
    kind: "recorded",
    event: candidate,
    order: updatedOrder,
    events: [...events, candidate],
  };
}

export function filterSyntheticSamagriPaymentJournal(
  events: SyntheticSamagriPaymentJournalEvent[],
  filters: SyntheticSamagriPaymentJournalFilters,
): SyntheticSamagriPaymentJournalEvent[] {
  const reference = filters.reference.trim().toLowerCase();
  return events.filter(event =>
    (filters.paymentStatus === "all" || event.paymentStatus === filters.paymentStatus) &&
    (filters.eventType === "all" || event.eventType === filters.eventType) &&
    (!reference || [
      event.eventId,
      event.sourceOrderReference,
      event.paymentReference,
    ].some(value => value.toLowerCase().includes(reference))),
  );
}

export function setGlobalAvailability(
  availability: AvailabilityState,
  open: boolean,
  role: SandboxRole,
  reason: string,
): AvailabilityState {
  if (!canPerform(role, "manage-availability")) throw new Error("Role cannot manage availability");
  requireActionReason(reason);
  return { ...availability, globalOpen: open };
}

export function setDeityAvailability(
  availability: AvailabilityState,
  deity: DeitySlug,
  open: boolean,
  role: SandboxRole,
  reason: string,
): AvailabilityState {
  if (!canPerform(role, "manage-availability")) throw new Error("Role cannot manage availability");
  requireActionReason(reason);
  return { ...availability, deityOpen: { ...availability.deityOpen, [deity]: open } };
}

export function setDateAvailability(
  availability: AvailabilityState,
  date: string,
  open: boolean,
  role: SandboxRole,
  reason: string,
): AvailabilityState {
  if (!canPerform(role, "manage-availability")) throw new Error("Role cannot manage availability");
  requireActionReason(reason);
  if (!isCalendarDate(date)) throw new Error("Enter a valid calendar date");
  return { ...availability, dateOpen: { ...availability.dateOpen, [date]: open } };
}

export function setDateCapacity(
  availability: AvailabilityState,
  deity: DeitySlug,
  date: string,
  capacity: number | null,
  role: SandboxRole,
  reason: string,
): AvailabilityState {
  if (!canPerform(role, "manage-availability")) throw new Error("Role cannot manage availability");
  requireActionReason(reason);
  if (!isCalendarDate(date)) throw new Error("Enter a valid calendar date");
  if (capacity !== null && (!Number.isSafeInteger(capacity) || capacity < 0)) {
    throw new Error("Capacity must be an integer zero or greater");
  }
  const capacities = { ...availability.capacities };
  const key = capacityKey(deity, date);
  if (capacity === null) delete capacities[key];
  else capacities[key] = capacity;
  return { ...availability, capacities };
}

export function getAuditHistory(bookings: SyntheticBooking[]): AuditEntry[] {
  return bookings.flatMap((booking) => booking.audit.map((entry) => ({ ...entry, detail: `${booking.id} · ${entry.detail}` })))
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp));
}

export function archiveAuditForReset(
  existing: AuditEntry[],
  bookings: SyntheticBooking[],
  role: SandboxRole,
  actor: string,
  timestamp: string,
  reason: string,
): AuditEntry[] {
  const timestampId = timestamp.replace(/\D/g, "");
  const archived = getAuditHistory(bookings).map((entry, index) => ({
    ...entry,
    id: `SIM-ARCHIVE-${timestampId}-${index + 1}`,
  }));
  const preserved = [...existing, ...archived];
  const reset = appendAudit(
    preserved,
    role,
    actor,
    timestamp,
    "sandbox.reset",
    "Reset synthetic rehearsal state",
    reason,
  ).at(-1)!;
  return [...preserved, reset];
}
