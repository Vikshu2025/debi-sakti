import { Link } from 'wouter';
import { UserRound, FolderHeart } from 'lucide-react';
import PersonalPage from './PersonalPage';
import SavedPujaDraftsPage from './SavedPujaDraftsPage';
import CommunityHub from './community-hub/CommunityHub';
import { usePlatformUserId } from './clerk-ui-context';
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
  if (path === '/account') return <SavedPujaDraftsPage />;
  if (path === '/profile') return <PersonalPage kind="profile"/>;
  if (path === '/community') return <CommunityRoute />;
  return null;
}

function CommunityRoute() {
  const platformUserId = usePlatformUserId();
  return <CommunityHub key={platformUserId ?? 'guest-preview'} platformUserId={platformUserId} />;
}
