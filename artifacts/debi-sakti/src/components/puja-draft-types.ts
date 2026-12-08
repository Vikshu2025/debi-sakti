export type PujaDeitySlug =
  | "kali" | "tara" | "bhavatarini" | "adya" | "das-mahavidya"
  | "vishnu-sahasranam" | "neel-saraswati" | "bagalamukhi";
export type PujaDeityName =
  | "Kali" | "Maa Tara" | "Maa Bhavatarini" | "Maa Adya" | "Das Mahavidya"
  | "Vishnu Sahasranam" | "Neel Saraswati" | "Maa Bagalamukhi";
export const PUJA_DRAFT_PRIVACY_NOTICE_VERSION = "saved-puja-drafts-2026-11-delivery-v1";
export const PUJA_GOTRA_OPTIONS = [
  "Atri",
  "Bharadwaja",
  "Jamadagni (Bhrigu)",
  "Gautama",
  "Kashyapa",
  "Vashistha (Basistha)",
  "Vishwamitra",
  "Agastya",
  "Other",
  "Don't Know",
] as const;
export type PujaGotraOption = typeof PUJA_GOTRA_OPTIONS[number];

export type PujaDraftParticipant = {
  name: string;
  relationship: string;
  /** The effective gotra used in participant and review summaries. */
  gotra: string;
  /** Missing only on drafts created before the common-gotra form. */
  gotraOverride?: PujaGotraOption | null;
  gotraOverrideOther?: string;
};

export const PUJA_ARPAN_ITEM_IDS = [
  "red-garland",
  "mustard-oil",
  "black-sesame-urad-oil",
  "coconut",
  "fruit-basket",
  "sweet-prasad",
  "bhog",
  "bastra-shari",
] as const;
export type PujaArpanItemId = typeof PUJA_ARPAN_ITEM_IDS[number];
export type PujaArpanQuantities = Partial<Record<PujaArpanItemId, number>>;
export const MAX_PUJA_ARPAN_ITEM_QUANTITY = 20;

export const NOT_APPLICABLE_RELATIONSHIP = "Not Applicable";

export function relationshipForPujaPackage(
  packageId: PujaDraftData["packageId"],
  relationship: string,
) {
  return packageId === "single" ? NOT_APPLICABLE_RELATIONSHIP : relationship;
}

export function isPujaRelationshipValid(
  packageId: PujaDraftData["packageId"],
  relationship: string,
) {
  return packageId === "single"
    || (Boolean(relationship.trim()) && relationship !== NOT_APPLICABLE_RELATIONSHIP);
}

export type PujaGotraEditorParticipant = {
  name: string;
  relationship: string;
  gotraOverride: PujaGotraOption | "";
  gotraOverrideOther: string;
};

export type RestoredPujaGotraState = {
  commonGotra: PujaGotraOption | "";
  commonGotraOther: string;
  participants: PujaGotraEditorParticipant[];
};

export type PujaDraftData = {
  deitySlug: PujaDeitySlug;
  deityName: PujaDeityName;
  category: "Regular" | "Special" | "Scheduled";
  packageId: "single" | "two-persons" | "family" | "large-family";
  pujaDate: string;
  /** Optional only for drafts saved before common-gotra selection was introduced. */
  commonGotra?: PujaGotraOption | null;
  commonGotraOther?: string;
  participants: PujaDraftParticipant[];
  sankalp: string;
  fulfilment: "delivered" | "temple" | "distressed";
  /** Number of paid baskets; the complimentary count is package-specific. */
  basicArpanPricingVersion: 2;
  basicArpanQuantity: number;
  pranamiAmount: string;
  additionalArpanQuantities: PujaArpanQuantities;
  jeevaSevaSelected: boolean;
  prasadSevaSelected: boolean;
  danVikshaAmount: string;
  privacyNoticeAccepted: boolean;
  /** Absent only on drafts saved before this notice version. */
  privacyNoticeVersion?: typeof PUJA_DRAFT_PRIVACY_NOTICE_VERSION;
  requestDeclarationAccepted: boolean;
};

export function buildPujaDraftAcceptanceFields(
  requestDeclarationAccepted: boolean,
  privacyNoticeAccepted: boolean,
): Pick<PujaDraftData, "requestDeclarationAccepted" | "privacyNoticeAccepted"> {
  return { requestDeclarationAccepted, privacyNoticeAccepted };
}

