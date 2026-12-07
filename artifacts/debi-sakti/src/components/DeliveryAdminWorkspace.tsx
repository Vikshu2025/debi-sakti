import React, { useMemo, useState } from "react";
import { AlertTriangle, Check, Clock3, MapPin, PackageCheck, RefreshCw, Truck, UserRound, X } from "lucide-react";
import {
  AuditEntry,
  COURIER_OPERATORS,
  COURIER_SHIPMENT_TRANSITIONS,
  CourierShipmentDetailsInput,
  SandboxRole,
  SyntheticCourierShipment,
  SyntheticSamagriOrder,
  assignSyntheticCourierShipment,
  canPerform,
  changeSyntheticCourierShipmentStatus,
  getSyntheticCourierShipmentsForRole,
  recordSyntheticCourierTrackingUpdate,
  scheduleSyntheticCourierShipmentRetry,
  updateSyntheticCourierShipmentDetails,
} from "./puja-admin-operations-model";

type LinkedOrderSummary = Pick<SyntheticSamagriOrder, "id" | "fulfillmentChoice" | "deliveryDestination">;
type ShipmentDetailsDraft = {
  carrier: CourierShipmentDetailsInput["carrier"];
  otherCarrierName: string;
  trackingNumber: string;
  dispatchDate: string;
};

const statusLabels: Record<SyntheticCourierShipment["status"], string> = {
  created: "Created",
  "ready-for-dispatch": "Ready for dispatch",
  dispatched: "Handed to carrier · dispatched",
  "in-transit": "In transit",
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
  if (!entries.length) return <p className="delivery-muted">No simulated actions recorded for this shipment.</p>;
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
  linkedOrders: LinkedOrderSummary[];
  shipments: SyntheticCourierShipment[];
  availableSamagriOrderIds: string[];
  activeOperatorId: string;
  setActiveOperatorId: (id: string) => void;
  selectedShipmentId: string;
  setSelectedShipmentId: (id: string) => void;
  onChangeShipment: (shipment: SyntheticCourierShipment) => void;
  onCreateShipment: (
    sourceOrderId: string,
    details: CourierShipmentDetailsInput,
    assignedOperatorId: string,
    reason: string,
  ) => SyntheticCourierShipment;
  onReasonConsumed: () => void;
  onAudit: (entry: AuditEntry) => void;
  onAnnounce: (message: string) => void;
};

const emptyDetails = (): ShipmentDetailsDraft => ({
  carrier: "india-post",
  otherCarrierName: "",
  trackingNumber: "",
  dispatchDate: "",
});

