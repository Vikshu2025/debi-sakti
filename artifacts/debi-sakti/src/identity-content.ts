/** Planned information architecture only. Never user records or service state. */
export type PlannedSection = {
  id: string;
  title: string;
  summary: string;
  fields: string[];
  note: string;
};

export const profileSections: PlannedSection[] = [
  {
    id: 'identity', title: 'Personal identity',
    summary: 'A future home for how you introduce yourself.',
    fields: ['Display name', 'Profile photo, when securely supported'],
    note: 'No name or photo is collected, uploaded or stored on this page.',
  },
  {
    id: 'language', title: 'Language',
    summary: 'Your preferred language for a future personal profile.',
    fields: ['Account-level language preference'],
    note: 'The existing prototype language selector changes this browser’s view only; it does not save an authenticated profile.',
  },
  {
    id: 'interests', title: 'Devotional interests',
    summary: 'Optional interests you may later choose to share.',
    fields: ['Devotional interests and preferences'],
    note: 'No interests are inferred or saved. Any future collection must be optional, purpose-limited and privacy-reviewed.',
  },
  {
    id: 'privacy', title: 'Privacy settings',
    summary: 'Control over personal information, when a secure service exists.',
    fields: ['Visibility choices', 'Access, correction and deletion choices'],
    note: 'No public profile or personal-data access is enabled. This preview does not collect privacy settings.',
  },
  {
    id: 'communication', title: 'Communication, notifications & consent',
    summary: 'Preferences and consent belong here; service updates belong in Account.',
    fields: ['Communication channels', 'Notification preferences', 'Explicit consent and withdrawal choices'],
    note: 'No consent is collected or implied. No email, SMS, push notification or other communication is sent.',
  },
];

export const accountSections: PlannedSection[] = [
  {
    id: 'puja-bookings', title: 'Puja Bookings',
    summary: 'Future Bhakta service requests and their independently confirmed progress.',
    fields: ['Booking reference', 'Service date', 'Provider and selected options', 'Planned statuses: pending, confirmed, scheduled, completed, cancelled'],
    note: 'No bookings or references exist on this page. The status words describe the planned model, not a current booking.',
  },
  {
    id: 'cart', title: 'Cart',
    summary: 'A future review of selected pujas or offerings before any permitted transaction.',
    fields: ['Selected pujas and offerings', 'Quantities', 'Totals', 'Availability'],
    note: 'No selections, quantities, prices or totals are generated here. No transactional cart or checkout is enabled.',
  },
  {
    id: 'daan-viksha', title: 'Daan/Viksha',
    summary: 'Future contribution records, only after recipient eligibility and payment compliance are reviewed.',
    fields: ['Contribution status', 'Transaction reference', 'Receipt only where applicable'],
    note: 'No donation or payment is collected, no transaction reference or receipt is generated, and no tax deductibility is claimed.',
  },
  {
    id: 'prasadam', title: 'Prasadam',
    summary: 'A separate future fulfilment record—not a puja-completion status.',
    fields: ['Preparation', 'Dispatch', 'Tracking', 'Delivery status'],
    note: 'No dispatch or delivery operations are enabled. Puja completion does not mean prasadam has been dispatched or delivered.',
  },
  {
    id: 'notifications', title: 'Notifications',
    summary: 'Future service updates, subject to the preferences and consent in Profile.',
    fields: ['Booking updates', 'Puja completion updates', 'Streaming/media availability', 'Delivery updates'],
    note: 'No notifications are sent or represented as received. There are no unread counts or fabricated activity records.',
  },
  {
    id: 'live-media', title: 'Live & Media',
    summary: 'Future access only where streaming or media is explicitly included in a service.',
    fields: ['Included live-stream access', 'Secure photo/video links, only where included'],
    note: 'No live-stream entitlement, private media access or photo/video links are issued. Authentication and server-side authorization must be reviewed first.',
  },
];

export const activityDistinctions = [
  'Payment success is not booking confirmation, a scheduled puja or puja completion. Each requires its own service confirmation.',
  'Puja completion is separate from prasadam preparation, dispatch, tracking and delivery.',
  'A media link or live-stream entitlement is available only where included and securely authorized; it is not implied by payment or registration.',
];

export const personalPreviewNotice = 'Informational preview · coming soon. No real account, sign-in, personal record or service activity is created or accessed.';
export const personalReadinessNotice = 'All real accounts, bookings, transactional carts, payments, donations, dispatch operations, notification sending, media access and community interactions remain disabled until secure backend services, required integrations, privacy/compliance review, tests and owner approval are complete. Event registration remains paused.';
