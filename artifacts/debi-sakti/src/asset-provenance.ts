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
    filename: '/source/0_13177_1793393733930.png',
    subject: 'User-supplied cosmic devotional artwork depicting a many-armed divine presence among galaxies and planets.',
    assetType: 'illustration', usage: 'illustrative', location: null, creator: null,
    source: 'User upload attached_assets/0_13177_1793393733930.png. Original PNG used directly; no copy, crop, retouch, format conversion, or metadata change.',
    permission: 'Owner explicitly requested use as the central DEBI SAKTI landing welcome artwork. Creator and broader publication licence/rights remain unknown/pending.',
    attribution: 'User-supplied cosmic devotional artwork; creator and broader publication rights unknown/pending.',
    verification: 'pending',
    permittedPages: ['/: central devotional welcome artwork only'],
    alt: 'A many-armed divine presence formed from galaxies, planets and radiant cosmic energy.',
    pixels: { width: 1024, height: 1536 },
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
    filename: '/visuals/kolkata-durga-puja-pandal-user.webp',
    subject: 'Red-and-gold Durga Puja pandal exterior with visitors; Kolkata identification supplied by the owner.',
    assetType: 'photo', usage: 'documentary', location: 'Kolkata — owner-supplied identification',
    creator: null,
    source: 'User upload attached_assets/0_12105_1792575974262.jpg. Exact pandal, capture date and photographer unconfirmed. WebP derivative resized proportionally; metadata stripped. Original unchanged.',
    permission: 'Owner explicitly requested use in this DEBI SAKTI prototype. No broader licence or independent rights clearance is asserted.',
    attribution: 'User-supplied Kolkata Durga Puja photo. Pandal and capture date unconfirmed; not the DEBI SAKTI event venue or verified temple documentation.',
    verification: 'pending', permittedPages: ['/: devotional banner only'],
    alt: 'Red-and-gold Durga Puja pandal exterior with visitors walking behind bamboo barriers; identified by the user as Kolkata.',
    pixels: { width: 1920, height: 893 },
  },
  {
    filename: '/visuals/kolkata-durga-puja-idols-user.webp',
    subject: 'Frontal Durga idol group with accompanying deity figures against a red backdrop.',
    assetType: 'photo', usage: 'documentary', location: 'Kolkata — owner-supplied identification',
    creator: null,
    source: 'User upload attached_assets/0_12104_1792575985001.jpg. Exact pandal, capture date and photographer unconfirmed. WebP derivative resized proportionally; metadata stripped. Original unchanged.',
    permission: 'Owner explicitly requested use in this DEBI SAKTI prototype. No broader licence or independent rights clearance is asserted.',
    attribution: 'User-supplied Kolkata Durga Puja photo. Pandal and capture date unconfirmed; not the DEBI SAKTI event venue or verified temple documentation.',
    verification: 'pending', permittedPages: ['/: devotional banner only'],
    alt: 'Durga idol and accompanying deity figures in a frontal group against a red backdrop; identified by the user as Kolkata.',
    pixels: { width: 1920, height: 1272 },
  },
  {
    filename: '/visuals/maa-tara-devotional-user.jpg',
    subject: 'User-supplied devotional portrait for the Maa Tara profile; the specific murti and shrine have not been independently verified.',
    assetType: 'photo', usage: 'illustrative', location: null,
    creator: null,
    source: 'Owner upload attached_assets/0_13448_1793272044017.jpg. Public display copy is byte-for-byte identical to the original JPEG at 1086×1448; no crop, retouch, format conversion, or metadata change.',
    permission: 'Owner explicitly requested its use as the Maa Tara profile image on existing Page A and Page B in this prototype. Photographer and broader publication licence/rights remain unknown/pending.',
    attribution: 'User-supplied devotional photograph identified as Maa Tara; not verified as Tarapith or a specific shrine; photographer and broader publication rights pending.',
    verification: 'pending',
    permittedPages: [
      '/dash-mahavidya/tara: primary service-page entry image only',
      '/puja-seva/tara: operational page opening image only',
      '/dash-mahavidya/tara/know-your-deity: profile image and temporary Maa Tara gallery tile; not location evidence',
    ],
    alt: 'Maa Tara devotional image with an ornate crown, white flower garlands, red hibiscus and yellow flowers.',
    pixels: { width: 1086, height: 1448 },
  },
  {
    filename: '/visuals/kali-profile-user.jpg',
    subject: 'User-supplied devotional portrait identified by the owner for the Kali profile.',
    assetType: 'photo', usage: 'illustrative', location: null, creator: null,
    source: 'Owner upload attached_assets/0_13512_1793362614695.jpg. The public display copy is intended to remain byte-for-byte identical; no crop, retouch, or format conversion.',
    permission: 'Owner explicitly requested use as the Kali profile image on Page A and Page B in this prototype. Photographer and broader publication licence/rights remain unknown/pending.',
    attribution: 'User-supplied devotional image for Kali; photographer and broader publication rights unknown/pending.',
    verification: 'pending',
    permittedPages: [
      '/dash-mahavidya/kali: Page A profile image only',
      '/dash-mahavidya/kali/know-your-deity: Page B profile image only',
    ],
    alt: 'User-supplied Kali devotional image with an orange head covering, gold crown and ornaments, and red, white, yellow and pink flower garlands.',
    pixels: { width: 1086, height: 1448 },
  },
  {
    filename: '/visuals/bhavatarini-profile-user.jpg',
    subject: 'User-supplied devotional portrait identified by the owner for the Maa Bhavatarini profile.',
    assetType: 'photo', usage: 'illustrative', location: null, creator: null,
    source: 'Owner upload attached_assets/0_13516_1793364684922.jpg. The public display copy is byte-for-byte identical; no crop, retouch, or format conversion.',
    permission: 'Owner explicitly requested use as the Maa Bhavatarini profile image on Page A and Page B in this prototype. Photographer and broader publication licence/rights remain unknown/pending.',
    attribution: 'User-supplied devotional image for Maa Bhavatarini; photographer and broader publication rights unknown/pending.',
    verification: 'pending',
    permittedPages: [
      '/devis/bhavatarini: Page A profile image only',
      '/devis/bhavatarini/know-your-deity: Page B profile image only',
    ],
    alt: 'User-supplied Maa Bhavatarini image showing a four-armed black-faced goddess with a red tongue, gold crown and ornaments, red-and-white garments, flower garlands, and an ornate shrine backdrop.',
    pixels: { width: 1086, height: 1448 },
  },
  {
    filename: '/visuals/debi-tara-gallery-entrance.jpg',
    subject: 'Fictional generic temple entrance concept for the Maa Tara gallery.',
    assetType: 'generated-concept', usage: 'placeholder', location: null,
    creator: 'AI-generated for DEBI SAKTI temporary layout visualization.',
    source: 'Generated 2026-10-29 for temporary gallery layout review; fictional generic concept, not a depiction of Tarapith or an identifiable temple.',
    permission: 'Generated for this prototype’s temporary visual review; not approved as documentary or publication-ready Tarapith imagery.',
    attribution: 'Temporary AI-generated illustration; not a verified Tarapith photograph.',
    verification: 'pending',
    permittedPages: ['/dash-mahavidya/tara/know-your-deity: temporary gallery placeholder only'],
    alt: 'Illustration of a fictional generic temple entrance; not a verified Tarapith location.',
    pixels: { width: 1024, height: 1024 },
  },
  {
    filename: '/visuals/debi-tara-gallery-sanctum.jpg',
    subject: 'Fictional generic sanctum interior concept for the Maa Tara gallery.',
    assetType: 'generated-concept', usage: 'placeholder', location: null,
    creator: 'AI-generated for DEBI SAKTI temporary layout visualization.',
    source: 'Generated 2026-10-29 for temporary gallery layout review; fictional generic concept, not a depiction of Tarapith or an identifiable temple.',
    permission: 'Generated for this prototype’s temporary visual review; not approved as documentary or publication-ready Tarapith imagery.',
    attribution: 'Temporary AI-generated illustration; not a verified Tarapith photograph.',
    verification: 'pending',
    permittedPages: ['/dash-mahavidya/tara/know-your-deity: temporary gallery placeholder only'],
    alt: 'Illustration of a fictional generic temple sanctum with lamps and flowers; not a verified Tarapith interior.',
    pixels: { width: 1024, height: 1024 },
  },
  {
    filename: '/visuals/debi-tara-gallery-offerings.jpg',
    subject: 'Illustrative puja offerings still life for the Maa Tara gallery.',
    assetType: 'generated-concept', usage: 'placeholder', location: null,
    creator: 'AI-generated for DEBI SAKTI temporary layout visualization.',
    source: 'Generated 2026-10-29 for temporary gallery layout review; a generic still life, not documentation of Tarapith or a specific ceremony.',
    permission: 'Generated for this prototype’s temporary visual review; not approved as documentary or publication-ready Tarapith imagery.',
    attribution: 'Temporary AI-generated illustration; not a verified Tarapith photograph.',
    verification: 'pending',
    permittedPages: ['/dash-mahavidya/tara/know-your-deity: temporary gallery placeholder only'],
    alt: 'Illustration of flowers, fruit, incense and a brass lamp arranged as generic devotional offerings.',
    pixels: { width: 1024, height: 1024 },
  },
  {
    filename: '/visuals/debi-tara-gallery-courtyard.jpg',
    subject: 'Fictional generic temple courtyard concept for the Maa Tara gallery.',
    assetType: 'generated-concept', usage: 'placeholder', location: null,
    creator: 'AI-generated for DEBI SAKTI temporary layout visualization.',
    source: 'Generated 2026-10-29 for temporary gallery layout review; fictional generic concept, not a depiction of Tarapith or an identifiable temple.',
    permission: 'Generated for this prototype’s temporary visual review; not approved as documentary or publication-ready Tarapith imagery.',
    attribution: 'Temporary AI-generated illustration; not a verified Tarapith photograph.',
    verification: 'pending',
    permittedPages: ['/dash-mahavidya/tara/know-your-deity: temporary gallery placeholder only'],
    alt: 'Illustration of a fictional generic temple courtyard with trees and colonnades; not a verified Tarapith location.',
    pixels: { width: 1024, height: 1024 },
  },
  {
    filename: '/visuals/debi-tara-gallery-ceremony.jpg',
    subject: 'Fictional generic devotional ceremony concept for the Maa Tara gallery.',
    assetType: 'generated-concept', usage: 'placeholder', location: null,
    creator: 'AI-generated for DEBI SAKTI temporary layout visualization.',
    source: 'Generated 2026-10-29 for temporary gallery layout review; fictional generic concept, not a record of a real ceremony or temple.',
    permission: 'Generated for this prototype’s temporary visual review; not approved as documentary or publication-ready Tarapith imagery.',
    attribution: 'Temporary AI-generated illustration; not a verified Tarapith photograph.',
    verification: 'pending',
    permittedPages: ['/dash-mahavidya/tara/know-your-deity: temporary gallery placeholder only'],
    alt: 'Illustration of a worshipper lighting a lamp in a fictional generic devotional setting.',
    pixels: { width: 1024, height: 1024 },
  },
  {
    filename: '/visuals/debi-tara-gallery-pilgrims.jpg',
    subject: 'Fictional generic pilgrims scene concept for the Maa Tara gallery.',
    assetType: 'generated-concept', usage: 'placeholder', location: null,
    creator: 'AI-generated for DEBI SAKTI temporary layout visualization.',
    source: 'Generated 2026-10-29 for temporary gallery layout review; fictional generic concept, not a depiction of Tarapith visitors.',
    permission: 'Generated for this prototype’s temporary visual review; not approved as documentary or publication-ready Tarapith imagery.',
    attribution: 'Temporary AI-generated illustration; not a verified Tarapith photograph.',
    verification: 'pending',
    permittedPages: ['/dash-mahavidya/tara/know-your-deity: temporary gallery placeholder only'],
    alt: 'Illustration of pilgrims seen from behind walking toward a fictional generic temple courtyard.',
    pixels: { width: 1024, height: 1024 },
  },
  {
    filename: '/visuals/debi-tara-gallery-surroundings.jpg',
    subject: 'Fictional generic rural Bengal surroundings concept for the Maa Tara gallery.',
    assetType: 'generated-concept', usage: 'placeholder', location: null,
    creator: 'AI-generated for DEBI SAKTI temporary layout visualization.',
    source: 'Generated 2026-10-29 for temporary gallery layout review; generic landscape, not documentation of Tarapith surroundings.',
    permission: 'Generated for this prototype’s temporary visual review; not approved as documentary or publication-ready Tarapith imagery.',
    attribution: 'Temporary AI-generated illustration; not a verified Tarapith photograph.',
    verification: 'pending',
    permittedPages: ['/dash-mahavidya/tara/know-your-deity: temporary gallery placeholder only'],
    alt: 'Illustration of a fictional rural Bengal path and greenery; not a verified Tarapith landscape.',
    pixels: { width: 1024, height: 1024 },
  },
  {
    filename: '/visuals/debi-sakti-kali-puja-mahalakshmi-promo-user.jpg',
    subject: 'User-supplied 16:9 DEBI SAKTI promotional artwork with Bengali wording about Kali Puja and Mahalakshmi.',
    assetType: 'illustration',
    usage: 'illustrative',
    location: null,
    creator: null,
    source: 'User upload attached_assets/0_13440_1793265071726.jpg. Original image is preserved unchanged; no independent source or creator is documented.',
    permission: 'Owner requested use as a specimen promotion in the Maa Tara Page A strip, the home page Readings devotees return to section, Kali Page A, and its existing details page. Broader publication rights remain unknown/pending.',
    attribution: 'User-supplied DEBI SAKTI promotional artwork; creator and broader publication rights unknown/pending.',
    verification: 'pending',
    permittedPages: [
      '/dash-mahavidya/tara: top promotion strip specimen',
      '/: Readings devotees return to promotion strip specimen',
      '/dash-mahavidya/kali: top promotion strip specimen only, not a Kali service',
      '/promotions/kali-puja-mahalakshmi: promotion details shell',
    ],
    alt: 'User-supplied DEBI SAKTI promotional artwork with Bengali wording about Kali Puja and Mahalakshmi; shown as a promotion specimen, not a verified Maa Tara service.',
    pixels: { width: 1600, height: 900 },
  },
  {
    filename: '/visuals/debi-sakti-promo-specimen-2-user.jpg',
    subject: 'User-supplied 16:9 DEBI SAKTI promotional artwork identified by the owner as a Maa Bagalamukhi / Kali Puja creative.',
    assetType: 'illustration',
    usage: 'illustrative',
    location: null,
    creator: null,
    source: 'User upload attached_assets/0_13452_1793274961578.jpg. Original image is preserved unchanged; no independent source or creator is documented.',
    permission: 'Owner requested use as a separate specimen promotion in the Maa Tara Page A strip, the home page Readings devotees return to section, Kali Page A, and its existing details page. Broader publication rights remain unknown/pending.',
    attribution: 'User-supplied DEBI SAKTI promotional artwork; creator and broader publication rights unknown/pending.',
    verification: 'pending',
    permittedPages: [
      '/dash-mahavidya/tara: second top promotion strip specimen',
      '/: Readings devotees return to promotion strip specimen',
      '/dash-mahavidya/kali: top promotion strip specimen only, not a Kali service',
      '/promotions/specimen-two: promotion details shell',
    ],
    alt: 'User-supplied DEBI SAKTI promotional artwork identified by the owner as Maa Bagalamukhi; displayed as a specimen, not confirmation of an active service.',
    pixels: { width: 1600, height: 900 },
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
