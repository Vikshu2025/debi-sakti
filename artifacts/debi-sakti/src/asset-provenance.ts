/**
 * Local editorial inventory, not a rights-clearance or upload service.
 * A permitted placement does not verify a depicted temple/person/event.
 * Add a record before using a new public image. Never infer provenance from style.
 */
export type AssetProvenance = {
  filename: string;
  subject: string;
  assetType: 'photo' | 'illustration' | 'generated-concept' | 'brand-artwork' | 'icon' | 'unknown';
  usage: 'illustrative' | 'documentary' | 'brand' | 'placeholder';
  location: string | null;
  creator: string | null;
  source: string;
  permission: string;
  attribution: string;
  verification: 'pending' | 'owner-approved-identity' | 'source-and-rights-reviewed';
  permittedPages: string[];
  alt: string;
  pixels: { width: number; height: number };
};

const unknownOrigin = {
  assetType: 'unknown' as const,
  usage: 'illustrative' as const,
  location: null,
  creator: null,
  source: 'Existing prototype asset; capture/generation origin unknown/pending.',
  permission: 'Unknown/pending. No publication licence is documented.',
  attribution: 'Illustrative prototype asset · location, source and licence verification pending.',
  verification: 'pending' as const,
  pixels: { width: 1024, height: 1024 },
};

export const assetManifest: AssetProvenance[] = [
  {
    filename: '/brand/debi-sakti-approved-master.jpg',
    subject: 'Approved Lotus + Rising Shakti Flame emblem, DEBI SAKTI wordmark and THE DIVINE WITHIN tagline.',
    assetType: 'brand-artwork', usage: 'brand', location: null, creator: null,
    source: 'Owner-supplied approved master identity; frozen by the project brief.',
    permission: 'Owner authorizes this identity. Original creator and rights documentation remain unknown/pending; no general reuse licence is asserted.',
    attribution: 'Approved DEBI SAKTI master logo — THE DIVINE WITHIN.',
    verification: 'owner-approved-identity',
    permittedPages: ['all pages: header and footer', 'all page share metadata'],
    alt: 'DEBI SAKTI — THE DIVINE WITHIN', pixels: { width: 1254, height: 1254 },
  },
  {
    ...unknownOrigin, filename: '/visuals/hero-temple.jpg',
    subject: 'Generic temple-architecture scene; depicted institution unidentified.',
    alt: 'Illustrative temple architecture; institution and image origin unverified.',
    permittedPages: ['/: decorative hero and temple listing cards', '/discover: listing cards', '/gallery: Temple spaces', '/search: matching listing cards'],
  },
  {
    ...unknownOrigin, filename: '/visuals/temple-corridor.jpg',
    subject: 'Generic corridor scene; depicted institution unidentified.',
    alt: 'Illustrative corridor; location and image origin unverified.',
    permittedPages: ['/: editorial panel and Kalighat listing card', '/discover: listing cards', '/sacred-sites: listing card', '/gallery: illustrative cards', '/search: matching listing cards', '/practitioners/:slug: legacy profile backdrop, not portrait evidence'],
  },
  {
    ...unknownOrigin, filename: '/visuals/event-lights.jpg',
    subject: 'Generic festival-light scene; no confirmed event capture.',
    alt: 'Illustrative festival lights; not verified event documentation.',
    permittedPages: ['/: featured event panel', '/discover: approved event listing card', '/gallery: festival and event cards', '/search: event results', '/events/debi-sakti-kali-puja-2026: decorative about panel (paused page implementation unchanged)'],
  },
  {
    filename: '/favicon.svg', subject: 'Plain orange rounded square, not the approved emblem.',
    assetType: 'icon', usage: 'placeholder', location: null, creator: null,
    source: 'Existing inline SVG asset; author/source unknown/pending.',
    permission: 'Unknown/pending.', attribution: 'Unapproved placeholder favicon.',
    verification: 'pending', permittedPages: ['all pages: browser favicon'],
    alt: 'Placeholder favicon, not the approved DEBI SAKTI identity.', pixels: { width: 180, height: 180 },
  },
];

export function imagePresentation(filename: string, listingName: string) {
  const asset = assetManifest.find(record => record.filename === filename);
  // Explicitly fail closed: unregistered assets never acquire a documentary claim.
  if (!asset) return {
    alt: `Image for ${listingName}; subject, origin and permission pending.`,
    caption: 'Unregistered image · editorial and permission review required.',
  };
  return {
    alt: asset.usage === 'illustrative' ? `${asset.alt} Not verified as ${listingName}.` : asset.alt,
    caption: asset.attribution,
  };
}
