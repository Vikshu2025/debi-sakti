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
