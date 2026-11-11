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
  | "handed-over"
  | "dispatched"
  | "completed"
  | "cancelled";
export type DeliveryStatus =
  | "assigned"
  | "ready-for-dispatch"
  | "dispatched"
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

export interface SyntheticSamagriOrder {
  id: string;
  status: SamagriOrderStatus;
  paymentStatus: PaymentStatus;
  createdAt: string;
  items: { inventoryItemId: string; quantity: number }[];
  audit: AuditEntry[];
}

export interface SyntheticInventoryItem {
  id: string;
  name: string;
  unit: string;
  stockOnHand: number;
  lowStockThreshold: number;
  audit: AuditEntry[];
}

export interface SyntheticDeliverySourceOrder {
  id: string;
  eligibleForDelivery: true;
  recipientLabel: string;
  destinationLabel: string;
}

export interface SyntheticDeliveryStaff {
  id: string;
  label: string;
}

export interface SyntheticDeliveryAttempt {
  id: string;
  attemptedAt: string;
  outcome: "delivered" | "failed";
  note: string;
  reason?: string;
  actor: string;
  role: SandboxRole;
}

export interface SyntheticDelivery {
  id: string;
  sourceSyntheticOrderId: string;
  status: DeliveryStatus;
  assignedStaffId: string;
  recipientLabel: string;
  destinationLabel: string;
  dispatchTimestamps: { timestamp: string; actor: string; role: SandboxRole; reason: string }[];
  deliveredAt?: string;
  returnedAt?: string;
  cancelledAt?: string;
  retryScheduledFor?: string;
  retryScheduleHistory: { scheduledFor: string; timestamp: string; actor: string; role: SandboxRole; reason: string; note: string }[];
  attempts: SyntheticDeliveryAttempt[];
  audit: AuditEntry[];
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
    createdAt: "2026-11-09T09:15:00.000Z",
    items: [{ inventoryItemId: "SIM-INV-01", quantity: 2 }, { inventoryItemId: "SIM-INV-02", quantity: 1 }],
    audit: [],
  },
  {
    id: "SIM-SAM-204",
    status: "preparing",
    paymentStatus: "successful",
    createdAt: "2026-11-09T11:40:00.000Z",
    items: [{ inventoryItemId: "SIM-INV-03", quantity: 1 }, { inventoryItemId: "SIM-INV-04", quantity: 1 }],
    audit: [],
  },
  {
    id: "SIM-SAM-309",
    status: "ready-for-handover",
    paymentStatus: "successful",
    createdAt: "2026-11-10T07:20:00.000Z",
    items: [{ inventoryItemId: "SIM-INV-02", quantity: 2 }],
    audit: [],
  },
  {
    id: "SIM-SAM-412",
    status: "dispatched",
    paymentStatus: "successful",
    createdAt: "2026-11-10T13:05:00.000Z",
    items: [{ inventoryItemId: "SIM-INV-01", quantity: 1 }, { inventoryItemId: "SIM-INV-04", quantity: 2 }],
    audit: [],
  },
  {
    id: "SIM-SAM-518",
    status: "received",
    paymentStatus: "pending",
    createdAt: "2026-11-11T08:30:00.000Z",
    items: [{ inventoryItemId: "SIM-INV-03", quantity: 1 }],
    audit: [],
  },
];

export const SAMAGRI_ORDER_TRANSITIONS: Record<SamagriOrderStatus, SamagriOrderStatus[]> = {
  received: ["preparing", "cancelled"],
  preparing: ["packing", "cancelled"],
  packing: ["ready-for-handover", "cancelled"],
  "ready-for-handover": ["handed-over", "dispatched", "cancelled"],
  "handed-over": ["completed"],
  dispatched: ["completed"],
  completed: [],
  cancelled: [],
};

export const DELIVERY_STAFF_FIXTURES: SyntheticDeliveryStaff[] = [
  { id: "SIM-DELIVERY-STAFF-01", label: "Synthetic delivery staff A" },
  { id: "SIM-DELIVERY-STAFF-02", label: "Synthetic delivery staff B" },
];