export function DeliveryAdminWorkspace({
  role,
  actor,
  reason,
  linkedOrders,
  shipments,
  availableSamagriOrderIds,
  activeOperatorId,
  setActiveOperatorId,
  selectedShipmentId,
  setSelectedShipmentId,
  onChangeShipment,
  onCreateShipment,
  onReasonConsumed,
  onAudit,
  onAnnounce,
}: Props) {
  const [createSourceOrderId, setCreateSourceOrderId] = useState("");
  const [createOperatorId, setCreateOperatorId] = useState(COURIER_OPERATORS[0]?.id ?? "");
  const [createDetails, setCreateDetails] = useState<ShipmentDetailsDraft>(emptyDetails);
  const [assignmentDrafts, setAssignmentDrafts] = useState<Record<string, string>>({});
  const [detailsDrafts, setDetailsDrafts] = useState<Record<string, ShipmentDetailsDraft>>({});
  const [attemptNotes, setAttemptNotes] = useState<Record<string, string>>({});
  const [trackingStatuses, setTrackingStatuses] = useState<Record<string, string>>({});
  const [trackingNotes, setTrackingNotes] = useState<Record<string, string>>({});
  const [retrySchedules, setRetrySchedules] = useState<Record<string, string>>({});
  const [retryNotes, setRetryNotes] = useState<Record<string, string>>({});
  const canViewDelivery = canPerform(role, "view-delivery");
  const canManageShipment = canPerform(role, "manage-delivery");
  const canAssignShipment = canPerform(role, "assign-delivery");
  const visibleShipments = useMemo(
    () => getSyntheticCourierShipmentsForRole(shipments, role, activeOperatorId),
    [shipments, role, activeOperatorId],
  );
  const selectedShipment = visibleShipments.find((item) => item.id === selectedShipmentId) ?? visibleShipments[0];
  const selectedOrder = selectedShipment && linkedOrders.find((order) => order.id === selectedShipment.sourceSamagriOrderId);
  const currentReason = reason.trim();
  const currentActor = actor.trim() || "Synthetic courier operator";
  const orderById = useMemo(() => new Map(linkedOrders.map((order) => [order.id, order])), [linkedOrders]);

  const detailsFor = (shipment: SyntheticCourierShipment): ShipmentDetailsDraft =>
    detailsDrafts[shipment.id] ?? {
      carrier: shipment.carrier,
      otherCarrierName: shipment.carrier === "other-courier" ? shipment.carrierName : "",
      trackingNumber: shipment.trackingNumber ?? "",
      dispatchDate: shipment.dispatchDate ?? "",
    };

  const announceError = (error: unknown, fallback: string) =>
    onAnnounce(error instanceof Error ? error.message : fallback);

  const recordStatus = (status: SyntheticCourierShipment["status"]) => {
    if (!selectedShipment) return;
    try {
      const updated = changeSyntheticCourierShipmentStatus(
        selectedShipment,
        status,
        role,
        activeOperatorId,
        currentActor,
        new Date().toISOString(),
        currentReason,
        attemptNotes[selectedShipment.id] ?? "",
      );
      onChangeShipment(updated);
      onAudit(updated.audit.at(-1)!);
      setAttemptNotes((items) => ({ ...items, [selectedShipment.id]: "" }));
      onReasonConsumed();
      onAnnounce(`${updated.id} is now ${statusLabels[updated.status]}. Samagri order and payment statuses were not changed.`);
    } catch (error) {
      announceError(error, "Courier shipment status change unavailable.");
    }
  };

  const saveAssignment = () => {
    if (!selectedShipment) return;
    const operatorId = assignmentDrafts[selectedShipment.id] ?? selectedShipment.assignedOperatorId;
    try {
      const updated = assignSyntheticCourierShipment(
        selectedShipment,
        operatorId,
        role,
        currentActor,
        new Date().toISOString(),
        currentReason,
      );
      onChangeShipment(updated);
      onAudit(updated.audit.at(-1)!);
      onReasonConsumed();
      onAnnounce(`${updated.id} was assigned to ${COURIER_OPERATORS.find((operator) => operator.id === operatorId)?.label}.`);
    } catch (error) {
      announceError(error, "Courier shipment assignment unavailable.");
    }
  };

  const createShipment = () => {
    try {
      const created = onCreateShipment(
        createSourceOrderId,
        {
          carrier: createDetails.carrier,
          otherCarrierName: createDetails.otherCarrierName,
          trackingNumber: createDetails.trackingNumber,
          dispatchDate: createDetails.dispatchDate,
        },
        createOperatorId,
        currentReason,
      );
      onAudit(created.audit.at(-1)!);
      setCreateSourceOrderId("");
      setCreateDetails(emptyDetails());
      onReasonConsumed();
      setSelectedShipmentId(created.id);
      onAnnounce(`${created.id} was linked to Samagri order ${created.sourceSamagriOrderId}.`);
    } catch (error) {
      announceError(error, "Synthetic courier shipment creation unavailable.");
    }
  };

  const saveShipmentDetails = () => {
    if (!selectedShipment) return;
    const draft = detailsFor(selectedShipment);
    try {
      const updated = updateSyntheticCourierShipmentDetails(
        selectedShipment,
        {
          carrier: draft.carrier,
          otherCarrierName: draft.otherCarrierName,
          trackingNumber: draft.trackingNumber,
          dispatchDate: draft.dispatchDate,
        },
        role,
        activeOperatorId,
        currentActor,
        new Date().toISOString(),
        currentReason,
      );
      onChangeShipment(updated);
      onAudit(updated.audit.at(-1)!);
      onReasonConsumed();
      onAnnounce("Synthetic carrier and dispatch details saved in this session only.");
    } catch (error) {
      announceError(error, "Courier shipment details could not be saved.");
    }
  };

  const recordTrackingUpdate = () => {
    if (!selectedShipment) return;
    try {
      const updated = recordSyntheticCourierTrackingUpdate(
        selectedShipment,
        trackingStatuses[selectedShipment.id] ?? "",
        trackingNotes[selectedShipment.id] ?? "",
        role,
        activeOperatorId,
        currentActor,
        new Date().toISOString(),
        currentReason,
      );
      onChangeShipment(updated);
      onAudit(updated.audit.at(-1)!);
      setTrackingStatuses((items) => ({ ...items, [selectedShipment.id]: "" }));
      setTrackingNotes((items) => ({ ...items, [selectedShipment.id]: "" }));
      onReasonConsumed();
      onAnnounce("Manual synthetic carrier update recorded; no carrier API was called.");
    } catch (error) {
      announceError(error, "Manual tracking update unavailable.");
    }
  };

  const scheduleRetry = () => {
    if (!selectedShipment) return;
    try {
      const scheduledFor = new Date(retrySchedules[selectedShipment.id] ?? "").toISOString();
      const updated = scheduleSyntheticCourierShipmentRetry(
        selectedShipment,
        scheduledFor,
        role,
        activeOperatorId,
        currentActor,
        new Date().toISOString(),
        currentReason,
        retryNotes[selectedShipment.id] ?? "",
      );
      onChangeShipment(updated);
      onAudit(updated.audit.at(-1)!);
      onReasonConsumed();
      onAnnounce(`Retry scheduled for ${displayTime(updated.retryScheduledFor)}. The linked order and mock destination remain unchanged.`);
    } catch (error) {
      announceError(error, "Retry could not be scheduled.");
    }
  };

  const changeDraft = (
    setter: React.Dispatch<React.SetStateAction<ShipmentDetailsDraft>>,
    field: keyof ShipmentDetailsDraft,
    value: string,
  ) => setter((current) => ({ ...current, [field]: value }));

  if (!canViewDelivery) return null;

  const createSourceOrder = orderById.get(createSourceOrderId);
  const selectedDetails = selectedShipment ? detailsFor(selectedShipment) : null;
  const hasOutcomeAction = selectedShipment &&
    COURIER_SHIPMENT_TRANSITIONS[selectedShipment.status].some((status) => ["delivered", "failed-delivery", "returned"].includes(status));
  const canEditCarrierDetails = Boolean(selectedShipment && ["created", "ready-for-dispatch"].includes(selectedShipment.status));

  return <section className="pujaops-section delivery-workspace" data-testid="courier-shipment-workspace">
    <div className="pujaops-section-heading">
      <div><span className="pujaops-micro">SYNTHETIC · MOCK DOMESTIC DESTINATIONS ONLY</span><h2>Courier shipment operations</h2></div>
      <span className="pujaops-muted">Role scope: {role}</span>
    </div>
    <div className="delivery-banner" role="note">
      Development-only in-memory rehearsal. India Post and Other Courier are external carriers; DEBI SAKTI has no delivery fleet or delivery-agent tracking. No carrier API is called. Use only mock destination labels and tracking numbers beginning <strong>SIM-TRK-</strong>. Payment details and personal customer data are not available.
    </div>
    <div className="delivery-eligibility-note" role="note">
      A shipment must link to a paid, ready synthetic Samagri order with an explicit domestic recipient destination. “Offer at Temple” never creates a courier shipment. “Distressed People” is eligible only when an explicit domestic delivery-to-recipient destination is present.
    </div>

    {role === "Delivery" && <label className="delivery-staff-switch">
      <span>Simulate assigned courier operator</span>
      <select value={activeOperatorId} onChange={(event) => setActiveOperatorId(event.target.value)} data-testid="courier-active-operator">
        {COURIER_OPERATORS.map((operator) => <option key={operator.id} value={operator.id}>{operator.label}</option>)}
      </select>
      <small>Only shipments assigned to this synthetic logistics identity are shown.</small>
    </label>}

    {canAssignShipment && <section className="delivery-create-panel" aria-label="Create synthetic courier shipment">
      <div><span className="pujaops-micro">SUPER ADMINISTRATOR · LINKED SAMAGRI ORDERS</span><h3>Create courier shipment</h3><p>Eligible order references only; no separate delivery-source list is used.</p></div>
      <label>Eligible Samagri order
        <select value={createSourceOrderId} onChange={(event) => setCreateSourceOrderId(event.target.value)} data-testid="shipment-source-order">
          <option value="">Choose an eligible synthetic order</option>
          {availableSamagriOrderIds.map((id) => <option key={id} value={id}>{id}</option>)}
        </select>
      </label>
      {createSourceOrder && <div className="delivery-create-source">
        <strong>{createSourceOrder.fulfillmentChoice}</strong>
        <span>{createSourceOrder.deliveryDestination?.label ?? "No domestic recipient destination"}</span>
      </div>}
      <label>Carrier
        <select value={createDetails.carrier} onChange={(event) => changeDraft(setCreateDetails, "carrier", event.target.value)} data-testid="shipment-create-carrier">
          <option value="india-post">India Post</option>
          <option value="other-courier">Other Courier</option>
        </select>
      </label>
      {createDetails.carrier === "other-courier" && <label>Other Courier carrier name
        <input value={createDetails.otherCarrierName} maxLength={80} onChange={(event) => changeDraft(setCreateDetails, "otherCarrierName", event.target.value)} placeholder="Synthetic carrier name" data-testid="shipment-create-other-carrier"/>
      </label>}
      <label>Assign courier operator
        <select value={createOperatorId} onChange={(event) => setCreateOperatorId(event.target.value)} data-testid="shipment-create-operator">
          {COURIER_OPERATORS.map((operator) => <option key={operator.id} value={operator.id}>{operator.label}</option>)}
        </select>
      </label>
      <label>Mock tracking / consignment number
        <input value={createDetails.trackingNumber} maxLength={50} onChange={(event) => changeDraft(setCreateDetails, "trackingNumber", event.target.value)} placeholder="SIM-TRK-DEMO-001" data-testid="shipment-create-tracking"/>
      </label>
      <label>Dispatch date
        <input type="date" value={createDetails.dispatchDate} onChange={(event) => changeDraft(setCreateDetails, "dispatchDate", event.target.value)} data-testid="shipment-create-dispatch-date"/>
      </label>
      <button type="button" className="pujaops-button pujaops-button--small" disabled={!currentReason || !createSourceOrderId} onClick={createShipment} data-testid="shipment-create">
        <PackageCheck size={14}/> Create linked shipment
      </button>
      {!availableSamagriOrderIds.length && <small>No paid, ready, eligible synthetic domestic-delivery Samagri order is available.</small>}
    </section>}

    <div className="delivery-layout">
      <section className="delivery-queue" aria-label="Synthetic courier shipment queue">
        <div className="samagri-panel-heading"><div><span className="pujaops-micro">SHIPMENT STATUS ONLY</span><h3>Courier queue</h3></div><span>{visibleShipments.length} visible</span></div>
        {visibleShipments.length ? visibleShipments.map((shipment) => <button
          type="button"
          key={shipment.id}
          className={`delivery-queue-row ${selectedShipment?.id === shipment.id ? "is-selected" : ""}`}
          aria-pressed={selectedShipment?.id === shipment.id}
          onClick={() => setSelectedShipmentId(shipment.id)}
          data-testid={`shipment-row-${shipment.id}`}
        >
          <span><strong>{shipment.id}</strong><small>{shipment.sourceSamagriOrderId}</small></span>
          <span><b className={`delivery-status delivery-status--${shipment.status}`}>{statusLabels[shipment.status]}</b><small>{shipment.carrierName} · {COURIER_OPERATORS.find((operator) => operator.id === shipment.assignedOperatorId)?.label}</small></span>
        </button>) : <div className="delivery-empty">No courier shipments are assigned to this synthetic operator.</div>}
      </section>

      {selectedShipment && <section className="delivery-detail" aria-label={`Synthetic courier shipment ${selectedShipment.id}`} data-testid="shipment-detail">
        <div className="samagri-panel-heading"><div><span className="pujaops-micro">LINKED SYNTHETIC SHIPMENT</span><h3>{selectedShipment.id}</h3></div><Truck size={20}/></div>
        <div className="delivery-facts">
          <div><span>Shipment status · separate</span><strong>{statusLabels[selectedShipment.status]}</strong></div>
          <div><span>Linked Samagri order</span><strong>{selectedShipment.sourceSamagriOrderId}</strong></div>
          <div><span>External carrier</span><strong>{selectedShipment.carrierName}</strong></div>
        </div>
        {selectedOrder && <div className="delivery-source-facts">
          <div><span>Order fulfilment choice</span><strong>{selectedOrder.fulfillmentChoice}</strong></div>
          <div><span>Mock destination</span><strong>{selectedOrder.deliveryDestination?.label ?? "No recipient destination"}</strong></div>
        </div>}
        <div className="delivery-recipient">
          <span className="delivery-recipient__icon"><UserRound size={17}/></span>
          <div><strong>{selectedShipment.recipientLabel}</strong><span><MapPin size={13}/>{selectedShipment.destinationLabel}</span></div>
        </div>
        <p className="delivery-privacy-note">Only mock recipient and destination labels are shown. No phone, payment, personal booking, Profile address, or address snapshot is accessible. This workflow is not an in-house driver route tracker.</p>

        <div className="delivery-assignment">
          <div><span>Assigned courier operator</span><strong>{COURIER_OPERATORS.find((operator) => operator.id === selectedShipment.assignedOperatorId)?.label}</strong></div>
          {canAssignShipment && <div className="delivery-assignment__controls">
            <label htmlFor={`shipment-assign-${selectedShipment.id}`}>Reassign shipment</label>
            <select
              id={`shipment-assign-${selectedShipment.id}`}
              value={assignmentDrafts[selectedShipment.id] ?? selectedShipment.assignedOperatorId}
              onChange={(event) => setAssignmentDrafts((items) => ({ ...items, [selectedShipment.id]: event.target.value }))}
              disabled={!currentReason || ["delivered", "returned", "cancelled"].includes(selectedShipment.status)}
              data-testid={`shipment-assign-select-${selectedShipment.id}`}
            >
              {COURIER_OPERATORS.map((operator) => <option key={operator.id} value={operator.id}>{operator.label}</option>)}
            </select>
            <button type="button" className="pujaops-button pujaops-button--small" disabled={!currentReason || (assignmentDrafts[selectedShipment.id] ?? selectedShipment.assignedOperatorId) === selectedShipment.assignedOperatorId || ["delivered", "returned", "cancelled"].includes(selectedShipment.status)} onClick={saveAssignment} data-testid={`shipment-assign-${selectedShipment.id}`}>Assign</button>
          </div>}
        </div>

        {selectedDetails && <section className="shipment-details-form" aria-label="Carrier and dispatch details">
          <h4>Carrier, tracking and dispatch details</h4>
          <label>Carrier
            <select
              value={selectedDetails.carrier}
              disabled={!canManageShipment || !currentReason || !canEditCarrierDetails}
              onChange={(event) => setDetailsDrafts(items => ({ ...items, [selectedShipment.id]: { ...selectedDetails, carrier: event.target.value as ShipmentDetailsDraft["carrier"] } }))}
              data-testid="shipment-carrier"
            >
              <option value="india-post">India Post</option>
              <option value="other-courier">Other Courier</option>
            </select>
          </label>
          {selectedDetails.carrier === "other-courier" && <label>Other Courier carrier name
            <input value={selectedDetails.otherCarrierName} maxLength={80} disabled={!canManageShipment || !currentReason || !canEditCarrierDetails} onChange={(event) => setDetailsDrafts(items => ({ ...items, [selectedShipment.id]: { ...selectedDetails, otherCarrierName: event.target.value } }))} data-testid="shipment-other-carrier"/>
          </label>}
          <label>Mock tracking / consignment number
            <input value={selectedDetails.trackingNumber} maxLength={50} disabled={!canManageShipment || !currentReason || !canEditCarrierDetails} onChange={(event) => setDetailsDrafts(items => ({ ...items, [selectedShipment.id]: { ...selectedDetails, trackingNumber: event.target.value } }))} placeholder="SIM-TRK-DEMO-001" data-testid="shipment-tracking-number"/>
          </label>
          <label>Dispatch date
            <input type="date" value={selectedDetails.dispatchDate} disabled={!canManageShipment || !currentReason || !canEditCarrierDetails} onChange={(event) => setDetailsDrafts(items => ({ ...items, [selectedShipment.id]: { ...selectedDetails, dispatchDate: event.target.value } }))} data-testid="shipment-dispatch-date"/>
          </label>
          {canEditCarrierDetails && <button type="button" className="pujaops-button pujaops-button--small" disabled={!canManageShipment || !currentReason} onClick={saveShipmentDetails} data-testid="shipment-save-details">Save carrier details</button>}
          <small>Use a SIM-TRK-prefixed mock tracking number only. Carrier selection and tracking are manual rehearsal data; no carrier system is contacted.</small>
        </section>}

        <div className="delivery-timestamps">
          <div className="delivery-dispatch-list"><Clock3 size={14}/><span>Dispatch / handover timestamps</span>{selectedShipment.dispatchTimestamps.length
            ? <ol>{selectedShipment.dispatchTimestamps.map((event, index) => <li key={`${event.timestamp}-${index}`}><strong>{displayTime(event.timestamp)}</strong><small>{event.actor} · {event.role} · {event.reason}</small></li>)}
              </ol>
            : <strong>—</strong>}</div>
          <div><Check size={14}/><span>Delivered</span><strong>{displayTime(selectedShipment.deliveredAt)}</strong></div>
          {selectedShipment.retryScheduledFor && <div><RefreshCw size={14}/><span>Retry scheduled</span><strong>{displayTime(selectedShipment.retryScheduledFor)}</strong></div>}
          {selectedShipment.returnedAt && <div><RefreshCw size={14}/><span>Returned</span><strong>{displayTime(selectedShipment.returnedAt)}</strong></div>}
          {selectedShipment.cancelledAt && <div><X size={14}/><span>Cancelled</span><strong>{displayTime(selectedShipment.cancelledAt)}</strong></div>}
        </div>

        {canManageShipment && selectedShipment.status !== "delivered" && selectedShipment.status !== "returned" && selectedShipment.status !== "cancelled" && <section className="shipment-tracking-form">
          <h4>Manual carrier tracking update</h4>
          <label>Carrier status
            <input maxLength={80} value={trackingStatuses[selectedShipment.id] ?? ""} onChange={(event) => setTrackingStatuses(items => ({ ...items, [selectedShipment.id]: event.target.value }))} placeholder="Example: Arrived at sorting centre" data-testid="shipment-tracking-status"/>
          </label>
          <label>Tracking note
            <textarea maxLength={500} value={trackingNotes[selectedShipment.id] ?? ""} onChange={(event) => setTrackingNotes(items => ({ ...items, [selectedShipment.id]: event.target.value }))} placeholder="Enter a synthetic carrier update note" data-testid="shipment-tracking-note"/>
          </label>
          <button type="button" className="pujaops-button pujaops-button--small" disabled={!currentReason || !(trackingStatuses[selectedShipment.id] ?? "").trim() || !(trackingNotes[selectedShipment.id] ?? "").trim()} onClick={recordTrackingUpdate} data-testid="shipment-record-tracking-update">Record manual update</button>
        </section>}

        {selectedShipment.trackingUpdates.length > 0 && <section className="delivery-attempts">
          <h4>Manual tracking history</h4>
          {selectedShipment.trackingUpdates.map((update) => <article key={update.id}>
            <strong>{update.carrierStatus} · {displayTime(update.recordedAt)}</strong>
            <span>{update.note}</span><small>{update.actor} · {update.role}</small><small>Reason: {update.reason}</small>
          </article>)}
        </section>}

        {canManageShipment && hasOutcomeAction && <label className="delivery-note-field">
          Delivery attempt / outcome note
          <textarea value={attemptNotes[selectedShipment.id] ?? ""} onChange={(event) => setAttemptNotes((items) => ({ ...items, [selectedShipment.id]: event.target.value }))} placeholder="Record the synthetic delivery attempt or return outcome" data-testid="shipment-attempt-note"/>
        </label>}
        {canManageShipment && COURIER_SHIPMENT_TRANSITIONS[selectedShipment.status].includes("failed-delivery") && <p className="delivery-required-note"><AlertTriangle size={14}/> A failed delivery requires this note and a reason in the shared audit-reason field above.</p>}
        {canManageShipment && <div className="delivery-actions">
          <h4>Next courier shipment action</h4>
          {COURIER_SHIPMENT_TRANSITIONS[selectedShipment.status].filter((status) => status !== "retry-scheduled").map((status) => <button
            type="button"
            key={status}
            className={`pujaops-button pujaops-button--small ${["cancelled", "returned", "failed-delivery"].includes(status) ? "pujaops-button--quiet" : ""}`}
            disabled={!currentReason ||
              (status === "dispatched" && (!selectedShipment.trackingNumber || !selectedShipment.dispatchDate)) ||
              (["delivered", "failed-delivery", "returned"].includes(status) && !(attemptNotes[selectedShipment.id] ?? "").trim()) ||
              (status === "ready-for-dispatch" && !!selectedShipment.retryScheduledFor && new Date(selectedShipment.retryScheduledFor).getTime() > Date.now())}
            onClick={() => recordStatus(status)}
            data-testid={`shipment-status-${status}`}
          >
            {status === "delivered" ? <Check size={13}/> : status === "failed-delivery" ? <AlertTriangle size={13}/> : status === "cancelled" ? <X size={13}/> : <Truck size={13}/>}
            {status === "dispatched" ? "Handed to carrier / mark dispatched" :
              status === "delivered" ? "Confirm delivered" :
                status === "failed-delivery" ? "Record failed delivery" :
                  status === "ready-for-dispatch" && selectedShipment.status === "retry-scheduled" ? "Retry ready for dispatch" :
                    statusLabels[status]}
          </button>)}
          {!COURIER_SHIPMENT_TRANSITIONS[selectedShipment.status].length && <p className="delivery-muted">This synthetic courier shipment is at a terminal status.</p>}
        </div>}

        {canManageShipment && ["failed-delivery", "retry-scheduled"].includes(selectedShipment.status) && <section className="delivery-retry-panel">
          <h4>{selectedShipment.status === "retry-scheduled" ? "Reschedule retry" : "Retry or reschedule"}</h4>
          <p>The linked Samagri order, assigned address choice and mock destination are preserved.</p>
          <label htmlFor="shipment-retry-time">Retry date and time</label>
          <input id="shipment-retry-time" type="datetime-local" value={retrySchedules[selectedShipment.id] ?? toLocalDateTimeInput(selectedShipment.retryScheduledFor)} onChange={(event) => setRetrySchedules((items) => ({ ...items, [selectedShipment.id]: event.target.value }))} data-testid="shipment-retry-time"/>
          <label htmlFor="shipment-retry-note">Retry / reschedule note</label>
          <textarea id="shipment-retry-note" value={retryNotes[selectedShipment.id] ?? ""} onChange={(event) => setRetryNotes((items) => ({ ...items, [selectedShipment.id]: event.target.value }))} placeholder="Record why another attempt is scheduled" data-testid="shipment-retry-note"/>
          <button type="button" className="pujaops-button pujaops-button--small" disabled={!currentReason || !(retryNotes[selectedShipment.id] ?? "").trim() || !(retrySchedules[selectedShipment.id] ?? selectedShipment.retryScheduledFor)} onClick={scheduleRetry} data-testid="shipment-schedule-retry">
            <RefreshCw size={13}/> Save retry schedule
          </button>
        </section>}

        {selectedShipment.attempts.length > 0 && <section className="delivery-attempts">
          <h4>Delivery attempts</h4>
          {selectedShipment.attempts.map((attempt) => <article key={attempt.id}>
            <strong>{attempt.outcome === "failed" ? "Failed attempt" : attempt.outcome === "returned" ? "Returned shipment" : "Delivery confirmed"} · {displayTime(attempt.attemptedAt)}</strong>
            <span>{attempt.note}</span>
            {attempt.reason && <small>Reason: {attempt.reason}</small>}
            <small>{attempt.actor} · {attempt.role}</small>
          </article>)}
        </section>}

        {selectedShipment.retryScheduleHistory.length > 0 && <section className="delivery-attempts">
          <h4>Retry / reschedule history</h4>
          {selectedShipment.retryScheduleHistory.map((entry, index) => <article key={`${entry.timestamp}-${index}`}>
            <strong>Scheduled for {displayTime(entry.scheduledFor)}</strong>
            <span>{entry.note}</span>
            <small>{entry.actor} · {entry.role} · recorded {displayTime(entry.timestamp)}</small>
            <small>Reason: {entry.reason}</small>
          </article>)}
        </section>}

        <details className="delivery-audit-details">
          <summary>Simulated audit history <span>{selectedShipment.audit.length}</span></summary>
          <AuditList entries={selectedShipment.audit}/>
        </details>
      </section>}
    </div>
    <p className="delivery-footer-note">Changes are kept only in local development-session state. Shipment actions never change the linked Samagri payment status or order status; the separate “Handed to carrier” order handoff is recorded by Samagri & Inventory. No carrier APIs, real data, or live fulfillment systems are connected.</p>
  </section>;
}

export default DeliveryAdminWorkspace;
