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

/** The ordered choices shown inside the existing hamburger menu. */
export const launchMenuItems: LaunchMenuItem[] = [
  { label: 'Deity', href: '/deity-selection', key: 'deity' },
  { label: 'Temple', href: '/sacred-temples', key: 'temple' },
  { label: 'Puja/Kriya', href: '/puja-seva', key: 'puja-kriya' },
  { label: 'Arpan/Dan', href: '/puja-seva#arpan', key: 'arpan-dan' },
  { label: 'Sacred Sites', href: '/sacred-sites', key: 'sacred-sites' },
  { label: 'Events', href: '/events', key: 'events' },
  { label: 'Gallery', href: '/gallery', key: 'gallery' },
  { label: 'Remedy', href: '/puja-seva#personal-remedy', key: 'remedy' },
  { label: 'Community', href: '/community', key: 'community' },
  { label: 'More', key: 'more', disabled: true },
];

/** The six approved devotional shortcuts shown over the welcome artwork. */
export const welcomeChoices: LaunchMenuLink[] = [
  { label: 'Deity', href: '/deity-selection', key: 'deity' },
  { label: 'Temple', href: '/sacred-temples', key: 'temple' },
  { label: 'Puja/Kriya', href: '/puja-seva', key: 'puja-kriya' },
  { label: 'Arpan/Dan', href: '/puja-seva#arpan', key: 'arpan-dan' },
  { label: 'Remedy', href: '/puja-seva#personal-remedy', key: 'remedy' },
  { label: 'Community', href: '/community', key: 'community' },
];

export const launchSelectionRoutes = ['/deity-selection', '/more'] as const;

/** Navigation references only; these are not duplicated deity records. */
export const moreDeityItems = [
  {
    name: 'Kali',
    pageA: '/dash-mahavidya/kali',
    pageB: '/dash-mahavidya/kali/know-your-deity',
  },
  {
    name: 'Tara',
    pageA: '/dash-mahavidya/tara',
    pageB: '/dash-mahavidya/tara/know-your-deity',
  },
  {
    name: 'Bhavatarini',
    pageA: '/devis/bhavatarini',
    pageB: '/devis/bhavatarini/know-your-deity',
  },
  {
    name: 'Adya Maa',
    information: '/devis/adya-maa',
    unavailableNote: 'A separate Page A service route is not configured.',
  },
] as const;
