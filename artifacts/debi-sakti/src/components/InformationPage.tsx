import { Link } from 'wouter';
import { UserRound, FolderHeart } from 'lucide-react';
import { entities } from '../data';
import PersonalPage from './PersonalPage';
import './profile-information.css';

export const informationPagePaths = ['/profile', '/account', '/community'] as const;

export function ProfileControl({ active, onNavigate }: { active: boolean; onNavigate: () => void }) {
  return <Link href="/profile" className="profile-control identity-control" aria-current={active ? 'page' : undefined}
    data-testid="link-user-profile" onClick={onNavigate}>
    <UserRound size={18} aria-hidden="true"/><span>Profile</span>
  </Link>;
}

export function AccountControl({ active, onNavigate }: { active: boolean; onNavigate: () => void }) {
  return <Link href="/account" className="profile-control identity-control" aria-current={active ? 'page' : undefined}
    data-testid="link-user-account" onClick={onNavigate}>
    <FolderHeart size={18} aria-hidden="true"/><span>Account</span>
  </Link>;
}

export default function InformationPage({ path }: { path: string }) {
  if (path === '/profile' || path === '/account') return <PersonalPage kind={path === '/profile' ? 'profile' : 'account'}/>;
  return <section className="section information-page"><div className="wrap">
    <span className="eyebrow">DEBI SAKTI · Informational preview</span>
    <h1>User’s Community</h1>
    <p className="notice">Bhakta community · Content being prepared. The readings below are illustrative editorial samples, not posts from real members or a live activity feed.</p>
    <>
      <h2>Read, reflect and discover</h2>
      <div className="grid grid-3">{entities.stories.map(item => <article className="card" key={item.name}><div className="card-body">
        <span className="tag">Illustrative sample reading</span><h3>{item.name}</h3><p>{item.subtitle}</p>
        <Link className="btn-quiet" href={item.href}>Explore {item.name}</Link>
      </div></article>)}</div>
      <p className="data-note">No public posting, comments, messaging, uploads, activity tracking or user-data feed is enabled. No real-member activity or participation counts are represented.</p>
    </>
    <p className="information-page__back"><Link className="btn btn-outline" href="/">Return Home</Link></p>
  </div></section>;
}