export const SYNTHETIC_DELIVERY_SOURCE_ORDERS: SyntheticDeliverySourceOrder[] = [
  { id: "SIM-ORDER-DEL-101", eligibleForDelivery: true, recipientLabel: "Synthetic recipient A", destinationLabel: "Mock House 101 · Demo Lane · Sample City · 000000" },
  { id: "SIM-ORDER-DEL-204", eligibleForDelivery: true, recipientLabel: "Synthetic recipient B", destinationLabel: "Mock House 204 · Demo Lane · Sample City · 000000" },
  { id: "SIM-ORDER-DEL-309", eligibleForDelivery: true, recipientLabel: "Synthetic recipient C", destinationLabel: "Mock House 309 · Demo Lane · Sample City · 000000" },
  { id: "SIM-ORDER-DEL-412", eligibleForDelivery: true, recipientLabel: "Synthetic recipient D", destinationLabel: "Mock House 412 · Demo Lane · Sample City · 000000" },
  { id: "SIM-ORDER-DEL-518", eligibleForDelivery: true, recipientLabel: "Synthetic recipient E", destinationLabel: "Mock House 518 · Demo Lane · Sample City · 000000" },
  { id: "SIM-ORDER-DEL-619", eligibleForDelivery: true, recipientLabel: "Synthetic recipient F", destinationLabel: "Mock House 619 · Demo Lane · Sample City · 000000" },
  { id: "SIM-ORDER-DEL-720", eligibleForDelivery: true, recipientLabel: "Synthetic recipient G", destinationLabel: "Mock House 720 · Demo Lane · Sample City · 000000" },
];

function createDeliveryFixture(
  sourceOrderId: string,
  status: DeliveryStatus,
  assignedStaffId: string,
  extra: Partial<SyntheticDelivery> = {},
): SyntheticDelivery {
  const source = SYNTHETIC_DELIVERY_SOURCE_ORDERS.find((order) => order.id === sourceOrderId);
  if (!source) throw new Error("Delivery fixture source must be synthetic and explicitly eligible");
  const suffix = sourceOrderId.split("-").at(-1);
  if (!suffix) throw new Error("Synthetic delivery source ID is malformed");
  return {
    id: `SIM-DEL-${suffix}`,
    sourceSyntheticOrderId: source.id,
    status,
    assignedStaffId,
    recipientLabel: source.recipientLabel,
    destinationLabel: source.destinationLabel,
    dispatchTimestamps: [],
    retryScheduleHistory: [],
    attempts: [],
    audit: [],
    ...extra,
  };
}

export const SYNTHETIC_DELIVERY_FIXTURES: SyntheticDelivery[] = [
  createDeliveryFixture("SIM-ORDER-DEL-101", "assigned", "SIM-DELIVERY-STAFF-01"),
  createDeliveryFixture("SIM-ORDER-DEL-204", "ready-for-dispatch", "SIM-DELIVERY-STAFF-02"),
  createDeliveryFixture("SIM-ORDER-DEL-309", "out-for-delivery", "SIM-DELIVERY-STAFF-01", {
    dispatchTimestamps: [{ timestamp: "2026-11-10T08:05:00.000Z", actor: "Synthetic delivery staff A", role: "Delivery", reason: "Rehearse dispatch" }],
  }),
  createDeliveryFixture("SIM-ORDER-DEL-412", "failed-delivery", "SIM-DELIVERY-STAFF-02", {
    dispatchTimestamps: [{ timestamp: "2026-11-10T09:10:00.000Z", actor: "Synthetic delivery staff B", role: "Delivery", reason: "Rehearse dispatch" }],
    attempts: [{ id: "SIM-DEL-ATTEMPT-412-1", attemptedAt: "2026-11-10T10:20:00.000Z", outcome: "failed", note: "Mock gate access unavailable", reason: "Synthetic delivery could not be completed", actor: "Synthetic delivery staff B", role: "Delivery" }],
  }),
  createDeliveryFixture("SIM-ORDER-DEL-518", "delivered", "SIM-DELIVERY-STAFF-01", {
    dispatchTimestamps: [{ timestamp: "2026-11-10T07:00:00.000Z", actor: "Synthetic delivery staff A", role: "Delivery", reason: "Rehearse dispatch" }],
    deliveredAt: "2026-11-10T09:30:00.000Z",
    attempts: [{ id: "SIM-DEL-ATTEMPT-518-1", attemptedAt: "2026-11-10T09:30:00.000Z", outcome: "delivered", note: "Mock delivery confirmation", actor: "Synthetic delivery staff A", role: "Delivery" }],
  }),
  createDeliveryFixture("SIM-ORDER-DEL-619", "returned", "SIM-DELIVERY-STAFF-02", {
    dispatchTimestamps: [{ timestamp: "2026-11-09T07:20:00.000Z", actor: "Synthetic delivery staff B", role: "Delivery", reason: "Rehearse dispatch" }],
    returnedAt: "2026-11-10T12:00:00.000Z",
  }),
];

export const DELIVERY_STATUS_TRANSITIONS: Record<DeliveryStatus, DeliveryStatus[]> = {
  assigned: ["ready-for-dispatch", "cancelled"],
  "ready-for-dispatch": ["dispatched", "cancelled"],
  dispatched: ["out-for-delivery", "returned", "cancelled"],
  "out-for-delivery": ["delivered", "failed-delivery"],
  delivered: [],
  "failed-delivery": ["retry-scheduled", "returned", "cancelled"],
  "retry-scheduled": ["ready-for-dispatch", "cancelled"],
  returned: [],
  cancelled: [],
};

