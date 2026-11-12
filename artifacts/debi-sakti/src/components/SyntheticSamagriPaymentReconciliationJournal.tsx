import React, { FormEvent, useMemo, useState } from "react";
import {
  filterSyntheticSamagriPaymentJournal,
  SandboxRole,
  SyntheticPaymentEventStatus,
  SyntheticPaymentEventType,
  SyntheticSamagriOrder,
  SyntheticSamagriPaymentJournalEvent,
  SyntheticSamagriPaymentJournalInput,
  SyntheticSamagriPaymentJournalResult,
  canPerform,
} from "./puja-admin-operations-model";

const eventStatuses: SyntheticPaymentEventStatus[] = [
  "pending",
  "verification-pending",
  "successful",
  "failed",
  "refunded",
];

function nextEventId(events: SyntheticSamagriPaymentJournalEvent[]) {
  let sequence = 1;
  while (events.some(event => event.eventId === `SIM-SAM-PAY-EVT-${String(sequence).padStart(3, "0")}`)) {
    sequence += 1;
  }
  return `SIM-SAM-PAY-EVT-${String(sequence).padStart(3, "0")}`;
}

function toLocalDateTimeValue(date: Date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

function formatMoney(amountMinor: number, currency: string) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(amountMinor / 100);
}

function label(value: string) {
  return value.replaceAll("-", " ");
}

interface SyntheticSamagriPaymentReconciliationJournalProps {
  role: SandboxRole;
  actor: string;
  reason: string;
  orders: SyntheticSamagriOrder[];
  events: SyntheticSamagriPaymentJournalEvent[];
  initialSourceOrderReference: string;
  onRecord: (input: SyntheticSamagriPaymentJournalInput) => SyntheticSamagriPaymentJournalResult | null;
}