export function restorePujaDraftAcceptanceFields(value: {
  requestDeclarationAccepted?: unknown;
  privacyNoticeAccepted?: unknown;
  privacyNoticeVersion?: unknown;
}): Pick<PujaDraftData, "requestDeclarationAccepted" | "privacyNoticeAccepted"> {
  return {
    requestDeclarationAccepted: value.requestDeclarationAccepted === true,
    privacyNoticeAccepted: value.privacyNoticeAccepted === true
      && value.privacyNoticeVersion === PUJA_DRAFT_PRIVACY_NOTICE_VERSION,
  };
}

export type PujaDraftAcceptanceField = "requestDeclarationAccepted" | "privacyNoticeAccepted";

export function getMissingPujaDraftAcceptanceFields(
  requestDeclarationAccepted: boolean,
  privacyNoticeAccepted: boolean,
): PujaDraftAcceptanceField[] {
  return [
    ...(!requestDeclarationAccepted ? ["requestDeclarationAccepted" as const] : []),
    ...(!privacyNoticeAccepted ? ["privacyNoticeAccepted" as const] : []),
  ];
}

export type PujaDraftQuote = {
  package: { id: string; name: string; peopleCount: string; amount: number };
  arpanItems: {
    id: string;
    name: string;
    quantity: number;
    unitPrice: number | null;
    complimentaryQuantity?: number;
    amount: number;
  }[];
  arpanSubtotal: number;
  sevaItems: { id: string; name: string; quantity: number; unitPrice: number | null; amount: number }[];
  sevaSubtotal: number;
  grandTotal: number;
  currency: "INR";
};

export type PujaArpanPricingResponse = {
  basicArpanExtraUnitPrice: number | null;
  maxItemQuantity: number;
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

function isPujaGotraOption(value: string | null | undefined): value is PujaGotraOption {
  return PUJA_GOTRA_OPTIONS.some(option => option === value);
}

function optionForExistingGotra(value: string): PujaGotraOption {
  return isPujaGotraOption(value) && value !== "Other" ? value : "Other";
}

export function resolvePujaGotra(
  commonGotra: PujaGotraOption | "",
  commonGotraOther: string,
  override: PujaGotraOption | "",
  overrideOther: string,
) {
  const selected = override || commonGotra;
  if (selected === "Other") return (override ? overrideOther : commonGotraOther).trim();
  return selected;
}

export function restorePujaGotraState(
  participants: readonly PujaDraftParticipant[],
  savedCommonGotra?: PujaGotraOption | null,
  savedCommonGotraOther = "",
): RestoredPujaGotraState {
  if (savedCommonGotra !== undefined) {
    const commonGotra = isPujaGotraOption(savedCommonGotra) ? savedCommonGotra : "";
    return {
      commonGotra,
      commonGotraOther: savedCommonGotraOther,
      participants: participants.map(person => {
        const gotraOverride = person.gotraOverride && isPujaGotraOption(person.gotraOverride)
          ? person.gotraOverride
          : "";
        return {
          name: person.name,
          relationship: person.relationship,
          gotraOverride,
          gotraOverrideOther: person.gotraOverrideOther ?? "",
        };
      }),
    };
  }

  // Legacy drafts stored only each participant's effective text. Infer a shared
  // selection when possible; otherwise use "Don't Know" as a non-guessing
  // common value and preserve each previously entered value as an override.
  const oldValues = participants.map(person => person.gotra.trim());
  const firstValue = oldValues[0] ?? "";
  const allSameKnown = Boolean(firstValue) && oldValues.every(value => value === firstValue);
  if (allSameKnown) {
    const commonGotra = optionForExistingGotra(firstValue);
    return {
      commonGotra,
      commonGotraOther: commonGotra === "Other" ? firstValue : "",
      participants: participants.map(person => ({
        name: person.name,
        relationship: person.relationship,
        gotraOverride: "",
        gotraOverrideOther: "",
      })),
    };
  }

  const commonGotra: PujaGotraOption | "" = oldValues.some(Boolean) ? "Don't Know" : "";
  return {
    commonGotra,
    commonGotraOther: "",
    participants: participants.map((person, index) => {
      const value = oldValues[index] ?? "";
      if (!value || value === commonGotra) {
        return {
          name: person.name,
          relationship: person.relationship,
          gotraOverride: value ? "" : "Other",
          gotraOverrideOther: "",
        };
      }
      const gotraOverride = optionForExistingGotra(value);
      return {
        name: person.name,
        relationship: person.relationship,
        gotraOverride,
        gotraOverrideOther: gotraOverride === "Other" ? person.gotra : "",
      };
    }),
  };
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
