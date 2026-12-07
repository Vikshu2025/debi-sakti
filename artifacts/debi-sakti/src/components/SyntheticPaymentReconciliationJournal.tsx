import React, { FormEvent, useEffect, useMemo, useState } from "react";
import {
  filterSyntheticPaymentJournal,
  SyntheticPaymentEventStatus,
  SyntheticPaymentEventType,
  SyntheticPaymentJournalEvent,
  SyntheticPaymentJournalInput,
  SyntheticPaymentJournalResult,
  SyntheticPaymentSourceFixture,
  SandboxRole,
  canPerform,
} from "./puja-admin-operations-model";

const eventStatuses: SyntheticPaymentEventStatus[] = [
  "pending",
  "verification-pending",
  "successful",
  "failed",
  "refunded",
];

function nextEventId(events: SyntheticPaymentJournalEvent[]) {
  let sequence = 1;
  while (events.some(event => event.eventId === `SIM-PAY-EVT-${String(sequence).padStart(3, "0")}`)) {
    sequence += 1;
  }
  return `SIM-PAY-EVT-${String(sequence).padStart(3, "0")}`;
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

interface SyntheticPaymentReconciliationJournalProps {
  role: SandboxRole;
  actor: string;
  reason: string;
  sourceFixtures: SyntheticPaymentSourceFixture[];
  events: SyntheticPaymentJournalEvent[];
  initialSourceOrderReference: string;
  onRecord: (input: SyntheticPaymentJournalInput) => SyntheticPaymentJournalResult | null;
}

export function SyntheticPaymentReconciliationJournal({
  role,
  actor,
  reason,
  sourceFixtures,
  events,
  initialSourceOrderReference,
  onRecord,
}: SyntheticPaymentReconciliationJournalProps) {
  const [eventId, setEventId] = useState(() => nextEventId(events));
  const [sourceOrderReference, setSourceOrderReference] = useState(initialSourceOrderReference);
  const [paymentStatus, setPaymentStatus] = useState<SyntheticPaymentEventStatus>("pending");
  const [eventTimestampInput, setEventTimestampInput] = useState(() => toLocalDateTimeValue(new Date()));
  const [notes, setNotes] = useState("");
  const [sourceFilter, setSourceFilter] = useState<"all" | "puja-booking">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | SyntheticPaymentEventStatus>("all");
  const [eventTypeFilter, setEventTypeFilter] = useState<"all" | SyntheticPaymentEventType>("all");
  const [referenceFilter, setReferenceFilter] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setSourceOrderReference(initialSourceOrderReference);
  }, [initialSourceOrderReference]);

  const selectedSource = sourceFixtures.find(item => item.sourceOrderReference === sourceOrderReference);
  const visibleEvents = useMemo(() => filterSyntheticPaymentJournal(events, {
    sourceType: sourceFilter,
    paymentStatus: statusFilter,
    eventType: eventTypeFilter,
    reference: referenceFilter,
  }), [events, sourceFilter, statusFilter, eventTypeFilter, referenceFilter]);

  if (!canPerform(role, "view-payments")) {
    return <section className="pujaops-section" data-testid="payment-journal-denied">
      <div className="pujaops-locked">
        <span className="pujaops-micro">FINANCIAL JOURNAL RESTRICTED</span>
        <h2>This role cannot view payment events.</h2>
      </div>
    </section>;
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (!selectedSource) {
      setError("Choose an existing synthetic Puja fixture.");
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
    if (result?.kind === "recorded") {
      setEventId(nextEventId(result.events));
      setPaymentStatus("pending");
      setEventTimestampInput(toLocalDateTimeValue(new Date()));
      setNotes("");
    }
  };

  return <section className="pujaops-section payment-journal" data-testid="payment-journal">
    <div className="pujaops-section-heading">
      <div>
        <span className="pujaops-micro">SYNTHETIC · IN-MEMORY ONLY</span>
        <h2>Payment Reconciliation Journal</h2>
      </div>
      <span className="pujaops-muted">{events.length} recorded event{events.length === 1 ? "" : "s"}</span>
    </div>
    <div className="pujaops-warning payment-journal__warning" role="note">
      <div>
        <strong>Simulation only — no gateway verification</strong>
        <p>These fixture events do not prove payment, initiate a refund, or contact a provider. Journal and audit entries are not persisted and clear when the page reloads. Puja and Samagri payment journals are separate workflows, each with its own source records and references.</p>
      </div>
    </div>

    <form className="payment-journal__form" onSubmit={submit}>
      <div className="payment-journal__form-heading">
        <div><span className="pujaops-micro">RECORD A FIXTURE EVENT</span><h3>Payment outcome</h3></div>
        <p>Use the required audit reason above. The payment reference, amount and currency are supplied by the selected fixture.</p>
      </div>
      <div className="payment-journal__fields">
        <label>Unique synthetic event ID
          <input value={eventId} onChange={event => setEventId(event.target.value)} maxLength={52} data-testid="payment-event-id"/>
        </label>
        <label>Source Puja request
          <select value={sourceOrderReference} onChange={event => setSourceOrderReference(event.target.value)} data-testid="payment-event-source">
            {sourceFixtures.map(source => <option key={source.sourceOrderReference} value={source.sourceOrderReference}>{source.sourceOrderReference}</option>)}
          </select>
        </label>
        <label>Payment reference · fixture
          <input readOnly value={selectedSource?.paymentReference ?? ""} data-testid="payment-reference-readonly"/>
        </label>
        <label>Fixture amount · not a live quote
          <input readOnly value={selectedSource ? formatMoney(selectedSource.amountMinor, selectedSource.currency) : ""} data-testid="payment-amount-readonly"/>
        </label>
        <label>Outcome
          <select value={paymentStatus} onChange={event => setPaymentStatus(event.target.value as SyntheticPaymentEventStatus)} data-testid="payment-event-status">
            {eventStatuses.map(status => <option key={status} value={status}>{label(status)}</option>)}
          </select>
        </label>
        <label>Event timestamp
          <input type="datetime-local" value={eventTimestampInput} onChange={event => setEventTimestampInput(event.target.value)} data-testid="payment-event-timestamp"/>
        </label>
        <label className="payment-journal__notes">Notes · optional
          <textarea value={notes} onChange={event => setNotes(event.target.value)} rows={2} maxLength={240} data-testid="payment-event-notes"/>
        </label>
      </div>
      <div className="payment-journal__submit-row">
        <span>Recorded timestamp, actor and role are added when this event is recorded.</span>
        <button type="submit" className="pujaops-button" disabled={!reason.trim() || !selectedSource} data-testid="payment-event-submit">
          Record synthetic event
        </button>
      </div>
      {error && <p className="payment-journal__error" role="alert">{error}</p>}
      <p className="payment-journal__actor">Simulated actor: <strong>{actor}</strong> · role: <strong>{role}</strong></p>
    </form>

    <div className="payment-journal__filters" aria-label="Payment journal filters">
      <label>Source
        <select value={sourceFilter} onChange={event => setSourceFilter(event.target.value as typeof sourceFilter)} data-testid="payment-journal-filter-source">
          <option value="all">All sources</option>
          <option value="puja-booking">Puja booking</option>
        </select>
      </label>
      <label>Payment status
        <select value={statusFilter} onChange={event => setStatusFilter(event.target.value as typeof statusFilter)} data-testid="payment-journal-filter-status">
          <option value="all">All outcomes</option>
          {eventStatuses.map(status => <option key={status} value={status}>{label(status)}</option>)}
        </select>
      </label>
      <label>Event type
        <select value={eventTypeFilter} onChange={event => setEventTypeFilter(event.target.value as typeof eventTypeFilter)} data-testid="payment-journal-filter-type">
          <option value="all">All event types</option>
          <option value="payment-outcome">Payment outcome</option>
          <option value="refund-outcome">Refund outcome · simulated status only</option>
        </select>
      </label>
      <label className="payment-journal__search">Event, source or payment reference
        <input value={referenceFilter} onChange={event => setReferenceFilter(event.target.value)} placeholder="Search synthetic references" data-testid="payment-journal-filter-reference"/>
      </label>
    </div>

    {visibleEvents.length === 0 ? <div className="pujaops-empty payment-journal__empty">
      No journal events match these filters yet.
    </div> : <div className="payment-journal__list" data-testid="payment-journal-events">
      {visibleEvents.map(item => <article className="payment-journal__event" key={item.eventId} data-testid={`payment-event-${item.eventId}`}>
        <div className="payment-journal__event-heading">
          <div><span className="pujaops-micro">{item.eventType === "refund-outcome" ? "SIMULATED REFUND OUTCOME" : "SIMULATED PAYMENT OUTCOME"}</span><h3>{item.eventId}</h3></div>
          <span className={`pujaops-pill ${item.paymentStatus === "successful" ? "pujaops-pill--ready" : ""}`}>{label(item.paymentStatus)}</span>
        </div>
        <dl>
          <div><dt>Source</dt><dd>{label(item.sourceType)} · {item.sourceOrderReference}</dd></div>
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
