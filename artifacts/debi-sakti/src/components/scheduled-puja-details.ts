export const bagalamukhiPujaArtwork = {
  src: '/visuals/maa-bagalamukhi-puja-hero-user.png',
  alt: 'User-supplied Maa Bagalamukhi Puja artwork, shown in full.',
  width: 1920,
  height: 1200,
} as const;

export const scheduledPujaDetails = {
  'vishnu-sahasranam': {
    pagePath: '/puja-seva/vishnu-sahasranam',
    bookingPath: '/puja-seva/vishnu-sahasranam/book',
    deityName: 'Vishnu Sahasranam',
    dateLabel: '17th January 2027',
    countdownTarget: '2027-01-17T00:00:00+05:30',
    artwork: {
      src: '/visuals/puja-shri-narayan-sahasranam-abhishek-yagya-user.jpg',
      alt: 'User-supplied Vishnu Sahasranam, Abhishekh & Yagya artwork.',
      width: 960,
      height: 1200,
      cropPosition: 'center top',
    },
  },
  'neel-saraswati': {
    pagePath: '/puja-seva/neel-saraswati',
    bookingPath: '/puja-seva/neel-saraswati/book',
    deityName: 'Neel Saraswati',
    dateLabel: '16th January 2027',
    countdownTarget: '2027-01-16T00:00:00+05:30',
    artwork: {
      src: '/visuals/neel-saraswati-booking-hero-user.jpg',
      alt: 'User-supplied Neel Saraswati Puja, Hawan & Yagya banner artwork.',
      width: 1280,
      height: 800,
      cropPosition: null,
    },
  },
  bagalamukhi: {
    pagePath: '/puja-seva/bagalamukhi',
    bookingPath: '/puja-seva/bagalamukhi/book',
    deityName: 'Maa Bagalamukhi',
    dateLabel: '16th January 2027',
    countdownTarget: '2027-01-16T00:00:00+05:30',
    artwork: {
      ...bagalamukhiPujaArtwork,
      cropPosition: null,
    },
  },
} as const;

export type ScheduledPujaDetailsSlug = keyof typeof scheduledPujaDetails;

export const scheduledPujaDetailsPaths = {
  'vishnu-sahasranam': scheduledPujaDetails['vishnu-sahasranam'].pagePath,
  'neel-saraswati': scheduledPujaDetails['neel-saraswati'].pagePath,
  bagalamukhi: scheduledPujaDetails.bagalamukhi.pagePath,
} as const;
