import { daysUntilEvent, kaliPujaEvent, kolkataDate } from './event-calendar';
import { mahavidyas } from './phase-one/mahavidya-content';

export type OccasionSlide = {
  id: string;
  title: string;
  message: string;
  href: string;
  linkLabel: string;
  sourceNote: string;
  dateLabel?: string;
};

export function getOccasionSlides(now = new Date()): OccasionSlide[] {
  const timeless: OccasionSlide[] = [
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
  if (days >= 0 && days <= 30) return [{
    id: 'kali-puja-2026', title: kaliPujaEvent.title,
    message: `${kaliPujaEvent.subtitle}. ${kaliPujaEvent.supportLine}.`,
    href: kaliPujaEvent.href, linkLabel: 'Read the approved event details',
    dateLabel: kaliPujaEvent.dateLabel,
    sourceNote: `Date from the approved event brief. ${kaliPujaEvent.panjika}`,
  }, ...timeless];
  return timeless;
}

export function getDailyReflection(now = new Date()) {
  // Editorial reading rotation by Kolkata calendar day; not an auspicious-day association.
  const day = Math.floor(Date.parse(`${kolkataDate(now)}T00:00:00Z`) / 86_400_000);
  const form = mahavidyas[((day % mahavidyas.length) + mahavidyas.length) % mahavidyas.length];
  return { name: form.name, description: form.description, href: `/dash-mahavidya/${form.slug}` };
}