export function SyntheticSamagriPaymentReconciliationJournal({
  role,
  actor,
  reason,
  orders,
  events,
  initialSourceOrderReference,
  onRecord,
}: SyntheticSamagriPaymentReconciliationJournalProps) {
  const [eventId, setEventId] = useState(() => nextEventId(events));
  const [sourceOrderReference, setSourceOrderReference] = useState(initialSourceOrderReference);
  const [paymentStatus, setPaymentStatus] = useState<SyntheticPaymentEventStatus>("pending");
  const [eventTimestampInput, setEventTimestampInput] = useState(() => toLocalDateTimeValue(new Date()));
  const [notes, setNotes] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | SyntheticPaymentEventStatus>("all");
  const [eventTypeFilter, setEventTypeFilter] = useState<"all" | SyntheticPaymentEventType>("all");
  const [referenceFilter, setReferenceFilter] = useState("");
  const [error, setError] = useState("");
  const [resultMessage, setResultMessage] = useState("");

  const selectedOrder = orders.find(item => item.id === sourceOrderReference);
  const visibleEvents = useMemo(() => filterSyntheticSamagriPaymentJournal(events, {
    paymentStatus: statusFilter,
    eventType: eventTypeFilter,
    reference: referenceFilter,
  }), [events, statusFilter, eventTypeFilter, referenceFilter]);

  if (!canPerform(role, "view-payments")) {
    return <section className="pujaops-section" data-testid="samagri-payment-journal-denied">
      <div className="pujaops-locked">
        <span className="pujaops-micro">FINANCIAL JOURNAL RESTRICTED</span>
        <h2>This role cannot view Samagri payment events.</h2>
      </div>
    </section>;
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setResultMessage("");
    if (!selectedOrder) {
      setError("Choose an existing synthetic Samagri order fixture.");
      return;
    }
    if (!reason.trim()) {
      setError("Enter the required financial-action reason in the sandbox controls above.");
      return;
    }
    if (!eventTimestampInput || !Number.isFinite(new Date(eventTimestampInput).getTime())) {
      setError("Enter a valid synthetic event timestamp.");
      return;
    }

    const result = onRecord({
      eventId,
      sourceOrderReference,
      paymentStatus,
      eventTimestamp: new Date(eventTimestampInput).toISOString(),
      notes,
    });
    if (!result) {
      setError("The synthetic payment event was not recorded. Check the role, reason, and fixture.");
      return;
    }
    if (result.kind === "recorded") {
      setEventId(nextEventId(result.events));
      setPaymentStatus("pending");
      setEventTimestampInput(toLocalDateTimeValue(new Date()));
      setNotes("");
      setResultMessage("Synthetic payment status recorded. Order, stock, shipment, and fulfilment states were not advanced.");
    } else if (result.kind === "duplicate") {
      setResultMessage("Duplicate/replayed event ignored. No second journal entry or payment outcome was applied.");
    } else {
      setResultMessage("Event ID conflict rejected. No journal entry or payment outcome was changed.");
    }
  };

  return <section className="pujaops-section payment-journal" data-testid="samagri-payment-journal">
    <div className="pujaops-section-heading">
      <div>
        <span className="pujaops-micro">SYNTHETIC · IN-MEMORY ONLY</span>
        <h2>Samagri Payment Reconciliation Journal</h2>
      </div>
      <span className="pujaops-muted">{events.length} recorded event{events.length === 1 ? "" : "s"}</span>
    </div>
    <div className="pujaops-warning payment-journal__warning" role="note">
      <div>
        <strong>Simulation only — no gateway verification</strong>
        <p>Events use synthetic Samagri fixtures and do not prove a payment, initiate a refund, or contact a provider. This journal is separate from the Puja journal and clears on reload. Recording an outcome changes only the Samagri payment status; it does not advance the order, reserve or deduct inventory, create a shipment, or trigger fulfilment.</p>
      </div>
    </div>

    <form className="payment-journal__form" onSubmit={submit}>
      <div className="payment-journal__form-heading">
        <div><span className="pujaops-micro">RECORD A SAMAGRI FIXTURE EVENT</span><h3>Payment outcome</h3></div>
        <p>Reference, amount and currency come from the selected synthetic order fixture. A reason is required for each financial action.</p>
      </div>
      <div className="payment-journal__fields">
        <label>Unique synthetic event ID
          <input value={eventId} onChange={event => setEventId(event.target.value)} maxLength={58} data-testid="samagri-payment-event-id"/>
        </label>
        <label>Samagri order
          <select value={sourceOrderReference} onChange={event => setSourceOrderReference(event.target.value)} data-testid="samagri-payment-event-source">
            {orders.map(order => <option key={order.id} value={order.id}>{order.id}</option>)}
          </select>
        </label>
        <label>Payment reference · fixture
          <input readOnly value={selectedOrder?.paymentReference ?? ""} data-testid="samagri-payment-reference-readonly"/>
        </label>
        <label>Fixture amount · not a live quote
          <input readOnly value={selectedOrder ? formatMoney(selectedOrder.paymentAmountMinor, selectedOrder.paymentCurrency) : ""} data-testid="samagri-payment-amount-readonly"/>
        </label>
        <label>Outcome
          <select value={paymentStatus} onChange={event => setPaymentStatus(event.target.value as SyntheticPaymentEventStatus)} data-testid="samagri-payment-event-status">
            {eventStatuses.map(status => <option key={status} value={status}>{label(status)}</option>)}
          </select>
        </label>
        <label>Event timestamp
          <input type="datetime-local" value={eventTimestampInput} onChange={event => setEventTimestampInput(event.target.value)} data-testid="samagri-payment-event-timestamp"/>
        </label>
        <label className="payment-journal__notes">Notes · optional
          <textarea value={notes} onChange={event => setNotes(event.target.value)} rows={2} maxLength={240} data-testid="samagri-payment-event-notes"/>
        </label>
      </div>
      <div className="payment-journal__submit-row">
        <span>Actor, role and recorded timestamp are captured with the event.</span>
        <button type="submit" className="pujaops-button" disabled={!reason.trim() || !selectedOrder} data-testid="samagri-payment-event-submit">
          Record synthetic event
        </button>
      </div>
      {error && <p className="payment-journal__error" role="alert">{error}</p>}
      {resultMessage && <p className="payment-journal__actor" role="status" data-testid="samagri-payment-event-result">{resultMessage}</p>}
      <p className="payment-journal__actor">Simulated actor: <strong>{actor}</strong> · role: <strong>{role}</strong> · required reason: <strong>{reason.trim() || "not entered"}</strong></p>
    </form>

    <div className="payment-journal__filters" aria-label="Samagri payment journal filters">
      <label>Payment status
        <select value={statusFilter} onChange={event => setStatusFilter(event.target.value as typeof statusFilter)} data-testid="samagri-payment-journal-filter-status">
          <option value="all">All outcomes</option>
          {eventStatuses.map(status => <option key={status} value={status}>{label(status)}</option>)}
        </select>
      </label>
      <label>Event type
        <select value={eventTypeFilter} onChange={event => setEventTypeFilter(event.target.value as typeof eventTypeFilter)} data-testid="samagri-payment-journal-filter-type">
          <option value="all">All event types</option>
          <option value="payment-outcome">Payment outcome</option>
          <option value="refund-outcome">Refund outcome · simulated status only</option>
        </select>
      </label>
      <label className="payment-journal__search">Event, order or payment reference
        <input value={referenceFilter} onChange={event => setReferenceFilter(event.target.value)} placeholder="Search synthetic references" data-testid="samagri-payment-journal-filter-reference"/>
      </label>
    </div>

    {visibleEvents.length === 0 ? <div className="pujaops-empty payment-journal__empty">
      No Samagri journal events match these filters yet.
    </div> : <div className="payment-journal__list" data-testid="samagri-payment-journal-events">
      {visibleEvents.map(item => <article className="payment-journal__event" key={item.eventId} data-testid={`samagri-payment-event-${item.eventId}`}>
        <div className="payment-journal__event-heading">
          <div><span className="pujaops-micro">{item.eventType === "refund-outcome" ? "SIMULATED REFUND OUTCOME" : "SIMULATED PAYMENT OUTCOME"}</span><h3>{item.eventId}</h3></div>
          <span className={`pujaops-pill ${item.paymentStatus === "successful" ? "pujaops-pill--ready" : ""}`}>{label(item.paymentStatus)}</span>
        </div>
        <dl>
          <div><dt>Source</dt><dd>Samagri order · {item.sourceOrderReference}</dd></div>
          <div><dt>Payment reference</dt><dd>{item.paymentReference}</dd></div>
          <div><dt>Fixture amount</dt><dd>{formatMoney(item.amountMinor, item.currency)}</dd></div>
          <div><dt>Event timestamp</dt><dd>{new Date(item.eventTimestamp).toLocaleString()}</dd></div>
          <div><dt>Recorded timestamp</dt><dd>{new Date(item.recordedTimestamp).toLocaleString()}</dd></div>
          <div><dt>Actor / role</dt><dd>{item.actor} · {item.role}</dd></div>
          <div><dt>Audit reason</dt><dd>{item.reason}</dd></div>
          {item.notes && <div><dt>Notes</dt><dd>{item.notes}</dd></div>}
        </dl>
      </article>)}
    </div>}
  </section>;
}
