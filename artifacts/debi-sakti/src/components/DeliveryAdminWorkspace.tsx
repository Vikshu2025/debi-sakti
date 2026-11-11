import React, { useMemo, useState } from "react";
import { AlertTriangle, Check, Clock3, MapPin, PackageCheck, RefreshCw, Truck, UserRound, X } from "lucide-react";
import {
  AuditEntry,
  DELIVERY_STAFF_FIXTURES,
  DELIVERY_STATUS_TRANSITIONS,
  DeliveryStatus,
  SandboxRole,
  SyntheticDelivery,
  assignSyntheticDelivery,
  canPerform,
  changeSyntheticDeliveryStatus,
  createSyntheticDeliveryFromEligibleOrder,
  getSyntheticDeliveriesForRole,
  scheduleSyntheticDeliveryRetry,
} from "./puja-admin-operations-model";

const statusLabels: Record<DeliveryStatus, string> = {
  assigned: "Assigned",
  "ready-for-dispatch": "Ready for dispatch",
  dispatched: "Dispatched",
  "out-for-delivery": "Out for delivery",
  delivered: "Delivered",
  "failed-delivery": "Failed delivery",
  "retry-scheduled": "Retry scheduled",
  returned: "Returned",
  cancelled: "Cancelled",
};

function displayTime(value?: string) {
  if (!value) return "—";
  const time = new Date(value);
  return Number.isFinite(time.getTime()) ? time.toLocaleString() : "—";
}

