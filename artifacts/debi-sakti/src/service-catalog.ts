export type AcharyaSpecialisation =
  | 'Vedacharya'
  | 'Vaishnavacharya'
  | 'Tantracharya'
  | 'Jyotishacharya'
  | 'Yogacharya';

export type CatalogueValueStatus = 'illustrative-demo' | 'unconfigured';

export type ServiceCatalogItem = {
  readonly id: string;
  readonly name: string;
  readonly href: string;
  readonly category: 'Puja' | 'Sankalp & Archana' | 'Kriya';
  readonly description: string;
  readonly setting: { readonly label: string; readonly status: 'illustrative-demo' } | null;
  readonly displayNote?: { readonly text: string; readonly status: 'illustrative-demo' };
  readonly price: {
    readonly amount: number | null;
    readonly currency: 'INR';
    readonly status: CatalogueValueStatus;
  };
  readonly duration: {
    readonly minutes: number | null;
    readonly status: CatalogueValueStatus;
  };
  readonly bidhi: {
    readonly applies: boolean | null;
    readonly status: 'unconfigured';
    readonly allowedOptions: readonly string[];
  };
  readonly requiredAcharyaSpecialisation: AcharyaSpecialisation | null;
  readonly acharyaEligibility: {
    readonly status: 'unconfigured';
    readonly requirements: readonly string[];
  };
  readonly availability: {
    readonly status: 'unconfigured';
    readonly windows: readonly string[];
  };
  readonly fulfilment: {
    readonly status: 'unconfigured';
    readonly rules: readonly string[];
  };
  readonly lifecycleStatus: 'demo';
  readonly actions: {
    readonly requestEnabled: false;
    readonly bookingEnabled: false;
    readonly checkoutEnabled: false;
    readonly paymentEnabled: false;
  };
};

const noBidhiOptions = [] as const;
const noEligibilityRequirements = [] as const;
const noAvailabilityWindows = [] as const;
const noFulfilmentRules = [] as const;
export const kriyaBidhiOptions = ['Vedic Bidhi', 'Tantra Bidhi'] as const;
const disabledActions = {
  requestEnabled: false,
  bookingEnabled: false,
  checkoutEnabled: false,
  paymentEnabled: false,
} as const;

// These are the three existing demo entries. Yoga/Yogacharya remains planned
// in the separate Acharya list and is intentionally absent from service records.
export const serviceCatalog = [
  {
    id: 'devi-puja',
    name: 'Devi Puja',
    href: '/puja-seva/devi-puja',
    category: 'Puja',
    description: 'Traditional puja',
    setting: { label: 'At temple', status: 'illustrative-demo' },
    price: { amount: 1501, currency: 'INR', status: 'illustrative-demo' },
    duration: { minutes: 45, status: 'illustrative-demo' },
    bidhi: { applies: null, status: 'unconfigured', allowedOptions: noBidhiOptions },
    requiredAcharyaSpecialisation: null,
    acharyaEligibility: { status: 'unconfigured', requirements: noEligibilityRequirements },
    availability: { status: 'unconfigured', windows: noAvailabilityWindows },
    fulfilment: { status: 'unconfigured', rules: noFulfilmentRules },
    lifecycleStatus: 'demo',
    actions: disabledActions,
  },
  {
    id: 'sankalp-archana',
    name: 'Sankalp & Archana',
    href: '/puja-seva/sankalp-archana',
    category: 'Sankalp & Archana',
    description: 'A personal devotional practice',
    setting: null,
    price: { amount: 751, currency: 'INR', status: 'illustrative-demo' },
    duration: { minutes: 30, status: 'illustrative-demo' },
    bidhi: { applies: null, status: 'unconfigured', allowedOptions: noBidhiOptions },
    requiredAcharyaSpecialisation: null,
    acharyaEligibility: { status: 'unconfigured', requirements: noEligibilityRequirements },
    availability: { status: 'unconfigured', windows: noAvailabilityWindows },
    fulfilment: { status: 'unconfigured', rules: noFulfilmentRules },
    lifecycleStatus: 'demo',
    actions: disabledActions,
  },
  {
    // Keep the existing ID/URL as compatibility aliases; the visible name is
    // now the owner-approved category and no Havan/Yagya service is implied.
    id: 'havan-yagya',
    name: 'Kriya',
    href: '/puja-seva/havan-yagya',
    category: 'Kriya',
    description: 'Kriya service details are not configured.',
    setting: null,
    price: { amount: null, currency: 'INR', status: 'unconfigured' },
    duration: { minutes: null, status: 'unconfigured' },
    bidhi: { applies: true, status: 'unconfigured', allowedOptions: kriyaBidhiOptions },
    requiredAcharyaSpecialisation: null,
    acharyaEligibility: { status: 'unconfigured', requirements: noEligibilityRequirements },
    availability: { status: 'unconfigured', windows: noAvailabilityWindows },
    fulfilment: { status: 'unconfigured', rules: noFulfilmentRules },
    lifecycleStatus: 'demo',
    actions: disabledActions,
  },
] as const satisfies readonly ServiceCatalogItem[];

export function formatServicePrice(item: ServiceCatalogItem): string {
  if (item.price.amount === null) return 'Price not configured';
  return `₹${item.price.amount.toLocaleString('en-IN')}`;
}

export function formatServiceDuration(item: ServiceCatalogItem): string | null {
  if (item.duration.minutes === null) return null;
  return `${item.duration.minutes} minutes`;
}

export function toServiceDirectoryItem(item: ServiceCatalogItem) {
  const subtitleParts = [item.description];
  if (item.setting) subtitleParts.push(`${item.setting.label} · demo`);
  const duration = formatServiceDuration(item);
  if (duration) subtitleParts.push(`Demo duration ${duration}`);
  if (item.displayNote) subtitleParts.push(`${item.displayNote.text} · demo`);

  return {
    name: item.name,
    subtitle: subtitleParts.join(' · '),
    href: item.href,
    type: 'Service',
    tag: item.price.amount === null ? 'Price not configured' : `Demo price ${formatServicePrice(item)}`,
  };
}
