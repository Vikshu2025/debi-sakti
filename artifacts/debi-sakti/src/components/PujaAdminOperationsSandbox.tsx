import React, { useMemo, useState } from "react";
import {
  Activity, Boxes, CalendarDays, Check, ChevronDown, CircleAlert, Clock3, LockKeyhole,
  RotateCcw, ShieldCheck, SlidersHorizontal, Truck, X,
} from "lucide-react";
import {
  ACCESS_TEST_STATES, AvailabilityState, AuditEntry, DEITY_SLUGS, DeitySlug,
  CourierShipmentDetailsInput, OPERATIONAL_ROLES, SyntheticCourierShipment, SyntheticSamagriOrder,
  SyntheticPaymentJournalEvent, SyntheticPaymentJournalInput,
  SyntheticSamagriPaymentJournalEvent, SyntheticSamagriPaymentJournalInput,
  SandboxRole, SyntheticBooking, SyntheticInventoryItem,
  COURIER_OPERATORS, SYNTHETIC_COURIER_SHIPMENT_FIXTURES, SYNTHETIC_FIXTURES,
  SYNTHETIC_INVENTORY_FIXTURES, SYNTHETIC_PAYMENT_SOURCE_FIXTURES, SYNTHETIC_SAMAGRI_ORDER_FIXTURES,
  canPerform, createSyntheticCourierShipmentFromSamagriOrder,
  appendAudit, archiveAuditForReset, capacityKey, classifyQueues, confirmBooking, countCapacity, declineBooking, getAuditHistory,
  getAvailableSyntheticSamagriOrderIds, getCapacityAvailability, getSyntheticCourierShipmentsForRole,
  recordSyntheticPaymentJournalEvent, recordSyntheticSamagriPaymentJournalEvent,
  proposeAlternativeDates, respondToAlternativeDate,
  setDateAvailability, setDateCapacity, setDeityAvailability, setGlobalAvailability,
} from "./puja-admin-operations-model";
import SamagriInventoryWorkspace from "./SamagriInventoryWorkspace";
import DeliveryAdminWorkspace from "./DeliveryAdminWorkspace";
import { SyntheticPaymentReconciliationJournal } from "./SyntheticPaymentReconciliationJournal";
import { SyntheticSamagriPaymentReconciliationJournal } from "./SyntheticSamagriPaymentReconciliationJournal";

const deityNames: Record<DeitySlug, string> = {
  kali: "Maa Kali", tara: "Maa Tara", bhavatarini: "Maa Bhabatarini", adya: "Maa Adya",
};
const roleScopes: Record<SandboxRole, string> = {
  Guest: "No sandbox records or actions.",
  "Unauthorized role": "No sandbox records or actions.",
  "Puja Booking": "Puja booking operations only, including alternatives and confirmation decisions.",
  "Accounts & Payments": "Financial operations and synthetic payment outcomes only.",
  "Samagri & Inventory": "Samagri and inventory operations only.",
  Delivery: "Assigned courier/logistics operations only; no payment or personal delivery-agent data.",
  "Super Administrator": "Full authority across every department, staff permissions, capacity and availability; may perform all work personally.",
};
const initialAvailability: AvailabilityState = {
  globalOpen: true,
  deityOpen: {},
  dateOpen: {},
  capacities: {},
};
const nowIso = () => new Date().toISOString();
const auditActor = (value: string) => value.trim() || "Development operator";
const cloneSyntheticCourierShipments = () => SYNTHETIC_COURIER_SHIPMENT_FIXTURES.map(shipment => ({
  ...shipment,
  dispatchTimestamps: shipment.dispatchTimestamps.map(event => ({ ...event })),
  retryScheduleHistory: shipment.retryScheduleHistory.map(event => ({ ...event })),
  trackingUpdates: shipment.trackingUpdates.map(update => ({ ...update })),
  attempts: shipment.attempts.map(attempt => ({ ...attempt })),
  audit: shipment.audit.map(entry => ({ ...entry })),
}));

function StatusPill({ children, tone = "neutral" }: { children: string; tone?: string }) {
  return <span className={`pujaops-pill pujaops-pill--${tone}`}>{children}</span>;
}

