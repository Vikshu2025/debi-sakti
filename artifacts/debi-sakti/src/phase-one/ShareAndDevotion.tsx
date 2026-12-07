import { useId, useState } from 'react';
import { Share2, Copy } from 'lucide-react';
import './phase-one.css';

const OFFERINGS = ['Pranam', 'Pray', 'Dhup', 'Deep', 'Pushpa'];

export function ShareAndDevotion({ title, attribution }: { title: string; attribution?: string }) {
  const copyId = useId();
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [showManual, setShowManual] = useState(false);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [showName, setShowName] = useState(false);
  const href = typeof window !== 'undefined' ? window.location.href : '';
  const text = `${title} — DEBI SAKTI — THE DIVINE WITHIN${attribution ? ` (${attribution})` : ''}`;

  const share = async () => {
    setStatus(null);
    try {
      if (navigator.share) {
        await navigator.share({ title, text, url: window.location.href });
        setStatus({ ok: true, msg: 'Share sheet opened.' });
        return;
      }
      throw new Error('native share unavailable');
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return;
      try {
        await navigator.clipboard.writeText(`${text}\n${window.location.href}`);
        setStatus({ ok: true, msg: 'Link and text copied to clipboard.' });
      } catch {
        setShowManual(true);
        setStatus({ ok: false, msg: 'Sharing and copying were not available in this browser. Please copy the text below manually.' });
      }
    }
  };

  return (
    <div className="p1-share" data-testid="panel-share-devotion">
      <span className="eyebrow">Share</span>
      <h2 className="serif" style={{ fontSize: 'var(--type-subheading)', lineHeight: 'var(--leading-heading)', fontWeight: 'var(--weight-medium)', color: '#421a2e', margin: '6px 0 10px' }}>Share this page</h2>
      <div className="mini-actions" style={{ marginTop: 0 }}>
        <button className="btn" aria-label={`Share ${title}`} onClick={share} data-testid="button-share-page"><Share2 size={14} aria-hidden="true" /> SHARE</button>
        <button className="btn btn-outline" aria-expanded={showManual} aria-controls={copyId} onClick={() => setShowManual(v => !v)} data-testid="button-manual-copy"><Copy size={14} aria-hidden="true" /> {showManual ? 'HIDE TEXT' : 'SHOW TEXT TO COPY'}</button>
      </div>
      {status && <div className={status.ok ? 'toast-note' : 'p1-err'} role="status" data-testid="status-share">{status.msg}</div>}
      <textarea id={copyId} hidden={!showManual} className="textarea p1-manual" readOnly value={`${text}\n${href}`} onFocus={e => e.currentTarget.select()} aria-label={`Share text and actual page URL for ${title}`} data-testid="input-share-manual" />

      <hr style={{ border: 0, borderTop: '1px solid #e0d2c3', margin: '22px 0 16px' }} />
      <span className="eyebrow">Symbolic offerings · preview</span>
      <p className="data-note" style={{ marginTop: 6 }}>A symbolic gesture only. It is not a physical ritual, is not performed on your behalf, and nothing is posted, saved or sent. Counts live in this page's memory and reset on reload.</p>
      <div className="p1-offers">
        {OFFERINGS.map(o => (
          <button key={o} className="p1-offer" onClick={() => setCounts(c => ({ ...c, [o]: (c[o] || 0) + 1 }))} data-testid={`button-offering-${o.toLowerCase()}`}>
            {o}<b>{counts[o] || 0} in preview</b>
          </button>
        ))}
      </div>
      <label className="p1-check"><input type="checkbox" checked={showName} onChange={e => setShowName(e.target.checked)} data-testid="checkbox-show-name" /><span>Display my name with offerings (opt-in, off by default)</span></label>
      {showName && <p className="data-note" data-testid="note-name-preview">Preview only: your name is not collected and nothing is posted. A public offering wall is not available.</p>}
      <details style={{ marginTop: 10 }}>
        <summary style={{ cursor: 'pointer', fontWeight: 'var(--weight-extrabold)', fontSize: 'var(--type-button)', lineHeight: 'var(--leading-body)', color: '#6b1a3d' }}>What a shared offering wall would need</summary>
        <ul style={{ fontSize: 'var(--type-body)', lineHeight: 'var(--leading-relaxed)', color: '#6e6063' }}>
          <li>Authentication, so offerings belong to an account.</li>
          <li>Server-side storage with a retention policy.</li>
          <li>Privacy controls: names hidden by default, easy removal.</li>
          <li>Moderation of any text before it appears publicly.</li>
          <li>Rate limits and anti-spam checks per account and network.</li>
        </ul>
      </details>
    </div>
  );
}

export default ShareAndDevotion;
