export type LaunchMenuLink = {
  label: string;
  href: string;
  key: string;
  disabled?: false;
};

export type LaunchMenuItem = LaunchMenuLink | {
  label: string;
  key: string;
  disabled: true;
  href?: never;
};

export const adyaMaaServicePath = '/devis/adya/service';
export const adyaMaaInformationPath = '/devis/adya';
export const legacyAdyaMaaServicePath = '/devis/adya-maa/service';
export const legacyAdyaMaaInformationPath = '/devis/adya-maa';

/** The ordered choices shown inside the existing hamburger menu. */
export const launchMenuItems: LaunchMenuItem[] = [
  { label: 'Deity', href: '/deity-selection', key: 'deity' },
  { label: 'Temple', href: '/sacred-temples', key: 'temple' },
  { label: 'Puja/ Arpan', href: '/puja-seva', key: 'puja-kriya' },
  { label: 'Kriya/ Remedy', href: '/remedy', key: 'arpan-dan' },
  { label: 'Sacred Sites', href: '/sacred-sites', key: 'sacred-sites' },
  { label: 'Events', href: '/events', key: 'events' },
  { label: 'Gallery', href: '/gallery', key: 'gallery' },
  { label: 'Seva/Dan', href: '/seva-dan', key: 'remedy' },
  { label: 'Community', href: '/community', key: 'community' },
  { label: 'More', key: 'more', disabled: true },
];

export const launchSelectionRoutes = ['/deity-selection', '/more'] as const;

/** Navigation references only; these are not duplicated deity records. */
export const moreDeityItems = [
  {
    name: 'Kali',
    slug: 'kali',
    pageA: '/dash-mahavidya/kali',
    pageB: '/dash-mahavidya/kali/know-your-deity',
  },
  {
    name: 'Tara',
    slug: 'tara',
    pageA: '/dash-mahavidya/tara',
    pageB: '/dash-mahavidya/tara/know-your-deity',
  },
  {
    name: 'Bhavatarini',
    slug: 'bhavatarini',
    pageA: '/devis/bhavatarini',
    pageB: '/devis/bhavatarini/know-your-deity',
  },
  {
    name: 'Adya Maa',
    slug: 'adya',
    information: adyaMaaInformationPath,
    servicePage: adyaMaaServicePath,
    unavailableNote: 'A bookable Adya Maa service is not configured.',
  },
] as const;