function isTerminalDeliveryStatus(status: DeliveryStatus) {
  return ["delivered", "returned", "cancelled"].includes(status);
}

function assertDeliveryScope(delivery: SyntheticDelivery, role: SandboxRole, staffId: string) {
  if (!canPerform(role, "manage-delivery")) throw new Error("Role cannot manage deliveries");
  if (role === "Delivery" && delivery.assignedStaffId !== staffId) {
    throw new Error("Delivery staff can update assigned deliveries only");
  }
  if (role === "Delivery" && !DELIVERY_STAFF_FIXTURES.some((staff) => staff.id === staffId)) {
    throw new Error("Select a valid synthetic delivery staff identity");
  }
}

export function getSyntheticDeliveriesForRole(
  deliveries: SyntheticDelivery[],
  role: SandboxRole,
  staffId: string,
): SyntheticDelivery[] {
  if (!canPerform(role, "view-delivery")) return [];
  if (role === "Super Administrator") return deliveries;
  if (role !== "Delivery" || !DELIVERY_STAFF_FIXTURES.some((staff) => staff.id === staffId)) return [];
  return deliveries.filter((delivery) => delivery.assignedStaffId === staffId);
}

export function getAvailableSyntheticDeliverySourceIds(deliveries: SyntheticDelivery[]): string[] {
  const assignedSources = new Set(deliveries.map((delivery) => delivery.sourceSyntheticOrderId));
  return SYNTHETIC_DELIVERY_SOURCE_ORDERS
    .filter((source) => !assignedSources.has(source.id))
    .map((source) => source.id);
}

export function createSyntheticDeliveryFromEligibleOrder(
  sourceOrderId: string,
  existing: SyntheticDelivery[],
  assignedStaffId: string,
  role: SandboxRole,
  actor: string,
  timestamp: string,
  reason: string,
): SyntheticDelivery {
  if (!canPerform(role, "assign-delivery")) throw new Error("Only Super Administrator can create or assign deliveries");
  const actionReason = requireActionReason(reason);
  const source = SYNTHETIC_DELIVERY_SOURCE_ORDERS.find((order) => order.id === sourceOrderId);
  if (!source?.eligibleForDelivery) throw new Error("Delivery can be created only from an explicitly eligible synthetic order");
  if (existing.some((delivery) => delivery.sourceSyntheticOrderId === sourceOrderId)) {
    throw new Error("This synthetic order already has a delivery");
  }
  if (!DELIVERY_STAFF_FIXTURES.some((staff) => staff.id === assignedStaffId)) {
    throw new Error("Choose a valid synthetic delivery staff member");
  }
  const delivery = createDeliveryFixture(sourceOrderId, "assigned", assignedStaffId);
  return {
    ...delivery,
    audit: appendAudit(
      delivery.audit,
      role,
      actor,
      timestamp,
      "delivery.create-assign",
      `Created synthetic delivery ${delivery.id} for ${sourceOrderId} and assigned it`,
      actionReason,
    ),
  };
}

export function assignSyntheticDelivery(
  delivery: SyntheticDelivery,
  assignedStaffId: string,
  role: SandboxRole,
  actor: string,
  timestamp: string,
  reason: string,
): SyntheticDelivery {
  if (!canPerform(role, "assign-delivery")) throw new Error("Only Super Administrator can assign deliveries");
  const actionReason = requireActionReason(reason);
  if (isTerminalDeliveryStatus(delivery.status)) throw new Error("Completed, returned, or cancelled delivery cannot be reassigned");
  if (!DELIVERY_STAFF_FIXTURES.some((staff) => staff.id === assignedStaffId)) {
    throw new Error("Choose a valid synthetic delivery staff member");
  }
  if (delivery.assignedStaffId === assignedStaffId) throw new Error("Delivery is already assigned to this staff member");
  return {
    ...delivery,
    assignedStaffId,
    audit: appendAudit(
      delivery.audit,
      role,
      actor,
      timestamp,
      "delivery.assignment",
      `Assigned ${delivery.id} to ${assignedStaffId}`,
      actionReason,
    ),
  };
}

