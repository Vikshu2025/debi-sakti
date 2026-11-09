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

export const SAVED_PUJA_DRAFT_PRIVACY_NOTICE = `Privacy Notice – Saved Puja Drafts

When you save a puja draft, DEBI SAKTI will securely store the information you have provided, which may include:

- Devotee names and participant details
- Relationships between participants
- Gotra information
- Sankalp details
- Selected puja, participation package, Arpan and Seva preferences

Purpose and Privacy

Your information will be used only to save, retrieve, manage and process your puja booking request. It will not be used for unrelated marketing purposes or disclosed to unauthorised parties.

Your saved drafts will be accessible only through your authenticated account, subject to appropriate security and access controls.

Draft Retention

Saved drafts will be retained for 90 days from your last activity. You will receive a reminder 7 days before the scheduled expiry. Drafts that remain inactive will be automatically deleted after the retention period.

Your Right to Delete

You may permanently delete an individual saved draft or all your saved drafts at any time through your account. Deletion will require confirmation.

Important Booking Information

Saving a draft does not constitute a confirmed puja booking, guarantee service availability or initiate payment. You must complete the applicable booking and payment procedures separately.

By choosing Save Draft, you acknowledge this privacy notice and consent to the storage and processing of the information described above for the stated purposes.`;