function SyntheticCard({
  booking, showPayments, canOperate, canPay, hasReason, onAction, onOpenPaymentJournal, onAlternatives,
}: {
  booking: SyntheticBooking;
  showPayments: boolean;
  canOperate: boolean;
  canPay: boolean;
  hasReason: boolean;
  onAction: (id: string, action: "confirm" | "decline") => void;
  onOpenPaymentJournal: (id: string) => void;
  onAlternatives: (booking: SyntheticBooking) => void;
}) {
  const ready = booking.paymentStatus === "successful" && booking.bookingStatus === "awaiting-confirmation";
  return <article className="pujaops-record" data-testid={`record-${booking.id}`}>
    <div className="pujaops-record__top">
      <div><span className="pujaops-micro">SYNTHETIC REQUEST</span><h3>{booking.id}</h3></div>
      <StatusPill tone={ready ? "ready" : "neutral"}>{ready ? "Ready for confirmation" : booking.bookingStatus.replaceAll("-", " ")}</StatusPill>
    </div>
    <div className="pujaops-record__facts">
      <div><span>Deity</span><strong>{deityNames[booking.deity]}</strong></div>
      <div><span>Requested date</span><strong>{booking.date}</strong></div>
      {showPayments && <div><span>Payment outcome · synthetic</span><strong>{booking.paymentStatus.replaceAll("-", " ")}</strong></div>}
      {!showPayments && <div><span>Payment readiness</span><strong>{booking.paymentStatus === "successful" ? "Verified outcome" : "Not ready"}</strong></div>}
    </div>
    {booking.paymentStatus === "successful" && <p className="pujaops-verified"><ShieldCheck size={14}/> Synthetic verified outcome — not a provider transaction.</p>}
    {booking.bookingStatus === "alternatives-offered" && <div className="pujaops-offer">
      <strong>Awaiting synthetic devotee choice</strong>
      <p>Original date remains {booking.date}. Options: {booking.alternativeDates.join(", ")}</p>
      <div className="pujaops-inline-actions">
        {booking.alternativeDates.map(date => <button key={date} className="pujaops-button pujaops-button--small" onClick={() => onAlternatives({ ...booking, date })}>Simulate acceptance · {date}</button>)}
        <button className="pujaops-button pujaops-button--small pujaops-button--quiet" onClick={() => onAlternatives({ ...booking, bookingStatus: "cancelled", alternativeDates: [] })}>Simulate decline all</button>
      </div>
      <small>Devotee response is simulated locally; no message is sent.</small>
    </div>}
    {showPayments && canPay && <div className="pujaops-payment-control">
      <span>Record outcome through the append-only synthetic journal.</span>
      <button type="button" className="pujaops-button pujaops-button--small pujaops-button--quiet" onClick={() => onOpenPaymentJournal(booking.id)} data-testid={`button-record-payment-${booking.id}`}>
        Record payment event
      </button>
    </div>}
    {canOperate && <div className="pujaops-inline-actions">
      <button className="pujaops-button pujaops-button--small" disabled={!ready || !hasReason} onClick={() => onAction(booking.id, "confirm")}><Check size={14}/> Confirm</button>
      <button className="pujaops-button pujaops-button--small pujaops-button--quiet" disabled={!ready || !hasReason} onClick={() => onAction(booking.id, "decline")}><X size={14}/> Decline</button>
      <button className="pujaops-button pujaops-button--small pujaops-button--quiet" disabled={!hasReason || booking.bookingStatus === "confirmed" || booking.bookingStatus === "cancelled"} onClick={() => onAlternatives(booking)}><CalendarDays size={14}/> Offer dates</button>
    </div>}
  </article>;
}