function toLocalDateTimeInput(value?: string) {
  if (!value) return "";
  const parsed = new Date(value);
  if (!Number.isFinite(parsed.getTime())) return "";
  return new Date(parsed.getTime() - parsed.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function AuditList({ entries }: { entries: AuditEntry[] }) {
  if (!entries.length) return <p className="delivery-muted">No simulated actions recorded for this delivery.</p>;
  return <ol className="delivery-audit-list">
    {[...entries].reverse().map((entry, index) => <li key={`${entry.id}-${index}`}>
      <strong>{entry.action}</strong>
      <span>{entry.change}</span>
      <span>{entry.actor} · {entry.role} · {displayTime(entry.timestamp)}</span>
      {entry.reason && <small>Reason: {entry.reason}</small>}
    </li>)}
  </ol>;
}

type Props = {
  role: SandboxRole;
  actor: string;
  reason: string;
  deliveries: SyntheticDelivery[];
  availableSourceOrderIds: string[];
  activeStaffId: string;
  setActiveStaffId: (id: string) => void;
  selectedDeliveryId: string;
  setSelectedDeliveryId: (id: string) => void;
  onChangeDelivery: (delivery: SyntheticDelivery) => void;
  onCreateDelivery: (delivery: SyntheticDelivery) => void;
  onReasonConsumed: () => void;
  onAudit: (entry: AuditEntry) => void;
  onAnnounce: (message: string) => void;
};

export function DeliveryAdminWorkspace({
  role,
  actor,
  reason,
  deliveries,
  availableSourceOrderIds,
  activeStaffId,
  setActiveStaffId,
  selectedDeliveryId,
  setSelectedDeliveryId,
  onChangeDelivery,
  onCreateDelivery,
  onReasonConsumed,
  onAudit,
  onAnnounce,
}: Props) {
  const [createSourceOrderId, setCreateSourceOrderId] = useState("");
  const [createStaffId, setCreateStaffId] = useState(DELIVERY_STAFF_FIXTURES[0]?.id ?? "");
  const [assignmentDrafts, setAssignmentDrafts] = useState<Record<string, string>>({});
  const [attemptNotes, setAttemptNotes] = useState<Record<string, string>>({});
  const [retrySchedules, setRetrySchedules] = useState<Record<string, string>>({});
  const [retryNotes, setRetryNotes] = useState<Record<string, string>>({});
  const canViewDelivery = canPerform(role, "view-delivery");
  const canManageDelivery = canPerform(role, "manage-delivery");
  const canAssignDelivery = canPerform(role, "assign-delivery");
  const visibleDeliveries = useMemo(
    () => getSyntheticDeliveriesForRole(deliveries, role, activeStaffId),
    [deliveries, role, activeStaffId],
  );
  const selectedDelivery = visibleDeliveries.find((item) => item.id === selectedDeliveryId) ?? visibleDeliveries[0];
  const currentReason = reason.trim();
  const currentActor = actor.trim() || "Synthetic delivery operator";

  const recordStatus = (status: DeliveryStatus) => {
    if (!selectedDelivery) return;
    try {
      const updated = changeSyntheticDeliveryStatus(
        selectedDelivery,
        status,
        role,
        activeStaffId,
        currentActor,
        new Date().toISOString(),
        currentReason,
        attemptNotes[selectedDelivery.id] ?? "",
      );
      onChangeDelivery(updated);
      onAudit(updated.audit.at(-1)!);
      setAttemptNotes((items) => ({ ...items, [selectedDelivery.id]: "" }));
      onReasonConsumed();
      onAnnounce(`${updated.id} is now ${statusLabels[updated.status]}. No payment or source-order status was changed.`);
    } catch (error) {
      onAnnounce(error instanceof Error ? error.message : "Delivery status change unavailable.");
    }
  };

  const saveAssignment = () => {
    if (!selectedDelivery) return;
    const staffId = assignmentDrafts[selectedDelivery.id] ?? selectedDelivery.assignedStaffId;
    try {
      const updated = assignSyntheticDelivery(
        selectedDelivery,
        staffId,
        role,
        currentActor,
        new Date().toISOString(),
        currentReason,
      );
      onChangeDelivery(updated);
      onAudit(updated.audit.at(-1)!);
      onReasonConsumed();
      onAnnounce(`${updated.id} was assigned to ${DELIVERY_STAFF_FIXTURES.find((staff) => staff.id === staffId)?.label}.`);
    } catch (error) {
      onAnnounce(error instanceof Error ? error.message : "Delivery assignment unavailable.");
    }
  };

  const createDelivery = () => {
    try {
      const created = createSyntheticDeliveryFromEligibleOrder(
        createSourceOrderId,
        deliveries,
        createStaffId,
        role,
        currentActor,
        new Date().toISOString(),
        currentReason,
      );
      onCreateDelivery(created);
      onAudit(created.audit.at(-1)!);
      setCreateSourceOrderId("");
      onReasonConsumed();
      setSelectedDeliveryId(created.id);
      onAnnounce(`${created.id} was created from an eligible synthetic order and assigned.`);
    } catch (error) {
      onAnnounce(error instanceof Error ? error.message : "Synthetic delivery creation unavailable.");
    }
  };

  const scheduleRetry = () => {
    if (!selectedDelivery) return;
    try {
      const scheduledFor = new Date(retrySchedules[selectedDelivery.id] ?? "").toISOString();
      const updated = scheduleSyntheticDeliveryRetry(
        selectedDelivery,
        scheduledFor,
        role,
        activeStaffId,
        currentActor,
        new Date().toISOString(),
        currentReason,
        retryNotes[selectedDelivery.id] ?? "",
      );
      onChangeDelivery(updated);
      onAudit(updated.audit.at(-1)!);
      onReasonConsumed();
      onAnnounce(`Retry scheduled for ${displayTime(updated.retryScheduledFor)}. The selected order and destination were kept unchanged.`);
    } catch (error) {
      onAnnounce(error instanceof Error ? error.message : "Retry could not be scheduled.");
    }
  };

  if (!canViewDelivery) return null;

  return <section className="pujaops-section delivery-workspace" data-testid="delivery-workspace">
    <div className="pujaops-section-heading">
      <div><span className="pujaops-micro">SYNTHETIC · MOCK DESTINATIONS ONLY</span><h2>Delivery operations</h2></div>
      <span className="pujaops-muted">Role scope: {role}</span>
    </div>
    <div className="delivery-banner" role="note">
      Development rehearsal only. This view contains no payment details, phone/email contacts, Profile addresses, or booking address snapshots. Mock recipient and destination labels are not real people or locations. Nothing is dispatched.
    </div>

    {role === "Delivery" && <label className="delivery-staff-switch">
      <span>Simulate assigned staff identity</span>
      <select value={activeStaffId} onChange={(event) => setActiveStaffId(event.target.value)} data-testid="delivery-active-staff">
        {DELIVERY_STAFF_FIXTURES.map((staff) => <option key={staff.id} value={staff.id}>{staff.label}</option>)}
      </select>
      <small>Only deliveries assigned to this synthetic staff identity are shown.</small>
    </label>}

    {canAssignDelivery && <section className="delivery-create-panel" aria-label="Create synthetic delivery">
      <div><span className="pujaops-micro">SUPER ADMINISTRATOR · SYNTHETIC ELIGIBLE SOURCES</span><h3>Create or assign a delivery</h3><p>Only whitelisted synthetic order references are available. No payment or customer record is loaded.</p></div>
      <label>Eligible synthetic order
        <select value={createSourceOrderId} onChange={(event) => setCreateSourceOrderId(event.target.value)} data-testid="delivery-source-order">
          <option value="">Choose an eligible source</option>
          {availableSourceOrderIds.map((id) => <option key={id} value={id}>{id}</option>)}
        </select>
      </label>
      <label>Assign to simulated staff
        <select value={createStaffId} onChange={(event) => setCreateStaffId(event.target.value)} data-testid="delivery-create-staff">
          {DELIVERY_STAFF_FIXTURES.map((staff) => <option key={staff.id} value={staff.id}>{staff.label}</option>)}
        </select>
      </label>
      <button type="button" className="pujaops-button pujaops-button--small" disabled={!currentReason || !createSourceOrderId} onClick={createDelivery} data-testid="delivery-create">
        <PackageCheck size={14}/> Create synthetic delivery
      </button>
      {!availableSourceOrderIds.length && <small>All eligible synthetic source orders already have a delivery.</small>}
    </section>}

    <div className="delivery-layout">
      <section className="delivery-queue" aria-label="Synthetic delivery queue">
        <div className="samagri-panel-heading"><div><span className="pujaops-micro">DELIVERY STATUS ONLY</span><h3>Delivery queue</h3></div><span>{visibleDeliveries.length} visible</span></div>
        {visibleDeliveries.length ? visibleDeliveries.map((delivery) => <button
          type="button"
          key={delivery.id}
          className={`delivery-queue-row ${selectedDelivery?.id === delivery.id ? "is-selected" : ""}`}
          aria-pressed={selectedDelivery?.id === delivery.id}
          onClick={() => setSelectedDeliveryId(delivery.id)}
          data-testid={`delivery-row-${delivery.id}`}
        >
          <span><strong>{delivery.id}</strong><small>{delivery.sourceSyntheticOrderId}</small></span>
          <span><b className={`delivery-status delivery-status--${delivery.status}`}>{statusLabels[delivery.status]}</b><small>{DELIVERY_STAFF_FIXTURES.find((staff) => staff.id === delivery.assignedStaffId)?.label}</small></span>
        </button>) : <div className="delivery-empty">No deliveries are assigned to this synthetic staff identity.</div>}
      </section>

      {selectedDelivery && <section className="delivery-detail" aria-label={`Synthetic delivery ${selectedDelivery.id}`} data-testid="delivery-detail">
        <div className="samagri-panel-heading"><div><span className="pujaops-micro">SYNTHETIC DELIVERY DETAIL</span><h3>{selectedDelivery.id}</h3></div><Truck size={20}/></div>
        <div className="delivery-facts">
          <div><span>Delivery status</span><strong>{statusLabels[selectedDelivery.status]}</strong></div>
          <div><span>Source synthetic order</span><strong>{selectedDelivery.sourceSyntheticOrderId}</strong></div>
        </div>
        <div className="delivery-recipient">
          <span className="delivery-recipient__icon"><UserRound size={17}/></span>
          <div><strong>{selectedDelivery.recipientLabel}</strong><span><MapPin size={13}/>{selectedDelivery.destinationLabel}</span></div>
        </div>
        <p className="delivery-privacy-note">Synthetic recipient and address labels only. No contact number, payment field, deity, participant, or unrelated devotee information is available.</p>

        <div className="delivery-assignment">
          <div><span>Assigned simulated staff</span><strong>{DELIVERY_STAFF_FIXTURES.find((staff) => staff.id === selectedDelivery.assignedStaffId)?.label}</strong></div>
          {canAssignDelivery && <div className="delivery-assignment__controls">
            <label htmlFor={`delivery-assign-${selectedDelivery.id}`}>Reassign delivery</label>
            <select
              id={`delivery-assign-${selectedDelivery.id}`}
              value={assignmentDrafts[selectedDelivery.id] ?? selectedDelivery.assignedStaffId}
              onChange={(event) => setAssignmentDrafts((items) => ({ ...items, [selectedDelivery.id]: event.target.value }))}
              disabled={!currentReason || ["delivered", "returned", "cancelled"].includes(selectedDelivery.status)}
              data-testid={`delivery-assign-select-${selectedDelivery.id}`}
            >
              {DELIVERY_STAFF_FIXTURES.map((staff) => <option key={staff.id} value={staff.id}>{staff.label}</option>)}
            </select>
            <button type="button" className="pujaops-button pujaops-button--small" disabled={!currentReason || (assignmentDrafts[selectedDelivery.id] ?? selectedDelivery.assignedStaffId) === selectedDelivery.assignedStaffId || ["delivered", "returned", "cancelled"].includes(selectedDelivery.status)} onClick={saveAssignment} data-testid={`delivery-assign-${selectedDelivery.id}`}>Assign</button>
          </div>}
        </div>

        <div className="delivery-timestamps">
          <div className="delivery-dispatch-list"><Clock3 size={14}/><span>Dispatch timestamps</span>{selectedDelivery.dispatchTimestamps.length
            ? <ol>{selectedDelivery.dispatchTimestamps.map((event, index) => <li key={`${event.timestamp}-${index}`}><strong>{displayTime(event.timestamp)}</strong><small>{event.actor} · {event.role}</small></li>)}</ol>
            : <strong>—</strong>}</div>
          <div><Check size={14}/><span>Delivered</span><strong>{displayTime(selectedDelivery.deliveredAt)}</strong></div>
          {selectedDelivery.retryScheduledFor && <div><RefreshCw size={14}/><span>Retry scheduled</span><strong>{displayTime(selectedDelivery.retryScheduledFor)}</strong></div>}
          {selectedDelivery.returnedAt && <div><RefreshCw size={14}/><span>Returned</span><strong>{displayTime(selectedDelivery.returnedAt)}</strong></div>}
          {selectedDelivery.cancelledAt && <div><X size={14}/><span>Cancelled</span><strong>{displayTime(selectedDelivery.cancelledAt)}</strong></div>}
        </div>

        {canManageDelivery && selectedDelivery.status === "out-for-delivery" && <label className="delivery-note-field">
          Delivery attempt note
          <textarea value={attemptNotes[selectedDelivery.id] ?? ""} onChange={(event) => setAttemptNotes((items) => ({ ...items, [selectedDelivery.id]: event.target.value }))} placeholder="Record the synthetic delivery attempt" data-testid="delivery-attempt-note"/>
        </label>}
        {canManageDelivery && selectedDelivery.status === "out-for-delivery" && <p className="delivery-required-note"><AlertTriangle size={14}/> A failed attempt requires both this note and a reason in the shared audit-reason field above.</p>}
        {canManageDelivery && <div className="delivery-actions">
          <h4>Next delivery action</h4>
          {DELIVERY_STATUS_TRANSITIONS[selectedDelivery.status].filter((status) => status !== "retry-scheduled").map((status) => <button
            type="button"
            key={status}
            className={`pujaops-button pujaops-button--small ${["cancelled", "returned", "failed-delivery"].includes(status) ? "pujaops-button--quiet" : ""}`}
            disabled={!currentReason || ((status === "delivered" || status === "failed-delivery") && !(attemptNotes[selectedDelivery.id] ?? "").trim()) || (status === "ready-for-dispatch" && !!selectedDelivery.retryScheduledFor && new Date(selectedDelivery.retryScheduledFor).getTime() > Date.now())}
            onClick={() => recordStatus(status)}
            data-testid={`delivery-status-${status}`}
          >
            {status === "delivered" ? <Check size={13}/> : status === "failed-delivery" ? <AlertTriangle size={13}/> : status === "cancelled" ? <X size={13}/> : <Truck size={13}/>}
            {status === "delivered" ? "Confirm delivered" : status === "failed-delivery" ? "Record failed delivery" : status === "ready-for-dispatch" && selectedDelivery.status === "retry-scheduled" ? "Retry ready for dispatch" : statusLabels[status]}
          </button>)}
          {!DELIVERY_STATUS_TRANSITIONS[selectedDelivery.status].length && <p className="delivery-muted">This synthetic delivery is at a terminal status.</p>}
        </div>}

        {canManageDelivery && ["failed-delivery", "retry-scheduled"].includes(selectedDelivery.status) && <section className="delivery-retry-panel">
          <h4>{selectedDelivery.status === "retry-scheduled" ? "Reschedule retry" : "Retry or reschedule"}</h4>
          <p>The existing source order, assigned staff, recipient label, and destination remain unchanged.</p>
          <label htmlFor="delivery-retry-time">Retry date and time</label>
          <input id="delivery-retry-time" type="datetime-local" value={retrySchedules[selectedDelivery.id] ?? toLocalDateTimeInput(selectedDelivery.retryScheduledFor)} onChange={(event) => setRetrySchedules((items) => ({ ...items, [selectedDelivery.id]: event.target.value }))} data-testid="delivery-retry-time"/>
          <label htmlFor="delivery-retry-note">Retry / reschedule note</label>
          <textarea id="delivery-retry-note" value={retryNotes[selectedDelivery.id] ?? ""} onChange={(event) => setRetryNotes((items) => ({ ...items, [selectedDelivery.id]: event.target.value }))} placeholder="Record why another attempt is scheduled" data-testid="delivery-retry-note"/>
          <button type="button" className="pujaops-button pujaops-button--small" disabled={!currentReason || !(retryNotes[selectedDelivery.id] ?? "").trim() || !(retrySchedules[selectedDelivery.id] ?? selectedDelivery.retryScheduledFor)} onClick={scheduleRetry} data-testid="delivery-schedule-retry">
            <RefreshCw size={13}/> Save retry schedule
          </button>
        </section>}

        {selectedDelivery.attempts.length > 0 && <section className="delivery-attempts">
          <h4>Delivery attempts</h4>
          {selectedDelivery.attempts.map((attempt) => <article key={attempt.id}>
            <strong>{attempt.outcome === "failed" ? "Failed attempt" : "Delivery confirmed"} · {displayTime(attempt.attemptedAt)}</strong>
            <span>{attempt.note}</span>
            {attempt.reason && <small>Reason: {attempt.reason}</small>}
            <small>{attempt.actor} · {attempt.role}</small>
          </article>)}
        </section>}

        {selectedDelivery.retryScheduleHistory.length > 0 && <section className="delivery-attempts">
          <h4>Retry / reschedule history</h4>
          {selectedDelivery.retryScheduleHistory.map((entry, index) => <article key={`${entry.timestamp}-${index}`}>
            <strong>Scheduled for {displayTime(entry.scheduledFor)}</strong>
            <span>{entry.note}</span>
            <small>{entry.actor} · {entry.role} · recorded {displayTime(entry.timestamp)}</small>
            <small>Reason: {entry.reason}</small>
          </article>)}
        </section>}

        <details className="delivery-audit-details">
          <summary>Simulated audit history <span>{selectedDelivery.audit.length}</span></summary>
          <AuditList entries={selectedDelivery.audit}/>
        </details>
      </section>}
    </div>
    <p className="delivery-footer-note">This is a non-persistent rehearsal only. Delivery status does not update a Samagri order, payment, Profile address, booking address snapshot, or external carrier.</p>
  </section>;
}

export default DeliveryAdminWorkspace;
