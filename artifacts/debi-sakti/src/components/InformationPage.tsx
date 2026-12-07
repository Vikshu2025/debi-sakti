import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'wouter';
import { UserRound } from 'lucide-react';
import SavedPujaDraftsPage from './SavedPujaDraftsPage';
import UserDashboardPage from './UserDashboardPage';
import UnifiedProfilePage from './UnifiedProfilePage';
import CommunityExperience from './community-hub/CommunityExperience';
import SatsangDistributionAdmin from './community-hub/SatsangDistributionAdmin';
import { usePlatformUserId } from './clerk-ui-context';
import './profile-information.css';

export const informationPagePaths = [
  '/profile',
  '/account',
  '/dashboard',
  '/community',
  '/community/discover',
  '/community/communities',
  '/community/social-connect',
  '/community/admin/distribution',
  '/community/posts/:postId',
  '/community/profile',
] as const;

export const profileMenuDestinations = [
  {
    id: 'profile',
    href: '/profile',
    label: 'My Profile',
    description: 'Your DEBI SAKTI identity and Satsang profile, with separate privacy settings.',
  },
  {
    id: 'account',
    href: '/account',
    label: 'Account',
    description: 'Your saved Puja drafts and current account tools.',
  },
] as const;

export function ProfileControl({ active, onNavigate }: { active: boolean; onNavigate: () => void }) {
  const [open, setOpen] = useState(false);
  const [mobileViewport, setMobileViewport] = useState(false);
  const [path] = useLocation();
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const scrimRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 700px)');
    const updateViewport = () => setMobileViewport(mediaQuery.matches);
    updateViewport();
    mediaQuery.addEventListener?.('change', updateViewport);
    return () => mediaQuery.removeEventListener?.('change', updateViewport);
  }, []);

  useEffect(() => {
    if (!open) return;
    panelRef.current?.querySelector<HTMLAnchorElement>('a')?.focus();
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (
        !menuRef.current?.contains(target) &&
        !panelRef.current?.contains(target) &&
        !scrimRef.current?.contains(target)
      ) setOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, mobileViewport]);

  const closeMenu = () => {
    setOpen(false);
    onNavigate();
  };

  const menuPanel = (hidden: boolean) => (
    <nav
      id="global-profile-destinations"
      className="profile-menu__panel"
      aria-label="Profile and account destinations"
      hidden={hidden}
      ref={panelRef}
    >
      <p className="profile-menu__heading">Profile and account</p>
      {profileMenuDestinations.map(destination => (
        <Link
          key={destination.href}
          href={destination.href}
          className="profile-menu__destination"
          aria-current={path === destination.href ? 'page' : undefined}
          data-testid={`profile-destination-${destination.id}`}
          onClick={closeMenu}
        >
          <strong>{destination.label}</strong>
          <span>{destination.description}</span>
        </Link>
      ))}
    </nav>
  );

  const mobileMenuLayer = open && mobileViewport && typeof document !== 'undefined'
    ? createPortal(
      <>
        <button
          ref={scrimRef}
          type="button"
          className="profile-menu__scrim"
          aria-label="Close profile menu"
          tabIndex={-1}
          onClick={() => {
            setOpen(false);
            triggerRef.current?.focus();
          }}
        />
        {menuPanel(false)}
      </>,
      document.body,
    )
    : null;

  return (
    <div className="profile-menu" ref={menuRef}>
      <button
        ref={triggerRef}
        type="button"
        className="profile-control identity-control profile-menu__trigger"
        aria-expanded={open}
        aria-controls="global-profile-destinations"
        aria-label="Profile"
        data-active={active ? 'true' : undefined}
        data-testid="button-global-profile-menu"
        onClick={() => setOpen(value => !value)}
      >
        <UserRound size={18} aria-hidden="true" />
        <span>Profile</span>
      </button>
      {mobileMenuLayer}
      {!(open && mobileViewport) && menuPanel(!open)}
    </div>
  );
}

export default function InformationPage({ path }: { path: string }) {
  if (path === '/account') return <SavedPujaDraftsPage />;
  if (path === '/dashboard') return <UserDashboardPage />;
  if (path === '/profile' || path === '/community/profile') return <UnifiedProfilePage />;
  if (path.startsWith('/community')) return <CommunityRoute path={path} />;
  return null;
}

function CommunityRoute({ path }: { path: string }) {
  const platformUserId = usePlatformUserId();
  if (path === '/community/admin/distribution') return <SatsangDistributionAdmin />;
  return (
    <CommunityExperience
      key={platformUserId ?? 'guest-preview'}
      path={path}
      platformUserId={platformUserId}
      visualOnlyPreview={import.meta.env.DEV && path === '/community'}
    />
  );
}