export function PujaAdminOperationsSandbox() {
  const [role, setRole] = useState<SandboxRole>("Guest");
  const [bookings, setBookings] = useState<SyntheticBooking[]>(() => SYNTHETIC_FIXTURES.map(item => ({ ...item, audit: [] })));
  const [paymentJournalEvents, setPaymentJournalEvents] = useState<SyntheticPaymentJournalEvent[]>([]);
  const [samagriPaymentJournalEvents, setSamagriPaymentJournalEvents] = useState<SyntheticSamagriPaymentJournalEvent[]>([]);
  const [journalSourceOrderReference, setJournalSourceOrderReference] = useState(
    SYNTHETIC_PAYMENT_SOURCE_FIXTURES[0]?.sourceOrderReference ?? "",
  );
  const [samagriOrders, setSamagriOrders] = useState<SyntheticSamagriOrder[]>(() =>
    SYNTHETIC_SAMAGRI_ORDER_FIXTURES.map(order => ({ ...order, items: order.items.map(item => ({ ...item })), audit: [] })),
  );
  const [inventoryItems, setInventoryItems] = useState<SyntheticInventoryItem[]>(() =>
    SYNTHETIC_INVENTORY_FIXTURES.map(item => ({ ...item, audit: [] })),
  );
  const [selectedSamagriOrderId, setSelectedSamagriOrderId] = useState("SIM-SAM-101");
  const [shipments, setShipments] = useState<SyntheticCourierShipment[]>(cloneSyntheticCourierShipments);
  const [selectedShipmentId, setSelectedShipmentId] = useState("SIM-SHIP-SAM-309");
  const [activeCourierOperatorId, setActiveCourierOperatorId] = useState(COURIER_OPERATORS[0].id);
  const [sandboxAudit, setSandboxAudit] = useState<AuditEntry[]>([]);
  const [availability, setAvailability] = useState<AvailabilityState>(() => ({
    ...initialAvailability, deityOpen: {}, dateOpen: {}, capacities: {},
  }));
  const [actor, setActor] = useState("Ops rehearsal");
  const [auditReason, setAuditReason] = useState("");
  const [dateInput, setDateInput] = useState("");
  const [capacityDeity, setCapacityDeity] = useState<DeitySlug>("kali");
  const [configuredDates, setConfiguredDates] = useState<string[]>([]);
  const [capacityInputs, setCapacityInputs] = useState<Record<string, string>>({});
  const [alternativeInputs, setAlternativeInputs] = useState<Record<string, string>>({});
  const [toast, setToast] = useState("");
  const [activeTab, setActiveTab] = useState<"queues" | "payment-journal" | "samagri-payment-journal" | "samagri" | "delivery" | "availability" | "audit">("queues");
  const canViewBookings = canPerform(role, "view-bookings");
  const canViewPayments = canPerform(role, "view-payments");
  const canViewSamagri = canPerform(role, "view-samagri");
  const canViewDelivery = canPerform(role, "view-delivery");
  const canOperate = canPerform(role, "confirm-booking");
  const canPay = canPerform(role, "change-payment");
  const canManage = canPerform(role, "manage-availability");
  const canViewAudit = canPerform(role, "view-audit");
  const hasReason = auditReason.trim().length > 0;
  const hasAnyAccess = canViewBookings || canViewPayments || canViewSamagri || canViewDelivery;
  const visibleBookings = canViewBookings || canViewPayments ? bookings : [];
  const queues = useMemo(() => classifyQueues(visibleBookings), [visibleBookings]);
  const dates = [...new Set([...bookings.map(item => item.date), ...configuredDates])].sort();
  const visibleShipments = useMemo(
    () => getSyntheticCourierShipmentsForRole(shipments, role, activeCourierOperatorId),
    [shipments, role, activeCourierOperatorId],
  );
  const availableSamagriOrderIds = role === "Super Administrator"
    ? getAvailableSyntheticSamagriOrderIds(samagriOrders, shipments)
    : [];
  const courierSourceIds = new Set([
    ...availableSamagriOrderIds,
    ...visibleShipments.map(shipment => shipment.sourceSamagriOrderId),
  ]);
  const courierOrderSummaries = samagriOrders
    .filter(order => courierSourceIds.has(order.id))
    .map(order => ({
      id: order.id,
      fulfillmentChoice: order.fulfillmentChoice,
      deliveryDestination: order.deliveryDestination,
    }));
  const audit = [...getAuditHistory(bookings), ...sandboxAudit].sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  const scopedAudit = role === "Super Administrator"
    ? audit
    : role === "Delivery"
      ? audit.filter(entry => visibleShipments.some(shipment => entry.detail.includes(shipment.id)))
      : audit.filter(entry => entry.role === role);

  const announce = (message: string) => { setToast(message); window.setTimeout(() => setToast(""), 3200); };
  const updateRecord = (id: string, updater: (record: SyntheticBooking) => SyntheticBooking) =>
    setBookings(current => current.map(record => record.id === id ? updater(record) : record));
  const recordAdminAction = (actionName: string, change: string, reason: string) =>
    setSandboxAudit(current => appendAudit(current, role, auditActor(actor), nowIso(), actionName, change, reason));
  const recordSamagriAudit = (entry: AuditEntry) => setSandboxAudit(current => [
    ...current,
    { ...entry, id: `SIM-SAMAGRI-AUDIT-${current.length + 1}` },
  ]);
  const recordCourierAudit = (entry: AuditEntry) => setSandboxAudit(current => [
    ...current,
    { ...entry, id: `SIM-COURIER-AUDIT-${current.length + 1}` },
  ]);
  const updateShipment = (updated: SyntheticCourierShipment) =>
    setShipments(current => current.map(shipment => shipment.id === updated.id ? updated : shipment));
  const addShipment = (created: SyntheticCourierShipment) => setShipments(current => [...current, created]);
  const createCourierShipment = (
    sourceOrderId: string,
    details: CourierShipmentDetailsInput,
    assignedOperatorId: string,
    reason: string,
  ) => {
    const created = createSyntheticCourierShipmentFromSamagriOrder(
      sourceOrderId,
      samagriOrders,
      shipments,
      details,
      assignedOperatorId,
      role,
      auditActor(actor),
      nowIso(),
      reason,
    );
    addShipment(created);
    return created;
  };
  const readReason = () => {
    const reason = auditReason.trim();
    if (!reason) announce("Add a reason before recording this sensitive action.");
    return reason;
  };
  const action = (id: string, kind: "confirm" | "decline") => {
    const reason = readReason();
    if (!reason) return;
    try {
      updateRecord(id, item => kind === "confirm"
        ? confirmBooking(item, role, auditActor(actor), nowIso(), reason)
        : declineBooking(item, role, auditActor(actor), nowIso(), reason));
      setAuditReason("");
      announce(kind === "confirm" ? "Synthetic request confirmed." : "Synthetic request declined.");
    } catch (error) { announce(error instanceof Error ? error.message : "Action unavailable."); }
  };
  const propose = (booking: SyntheticBooking) => {
    const reason = readReason();
    if (!reason) return;
    const raw = alternativeInputs[booking.id] || "";
    const datesToOffer = raw.split(",").map(date => date.trim()).filter(Boolean);
    try {
      updateRecord(booking.id, item => proposeAlternativeDates(item, datesToOffer, role, auditActor(actor), nowIso(), reason));
      setAlternativeInputs(current => ({ ...current, [booking.id]: "" }));
      setAuditReason("");
      announce("Alternative dates offered. Original date is retained until a devotee choice.");
    } catch (error) { announce(error instanceof Error ? error.message : "Add one or more YYYY-MM-DD dates."); }
  };
  const respond = (booking: SyntheticBooking) => {
    const original = bookings.find(item => item.id === booking.id);
    if (!original) return;
    const response = booking.bookingStatus === "cancelled" ? "decline-all" : booking.date;
    try {
      updateRecord(original.id, item => respondToAlternativeDate(item, response, nowIso()));
      announce(response === "decline-all"
        ? "Synthetic request marked cancelled. No refund was initiated or claimed."
        : `Synthetic devotee accepted ${response}; original date updated.`);
    } catch (error) { announce(error instanceof Error ? error.message : "Response unavailable."); }
  };
  const openPaymentJournal = (sourceOrderReference: string) => {
    setJournalSourceOrderReference(sourceOrderReference);
    setActiveTab("payment-journal");
  };
  const recordPaymentEvent = (input: SyntheticPaymentJournalInput) => {
    const reason = readReason();
    if (!reason) return null;
    try {
      const recordedTimestamp = nowIso();
      const result = recordSyntheticPaymentJournalEvent(
        bookings,
        paymentJournalEvents,
        input,
        role,
        auditActor(actor),
        recordedTimestamp,
        reason,
      );
      if (result.kind === "recorded") {
        updateRecord(result.booking.id, () => result.booking);
        setPaymentJournalEvents(result.events);
        recordAdminAction(
          "payment.journal-event-recorded",
          `${result.event.eventId} recorded ${result.event.paymentStatus} for ${result.event.sourceOrderReference}`,
          reason,
        );
        announce(
          result.event.paymentStatus === "successful" &&
            result.booking.bookingStatus === "awaiting-confirmation"
            ? "Synthetic event recorded; the request is now awaiting administrative confirmation. It is not confirmed."
            : "Synthetic payment event recorded. No provider was contacted.",
        );
      } else if (result.kind === "duplicate") {
        recordAdminAction(
          "payment.journal-replay-ignored",
          `Duplicate event ${result.event.eventId} was ignored; no second outcome was applied`,
          reason,
        );
        announce("Duplicate/replayed event ignored. The journal and payment outcome were not changed.");
      } else {
        recordAdminAction(
          "payment.journal-event-conflict",
          `Event ID ${result.event.eventId} was reused with a different payload and rejected`,
          reason,
        );
        announce("Event ID conflict. No journal entry or payment change was made.");
      }
      setAuditReason("");
      return result;
    } catch (error) {
      announce(error instanceof Error ? error.message : "Synthetic payment event unavailable.");
      return null;
    }
  };
  const recordSamagriPaymentEvent = (input: SyntheticSamagriPaymentJournalInput) => {
    const reason = readReason();
    if (!reason) return null;
    try {
      const recordedTimestamp = nowIso();
      const result = recordSyntheticSamagriPaymentJournalEvent(
        samagriOrders,
        samagriPaymentJournalEvents,
        input,
        role,
        auditActor(actor),
        recordedTimestamp,
        reason,
      );
      if (result.kind === "recorded") {
        setSamagriOrders(current => current.map(order =>
          order.id === result.order.id ? result.order : order,
        ));
        setSamagriPaymentJournalEvents(result.events);
        recordAdminAction(
          "samagri.payment-journal-event-recorded",
          `${result.event.eventId} recorded ${result.event.paymentStatus} for ${result.event.sourceOrderReference}; only payment status changed`,
          reason,
        );
        announce("Synthetic Samagri payment outcome recorded. Order, inventory, shipment, and fulfilment states were not changed.");
      } else if (result.kind === "duplicate") {
        recordAdminAction(
          "samagri.payment-journal-replay-ignored",
          `Duplicate event ${result.event.eventId} was ignored; no second outcome was applied`,
          reason,
        );
        announce("Duplicate/replayed Samagri payment event ignored. The payment outcome was not applied again.");
      } else {
        recordAdminAction(
          "samagri.payment-journal-event-conflict",
          `Event ID ${result.event.eventId} was reused with a different payload and rejected`,
          reason,
        );
        announce("Samagri event ID conflict. No journal entry or payment change was made.");
      }
      setAuditReason("");
      return result;
    } catch (error) {
      announce(error instanceof Error ? error.message : "Synthetic Samagri payment event unavailable.");
      return null;
    }
  };
  const reset = () => {
    setSandboxAudit(current => archiveAuditForReset(
      current,
      bookings,
      role,
      auditActor(actor),
      nowIso(),
      auditReason.trim() || "Reset requested in development sandbox",
    ));
    setRole("Guest");
    setBookings(SYNTHETIC_FIXTURES.map(item => ({ ...item, audit: [] })));
    setSamagriOrders(SYNTHETIC_SAMAGRI_ORDER_FIXTURES.map(order => ({ ...order, items: order.items.map(item => ({ ...item })), audit: [] })));
    setInventoryItems(SYNTHETIC_INVENTORY_FIXTURES.map(item => ({ ...item, audit: [] })));
    setSelectedSamagriOrderId("SIM-SAM-101");
     setShipments(cloneSyntheticCourierShipments());
     setSelectedShipmentId("SIM-SHIP-SAM-309");
     setActiveCourierOperatorId(COURIER_OPERATORS[0].id);
    setAvailability({ ...initialAvailability, deityOpen: {}, dateOpen: {}, capacities: {} });
    setActor("Ops rehearsal");
    setAuditReason("");
    setDateInput("");
    setCapacityDeity("kali");
    setConfiguredDates([]);
    setCapacityInputs({});
    setAlternativeInputs({});
    setAuditReason("");
       announce("Fixture state reset in memory. Both payment journals and audit history remain for this session.");
  };
  const applyAvailabilityChange = (
    actionName: string,
    change: string,
    update: (reason: string) => void,
  ) => {
    const reason = readReason();
    if (!reason) return;
    try {
      update(reason);
      recordAdminAction(actionName, change, reason);
      setAuditReason("");
    } catch (error) {
      announce(error instanceof Error ? error.message : "Availability change unavailable.");
    }
  };

  return <div className="pujaops">
    <div className="pujaops-shell">
      <header className="pujaops-header">
        <div className="pujaops-brand"><span className="pujaops-brand__seal">DS</span><span>DEBI SAKTI <i>OPERATIONS STUDIO</i></span></div>
        <span className="pujaops-environment"><span/> DEVELOPMENT SANDBOX</span>
      </header>
      <section className="pujaops-hero">
        <div>
          <span className="pujaops-kicker"><Activity size={14}/> DEV-ONLY · ADMIN OPERATIONS SANDBOX</span>
          <h1>Rehearse the<br/><em>rhythm of service.</em></h1>
          <p>Practice clear operational handoffs with synthetic records. Nothing here books a puja, reserves a date, or dispatches a real delivery.</p>
        </div>
        <aside className="pujaops-warning" role="note">
          <CircleAlert size={19}/>
          <div><strong>Simulation only — not production authorization</strong><p>The role picker and every record are development simulation only. No live customer records, addresses, Clerk role claims, provider calls or persistence.</p></div>
        </aside>
      </section>

      <section className="pujaops-controls" aria-label="Sandbox controls">
        <div className="pujaops-role">
          <label htmlFor="sandbox-role">Rehearse as</label>
          <div className="pujaops-select-wrap"><select id="sandbox-role" value={role} onChange={event => { const nextRole = event.target.value as SandboxRole; setRole(nextRole); setAuditReason(""); setActiveTab(nextRole === "Samagri & Inventory" ? "samagri" : nextRole === "Delivery" ? "delivery" : "queues"); }} data-testid="select-sandbox-role">
            <optgroup label="Five operational roles">{OPERATIONAL_ROLES.map(option => <option key={option}>{option}</option>)}</optgroup>
            <optgroup label="Access test states">{ACCESS_TEST_STATES.map(option => <option key={option}>{option}</option>)}</optgroup>
          </select><ChevronDown size={15}/></div>
        </div>
        <div className="pujaops-actor"><label htmlFor="sandbox-actor">Simulated audit actor label</label><input id="sandbox-actor" value={actor} onChange={event => setActor(event.target.value)} maxLength={32} data-testid="input-sandbox-actor"/><small>Typed test label only; not an authenticated identity.</small></div>
        <div className="pujaops-reason"><label htmlFor="sandbox-reason">Reason for next sensitive action</label><input id="sandbox-reason" value={auditReason} onChange={event => setAuditReason(event.target.value)} maxLength={180} placeholder="Required for staff actions and configuration changes" data-testid="input-audit-reason"/><small>Reset keeps journal and audit history; it only resets synthetic fixture state.</small></div>
        <button type="button" className="pujaops-button pujaops-button--reset" onClick={reset} data-testid="button-reset"><RotateCcw size={15}/> Reset rehearsal</button>
      </section>

      <section className="pujaops-permission-note">
        <LockKeyhole size={16}/><div><strong>Proposed role model · development sandbox only</strong><span>These are not production authorization rules. Super Administrator has every listed scope and can act personally; specialist roles remain limited to their department.</span></div>
        <div className="pujaops-role-matrix" aria-label="Proposed role scopes">
          {OPERATIONAL_ROLES.map(item => <div key={item}><strong>{item}</strong><span>{roleScopes[item]}</span></div>)}
        </div>
        <div className="pujaops-current-scope"><strong>Current simulated scope · {role}</strong><span>{roleScopes[role]}</span><small>Guest and Unauthorized are access-test states, not admin roles. Clerk claims are not used. Sensitive staff actions require an audit reason. Audit entries are append-only in this session; staff have no edit or delete control.</small></div>
      </section>

      {toast && <div className="pujaops-toast" role="status">{toast}</div>}
      {!hasAnyAccess ? <section className="pujaops-locked">
        <div className="pujaops-lock-mark"><LockKeyhole size={25}/></div><span className="pujaops-micro">NO SANDBOX ACCESS FOR THIS ROLE</span>
        <h2>Nothing to rehearse here.</h2><p>Choose a development role above to review synthetic operations. This role selector grants no production access.</p>
      </section> : <>
        <nav className="pujaops-tabs" aria-label="Sandbox sections">
          {(canViewBookings || canViewPayments) && <button className={activeTab === "queues" ? "is-active" : ""} onClick={() => setActiveTab("queues")} data-testid="tab-queues"><Activity size={15}/> Operations queues</button>}
          {canViewPayments && <button className={activeTab === "payment-journal" ? "is-active" : ""} onClick={() => setActiveTab("payment-journal")} data-testid="tab-payment-journal"><Clock3 size={15}/> Payment journal <span>{paymentJournalEvents.length}</span></button>}
          {canViewPayments && <button className={activeTab === "samagri-payment-journal" ? "is-active" : ""} onClick={() => setActiveTab("samagri-payment-journal")} data-testid="tab-samagri-payment-journal"><Clock3 size={15}/> Samagri payment journal <span>{samagriPaymentJournalEvents.length}</span></button>}
          {canViewSamagri && <button className={activeTab === "samagri" ? "is-active" : ""} onClick={() => setActiveTab("samagri")} data-testid="tab-samagri"><Boxes size={15}/> Samagri & Inventory</button>}
         {canViewDelivery && <button className={activeTab === "delivery" ? "is-active" : ""} onClick={() => setActiveTab("delivery")} data-testid="tab-delivery"><Truck size={15}/> Courier shipments</button>}
          {canManage && <button className={activeTab === "availability" ? "is-active" : ""} onClick={() => setActiveTab("availability")}><SlidersHorizontal size={15}/> Capacity & availability</button>}
          {canViewAudit && <button className={activeTab === "audit" ? "is-active" : ""} onClick={() => setActiveTab("audit")} data-testid="tab-audit"><Clock3 size={15}/> Audit trail <span>{scopedAudit.length}</span></button>}
        </nav>
        {activeTab === "samagri" && canViewSamagri && <SamagriInventoryWorkspace
          role={role}
          actor={auditActor(actor)}
          reason={auditReason}
          orders={samagriOrders}
          setOrders={setSamagriOrders}
          shipments={shipments}
          inventory={inventoryItems}
          setInventory={setInventoryItems}
          selectedOrderId={selectedSamagriOrderId}
          setSelectedOrderId={setSelectedSamagriOrderId}
          onReasonConsumed={() => setAuditReason("")}
          onAudit={recordSamagriAudit}
          onAnnounce={announce}
        />}
        {activeTab === "delivery" && canViewDelivery && <DeliveryAdminWorkspace
          role={role}
          actor={auditActor(actor)}
          reason={auditReason}
          linkedOrders={courierOrderSummaries}
          shipments={visibleShipments}
          availableSamagriOrderIds={availableSamagriOrderIds}
          activeOperatorId={activeCourierOperatorId}
          setActiveOperatorId={setActiveCourierOperatorId}
          selectedShipmentId={selectedShipmentId}
          setSelectedShipmentId={setSelectedShipmentId}
          onChangeShipment={updateShipment}
          onCreateShipment={createCourierShipment}
          onReasonConsumed={() => setAuditReason("")}
          onAudit={recordCourierAudit}
          onAnnounce={announce}
        />}
        {activeTab === "queues" && <div className="pujaops-section">
          <div className="pujaops-section-heading"><div><span className="pujaops-micro">{canViewBookings ? "BOOKING OPERATIONS" : "PAYMENTS OPERATIONS"}</span><h2>{canViewBookings ? "Request handoff" : "Synthetic payment outcomes"}</h2></div><span className="pujaops-muted">{visibleBookings.length} synthetic records</span></div>
          {canViewBookings && <>
            <div className="pujaops-queue-heading"><span>01</span><div><h3>Confirmation queue</h3><p>Successful synthetic payment outcome + awaiting administrative confirmation only.</p></div><b>{queues.confirmation.length.toString().padStart(2, "0")}</b></div>
            <div className="pujaops-record-grid">
              {queues.confirmation.length ? queues.confirmation.map(booking => <div key={booking.id}>
                <SyntheticCard booking={booking} showPayments={canViewPayments} canOperate={canOperate} canPay={canPay} hasReason={hasReason} onAction={action} onOpenPaymentJournal={openPaymentJournal} onAlternatives={item => {
                  if (item.bookingStatus === "cancelled" || item.date !== booking.date) respond(item);
                  else if (item.bookingStatus === "alternatives-offered") respond(item);
                  else {
                    const original = new Date(`${item.date}T00:00:00.000Z`);
                    const defaultDates = [1, 2, 3].map(offset => {
                      const suggested = new Date(original);
                      suggested.setUTCDate(suggested.getUTCDate() + offset);
                      return suggested.toISOString().slice(0, 10);
                    });
                    setAlternativeInputs(current => ({ ...current, [item.id]: current[item.id] || defaultDates.join(", ") }));
                    document.getElementById(`alt-${item.id}`)?.focus();
                  }
                }}/>
                {canOperate && <div className="pujaops-alternative-form"><label htmlFor={`alt-${booking.id}`}>Offer dates · comma-separated, YYYY-MM-DD</label><div><input id={`alt-${booking.id}`} value={alternativeInputs[booking.id] || ""} onChange={event => setAlternativeInputs(current => ({ ...current, [booking.id]: event.target.value }))} placeholder="Enter one or more calendar dates"/><button type="button" disabled={!hasReason} className="pujaops-button pujaops-button--small" onClick={() => propose(booking)}>Offer</button></div></div>}
              </div>) : <div className="pujaops-empty"><Check size={17}/> No synthetic requests are ready for confirmation.</div>}
            </div>
          </>}
          {(canViewBookings || canViewPayments) && <div className="pujaops-queue-heading pujaops-queue-heading--separate"><span>02</span><div><h3>{canViewBookings ? "Not ready for confirmation" : "Payment outcomes"}</h3><p>{canViewBookings ? "Unpaid, pending and verification-pending outcomes stay separate and cannot be confirmed." : "Only synthetic outcomes can be adjusted; this role cannot confirm or decline puja."}</p></div><b>{canViewBookings ? queues.notReady.length.toString().padStart(2, "0") : visibleBookings.length.toString().padStart(2, "0")}</b></div>}
          <div className="pujaops-record-grid">
              {(canViewBookings ? queues.notReady : visibleBookings).map(booking => <SyntheticCard key={booking.id} booking={booking} showPayments={canViewPayments} canOperate={false} canPay={canPay} hasReason={hasReason} onAction={action} onOpenPaymentJournal={openPaymentJournal} onAlternatives={respond}/>)}
          </div>
          {canViewBookings && <p className="pujaops-footnote"><ShieldCheck size={14}/> Confirmation guard blocks every unpaid, pending, failed, refunded or verification-pending outcome.</p>}
           {canViewBookings && queues.resolved.length > 0 && <>
             <div className="pujaops-queue-heading pujaops-queue-heading--separate"><span>03</span><div><h3>Resolved synthetic records</h3><p>Read-only booking outcomes; payment status remains separately visible.</p></div><b>{queues.resolved.length.toString().padStart(2, "0")}</b></div>
             <div className="pujaops-record-grid">
                {queues.resolved.map(booking => <SyntheticCard key={booking.id} booking={booking} showPayments={canViewPayments} canOperate={false} canPay={canPay} hasReason={hasReason} onAction={action} onOpenPaymentJournal={openPaymentJournal} onAlternatives={respond}/>)}
             </div>
           </>}
        </div>}

        {activeTab === "payment-journal" && canViewPayments && <SyntheticPaymentReconciliationJournal
          role={role}
          actor={auditActor(actor)}
          reason={auditReason}
          sourceFixtures={SYNTHETIC_PAYMENT_SOURCE_FIXTURES}
          events={paymentJournalEvents}
          initialSourceOrderReference={journalSourceOrderReference}
          onRecord={recordPaymentEvent}
        />}

        {activeTab === "samagri-payment-journal" && canViewPayments && <SyntheticSamagriPaymentReconciliationJournal
          role={role}
          actor={auditActor(actor)}
          reason={auditReason}
          orders={samagriOrders}
          events={samagriPaymentJournalEvents}
          initialSourceOrderReference={SYNTHETIC_SAMAGRI_ORDER_FIXTURES[0]?.id ?? ""}
          onRecord={recordSamagriPaymentEvent}
        />}

        {activeTab === "availability" && <div className="pujaops-section">
          <div className="pujaops-section-heading"><div><span className="pujaops-micro">ADMIN CONFIGURATION</span><h2>Capacity, never a promise.</h2></div><StatusPill tone={canManage ? "ready" : "neutral"}>{canManage ? "Editable by this assumed role" : "View only"}</StatusPill></div>
          {!canManage && <div className="pujaops-readonly-note">Availability controls are an assumed Super Administrator capability. Review the capacity model below; no reservations are created.</div>}
          <div className="pujaops-global-control"><div><span className="pujaops-micro">GLOBAL SWITCH</span><strong>Service availability</strong><small>Overrides every deity and date.</small></div><button type="button" disabled={!canManage || !hasReason} aria-pressed={availability.globalOpen} className={`pujaops-switch ${availability.globalOpen ? "is-on" : ""}`} onClick={() => { const nextOpen = !availability.globalOpen; applyAvailabilityChange("availability.global", `Set global availability to ${nextOpen ? "open" : "closed"}`, reason => setAvailability(setGlobalAvailability(availability, nextOpen, role, reason))); }}><span/>{availability.globalOpen ? "Open" : "Closed"}</button></div>
          <div className="pujaops-deities">{DEITY_SLUGS.map(slug => <div className="pujaops-deity" key={slug}>
            <div><span className="pujaops-deity__symbol">{slug.slice(0, 1).toUpperCase()}</span><strong>{deityNames[slug]}</strong><small>{slug}</small></div>
            <button type="button" disabled={!canManage || !hasReason} aria-pressed={availability.deityOpen[slug] !== false} className={`pujaops-switch ${availability.deityOpen[slug] !== false ? "is-on" : ""}`} onClick={() => { const nextOpen = availability.deityOpen[slug] === false; applyAvailabilityChange("availability.deity", `Set ${deityNames[slug]} availability to ${nextOpen ? "open" : "closed"}`, reason => setAvailability(setDeityAvailability(availability, slug, nextOpen, role, reason))); }}>{availability.deityOpen[slug] !== false ? "Open" : "Closed"}</button>
          </div>)}</div>
          <div className="pujaops-section-heading pujaops-date-heading"><div><span className="pujaops-micro">DATE-BY-DATE OVERRIDES</span><h3>Service dates</h3></div></div>
          <label className="pujaops-capacity-deity">Capacity view by deity
            <select value={capacityDeity} onChange={event => setCapacityDeity(event.target.value as DeitySlug)} disabled={!canManage} data-testid="select-capacity-deity">
              {DEITY_SLUGS.map(slug => <option value={slug} key={slug}>{deityNames[slug]}</option>)}
            </select>
          </label>
          <div className="pujaops-add-date"><label htmlFor="date-to-configure">Add date to configure</label><input id="date-to-configure" type="date" value={dateInput} onChange={event => setDateInput(event.target.value)} disabled={!canManage}/><button type="button" disabled={!canManage || !hasReason || !dateInput || configuredDates.includes(dateInput)} className="pujaops-button pujaops-button--small" onClick={() => { const reason = readReason(); const addedDate = dateInput; if (!reason || !addedDate) return; setConfiguredDates(current => [...new Set([...current, addedDate])]); recordAdminAction("availability.date-added", `Added ${addedDate} to date controls`, reason); setDateInput(""); setAuditReason(""); }}>Add date</button></div>
           <div className="pujaops-capacity-list">{[...new Set([...dates, ...(dateInput ? [dateInput] : [])])].sort().map(date => {
            const count = countCapacity(bookings, capacityDeity, date);
            const capacityAddress = capacityKey(capacityDeity, date);
            const configuredCapacity = availability.capacities[capacityAddress];
            const summary = getCapacityAvailability(availability, bookings, capacityDeity, date);
            const capacityInput = Object.prototype.hasOwnProperty.call(capacityInputs, capacityAddress)
              ? capacityInputs[capacityAddress]
              : configuredCapacity ?? "";
            return <div className="pujaops-capacity-row" key={date}>
              <div className="pujaops-capacity-date"><CalendarDays size={16}/><strong>{date}</strong><span>{deityNames[capacityDeity]} synthetic count</span><StatusPill tone={summary.isOpen ? "ready" : "neutral"}>{summary.isOpen ? (summary.configured ? "Open" : "Open · cap unset") : "Closed"}</StatusPill></div>
              <div className="pujaops-capacity-count"><span>Booked <b>{count.booked}</b></span><span>Active holds <b>{count.activePaymentHolds}</b></span><span>Remaining <b>{summary.remaining ?? "—"}</b></span></div>
              <label className="pujaops-capacity-input">Capacity
                <input type="number" min="0" step="1" placeholder="Unconfigured" aria-label={`${deityNames[capacityDeity]} capacity for ${date}`} value={capacityInput} disabled={!canManage || !hasReason} data-testid={`capacity-${capacityDeity}-${date}`} onChange={event => setCapacityInputs(current => ({ ...current, [capacityAddress]: event.target.value }))} onBlur={event => {
                  const raw = event.target.value;
                  const next = raw === "" ? null : Number(raw);
                  const prior = configuredCapacity ?? "";
                  if (String(raw) === String(prior)) {
                    setCapacityInputs(current => { const nextInputs = { ...current }; delete nextInputs[capacityAddress]; return nextInputs; });
                    return;
                  }
                  const reason = auditReason.trim();
                  if (!reason) { announce("Add an audit reason before changing capacity."); return; }
                  try {
                    setAvailability(setDateCapacity(availability, capacityDeity, date, next, role, reason));
                    recordAdminAction("capacity.changed", `Set ${deityNames[capacityDeity]} on ${date} to ${raw === "" ? "unconfigured" : raw}`, reason);
                    setAuditReason("");
                  } catch (error) {
                    announce(error instanceof Error ? error.message : "Capacity change unavailable.");
                    setCapacityInputs(current => { const nextInputs = { ...current }; delete nextInputs[capacityAddress]; return nextInputs; });
                  }
                }}/>
              </label>
              <label className="pujaops-date-switch">Date · all deities
                <button type="button" disabled={!canManage || !hasReason} aria-pressed={availability.dateOpen[date] !== false} className={`pujaops-switch ${availability.dateOpen[date] !== false ? "is-on" : ""}`} onClick={() => { const nextOpen = availability.dateOpen[date] === false; applyAvailabilityChange("availability.date", `Set ${date} availability to ${nextOpen ? "open" : "closed"}`, reason => setAvailability(setDateAvailability(availability, date, nextOpen, role, reason))); }}>{availability.dateOpen[date] !== false ? "Open" : "Closed"}</button>
              </label>
            </div>;
          })}</div>
          <aside className="pujaops-assumption"><strong>Counting assumption · owner review</strong><p>Successful paid requests count until cancelled or declined. Pending holds count only before their synthetic expiry; verification-pending holds count only through their synthetic grace deadline. Failed, refunded, declined and cancelled requests consume no capacity. Capacity is set separately for each deity and date; no fixed default is assumed.</p><p>Alternative dates in this sandbox are not checked against a real availability source. No real availability, reservation or date booking occurs.</p></aside>
        </div>}

        {activeTab === "audit" && <div className="pujaops-section">
          <div className="pujaops-section-heading"><div><span className="pujaops-micro">LOCAL SESSION ONLY</span><h2>Rehearsal audit</h2></div><span className="pujaops-muted">Clears on reload</span></div>
           {scopedAudit.length ? <div className="pujaops-audit-list">{scopedAudit.map((entry, index) => <article className="pujaops-audit" key={`${entry.id}-${index}`}><span className="pujaops-audit__dot"/><div><strong>{entry.action}</strong><span>{entry.change} · {entry.actor} · {entry.role}</span>{entry.reason && <small>Reason: {entry.reason}</small>}</div><time>{new Date(entry.timestamp).toLocaleString()}</time></article>)}</div>
             : <div className="pujaops-empty pujaops-empty--large"><Clock3 size={20}/><strong>No actions recorded yet.</strong><span>Every simulated action will show its synthetic actor, role and timestamp here.</span></div>}
        </div>}
      </>}
      <footer className="pujaops-footer"><span>DEBI SAKTI · INTERNAL OPERATIONS REHEARSAL</span><span>Memory only · resets on reload · synthetic fixtures</span></footer>
    </div>
  </div>;
}

export default PujaAdminOperationsSandbox;