export function changeSyntheticDeliveryStatus(
  delivery: SyntheticDelivery,
  status: DeliveryStatus,
  role: SandboxRole,
  staffId: string,
  actor: string,
  timestamp: string,
  reason: string,
  attemptNote = "",
): SyntheticDelivery {
  assertDeliveryScope(delivery, role, staffId);
  const actionReason = requireActionReason(reason);
  if (!DELIVERY_STATUS_TRANSITIONS[delivery.status].includes(status)) {
    throw new Error(`Delivery cannot move from ${delivery.status} to ${status}`);
  }
  if (status === "retry-scheduled") throw new Error("Use the explicit retry/reschedule action");
  if (
    delivery.status === "retry-scheduled" &&
    status === "ready-for-dispatch" &&
    (!delivery.retryScheduledFor || new Date(timestamp).getTime() < new Date(delivery.retryScheduledFor).getTime())
  ) {
    throw new Error("The scheduled retry time has not arrived");
  }
  const note = attemptNote.trim();
  if ((status === "failed-delivery" || status === "delivered") && !note) {
    throw new Error("Record a delivery attempt note");
  }
  if (status === "failed-delivery" && !actionReason) {
    throw new Error("A reason is required for failed delivery");
  }
  const attempt: SyntheticDeliveryAttempt | null =
    status === "failed-delivery" || status === "delivered"
      ? {
          id: `SIM-DEL-ATTEMPT-${delivery.id}-${delivery.attempts.length + 1}`,
          attemptedAt: timestamp,
          outcome: status === "delivered" ? "delivered" : "failed",
          note,
          ...(status === "failed-delivery" ? { reason: actionReason } : {}),
          actor,
          role,
        }
      : null;
  const dispatchTimestamps = status === "dispatched"
    ? [...delivery.dispatchTimestamps, { timestamp, actor, role, reason: actionReason }]
    : delivery.dispatchTimestamps;
  return {
    ...delivery,
    status,
    ...(status === "dispatched" ? { retryScheduledFor: undefined } : {}),
    ...(status === "ready-for-dispatch" ? { retryScheduledFor: undefined } : {}),
    ...(status === "delivered" ? { deliveredAt: timestamp } : {}),
    ...(status === "returned" ? { returnedAt: timestamp } : {}),
    ...(status === "cancelled" ? { cancelledAt: timestamp } : {}),
    dispatchTimestamps,
    attempts: attempt ? [...delivery.attempts, attempt] : delivery.attempts,
    audit: appendAudit(
      delivery.audit,
      role,
      actor,
      timestamp,
      `delivery.status.${status}`,
      `Delivery status changed from ${delivery.status} to ${status}`,
      actionReason,
    ),
  };
}

export function scheduleSyntheticDeliveryRetry(
  delivery: SyntheticDelivery,
  scheduledFor: string,
  role: SandboxRole,
  staffId: string,
  actor: string,
  timestamp: string,
  reason: string,
  note: string,
): SyntheticDelivery {
  assertDeliveryScope(delivery, role, staffId);
  const actionReason = requireActionReason(reason);
  const attemptNote = note.trim();
  if (!["failed-delivery", "retry-scheduled"].includes(delivery.status)) {
    throw new Error("Only failed deliveries can be retried or rescheduled");
  }
  const parsedSchedule = new Date(scheduledFor).getTime();
  const now = new Date(timestamp).getTime();
  if (!Number.isFinite(parsedSchedule) || parsedSchedule <= now) {
    throw new Error("Choose a retry date and time in the future");
  }
  if (
    delivery.status === "retry-scheduled" &&
    delivery.retryScheduledFor &&
    new Date(delivery.retryScheduledFor).getTime() === parsedSchedule
  ) {
    throw new Error("Choose a different retry time to reschedule");
  }
  if (!attemptNote) throw new Error("Add a note for the retry or reschedule");
  const scheduleEntry = { scheduledFor, timestamp, actor, role, reason: actionReason, note: attemptNote };
  return {
    ...delivery,
    status: "retry-scheduled",
    retryScheduledFor: scheduledFor,
    retryScheduleHistory: [...delivery.retryScheduleHistory, scheduleEntry],
    audit: appendAudit(
      delivery.audit,
      role,
      actor,
      timestamp,
      "delivery.retry-scheduled",
      `${delivery.id} retry scheduled for ${scheduledFor}; selected order and destination retained`,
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
): SyntheticSamagriOrder {
  if (!canPerform(role, "manage-samagri")) throw new Error("Role cannot manage Samagri orders");
  const actionReason = requireActionReason(reason);
  if (!SAMAGRI_ORDER_TRANSITIONS[order.status].includes(status)) {
    throw new Error(`Order cannot move from ${order.status} to ${status}`);
  }
  if (status !== "cancelled" && order.paymentStatus !== "successful") {
    throw new Error("Only a successful synthetic payment can enter or continue fulfilment");
  }
  return {
    ...order,
    status,
    audit: appendAudit(order.audit, role, actor, timestamp, "samagri.order-status", `Order status changed from ${order.status} to ${status}`, actionReason),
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
