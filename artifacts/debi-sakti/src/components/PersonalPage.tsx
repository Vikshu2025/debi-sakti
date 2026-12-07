import { useEffect, useState } from 'react';
import { Link } from 'wouter';
import './personal-pages.css';
import { usePlatformIdentity, usePlatformUserId } from './clerk-ui-context';
import ProfileSavedAddresses from './ProfileSavedAddresses';
import ProfileCoverPhoto from './ProfileCoverPhoto';
import {
  profileSections, accountSections, activityDistinctions,
} from '../identity-content';

export default function PersonalPage({ kind }: { kind: 'profile' | 'account' }) {
  const platformUserId = usePlatformUserId();
  const { identity, status, error, saveProfileName } = usePlatformIdentity();
  const [profileName, setProfileName] = useState(identity?.profileName ?? '');
  const [savingName, setSavingName] = useState(false);
  const [profileNameError, setProfileNameError] = useState('');
  const [profileNameNotice, setProfileNameNotice] = useState('');
  const isProfile = kind === 'profile';
  const sections = isProfile ? profileSections : accountSections;
  const title = isProfile ? 'Profile' : 'Account';

  useEffect(() => {
    setProfileName(identity?.profileName ?? '');
  }, [identity?.profileName]);

  const saveName = async () => {
    setSavingName(true);
    setProfileNameError('');
    setProfileNameNotice('');
    try {
      const updated = await saveProfileName(profileName);
      setProfileName(updated.profileName ?? '');
      setProfileNameNotice('Profile Name saved.');
    } catch (saveError) {
      setProfileNameError(saveError instanceof Error ? saveError.message : 'Profile Name could not be saved.');
    } finally {
      setSavingName(false);
    }
  };

  return (
    <main className="pp wrap" aria-label={isProfile ? 'DEBI SAKTI Profile' : 'Account'}>
      {isProfile && <ProfileCoverPhoto />}
      <header className="pp-head">
        {!isProfile && <>
          <p className="event-label">Planned · read-only</p>
          <h1>{title}</h1>
        </>}
        <nav aria-label={`${title} sections`} className="pp-jump">
          {sections.map((s) => (
            <a key={s.id} href={`#${kind}-${s.id}`}>{s.title}</a>
          ))}
        </nav>
      </header>
      {isProfile && platformUserId && (
        <section className="pp-card pp-identity" aria-labelledby="pp-identity-heading">
          <h2 id="pp-identity-heading">DEBI SAKTI identity</h2>
          {identity ? (
            <>
              <p><strong>Permanent ID:</strong> <span data-testid="platform-ds-id-value">{identity.dsId}</span></p>
              <label className="pp-profile-name-field">
                <span>Profile Name</span>
                <input
                  value={profileName}
                  onChange={event => setProfileName(event.target.value)}
                  maxLength={80}
                  autoComplete="nickname"
                  aria-describedby="pp-profile-name-help"
                />
              </label>
              <p id="pp-profile-name-help" className="pp-note">Choose a name for your DEBI SAKTI profile. It is separate from your permanent ID and is not required to be unique.</p>
              <button type="button" className="btn" disabled={savingName || !profileName.trim()} onClick={() => void saveName()}>
                {savingName ? 'Saving…' : 'Save Profile Name'}
              </button>
              {profileNameError && <p role="alert" className="pp-identity-error">{profileNameError}</p>}
              {profileNameNotice && <p role="status">{profileNameNotice}</p>}
            </>
          ) : (
            <p className="pp-note" role={status === 'unavailable' ? 'status' : undefined}>
              {status === 'loading' ? 'Loading your identity…' : error || 'Your DEBI SAKTI identity will appear when identity setup is enabled.'}
            </p>
          )}
        </section>
      )}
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
      <nav aria-label="Related pages" className="pp-jump pp-cross">
        <Link href={isProfile ? '/account' : '/profile'}>{isProfile ? 'Account' : 'Profile'}</Link>
        <Link href="/">Home</Link>
      </nav>
    </main>
  );
}
