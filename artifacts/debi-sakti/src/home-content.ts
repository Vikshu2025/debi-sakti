import { daysUntilEvent, kaliPujaEvent, kolkataDate } from './event-calendar';
import { mahavidyas } from './phase-one/mahavidya-content';
import { assetManifest } from './asset-provenance';

export type OccasionSlide = {
  id: string;
  title: string;
  message: string;
  href: string;
  linkLabel: string;
  sourceNote: string;
  dateLabel?: string;
  eyebrow?: string;
  photo?: { src: string; alt: string; width: number; height: number; focalPosition: string };
};

// Undated owner-supplied photo features, not evidence of today's tithi or festival.
// These remain available alongside timeless slides; only the approved Kali Puja
// event uses a date-based editorial promotion window.
function getPhotoSlides(): OccasionSlide[] {
  return [
    {
      id: 'kolkata-durga-pandal', filename: '/visuals/kolkata-durga-puja-pandal-user.webp',
      title: 'Celebrating the Spirit of Durga Puja in Kolkata',
      message: 'A glimpse of a red-and-gold pandal and the visitors sharing its festive surroundings.',
    },
    {
      id: 'kolkata-durga-idols', filename: '/visuals/kolkata-durga-puja-idols-user.webp',
      title: 'Durga Puja: A Devotional Glimpse',
      message: 'The Durga idol and accompanying deity figures, shared as a devotional reflection from Kolkata.',
    },
  ].map(item => {
    const asset = assetManifest.find(record => record.filename === item.filename);
    if (!asset) throw new Error('Banner photograph is missing its provenance record.');
    return {
      id: item.id, title: item.title, message: item.message,
      eyebrow: 'User-supplied Kolkata Durga Puja photograph',
      href: '/devis/durga', linkLabel: 'Explore Durga',
      sourceNote: asset.attribution,
      photo: { src: asset.filename, alt: asset.alt, ...asset.pixels, focalPosition: '50% 50%' },
    };
  });
}

function getWelcomeArtworkSlide(): OccasionSlide {
  const asset = assetManifest.find(record => record.filename === '/visuals/debi-sakti-home-welcome-user.jpg');
  if (!asset) throw new Error('Home welcome artwork is missing its provenance record.');
  return {
    id: 'debi-sakti-welcome-artwork',
    title: 'From Distance to Divine.',
    message: 'One Shakti. Many Forms. A Living Connection.',
    href: '/deity-selection',
    linkLabel: 'Deity',
    sourceNote: asset.attribution,
    photo: { src: asset.filename, alt: asset.alt, ...asset.pixels, focalPosition: '50% 50%' },
  };
}

export function getOccasionSlides(now = new Date()): OccasionSlide[] {
  const timeless: OccasionSlide[] = [
    getWelcomeArtworkSlide(),
    {
      id: 'many-forms', title: 'One Shakti. Many Forms. A Living Connection.',
      message: 'Meet the ten Mahavidyas through introductory devotional summaries, with source-aware notes and room for different traditions.',
      href: '/dash-mahavidya', linkLabel: 'Explore Dash Mahavidya',
      sourceNote: 'Owner-approved introductions, not exhaustive doctrinal definitions. No festival or tithi is inferred.',
    },
    {
      id: 'sacred-places', title: 'Discover places with meaning.',
      message: 'Explore Debi Peethas with their sources, regional traditions and clearly marked editorial gaps.',
      href: '/debi-peethas', linkLabel: 'Explore Debi Peethas',
      sourceNote: 'Lists and classifications vary by text and tradition. Source verification states remain visible.',
    },
  ];
  const days = daysUntilEvent(now);
  // An editorial promotion window, not a religious calendar or festival duration.
  if (days >= 0 && days <= 30) return [...getPhotoSlides(), {
    id: 'kali-puja-2026', title: kaliPujaEvent.title,
    message: `${kaliPujaEvent.subtitle}. ${kaliPujaEvent.supportLine}.`,
    href: kaliPujaEvent.href, linkLabel: 'Read the approved event details',
    dateLabel: kaliPujaEvent.dateLabel,
    sourceNote: `Date from the approved event brief. ${kaliPujaEvent.panjika}`,
  }, ...timeless];
  return [...getPhotoSlides(), ...timeless];
}

export function getDailyReflection(now = new Date()) {
  // Editorial reading rotation by Kolkata calendar day; not an auspicious-day association.
  const day = Math.floor(Date.parse(`${kolkataDate(now)}T00:00:00Z`) / 86_400_000);
  const form = mahavidyas[((day % mahavidyas.length) + mahavidyas.length) % mahavidyas.length];
  return { name: form.name, description: form.description, href: `/dash-mahavidya/${form.slug}` };
}
