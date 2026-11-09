export type PujaDraftData = {
  deitySlug: "kali";
  deityName: "Kali";
  category: "Regular" | "Special";
  packageId: "single" | "two-persons" | "family" | "large-family";
  pujaDate: string;
  participants: { name: string; relationship: string; gotra: string }[];
  sankalp: string;
  fulfilment: "delivered" | "temple" | "distressed";
  basicArpanSelected: boolean;
  pranamiAmount: string;
  additionalArpanIds: string[];
  jeevaSevaSelected: boolean;
  prasadSevaSelected: boolean;
  danVikshaAmount: string;
  privacyNoticeAccepted: true;
  requestDeclarationAccepted: true;
};

export type PujaDraftQuote = {
  package: { id: string; name: string; peopleCount: string; amount: number };
  arpanItems: { id: string; name: string; amount: number }[];
  arpanSubtotal: number;
  sevaItems: { id: string; name: string; amount: number }[];
  sevaSubtotal: number;
  grandTotal: number;
  currency: "INR";
};

export type PujaDraftRecord = {
  id: string;
  data: PujaDraftData;
  quote: PujaDraftQuote;
  createdAt: string;
  lastActivityAt: string;
  expiresAt: string;
};

export type PujaDraftListResponse = { drafts: PujaDraftRecord[] };
export type PujaDraftResponse = { draft: PujaDraftRecord; message?: string };

export const DRAFT_EXPIRY_REMINDER_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

export function isDraftExpiryReminderDue(expiresAt: string, now = Date.now()) {
  const expiryTime = Date.parse(expiresAt);
  return Number.isFinite(expiryTime) && now >= expiryTime - DRAFT_EXPIRY_REMINDER_WINDOW_MS;
}

export const SAVED_PUJA_DRAFT_PRIVACY_NOTICE = `Your saved puja drafts may contain devotee names, participant relationships, gotras and Sankalp details. This information will be stored securely and used only for managing your puja booking.

Your drafts will remain available until the earlier of 90 days from your last activity or the end of your selected puja date. An in-account reminder will appear 7 days before scheduled expiry, or promptly if fewer than 7 days remain. Drafts that reach their expiry will be automatically deleted.

You may permanently delete an individual draft or all your saved drafts at any time from your account, subject to confirmation.

Only you, through your authenticated account, can access and manage your saved drafts. Your personal information will not be used for unrelated marketing purposes or disclosed to unauthorised parties.

Saving a draft does not constitute a confirmed puja booking or payment.`;
