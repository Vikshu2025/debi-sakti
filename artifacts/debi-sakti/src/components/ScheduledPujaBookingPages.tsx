import { DeityPujaBookingPage } from './DeityPujaBookingPage';
import type { PujaDeityName, PujaDeitySlug } from './puja-draft-types';
import {
  bagalamukhiPujaArtwork,
  scheduledPujaDetails as scheduledPujaContent,
} from './scheduled-puja-details';

export const scheduledPujaBookingPaths = {
  'vishnu-sahasranam': '/puja-seva/vishnu-sahasranam/book',
  'neel-saraswati': '/puja-seva/neel-saraswati/book',
  bagalamukhi: '/puja-seva/bagalamukhi/book',
} as const;

export type AdditionalScheduledPujaSlug = keyof typeof scheduledPujaBookingPaths;

const scheduledPujaDetails: Record<AdditionalScheduledPujaSlug, {
  name: PujaDeityName;
  slug: PujaDeitySlug;
}> = {
  'vishnu-sahasranam': {
    name: 'Vishnu Sahasranam',
    slug: 'vishnu-sahasranam',
  },
  'neel-saraswati': {
    name: 'Neel Saraswati',
    slug: 'neel-saraswati',
  },
  bagalamukhi: {
    name: 'Maa Bagalamukhi',
    slug: 'bagalamukhi',
  },
};

export function ScheduledPujaBookingPage({ deitySlug }: { deitySlug: AdditionalScheduledPujaSlug }) {
  const deity = scheduledPujaDetails[deitySlug];

  return (
    <DeityPujaBookingPage
      deityName={deity.name}
      deitySlug={deity.slug}
      profileImage={
        deitySlug === 'vishnu-sahasranam'
          ? scheduledPujaContent['vishnu-sahasranam'].artwork
          : deitySlug === 'neel-saraswati'
          ? {
              src: '/visuals/neel-saraswati-booking-hero-user.jpg',
              alt: 'User-supplied Neel Saraswati Puja, Hawan & Yagya banner artwork.',
              width: 1280,
              height: 800,
            }
          : deitySlug === 'bagalamukhi'
            ? bagalamukhiPujaArtwork
            : null
      }
      bookingMode="platform-scheduled"
      useTileStyle
      relatedHref="/puja-seva"
      relatedLabel="All Puja & Seva"
    />
  );
}
