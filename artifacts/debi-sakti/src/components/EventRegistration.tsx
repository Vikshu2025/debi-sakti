import { useState } from 'react';
import { useGetEventRegistrationStatus, useSubmitEventRegistration } from '@workspace/api-client-react';
import type { EventRegistrationInput } from '@workspace/api-client-react';
import { registrationOutcome, type RegistrationOutcome } from './registration-outcome';

type Pref = '' | 'online' | 'in-person' | 'undecided';
type Outcome = RegistrationOutcome | null;

const offscreen = { position: 'absolute', left: '-10000px', top: 'auto', width: 1, height: 1, overflow: 'hidden' } as const;

export function EventRegistration() {
  const status = useGetEventRegistrationStatus();
  const submit = useSubmitEventRegistration();
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [pref, setPref] = useState<Pref>('');
  const [website, setWebsite] = useState('');
  const [token, setToken] = useState(() => crypto.randomUUID());
  const [frozen, setFrozen] = useState<EventRegistrationInput | null>(null);
  const [outcome, setOutcome] = useState<Outcome>(null);
  const [localError, setLocalError] = useState('');

  const enabled = status.data?.enabled === true && !status.isError && !status.isLoading;
  const done = outcome?.kind === 'persisted';
  const accepted = outcome?.kind === 'accepted';
  const locked = frozen !== null || done || accepted;
  const busy = submit.isPending;
  const canSubmit = enabled && !busy && !done && !accepted;

  const send = (payload: EventRegistrationInput) => {
    setOutcome(null);
    submit.mutate({ data: payload }, {
      onSuccess: (result) => {
        const next = registrationOutcome(result);
        setOutcome(next);
        if (next.kind !== 'uncertain') {
          setEmail(''); setConsent(false); setPref(''); setFrozen(null);
        }
      },
      onError: () => setOutcome({ kind: 'uncertain' }),
    });
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    if (frozen) { send(frozen); return; }
    const trimmed = email.trim();
    if (!trimmed || trimmed.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) { setLocalError('Enter a valid email address.'); return; }
    if (!consent) { setLocalError('Please confirm the consent statement to continue.'); return; }
    setLocalError('');
    const payload: EventRegistrationInput = { email: trimmed, consent: true, submissionToken: token, website };
    if (pref) payload.attendancePreference = pref;
    setFrozen(payload);
    send(payload);
  };

  const newRequest = () => {
    setFrozen(null); setOutcome(null); setLocalError('');
    setToken(crypto.randomUUID());
  };

  return <div className="form-card" data-testid="event-registration">
    <span className="eyebrow">Event registration</span>
    {status.isLoading && <p role="status" data-testid="registration-loading" className="data-note">Checking registration availability...</p>}
    {status.isError && <div className="notice" role="alert" data-testid="registration-status-error">
      Registration availability could not be checked, so submission is unavailable. Registration is not confirmed as open.
      {' '}<button type="button" className="btn-quiet" data-testid="button-retry-status" onClick={() => status.refetch()}>Retry</button>
    </div>}
    {status.data && !status.data.enabled && <div className="notice" role="status" data-testid="registration-disabled">
      Registration is not open. {status.data.message}
    </div>}
    {status.data?.enabled && status.data.developmentOnly && <div className="notice" role="status" data-testid="registration-test-banner">
      <strong>TEST DETAILS ONLY.</strong> Submissions create a real test record in a PostgreSQL database. This is not public registration.
    </div>}

    <div className="notice" data-testid="registration-privacy" style={{ margin: '14px 0' }}>
      <strong>Privacy.</strong> Your email is used only for event administration and contact. It is not shown in any public listing and is not used for marketing.
      No payments or bookings are taken here, and registering does not guarantee a place or any ritual. No confirmation email is sent.
      Deletion contact: OWNER CONFIRMATION PENDING. Retention period: OWNER CONFIRMATION PENDING. Deletion process: OWNER CONFIRMATION PENDING.
      Public activation is blocked until these are confirmed.
      {status.data?.privacyVersion && <> <span className="data-note">Privacy version {status.data.privacyVersion}.</span></>}
    </div>

    {done && outcome?.kind === 'persisted' && <div className="notice" role="status" data-testid="registration-success">
      Development test registration recorded. Your reference: <strong style={{ overflowWrap: 'anywhere' }} data-testid="text-registration-reference">{outcome.reference}</strong>. Form completed. Save this reference before leaving; it is not saved in this browser or accessible from the demo account.
    </div>}
    {accepted && outcome?.kind === 'accepted' && <div className="notice" role="status" data-testid="registration-accepted">{outcome.message}</div>}
    {outcome?.kind === 'uncertain' && <div className="notice" role="alert" data-testid="registration-error">
      We could not confirm whether your request was received. Retrying sends the same request again, so it will not be duplicated.
      <div className="mini-actions">
        <button type="button" className="btn" disabled={busy || !enabled} data-testid="button-retry-submit" onClick={() => frozen && send(frozen)}>Retry same request</button>
        <button type="button" className="btn btn-outline" disabled={busy} data-testid="button-new-request" onClick={newRequest}>Change details (new request)</button>
      </div>
      <p className="data-note">Retry the same request first. Starting with a different email may create a separate record; using the same email does not recover an earlier reference.</p>
    </div>}

    <form onSubmit={onSubmit} noValidate aria-busy={busy} data-testid="form-registration">
      <label htmlFor="reg-email" style={{ display: 'block', fontSize: 'var(--type-label)', fontWeight: 'var(--weight-bold)', margin: '16px 0 6px' }}>Email address (required)</label>
      <input id="reg-email" className="field" type="email" autoComplete="email" maxLength={254} value={email} disabled={locked || !enabled}
        onChange={e => setEmail(e.target.value)} data-testid="input-email" aria-invalid={!!localError} />

      <label htmlFor="reg-pref" style={{ display: 'block', fontSize: 'var(--type-label)', fontWeight: 'var(--weight-bold)', margin: '16px 0 6px' }}>Attendance preference (optional)</label>
      <select id="reg-pref" className="select-field" value={pref} disabled={locked || !enabled} onChange={e => setPref(e.target.value as Pref)} data-testid="select-preference">
        <option value="">No preference stated</option>
        <option value="online">Online</option>
        <option value="in-person">In person</option>
        <option value="undecided">Undecided</option>
      </select>
      <p className="data-note">A preference is not an entitlement to a place or a format.</p>

      <div style={offscreen} aria-hidden="true">
        <label htmlFor="reg-website">Website</label>
        <input id="reg-website" name="website" type="text" tabIndex={-1} autoComplete="off" value={website} onChange={e => setWebsite(e.target.value)} data-testid="input-website" />
      </div>

      <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', margin: '16px 0', fontSize: 'var(--type-secondary)', lineHeight: 'var(--leading-body)' }}>
        <input type="checkbox" checked={consent} disabled={locked || !enabled} onChange={e => setConsent(e.target.checked)} data-testid="checkbox-consent" style={{ marginTop: 4 }} />
        <span>I consent to my email being stored for event administration and contact only, as described in the privacy notice above.</span>
      </label>

      {localError && <p role="alert" className="toast-note" data-testid="registration-validation">{localError}</p>}

      <button type="submit" className="btn" disabled={!canSubmit || outcome?.kind === 'uncertain'} data-testid="button-submit-registration">
        {busy ? 'Sending...' : done ? 'Completed' : 'Submit registration'}
      </button>
    </form>
  </div>;
}

export default EventRegistration;
