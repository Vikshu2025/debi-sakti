export type PujaDeitySlug = "kali" | "tara" | "bhavatarini" | "adya-maa";
export type PujaDeityName = "Kali" | "Maa Tara" | "Maa Bhavatarini" | "Maa Adya";
export const PUJA_DRAFT_PRIVACY_NOTICE_VERSION = "saved-puja-drafts-2026-11-delivery-v1";

export type PujaDeliveryAddress = {
  recipientName: string;
  mobile: string;
  houseNumber: string;
  streetAddress: string;
  locality: string;
  landmark: string;
  city: string;
  state: string;
  pinCode: string;
  instructions: string;
};

export type PujaDraftData = {
  deitySlug: PujaDeitySlug;
  deityName: PujaDeityName;
  category: "Regular" | "Special";
  packageId: "single" | "two-persons" | "family" | "large-family";
  pujaDate: string;
  participants: { name: string; relationship: string; gotra: string }[];
  sankalp: string;
  fulfilment: "delivered" | "temple" | "distressed";
  /** Optional for compatibility with older drafts; required by validation when fulfilment is delivered. */
  deliveryAddress?: PujaDeliveryAddress | null;
  basicArpanSelected: boolean;
  pranamiAmount: string;
  additionalArpanIds: string[];
  jeevaSevaSelected: boolean;
  prasadSevaSelected: boolean;
  danVikshaAmount: string;
  privacyNoticeAccepted: true;
  /** Absent only on drafts saved before this notice version. */
  privacyNoticeVersion?: typeof PUJA_DRAFT_PRIVACY_NOTICE_VERSION;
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

export function createEmptyPujaDeliveryAddress(): PujaDeliveryAddress {
  return {
    recipientName: "",
    mobile: "",
    houseNumber: "",
    streetAddress: "",
    locality: "",
    landmark: "",
    city: "",
    state: "",
    pinCode: "",
    instructions: "",
  };
}

export function validatePujaDeliveryAddress(address: PujaDeliveryAddress) {
  const errors: Partial<Record<keyof PujaDeliveryAddress, string>> = {};
  if (!address.recipientName.trim()) errors.recipientName = "Enter the recipient name.";

  const mobileDigits = address.mobile.replace(/\D/g, "");
  if (!/^\+?[0-9][0-9\s().-]{6,19}$/.test(address.mobile.trim()) || mobileDigits.length < 8 || mobileDigits.length > 15) {
    errors.mobile = "Enter a valid mobile number with 8 to 15 digits.";
  }
  if (!address.houseNumber.trim()) errors.houseNumber = "Enter a flat or house number.";
  if (!address.streetAddress.trim()) errors.streetAddress = "Enter a street address.";
  if (!address.locality.trim()) errors.locality = "Enter a locality or area.";
  if (!address.city.trim()) errors.city = "Enter a city.";
  if (!address.state.trim()) errors.state = "Enter a state.";
  if (!/^\d{6}$/.test(address.pinCode.trim())) errors.pinCode = "Enter a valid 6-digit PIN code.";
  return errors;
}

export function isDraftExpiryReminderDue(expiresAt: string, now = Date.now()) {
  const expiryTime = Date.parse(expiresAt);
  return Number.isFinite(expiryTime) && now >= expiryTime - DRAFT_EXPIRY_REMINDER_WINDOW_MS;
}

export const SAVED_PUJA_DRAFT_PRIVACY_NOTICE = `Your saved puja drafts may contain devotee names, participant relationships, gotras, Sankalp details, and (when delivery to you is selected) recipient contact and delivery-address details. This information will be stored securely and used only for managing your puja booking.

Your drafts will remain available until the earlier of 90 days from your last activity or the end of your selected puja date. An in-account reminder will appear 7 days before scheduled expiry, or promptly if fewer than 7 days remain. Drafts that reach their expiry will be automatically deleted.

You may permanently delete an individual draft or all your saved drafts at any time from your account, subject to confirmation.

Only you, through your authenticated account, can access and manage your saved drafts. Your personal information will not be used for unrelated marketing purposes or disclosed to unauthorised parties.

Saving a draft does not constitute a confirmed puja booking or payment.`;
