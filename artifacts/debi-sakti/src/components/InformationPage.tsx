import { Link } from 'wouter';
import { UserRound } from 'lucide-react';
import { entities } from '../data';
import './profile-information.css';

export const informationPagePaths = ['/profile', '/community'] as const;

export function ProfileControl({ active, onNavigate }: { active: boolean; onNavigate: () => void }) {
  return <Link href="/profile" className="profile-control" aria-label="User Profile" aria-current={active ? 'page' : undefined}
    data-testid="link-user-profile" onClick={onNavigate}>
    <UserRound size={20} aria-hidden="true"/><span className="profile-control__text">User Profile</span>
  </Link>;
}

export default function InformationPage({ path }: { path: string }) {
  const profile = path === '/profile';
  return <section className="section information-page"><div className="wrap">
    <span className="eyebrow">DEBI SAKTI · Informational preview</span>
    <h1>{profile ? 'User Profile' : 'User’s Community'}</h1>
    <p className="notice">{profile ? 'Profile coming soon. This page is informational only: no account is created, no sign-in is performed and no private information is accessed.'
      : 'Bhakta community · Content being prepared. The readings below are illustrative editorial samples, not posts from real members or a live activity feed.'}</p>
    {profile ? <div className="story-card">
      <h2>A personal space, when it can be offered safely.</h2>
      <p>Profile functionality requires a separately reviewed authentication, privacy and data-protection foundation. No personal details are collected or stored here.</p>
      <p>There is no registration history, upload, messaging or access to private records on this page.</p>
      <Link className="btn btn-outline" href="/community">Explore the community preview</Link>
    </div> : <>
      <h2>Read, reflect and discover</h2>
      <div className="grid grid-3">{entities.stories.map(item => <article className="card" key={item.name}><div className="card-body">
        <span className="tag">Illustrative sample reading</span><h3>{item.name}</h3><p>{item.subtitle}</p>
        <Link className="btn-quiet" href={item.href}>Explore {item.name}</Link>
      </div></article>)}</div>
      <p className="data-note">No public posting, comments, messaging, uploads, activity tracking or user-data feed is enabled. No real-member activity or participation counts are represented.</p>
    </>}
    <p className="information-page__back"><Link className="btn btn-outline" href="/">Return Home</Link></p>
  </div></section>;
}
