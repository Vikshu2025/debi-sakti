import { Link, useLocation } from 'wouter';
import { Landmark, Sparkles, Flower2, MapPin } from 'lucide-react';
import './bottom-navigation.css';

export const bottomNavigationItems = [
  { id: 'peethas', label: 'Peethas', href: '/debi-peethas' },
  { id: 'dash-mahavidya', label: 'Dash Mahavidya', href: '/dash-mahavidya' },
  { id: 'home', label: 'Home', href: '/' },
  { id: 'sacred-temples', label: 'Sacred Temples', href: '/sacred-temples' },
  { id: 'practice', label: 'Practice', href: '/practice-practitioner' },
] as const;

const aliases: Record<string, string[]> = {
  '/sacred-temples': ['/temples'],
  '/practice-practitioner': ['/practitioners'],
};

const within = (path: string, base: string) => path === base || path.startsWith(base + '/');

/** Returns 'page' (exact), 'location' (section descendant) or undefined. */
export function getBottomNavigationCurrent(path: string, href: string): 'page' | 'location' | undefined {
  const p = (path.split(/[?#]/)[0].replace(/\/+$/, '')) || '/';
  if (href === '/') return p === '/' ? 'page' : undefined;
  if (p === href) return 'page';
  return [href, ...(aliases[href] ?? [])].some(b => within(p, b)) ? 'location' : undefined;
}

export function isBottomNavigationActive(path: string, href: string): boolean {
  return getBottomNavigationCurrent(path, href) !== undefined;
}

const icons: Record<string, typeof Landmark> = {
  peethas: MapPin,
  'dash-mahavidya': Sparkles,
  'sacred-temples': Landmark,
  practice: Flower2,
};

export default function BottomNavigation() {
  const [path] = useLocation();
  return (
    <nav className="bottom-nav" aria-label="Quick navigation">
      <div className="bottom-nav__inner">
        {bottomNavigationItems.map(item => {
          const current = getBottomNavigationCurrent(path, item.href);
          const isHome = item.id === 'home';
          const Icon = icons[item.id];
          return (
            <Link
              key={item.id}
              href={item.href}
              onClick={event => {
                if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
                  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
                }
              }}
              aria-current={current}
              data-testid={`bottom-nav-${item.id}`}
              className={`bottom-nav__link${isHome ? ' bottom-nav__link--home' : ''}${current ? ' is-active' : ''}`}
            >
              {isHome ? (
                <img className="bottom-nav__logo" src="/brand/debi-sakti-approved-master.jpg" alt="" aria-hidden="true" />
              ) : (
                <Icon className="bottom-nav__icon" size={20} aria-hidden="true" focusable="false" />
              )}
              <span className="bottom-nav__label">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
