import { Link } from 'wouter';
import './personal-pages.css';
import { usePlatformUserId } from './clerk-ui-context';
import ProfileSavedAddresses from './ProfileSavedAddresses';
import {
  profileSections, accountSections, activityDistinctions,
  personalPreviewNotice, personalReadinessNotice,
} from '../identity-content';

export default function PersonalPage({ kind }: { kind: 'profile' | 'account' }) {
  const platformUserId = usePlatformUserId();
  const isProfile = kind === 'profile';
  const sections = isProfile ? profileSections : accountSections;
  const title = isProfile ? 'Profile' : 'Account';
  return (
    <div className="pp wrap">
      <header className="pp-head">
        <p className="event-label">{isProfile ? 'Profile · development preview' : 'Planned · read-only'}</p>
        <h1>{title}</h1>
        {platformUserId && (
          <p className="pp-note" data-testid="platform-user-id">
            DEBI SAKTI User ID: <code>{platformUserId}</code>
          </p>
        )}
        <p className="pp-notice" role="note">{personalPreviewNotice}</p>
        <nav aria-label={`${title} sections`} className="pp-jump">
          {sections.map((s) => (
            <a key={s.id} href={`#${kind}-${s.id}`}>{s.title}</a>
          ))}
        </nav>
      </header>
      {isProfile && import.meta.env.DEV && <ProfileSavedAddresses />}
      <div className="pp-grid">
        {sections.map((s) => (
          <section key={s.id} id={`${kind}-${s.id}`} className="pp-card" aria-labelledby={`${kind}-${s.id}-h`}>
            <h2 id={`${kind}-${s.id}-h`}>{s.title}</h2>
            <p>{s.summary}</p>
            <h3>Planned details</h3>
            <ul>{s.fields.map((f) => <li key={f}>{f}</li>)}</ul>
            <p className="pp-note">{s.note}</p>
          </section>
        ))}
      </div>
      {!isProfile && (
        <section className="pp-card pp-dist" aria-labelledby="pp-dist-h">
          <h2 id="pp-dist-h">Activity distinctions</h2>
          <ul>{activityDistinctions.map((d) => <li key={d}>{d}</li>)}</ul>
        </section>
      )}
      <p className="pp-notice" role="note">{personalReadinessNotice}</p>
      <nav aria-label="Related pages" className="pp-jump pp-cross">
        <Link href={isProfile ? '/account' : '/profile'}>{isProfile ? 'Account' : 'Profile'}</Link>
        <Link href="/">Home</Link>
      </nav>
    </div>
  );
}
