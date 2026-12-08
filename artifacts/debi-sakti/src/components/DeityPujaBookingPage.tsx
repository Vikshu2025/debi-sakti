import { useContext, useEffect, useRef, useState } from 'react';
import { useAuth, useClerk } from '@clerk/react';
import {
  getGetPujaScheduleQueryKey,
  useCreatePujaCheckout,
  useGetPujaSchedule,
} from '@workspace/api-client-react';
import type { PujaScheduleConfig } from '@workspace/api-zod';
import { Link, useSearch } from 'wouter';
import {
  getPujaDraftLoadState,
  shouldLoadOwnedPujaDraft,
  usePujaAuthHandoff,
  type PujaEditorSnapshot,
} from './puja-auth-handoff';
import { PujaEmailSignUpDialog } from './PujaEmailSignUpDialog';
import { PujaSharedInformationTiles } from './PujaSharedInformationTiles';
import {
  resolvePujaReviewEditorDestination,
  type PujaReviewEditSegment,
} from './puja-review-edit-navigation';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from './ui/dialog';
import { ClerkSignedInContext, ClerkUiReadyContext, PlatformUserIdContext } from './clerk-ui-context';
import {
  PUJA_GOTRA_OPTIONS,
  MAX_PUJA_ARPAN_ITEM_QUANTITY,
  PUJA_DRAFT_PRIVACY_NOTICE_VERSION,
  PujaArpanPricingResponse,
  PujaDraftQuote,
  PujaGotraEditorParticipant,
  PujaGotraOption,
  PujaDeityName,
  PujaDeitySlug,
  PujaDraftData,
  PujaDraftResponse,
  buildPujaDraftAcceptanceFields,
  getMissingPujaDraftAcceptanceFields,
  isPujaRelationshipValid,
  relationshipForPujaPackage,
  restorePujaDraftAcceptanceFields,
  resolvePujaGotra,
  restorePujaGotraState,
  SAVED_PUJA_DRAFT_PRIVACY_NOTICE,
} from './puja-draft-types';
import {
  getMinimumPujaDate,
  getMaximumPujaDate,
  getProvisionalSpecialDayPrice,
  isSpecialPujaDate,
  isWithinPujaBookingWindow,
  parseCalendarDate,
} from './puja-date-rules';
import './maa-tara-service-page.css';
import './deity-puja-booking-page.css';

type ProfileImage = {
  src: string;
  alt: string;
  width: number;
  height: number;
};

type DeityPujaBookingPageProps = {
  deityName: PujaDeityName;
  deitySlug: PujaDeitySlug;
  profileImage: ProfileImage | null;
  informationHref?: string;
  relatedHref: string;
  relatedLabel: string;
  bookingMode?: 'date-selectable' | 'platform-scheduled';
  showSharedInformationTiles?: boolean;
  useTileStyle?: boolean;
};

const journeySteps = [
  ['Choose Puja / service', 'Choose a participation package and date.'],
  ['Service options', 'Review the selected Arpan and Dan/Seva offerings.'],
  ['Devotee details', 'Details are saved only when you explicitly choose Save Draft.'],
  ['Sankalp / purpose', 'Sankalp is saved with a draft only after you accept its privacy notice.'],
  ['Location / participation', 'Review your chosen delivery or use preference.'],
  ['Review request', 'Review the details and server-calculated total before saving.'],
  ['Booking and payment', 'Saving a draft does not submit a booking or start payment.'],
  ['Confirmation / updates', 'A saved draft is not a confirmed booking and has no booking reference.'],
] as const;

type PujaIllustrationType = 'single' | 'couple' | 'family' | 'large-family';
const BASIC_ARPAN_PRICING_VERSION = 2 as const;
const complimentaryBasicBasketQuantityFor = (packageId: string | null) =>
  packageId === 'family' || packageId === 'large-family' ? 1 : 0;

type IllustratedPerson = {
  x: number;
  scale: number;
  clothing: string;
  accent: string;
  skin: string;
};

const regularPujaOptions = [
  { id: 'single', illustration: 'single', label: 'Single', peopleCount: '1 Person', price: '₹550/-' },
  { id: 'two-persons', illustration: 'couple', label: 'Couple', peopleCount: '2 Persons', price: '₹750/-' },
  { id: 'family', illustration: 'family', label: 'Family', peopleCount: '3–4 Persons', price: '₹1,100/-' },
  { id: 'large-family', illustration: 'large-family', label: 'Big Family', peopleCount: '5–6 Persons', price: '₹1,450/-' },
] as const satisfies ReadonlyArray<{
  id: string;
  illustration: PujaIllustrationType;
  label: string;
  peopleCount: string;
  price: string;
}>;

type PujaDetailsOptionId = 'single' | 'two-persons' | 'family' | 'large-family';

const additionalFixedArpanOfferings = [
  { number: 3, id: 'red-garland', name: 'Red Garland', price: 150 },
  { number: 4, id: 'mustard-oil', name: 'Mustard Oil', price: 150 },
  { number: 5, id: 'black-sesame-urad-oil', name: 'Black Sesame Seeds, Black Urad & Mustard Oil', price: 150 },
  { number: 6, id: 'coconut', name: 'Coconut', price: 150 },
  { number: 7, id: 'fruit-basket', name: 'Fruit Basket', price: 250, note: 'Contains five number of fruits including Coconut' },
  { number: 8, id: 'sweet-prasad', name: 'Sweet Prasad', price: 250 },
  { number: 9, id: 'bhog', name: 'Bhog', price: 350 },
  { number: 10, id: 'bastra-shari', name: 'Bastra (Shari)', price: 950 },
] as const;

const fixedDanSevaOfferings = [
  { id: 'jeeva-seva', name: 'Jeeva Seva', price: 250 },
  { id: 'prasad-seva', name: 'Prasad Seva', price: 950 },
] as const;

const arpanRateComparisonItems = [
  ...additionalFixedArpanOfferings.map(offering => ({
    name: offering.name,
    regularPrice: offering.price,
    specialPrice: getProvisionalSpecialDayPrice(offering.price),
  })),
  {
    name: 'Pranami Arpan to Pujariji · minimum',
    regularPrice: 501,
    specialPrice: getProvisionalSpecialDayPrice(501),
  },
];

type AdditionalFixedArpanOfferingId = typeof additionalFixedArpanOfferings[number]['id'];

type DevoteeDetails = PujaGotraEditorParticipant;

type DialogBounds = {
  width: number;
  height: number;
};

type SummaryOffering = {
  id: string;
  name: string;
  quantity: number;
  unitPrice?: number | null;
  complimentaryQuantity?: number;
  amount: number;
  displayAmount?: string;
  artworkSrc?: string;
  artworkAlt?: string;
};

function PujaDraftSaveAction({
  disabled,
  saving,
  hasSavedDraft,
  onSave,
  onPrepareAuth,
}: {
  disabled: boolean;
  saving: boolean;
  hasSavedDraft: boolean;
  onSave: () => void;
  onPrepareAuth: () => Promise<void>;
}) {
  const { isLoaded, isSignedIn } = useAuth();
  const { openSignIn } = useClerk();
  const [preparing, setPreparing] = useState(false);
  const [authError, setAuthError] = useState('');
  const [emailSignUpOpen, setEmailSignUpOpen] = useState(false);
  const startAuthentication = async (kind: 'sign-in' | 'sign-up') => {
    setPreparing(true);
    setAuthError('');
    try {
      await onPrepareAuth();
      const returnUrl = window.location.pathname + window.location.search;
      if (kind === 'sign-in') {
        openSignIn({ forceRedirectUrl: returnUrl, signUpForceRedirectUrl: returnUrl });
      } else {
        setEmailSignUpOpen(true);
      }
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Could not prepare secure sign-in. Your details remain on this page.');
    } finally {
      setPreparing(false);
    }
  };
  if (!isLoaded) return <button type="button" className="btn" disabled>Checking account…</button>;
  if (!isSignedIn) {
    return (
      <>
        <div className="puja-draft-save-auth">
          <div className="puja-draft-save-auth__actions">
            <button type="button" className="btn btn-outline" disabled={preparing} onClick={() => void startAuthentication('sign-in')}>Sign in to save</button>
            <button type="button" className="btn" disabled={preparing} onClick={() => void startAuthentication('sign-up')}>Create account</button>
          </div>
          <p>Your selections stay on this page while you sign in. A temporary encrypted copy protects them through sign-in redirects or reloads for up to one hour and is removed after saving. A verified email is required; phone-only activation is not supported in this initial phase.</p>
          {authError && <p role="alert">{authError}</p>}
        </div>
        <PujaEmailSignUpDialog
          open={emailSignUpOpen}
          onOpenChange={setEmailSignUpOpen}
        />
      </>
    );
  }
  return (
    <button type="button" className="btn" disabled={disabled || saving} onClick={onSave} data-testid="puja-save-draft">
      {saving ? 'Saving…' : hasSavedDraft ? 'Update Saved Draft' : 'Save Draft'}
    </button>
  );
}

function SummaryOfferingList({
  items,
  formatRupees,
}: {
  items: SummaryOffering[];
  formatRupees: (amount: number) => string;
}) {
  return (
    <ul>
      {items.map(item => (
        <li key={item.id} className="regular-puja-summary__offering">
          {item.artworkSrc ? (
            <img
              className="regular-puja-summary__artwork"
              src={item.artworkSrc}
              alt={item.artworkAlt ?? `${item.name} artwork`}
            />
          ) : (
            <div
              className="regular-puja-summary__artwork regular-puja-summary__artwork--pending"
              role="img"
              aria-label={`${item.name} artwork has not been supplied`}
            >
              <span>Artwork<br />not supplied</span>
            </div>
          )}
          <span className="regular-puja-summary__offering-name">
            {item.id !== 'first-pranami' && item.quantity > 1 ? `${item.quantity} × ` : ''}{item.name}
            {item.complimentaryQuantity
              ? <small className="regular-puja-summary__offering-detail">
                {item.complimentaryQuantity} complimentary · {item.quantity - item.complimentaryQuantity} paid
                {item.quantity > item.complimentaryQuantity && item.unitPrice !== null
                  ? ` · Rs. ${formatRupees(item.unitPrice ?? 0)} each`
                  : ''}
              </small>
              : null}
          </span>
          <strong>
            {item.complimentaryQuantity && item.amount === 0
              ? 'Included'
              : `Rs. ${item.displayAmount ?? formatRupees(item.amount)}/-`}
          </strong>
        </li>
      ))}
    </ul>
  );
}

function ReviewEditAction({
  label,
  onClick,
  testId,
}: {
  label: string;
  onClick: () => void;
  testId: string;
}) {
  return (
    <button
      type="button"
      className="booking-review__edit-action"
      onClick={onClick}
      data-testid={testId}
    >
      {label}
    </button>
  );
}

const devoteeCapacityByOption: Record<PujaDetailsOptionId, number> = {
  single: 1,
  'two-persons': 2,
  family: 4,
  'large-family': 6,
};

const devoteeMinimumByOption: Record<PujaDetailsOptionId, number> = {
  single: 1,
  'two-persons': 2,
  family: 3,
  'large-family': 5,
};

const emptyDevoteeDetails = (): DevoteeDetails => ({
  name: '',
  relationship: '',
  gotraOverride: '',
  gotraOverrideOther: '',
});

function formatParticipantCount(count: number) {
  return `${count} ${count === 1 ? 'Person' : 'Persons'}`;
}

function formatCalendarDate(value: string) {
  const date = parseCalendarDate(value);
  return date
    ? new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(date)
    : 'Choose a date';
}

function formatExpiryDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'the scheduled date'
    : new Intl.DateTimeFormat('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'Asia/Kolkata',
    }).format(date);
}

function PujaRateComparison({
  onBack,
  basicArpanExtraUnitPrice,
}: {
  onBack: () => void;
  basicArpanExtraUnitPrice: number | null;
}) {
  const formatRupees = (amount: number) => new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(amount);
  const sections = [
    {
      title: 'Participation packages',
      rows: regularPujaOptions.map(option => {
        const regularPrice = Number.parseInt(option.price.replace(/\D/g, ''), 10);
        return {
          name: `${option.label} · ${option.peopleCount}`,
          regular: `₹${formatRupees(regularPrice)}/-`,
          special: `₹${formatRupees(getProvisionalSpecialDayPrice(regularPrice))}/-`,
        };
      }),
    },
    {
      title: 'Arpan offerings',
      rows: [
        {
          name: 'DEBI SAKTI Basic Arpan Basket · complimentary with Family/Big Family; paid otherwise',
          regular: basicArpanExtraUnitPrice === null
            ? 'Price unavailable'
            : `₹${formatRupees(basicArpanExtraUnitPrice)}/- each`,
          special: basicArpanExtraUnitPrice === null
            ? 'Price unavailable'
            : `₹${formatRupees(getProvisionalSpecialDayPrice(basicArpanExtraUnitPrice))}/- each · provisional`,
        },
        ...arpanRateComparisonItems.map(item => ({
        name: item.name,
        regular: item.name.includes('minimum')
          ? `Min. ₹${formatRupees(item.regularPrice)}/-`
          : `₹${formatRupees(item.regularPrice)}/-`,
        special: item.name.includes('minimum')
          ? `Min. ₹${formatRupees(item.specialPrice)}/-`
          : `₹${formatRupees(item.specialPrice)}/-`,
        })),
      ],
    },
    {
      title: 'Dan/Seva offerings',
      rows: [
        ...fixedDanSevaOfferings.map(item => ({
          name: item.name,
          regular: `₹${formatRupees(item.price)}/-`,
          special: `₹${formatRupees(getProvisionalSpecialDayPrice(item.price))}/-`,
        })),
        { name: 'Dan/Viksha', regular: 'Entered amount', special: 'Entered amount' },
      ],
    },
  ];

  return (
    <section className="puja-rate-comparison" data-testid="puja-rate-comparison">
      <button className="puja-rate-comparison__back" type="button" onClick={onBack}>
        ‹ Back to calendar
      </button>
      <h3>Compare Puja Rates</h3>
      <p className="puja-rate-comparison__notice">
        Fixed-price packages, Arpan offerings, and Dan/Seva services use the provisional 150% rule, rounded up.
        Pranami minimums follow the same rule; entered Dan/Viksha amounts remain unchanged. Special Day figures are not final approved prices.
        This comparison does not change your date, category, or selections.
      </p>
      {sections.map(section => (
        <section className="puja-rate-comparison__section" key={section.title} aria-label={section.title}>
          <h4>{section.title}</h4>
          <div className="puja-rate-comparison__table-scroll">
            <table className="puja-rate-comparison__table">
              <thead>
                <tr>
                  <th scope="col">Item</th>
                  <th scope="col">Regular Puja</th>
                  <th scope="col">Special Day Puja<br /><span>provisional</span></th>
                </tr>
              </thead>
              <tbody>
                {section.rows.map(row => (
                  <tr key={row.name}>
                    <th scope="row">{row.name}</th>
                    <td>{row.regular}</td>
                    <td>{row.special}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </section>
  );
}

function PujaDateCalendar({
  value,
  minimumDate,
  maximumDate,
  onSelect,
  basicArpanExtraUnitPrice,
}: {
  value: string;
  minimumDate: string;
  maximumDate: string;
  onSelect: (date: string) => void;
  basicArpanExtraUnitPrice: number | null;
}) {
  const [open, setOpen] = useState(false);
  const [showComparison, setShowComparison] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1, 12);
  });
  const maximum = parseCalendarDate(maximumDate) ?? new Date();
  const monthStart = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), 1, 12);
  const maximumMonthStart = new Date(maximum.getFullYear(), maximum.getMonth(), 1, 12);
  const canGoForward = monthStart < maximumMonthStart;
  const leadingDays = (monthStart.getDay() + 6) % 7;
  const calendarStart = new Date(monthStart);
  calendarStart.setDate(calendarStart.getDate() - leadingDays);
  const days = Array.from({ length: 42 }, (_, index) => {
    const date = new Date(calendarStart);
    date.setDate(calendarStart.getDate() + index);
    return date;
  });
  const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  return (
    <Dialog
      open={open}
      onOpenChange={nextOpen => {
        setOpen(nextOpen);
        if (!nextOpen) setShowComparison(false);
      }}
    >
      <DialogTrigger asChild>
        <button
          className="regular-puja-date-field__control"
          type="button"
          aria-label={value ? `Selected puja date: ${formatCalendarDate(value)}. Open date picker.` : 'Select Puja Date. Open date picker.'}
          aria-haspopup="dialog"
          aria-expanded={open}
          data-testid="puja-date-trigger"
        >
          <span className={value ? '' : 'is-placeholder'}>
            {value ? formatCalendarDate(value) : 'Choose a date'}
          </span>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2z" />
          </svg>
        </button>
      </DialogTrigger>
      <DialogContent className="puja-date-dialog">
        <DialogTitle className="puja-date-dialog__title">
          {showComparison ? 'Compare Puja Rates' : 'Select Puja Date'}
        </DialogTitle>
        <DialogDescription className="puja-date-dialog__description">
          {showComparison
            ? 'Compare the current Regular and provisional Special Day rates.'
            : 'Tuesday and Saturday dates are marked as Special Day Puja.'}
        </DialogDescription>
        {showComparison ? (
          <PujaRateComparison
            onBack={() => setShowComparison(false)}
            basicArpanExtraUnitPrice={basicArpanExtraUnitPrice}
          />
        ) : (
          <div className="puja-date-calendar" data-testid="puja-date-calendar">
            <div className="puja-date-calendar__selected">
              <span>Selected puja date</span>
              <strong data-testid="puja-selected-date">{formatCalendarDate(value)}</strong>
            </div>
            <div className="puja-date-calendar__navigation">
              <button
                type="button"
                aria-label="Show previous month"
                onClick={() => setVisibleMonth(current => new Date(current.getFullYear(), current.getMonth() - 1, 1, 12))}
              >
                ‹
              </button>
              <strong aria-live="polite">
                {new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' }).format(monthStart)}
              </strong>
              <button
                type="button"
                aria-label="Show next month"
                disabled={!canGoForward}
                onClick={() => setVisibleMonth(current => new Date(current.getFullYear(), current.getMonth() + 1, 1, 12))}
              >
                ›
              </button>
            </div>
            <div className="puja-date-calendar__grid" role="group" aria-label="Choose a puja date">
              {weekdays.map(day => (
                <span key={day} className="puja-date-calendar__weekday">{day}</span>
              ))}
              {days.map(date => {
                const key = [
                  date.getFullYear(),
                  String(date.getMonth() + 1).padStart(2, '0'),
                  String(date.getDate()).padStart(2, '0'),
                ].join('-');
                const isCurrentMonth = date.getMonth() === monthStart.getMonth();
                const isSpecial = isSpecialPujaDate(key);
                const beforeToday = key < minimumDate;
                const beyondWindow = key > maximumDate;
                const disabled = beforeToday || beyondWindow;
                const spokenDate = new Intl.DateTimeFormat('en-GB', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                }).format(date);

                return (
                  <button
                    key={key}
                    type="button"
                    className={[
                      'puja-date-calendar__day',
                      isCurrentMonth ? '' : 'is-outside-month',
                      isSpecial ? 'is-special-day' : '',
                      value === key ? 'is-selected' : '',
                    ].filter(Boolean).join(' ')}
                    disabled={disabled}
                    aria-label={`${spokenDate}${isSpecial ? ', Special Day Puja' : ''}${beforeToday ? ', before today' : beyondWindow ? ', beyond the three-month booking window' : ''}`}
                    aria-pressed={value === key}
                    aria-current={value === key ? 'date' : undefined}
                    data-special-day={isSpecial ? 'true' : undefined}
                    data-testid={`puja-calendar-day-${key}`}
                    onClick={() => {
                      onSelect(key);
                      setOpen(false);
                      setShowComparison(false);
                    }}
                  >
                    <span>{date.getDate()}</span>
                    {isSpecial && <small>Special</small>}
                  </button>
                );
              })}
            </div>
            <p className="puja-date-calendar__legend">
              <span className="puja-date-calendar__legend-marker" aria-hidden="true" />
              Tuesday and Saturday · Special Day Puja
            </p>
            <p className="puja-date-calendar__limit">
              Select today or a future date through {formatCalendarDate(maximumDate)}. No additional minimum booking lead time applies.
            </p>
            <button
              className="puja-date-calendar__compare"
              type="button"
              data-testid="puja-date-compare"
              onClick={() => setShowComparison(true)}
            >
              Compare
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

const pujaOptionDetails: Record<PujaDetailsOptionId, {
  heading: string;
  intro: string;
  benefits: readonly string[];
}> = {
  single: {
    heading: 'Single / 1 Devotee',
    intro: 'In this group puja, the priest will recite mantras and offer samagri in your name and gotra.',
    benefits: [
      'The Puja will be performed by the Pujariji with proper procedure in your name and gotra.',
      'The Puja picture and/or video will be sent to your registered mobile number.',
      'The Puja will be conducted during an auspicious Muhurat for the best spiritual benefits.',
    ],
  },
  'two-persons': {
    heading: 'People With Spouse / 2 Devotees',
    intro: "In this group puja, the priest will recite mantras and offer samagri in your and your spouse's name and gotra.",
    benefits: [
      'The Puja will be performed by the Pujariji with proper procedure in your names and gotra.',
      'The Puja picture and/or video will be sent to your registered mobile number.',
      'The Puja will be conducted during an auspicious Muhurat for the best spiritual benefits.',
    ],
  },
  family: {
    heading: 'Family / 4 Devotees',
    intro: 'In this group puja, the priest will recite mantras and offer samagri in the name and gotras of up to 4 family members.',
    benefits: [
      'The Puja will be performed by the Pujariji with proper procedure in all your names and gotra.',
      'The Puja picture and/or video will be sent to your registered mobile number.',
      'The Puja will be conducted during an auspicious Muhurat for the best spiritual benefits.',
    ],
  },
  'large-family': {
    heading: 'Big Family / up to 6 Devotees',
    intro: 'In this group puja, the priest will recite mantras and offer samagri in the name and gotras of up to 6 family members.',
    benefits: [
      'The Puja will be performed by the Pujariji with proper procedure in all your names and gotra.',
      'The Puja picture and/or video will be sent to your registered mobile number.',
      'The Puja will be conducted during an auspicious Muhurat for the best spiritual benefits.',
    ],
  },
};

const groupIllustrations: Record<PujaIllustrationType, readonly IllustratedPerson[]> = {
  single: [
    { x: 110, scale: 1, clothing: '#8b1748', accent: '#d8aa5e', skin: '#a76648' },
  ],
  couple: [
    { x: 78, scale: 0.86, clothing: '#8b1748', accent: '#d8aa5e', skin: '#a76648' },
    { x: 143, scale: 0.86, clothing: '#39756c', accent: '#e0b46a', skin: '#bb7957' },
  ],
  family: [
    { x: 46, scale: 0.62, clothing: '#39756c', accent: '#d8aa5e', skin: '#bb7957' },
    { x: 88, scale: 0.84, clothing: '#8b1748', accent: '#e2b76a', skin: '#a76648' },
    { x: 132, scale: 0.84, clothing: '#694c86', accent: '#d6a854', skin: '#bb7957' },
    { x: 174, scale: 0.62, clothing: '#b65b43', accent: '#e2b76a', skin: '#a76648' },
  ],
  'large-family': [
    { x: 27, scale: 0.48, clothing: '#39756c', accent: '#d8aa5e', skin: '#bb7957' },
    { x: 60, scale: 0.62, clothing: '#b65b43', accent: '#e2b76a', skin: '#a76648' },
    { x: 91, scale: 0.75, clothing: '#8b1748', accent: '#d8aa5e', skin: '#bb7957' },
    { x: 129, scale: 0.75, clothing: '#694c86', accent: '#e2b76a', skin: '#a76648' },
    { x: 160, scale: 0.62, clothing: '#39756c', accent: '#d8aa5e', skin: '#bb7957' },
    { x: 193, scale: 0.48, clothing: '#8b1748', accent: '#e2b76a', skin: '#a76648' },
  ],
};

function PujaGroupIllustration({ group }: { group: PujaIllustrationType }) {
  return (
    <svg viewBox="0 0 220 140" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
      <rect width="220" height="140" fill="#f7ece8" />
      <path d="M24 140V75C24 38 62 16 110 16s86 22 86 59v65" fill="#f1dadd" stroke="#c79977" strokeWidth="2" />
      <circle cx="110" cy="59" r="30" fill="#fff2d7" />
      <path d="M110 35l4 12 12-3-6 11 10 8-13 1-4 13-4-13-13-1 10-8-6-11 12 3z" fill="#d0a253" opacity=".78" />
      {groupIllustrations[group].map((person, index) => (
        <g
          key={`${group}-${index}`}
          transform={`translate(${person.x} ${124 * (1 - person.scale)}) scale(${person.scale})`}
        >
          <path d="M-18 124c1-31 5-60 18-66 13 6 17 35 18 66z" fill={person.clothing} />
          <path d="M-10 61c5 17 13 35 22 57l-9 5-17-39-5-18z" fill={person.accent} />
          <path d="M-16 69l-13 26 5 3 19-19M16 69l13 26-5 3-19-19" fill="none" stroke={person.skin} strokeWidth="6" strokeLinecap="round" />
          <circle cx="0" cy="42" r="11" fill={person.skin} />
          <path d="M-11 40c0-15 6-22 12-22 8 0 12 8 11 22-4-5-8-7-12-7s-8 2-11 7z" fill="#39252a" />
          <path d="M-5 48h10v5H-5z" fill="#d9a55a" opacity=".8" />
        </g>
      ))}
      <path d="M28 128h164" stroke="#c79977" strokeWidth="2" strokeLinecap="round" />
      <circle cx="30" cy="30" r="2" fill="#b78949" />
      <circle cx="190" cy="30" r="2" fill="#b78949" />
    </svg>
  );
}

export function DeityPujaBookingPage({
  deityName,
  deitySlug,
  profileImage,
  informationHref,
  relatedHref,
  relatedLabel,
  bookingMode = 'date-selectable',
  showSharedInformationTiles = false,
  useTileStyle = false,
}: DeityPujaBookingPageProps) {
  const platformScheduled = bookingMode === 'platform-scheduled';
  const pageTestId = `deity-booking-page-${deitySlug}`;
  const prefix = `deity-booking-${deitySlug}`;
  const clerkUiReady = useContext(ClerkUiReadyContext);
  const isSignedIn = useContext(ClerkSignedInContext);
  const currentUserId = useContext(PlatformUserIdContext);
  const createCheckout = useCreatePujaCheckout();
  const scheduleSlug = deitySlug as 'das-mahavidya' | 'vishnu-sahasranam' | 'neel-saraswati' | 'bagalamukhi';
  const scheduleQuery = useGetPujaSchedule(scheduleSlug, {
    query: {
      queryKey: getGetPujaScheduleQueryKey(scheduleSlug),
      enabled: platformScheduled,
      staleTime: 5 * 60 * 1000,
    },
  });
  const publishedSchedule: PujaScheduleConfig | undefined = platformScheduled
    ? scheduleQuery.data
    : undefined;
  const checkoutIdempotencyKey = useRef<string | null>(null);
  const checkoutUiEnabled = import.meta.env.DEV && import.meta.env.VITE_PUJA_CHECKOUT_ENABLED === 'true';
  const checkoutEnabledForPage = checkoutUiEnabled && !platformScheduled;
  const [checkoutStartError, setCheckoutStartError] = useState('');
  const search = useSearch();
  const requestedDraftId = new URLSearchParams(search).get('draftId');
  const [pujaCategory, setPujaCategory] = useState<'Regular' | 'Special' | 'Scheduled'>(
    platformScheduled ? 'Scheduled' : 'Regular',
  );
  const [selectedPujaOptionId, setSelectedPujaOptionId] = useState<string | null>(null);
  const [selectedPujaDate, setSelectedPujaDate] = useState('');
  const [devoteeDetails, setDevoteeDetails] = useState<DevoteeDetails[]>([]);
  const [selectedParticipantCount, setSelectedParticipantCount] = useState(0);
  const [participantCountsByOption, setParticipantCountsByOption] = useState<Partial<Record<PujaDetailsOptionId, number>>>({});
  const [commonGotra, setCommonGotra] = useState<PujaGotraOption | ''>('');
  const [commonGotraOther, setCommonGotraOther] = useState('');
  const [sankalpText, setSankalpText] = useState('');
  const [completedPujaOptionId, setCompletedPujaOptionId] = useState<PujaDetailsOptionId | null>(null);
  const [detailsDialogOptionId, setDetailsDialogOptionId] = useState<PujaDetailsOptionId | null>(null);
  const [dialogStep, setDialogStep] = useState<'details' | 'arpan' | 'seva'>('details');
  const [basicArpanQuantity, setBasicArpanQuantity] = useState(0);
  const [pranamiAmount, setPranamiAmount] = useState('');
  const [additionalArpanQuantities, setAdditionalArpanQuantities] = useState<Partial<Record<AdditionalFixedArpanOfferingId, number>>>({});
  const [basicArpanExtraUnitPrice, setBasicArpanExtraUnitPrice] = useState<number | null>(null);
  const [arpanMaxItemQuantity, setArpanMaxItemQuantity] = useState(MAX_PUJA_ARPAN_ITEM_QUANTITY);
  const [arpanPricingLoadError, setArpanPricingLoadError] = useState('');
  const [arpanFulfilment, setArpanFulfilment] = useState<'delivered' | 'temple' | 'distressed' | null>(null);
  const [jeevaSevaSelected, setJeevaSevaSelected] = useState(false);
  const [prasadSevaSelected, setPrasadSevaSelected] = useState(false);
  const [danVikshaAmount, setDanVikshaAmount] = useState('');
  const [requestDeclarationAccepted, setRequestDeclarationAccepted] = useState(false);
  const [privacyNoticeAccepted, setPrivacyNoticeAccepted] = useState(false);
  const [savedDraftId, setSavedDraftId] = useState<string | null>(null);
  const [draftIdempotency, setDraftIdempotency] = useState<{ signature: string; key: string } | null>(null);
  const [draftSaving, setDraftSaving] = useState(false);
  const [draftSaveError, setDraftSaveError] = useState('');
  const [draftSaveNotice, setDraftSaveNotice] = useState('');
  const [draftLoadError, setDraftLoadError] = useState('');
  const [draftLoadAttempt, setDraftLoadAttempt] = useState(0);
  const [loadedDraftIdentity, setLoadedDraftIdentity] = useState<string | null>(null);
  const [serverQuote, setServerQuote] = useState<PujaDraftQuote | null>(null);
  const [reviewQuoteLoading, setReviewQuoteLoading] = useState(false);
  const [reviewQuoteError, setReviewQuoteError] = useState('');
  const draftOwnerUserId = useRef<string | null>(null);
  const loadedDraftKey = useRef<string | null>(null);
  const draftLoadState = getPujaDraftLoadState(
    currentUserId,
    isSignedIn,
    requestedDraftId,
    loadedDraftIdentity,
    draftLoadError,
  );
  const requestedDraftIsLoaded = draftLoadState === 'loaded' || draftLoadState === 'not-requested';
  const [arpanDialogBounds, setArpanDialogBounds] = useState<DialogBounds | null>(null);
  const [reviewStage, setReviewStage] = useState(false);
  const restoreEditorSnapshot = (value: PujaEditorSnapshot) => {
    setPujaCategory(platformScheduled ? 'Scheduled' : value.pujaCategory);
    setSelectedPujaOptionId(value.selectedPujaOptionId);
    setSelectedPujaDate(value.selectedPujaDate);
    setDevoteeDetails(value.devoteeDetails);
    setSelectedParticipantCount(value.selectedParticipantCount);
    setParticipantCountsByOption(value.participantCountsByOption);
    setCommonGotra(value.commonGotra);
    setCommonGotraOther(value.commonGotraOther);
    setSankalpText(value.sankalpText);
    setCompletedPujaOptionId(value.completedPujaOptionId);
    setDetailsDialogOptionId(value.detailsDialogOptionId);
    setDialogStep(value.dialogStep);
    setBasicArpanQuantity(value.basicArpanQuantity);
    setPranamiAmount(value.pranamiAmount);
    setAdditionalArpanQuantities(value.additionalArpanQuantities);
    setArpanFulfilment(value.arpanFulfilment);
    setJeevaSevaSelected(value.jeevaSevaSelected);
    setPrasadSevaSelected(value.prasadSevaSelected);
    setDanVikshaAmount(value.danVikshaAmount);
    setRequestDeclarationAccepted(value.requestDeclarationAccepted);
    setPrivacyNoticeAccepted(value.privacyNoticeAccepted);
    setReviewStage(value.reviewStage);
    setServerQuote(null);
    setSavedDraftId(value.savedDraftId);
  };
  const authHandoff = usePujaAuthHandoff({
    deitySlug, pujaCategory, selectedPujaOptionId, selectedPujaDate, devoteeDetails,
    selectedParticipantCount, participantCountsByOption, commonGotra, commonGotraOther,
    sankalpText, completedPujaOptionId, detailsDialogOptionId, dialogStep,
    basicArpanPricingVersion: BASIC_ARPAN_PRICING_VERSION,
    basicArpanQuantity, pranamiAmount, additionalArpanQuantities, arpanFulfilment,
    jeevaSevaSelected, prasadSevaSelected, danVikshaAmount,
    requestDeclarationAccepted, privacyNoticeAccepted, reviewStage, savedDraftId,
  }, restoreEditorSnapshot, currentUserId, clerkUiReady, Boolean(requestedDraftId));
  const effectiveGotraFor = (participant: DevoteeDetails) => resolvePujaGotra(
    commonGotra,
    commonGotraOther,
    participant.gotraOverride,
    participant.gotraOverrideOther,
  );
  const relationshipFor = (participant: DevoteeDetails) => selectedPujaOptionId
    ? relationshipForPujaPackage(
      selectedPujaOptionId as PujaDraftData['packageId'],
      participant.relationship,
    )
    : participant.relationship;
  useEffect(() => {
    if (!clerkUiReady || typeof window === 'undefined') return;
    if (draftOwnerUserId.current && draftOwnerUserId.current !== currentUserId) {
      draftOwnerUserId.current = null;
      loadedDraftKey.current = null;
      setLoadedDraftIdentity(null);
      setPujaCategory(platformScheduled ? 'Scheduled' : 'Regular');
      setSavedDraftId(null);
      setSelectedPujaOptionId(null);
      setSelectedPujaDate('');
      setDevoteeDetails([]);
      setSelectedParticipantCount(0);
      setParticipantCountsByOption({});
       setCommonGotra('');
       setCommonGotraOther('');
      setSankalpText('');
      setBasicArpanQuantity(0);
      setPranamiAmount('');
      setAdditionalArpanQuantities({});
      setArpanFulfilment(null);
      setJeevaSevaSelected(false);
      setPrasadSevaSelected(false);
      setDanVikshaAmount('');
      setPrivacyNoticeAccepted(false);
      setRequestDeclarationAccepted(false);
      setCompletedPujaOptionId(null);
      setReviewStage(false);
      setDetailsDialogOptionId(null);
      setDialogStep('details');
      setDraftSaveError('');
      setDraftSaveNotice('');
      setDraftLoadError('');
    }
    if (!isSignedIn || !currentUserId) return;
    if (!draftOwnerUserId.current) draftOwnerUserId.current = currentUserId;
    const draftId = requestedDraftId;
    if (!shouldLoadOwnedPujaDraft(currentUserId, draftId, loadedDraftKey.current)) return;
    setDraftLoadError('');
    let cancelled = false;
    void fetch(`/api/puja-drafts/${encodeURIComponent(draftId!)}`, {
      credentials: 'same-origin',
      cache: 'no-store',
    }).then(async response => {
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.message || 'Saved draft could not be loaded.');
      return (body as PujaDraftResponse).draft;
    }).then(draft => {
      if (cancelled) return;
      const data = draft.data;
      if (data.deitySlug !== deitySlug) {
        throw new Error('This saved draft belongs to a different deity. Open it from its matching Account entry.');
      }
      const migratedFromDateSelectableDasDraft = platformScheduled && data.category !== 'Scheduled';
      const participantCapacity = devoteeCapacityByOption[data.packageId];
      draftOwnerUserId.current = currentUserId;
      loadedDraftKey.current = `${currentUserId}:${draftId}`;
      setLoadedDraftIdentity(`${currentUserId}:${draftId}`);
      setSavedDraftId(draft.id);
      setPujaCategory(platformScheduled ? 'Scheduled' : data.category);
      setSelectedPujaOptionId(data.packageId);
      setSelectedPujaDate(platformScheduled ? publishedSchedule?.date ?? '' : data.pujaDate);
       const restoredGotraState = restorePujaGotraState(
         data.participants,
         data.commonGotra,
         data.commonGotraOther ?? '',
       );
       setCommonGotra(restoredGotraState.commonGotra);
       setCommonGotraOther(restoredGotraState.commonGotraOther);
      setDevoteeDetails(Array.from(
        { length: participantCapacity },
          (_, index) => {
            const participant = restoredGotraState.participants[index] ?? emptyDevoteeDetails();
            return {
              ...participant,
              relationship: relationshipForPujaPackage(data.packageId, participant.relationship),
            };
          },
      ));
      setSelectedParticipantCount(data.participants.length);
      setParticipantCountsByOption({ [data.packageId]: data.participants.length });
      setSankalpText(data.sankalp);
      setArpanFulfilment(data.fulfilment);
      setBasicArpanQuantity(data.basicArpanQuantity);
      setPranamiAmount(data.pranamiAmount);
      setAdditionalArpanQuantities(data.additionalArpanQuantities);
      setJeevaSevaSelected(data.jeevaSevaSelected);
      setPrasadSevaSelected(data.prasadSevaSelected);
      setDanVikshaAmount(data.danVikshaAmount);
      const restoredAcceptance = restorePujaDraftAcceptanceFields(data);
      setPrivacyNoticeAccepted(restoredAcceptance.privacyNoticeAccepted);
      setRequestDeclarationAccepted(restoredAcceptance.requestDeclarationAccepted);
      setCompletedPujaOptionId(data.packageId);
      setReviewStage(true);
      setServerQuote(migratedFromDateSelectableDasDraft ? null : draft.quote);
      setReviewQuoteError(migratedFromDateSelectableDasDraft
        ? 'This saved draft has been moved to the centrally scheduled Das Mahavidya flow. Its earlier date/category and quote are not carried forward.'
        : '');
      setDraftSaveNotice(migratedFromDateSelectableDasDraft
        ? 'Your participant and offering selections were restored. The earlier date and quote were not carried forward.'
        : `Draft loaded. Its saved total was Rs. ${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(draft.quote.grandTotal)}/-.`);
    }).catch(error => {
      if (!cancelled) setDraftLoadError(error instanceof Error ? error.message : 'Saved draft could not be loaded.');
    });
    return () => { cancelled = true; };
  }, [clerkUiReady, isSignedIn, currentUserId, deitySlug, requestedDraftId, draftLoadAttempt, platformScheduled, publishedSchedule?.date]);
  useEffect(() => {
    if (!platformScheduled || !scheduleQuery.isFetched) return;
    setSelectedPujaDate(publishedSchedule?.date ?? '');
    setPujaCategory('Scheduled');
  }, [platformScheduled, scheduleQuery.isFetched, publishedSchedule?.date]);
  useEffect(() => {
    let active = true;
    void fetch(`/api/puja-drafts/${encodeURIComponent(deitySlug)}/arpan-pricing`, { cache: 'no-store' })
      .then(async response => {
        const body = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(body.message || 'Current Arpan pricing is unavailable.');
        const pricing = body as PujaArpanPricingResponse;
        if ((pricing.basicArpanExtraUnitPrice !== null
            && (!Number.isSafeInteger(pricing.basicArpanExtraUnitPrice)
              || pricing.basicArpanExtraUnitPrice < 0))
          || !Number.isSafeInteger(pricing.maxItemQuantity)
          || pricing.maxItemQuantity < 1
          || pricing.currency !== 'INR') {
          throw new Error('The current Arpan pricing response is invalid.');
        }
        return pricing;
      })
      .then(pricing => {
        if (!active) return;
        setBasicArpanExtraUnitPrice(pricing.basicArpanExtraUnitPrice);
        setArpanMaxItemQuantity(pricing.maxItemQuantity);
        setArpanPricingLoadError('');
      })
      .catch(error => {
        if (active) setArpanPricingLoadError(
          error instanceof Error ? error.message : 'Current Arpan pricing is unavailable.',
        );
      });
    return () => { active = false; };
  }, []);
  const currentDate = new Date();
  const minimumPujaDate = getMinimumPujaDate(currentDate);
  const maximumPujaDate = getMaximumPujaDate(currentDate);
  const handlePujaDateSelect = (value: string) => {
    setSelectedPujaDate(value);
    if (!isSpecialPujaDate(value)) {
      setPujaCategory('Regular');
      setReviewStage(false);
    }
  };
  const selectedPujaOption = regularPujaOptions.find(option => option.id === selectedPujaOptionId);
  const pujaCategoryLabel = platformScheduled
    ? 'Centrally Scheduled Puja'
    : pujaCategory === 'Special' ? 'Special Day Puja' : 'Regular Puja';
  const formatRupees = (amount: number) => new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(amount);
  const formatInr = (amount: number) => new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
  const quoteItemQuantityDescription = (item: SummaryOffering) => {
    if (item.id === 'first-pranami' || item.id === 'dan-viksha') {
      return 'Amount-based contribution · product quantity does not apply';
    }
    const complimentaryQuantity = item.complimentaryQuantity ?? 0;
    const paidQuantity = item.quantity - complimentaryQuantity;
    if (complimentaryQuantity > 0) {
      return paidQuantity > 0
        ? `${complimentaryQuantity} complimentary · ${paidQuantity} paid × ${item.unitPrice == null ? 'unit rate unavailable' : `${formatInr(item.unitPrice)} each`}`
        : `${complimentaryQuantity} complimentary · no paid quantity`;
    }
    return item.unitPrice == null
      ? `${item.quantity} ${item.quantity === 1 ? 'unit' : 'units'} · unit rate unavailable`
      : `${item.quantity} × ${formatInr(item.unitPrice)} each`;
  };
  const selectedDateIsSpecial = !platformScheduled && isSpecialPujaDate(selectedPujaDate);
  const selectedDateIsWithinWindow = !platformScheduled
    && isWithinPujaBookingWindow(selectedPujaDate, minimumPujaDate, maximumPujaDate);
  const specialDatePricingPreviewActive = !platformScheduled
    && selectedDateIsSpecial
    && selectedDateIsWithinWindow;
  const specialDayGateActive = !platformScheduled
    && specialDatePricingPreviewActive
    && pujaCategory === 'Regular';
  const isReviewStage = reviewStage;
  const specialPricingActive = !platformScheduled
    && pujaCategory === 'Special'
    && specialDatePricingPreviewActive;
  const specialDateRequired = !platformScheduled
    && pujaCategory === 'Special'
    && !specialDatePricingPreviewActive;
  const scheduledDate = publishedSchedule?.date ?? null;
  const scheduleDetailsPublished = Boolean(
    scheduleQuery.isFetched
    && !scheduleQuery.isError
    && scheduledDate
    && parseCalendarDate(scheduledDate)
    && publishedSchedule?.venue?.trim()
    && publishedSchedule?.timing?.trim(),
  );
  const packageRateForOption = (option: typeof regularPujaOptions[number]) =>
    !scheduleQuery.isFetched || scheduleQuery.isError
      ? null
      : publishedSchedule?.packageRates[option.id] ?? null;
  const selectedScheduledPackageRate = selectedPujaOption
    ? packageRateForOption(selectedPujaOption)
    : null;
  const selectedScheduledPackageRateReady = typeof selectedScheduledPackageRate === 'number'
    && Number.isSafeInteger(selectedScheduledPackageRate)
    && selectedScheduledPackageRate >= 0;
  const scheduledBookingReady = Boolean(
    !platformScheduled
    || (scheduleDetailsPublished && selectedScheduledPackageRateReady),
  );
  const regularPriceFor = (option: typeof regularPujaOptions[number]) =>
    Number.parseInt(option.price.replace(/\D/g, ''), 10);
  const cataloguePriceFor = (regularPrice: number) =>
    specialPricingActive ? getProvisionalSpecialDayPrice(regularPrice) : regularPrice;
  const basicArpanExtraPriceFor = basicArpanExtraUnitPrice === null
    ? null
    : cataloguePriceFor(basicArpanExtraUnitPrice);
  const basicArpanComplimentaryQuantity = complimentaryBasicBasketQuantityFor(selectedPujaOptionId);
  const maxPaidBasicArpanQuantity = Math.max(0, arpanMaxItemQuantity - basicArpanComplimentaryQuantity);
  const priceForOption = (option: typeof regularPujaOptions[number]) => {
    if (platformScheduled) return packageRateForOption(option) ?? 0;
    const regularPrice = regularPriceFor(option);
    if (pujaCategory === 'Regular') return regularPrice;
    return specialPricingActive ? getProvisionalSpecialDayPrice(regularPrice) : 0;
  };
  const displayPriceForOption = (option: typeof regularPujaOptions[number]) => {
    if (platformScheduled) {
      if (scheduleQuery.isError) return 'Rate unavailable';
      if (!scheduleQuery.isFetched) return 'Checking rate…';
      const rate = packageRateForOption(option);
      return typeof rate === 'number' ? `₹${formatRupees(rate)}/-` : 'Rate pending';
    }
    if (specialDateRequired) return 'Select Tue/Sat';
    const amount = priceForOption(option);
    return `₹${formatRupees(amount)}/-`;
  };
  const displayParticipationButtonPrice = (option: typeof regularPujaOptions[number]) => {
    if (platformScheduled) return displayPriceForOption(option);
    if (pujaCategory === 'Regular' && specialDatePricingPreviewActive) {
      return `₹${formatRupees(getProvisionalSpecialDayPrice(regularPriceFor(option)))}/-`;
    }
    return displayPriceForOption(option);
  };
  const participationButtonAriaLabel = (option: typeof regularPujaOptions[number]) => {
    if (pujaCategory === 'Regular' && specialDatePricingPreviewActive) {
      return `${option.label}, ${option.peopleCount}, indicative Special Day Puja price ${displayParticipationButtonPrice(option)}; active Regular Puja price ${displayPriceForOption(option)}`;
    }
    return `${option.label}, ${option.peopleCount}, ${displayPriceForOption(option)}`;
  };
  const selectedPujaPrice = selectedPujaOption ? priceForOption(selectedPujaOption) : 0;
  const scheduledPricePending = platformScheduled && !scheduledBookingReady;
  const pranamiMinimum = specialPricingActive ? getProvisionalSpecialDayPrice(501) : 501;
  const enteredPranamiAmount = pranamiAmount.trim() === '' ? null : Number(pranamiAmount);
  const pranamiAmountValid = enteredPranamiAmount === null
    || (
      Number.isFinite(enteredPranamiAmount)
      && Number.isInteger(enteredPranamiAmount)
      && enteredPranamiAmount >= pranamiMinimum
    );
  const enteredDanVikshaAmount = danVikshaAmount.trim() === '' ? null : Number(danVikshaAmount);
  const danVikshaAmountValid = enteredDanVikshaAmount === null
    || (
      Number.isFinite(enteredDanVikshaAmount)
      && enteredDanVikshaAmount >= 0
      && Math.abs(enteredDanVikshaAmount * 100 - Math.round(enteredDanVikshaAmount * 100)) < 1e-8
    );
  const selectedArpanItems: SummaryOffering[] = [
    ...(basicArpanQuantity + basicArpanComplimentaryQuantity > 0 ? [{
      id: 'basic-arpan',
      name: 'DEBI SAKTI Basic Arpan Basket',
      quantity: basicArpanQuantity + basicArpanComplimentaryQuantity,
      unitPrice: basicArpanExtraPriceFor,
      ...(basicArpanComplimentaryQuantity > 0
        ? { complimentaryQuantity: basicArpanComplimentaryQuantity }
        : {}),
      amount: basicArpanExtraPriceFor === null
        ? 0
        : basicArpanQuantity * basicArpanExtraPriceFor,
    }] : []),
    ...(enteredPranamiAmount !== null && pranamiAmountValid
      ? [{
        id: 'first-pranami',
        name: 'Pranami Arpan to Pujariji',
        quantity: 1,
        unitPrice: enteredPranamiAmount,
        amount: enteredPranamiAmount,
        displayAmount: pranamiAmount.trim(),
      }]
      : []),
    ...additionalFixedArpanOfferings
      .filter(offering => (additionalArpanQuantities[offering.id] ?? 0) > 0)
      .map(offering => {
        const quantity = additionalArpanQuantities[offering.id] ?? 0;
        const unitPrice = cataloguePriceFor(offering.price);
        return { id: offering.id, name: offering.name, quantity, unitPrice, amount: quantity * unitPrice };
      }),
  ];
  const arpanSubtotal = selectedArpanItems.reduce((sum, offering) => sum + offering.amount, 0);
  const arpanTotal = selectedPujaPrice
    + arpanSubtotal;
  const selectedDanSevaItems: SummaryOffering[] = [
    ...(jeevaSevaSelected
      ? [{
        id: fixedDanSevaOfferings[0].id,
        name: fixedDanSevaOfferings[0].name,
        quantity: 1,
        unitPrice: cataloguePriceFor(fixedDanSevaOfferings[0].price),
        amount: cataloguePriceFor(fixedDanSevaOfferings[0].price),
      }]
      : []),
    ...(prasadSevaSelected
      ? [{
        id: fixedDanSevaOfferings[1].id,
        name: fixedDanSevaOfferings[1].name,
        quantity: 1,
        unitPrice: cataloguePriceFor(fixedDanSevaOfferings[1].price),
        amount: cataloguePriceFor(fixedDanSevaOfferings[1].price),
      }]
      : []),
    ...(enteredDanVikshaAmount !== null && enteredDanVikshaAmount > 0 && danVikshaAmountValid
      ? [{
        id: 'dan-viksha',
        name: 'Dan/ Viksha',
        quantity: 1,
        unitPrice: enteredDanVikshaAmount,
        amount: enteredDanVikshaAmount,
        displayAmount: danVikshaAmount.trim(),
      }]
      : []),
  ];
  const danSevaSubtotal = selectedDanSevaItems.reduce((sum, offering) => sum + offering.amount, 0);
  const finalTotal = arpanTotal + danSevaSubtotal;
  const formattedArpanTotal = formatRupees(arpanTotal);
  const formattedFinalTotal = formatRupees(finalTotal);
  const selectedPujaCapacity = selectedPujaOption
    ? devoteeCapacityByOption[selectedPujaOption.id as PujaDetailsOptionId]
    : 0;
  const selectedParticipantMinimum = selectedPujaOption
    ? devoteeMinimumByOption[selectedPujaOption.id as PujaDetailsOptionId]
    : 0;
  const participantSummaryRows = devoteeDetails.slice(0, selectedParticipantCount);
  const participantCountIsAllowed = Boolean(selectedPujaOption)
    && selectedParticipantCount >= selectedParticipantMinimum
    && selectedParticipantCount <= selectedPujaCapacity;
  const reviewValidationIssues: string[] = [];
  if (!Number.isInteger(basicArpanQuantity)
    || basicArpanQuantity < 0
    || basicArpanQuantity > maxPaidBasicArpanQuantity) {
    reviewValidationIssues.push(`Paid Basic Arpan Basket quantity must be a whole number from 0 to ${maxPaidBasicArpanQuantity}.`);
  }
  if (basicArpanQuantity > 0 && basicArpanExtraUnitPrice === null) {
    reviewValidationIssues.push('The current additional Basic Arpan Basket price is unavailable. Retry when pricing is available.');
  }
  if (Object.values(additionalArpanQuantities).some(quantity =>
    !Number.isInteger(quantity) || Number(quantity) < 0 || Number(quantity) > arpanMaxItemQuantity,
  )) {
    reviewValidationIssues.push(`Each Arpan item quantity must be a whole number from 0 to ${arpanMaxItemQuantity}.`);
  }
  if (platformScheduled) {
    if (scheduleQuery.isError) {
      reviewValidationIssues.push(`The official ${deityName} schedule could not be verified. Retry before saving or requesting a quote.`);
    } else if (!scheduleQuery.isFetched) {
      reviewValidationIssues.push(`The official ${deityName} schedule and package rates are still being checked.`);
    } else if (!scheduleDetailsPublished) {
      reviewValidationIssues.push(`The official ${deityName} date, venue, and timing are pending publication by DEBI SAKTI.`);
    }
    if (scheduleQuery.isFetched && !scheduleQuery.isError && selectedPujaOption && !selectedScheduledPackageRateReady) {
      reviewValidationIssues.push(`The fixed ${selectedPujaOption.label} package rate is pending publication by DEBI SAKTI.`);
    }
    if (scheduleDetailsPublished && scheduledDate !== selectedPujaDate) {
      reviewValidationIssues.push('The selected date does not match DEBI SAKTI’s published fixed schedule.');
    }
  } else if (selectedDateIsSpecial && pujaCategory === 'Regular') {
    reviewValidationIssues.push(
      'A marked Tuesday or Saturday requires explicitly selecting Special Day Puja, or choosing an ordinary date.',
    );
  }
  if (!platformScheduled && pujaCategory === 'Special' && specialDateRequired) {
    reviewValidationIssues.push('Choose a Tuesday or Saturday within the permitted date window to request Special Day Puja.');
  }
  if (!selectedPujaOption) {
    reviewValidationIssues.push('Select a participation package.');
  }
  if (!platformScheduled && !parseCalendarDate(selectedPujaDate)) {
    reviewValidationIssues.push('Select a valid puja date.');
  } else if (!platformScheduled && selectedPujaDate < minimumPujaDate) {
    reviewValidationIssues.push('Choose today or a future puja date. Same-day puja dates remain eligible.');
  } else if (!platformScheduled && !isWithinPujaBookingWindow(selectedPujaDate, minimumPujaDate, maximumPujaDate)) {
    reviewValidationIssues.push(`The puja date cannot be more than three calendar months ahead. Choose a date on or before ${formatCalendarDate(maximumPujaDate)}.`);
  }
  if (selectedPujaCapacity > 0) {
    if (!participantCountIsAllowed) {
      const allowedCounts = selectedParticipantMinimum === selectedPujaCapacity
        ? `${selectedParticipantMinimum}`
        : `${selectedParticipantMinimum} or ${selectedPujaCapacity}`;
      const noun = selectedPujaCapacity === 1 ? 'participant' : 'participants';
      reviewValidationIssues.push(`Enter details for ${allowedCounts} ${noun}.`);
     } else if (participantSummaryRows.some(entry =>
       !entry.name.trim()
       || !isPujaRelationshipValid(selectedPujaOption!.id, relationshipFor(entry)),
     )) {
       reviewValidationIssues.push('Complete each participant’s name and relationship.');
     } else if (!commonGotra) {
       reviewValidationIssues.push('Select a Common Gotra, or choose “Don’t Know” if it is unknown.');
     } else if (commonGotra === 'Other' && !commonGotraOther.trim()) {
       reviewValidationIssues.push('Enter the common Gotra selected as Other.');
     } else if (participantSummaryRows.some(entry =>
       entry.gotraOverride === 'Other' && !entry.gotraOverrideOther.trim(),
     )) {
       reviewValidationIssues.push('Enter a Gotra for each participant whose individual override is Other.');
     } else if (participantSummaryRows.some(entry => !effectiveGotraFor(entry))) {
       reviewValidationIssues.push('Complete the common Gotra or individual Gotra overrides.');
    }
  }
  if (!arpanFulfilment) {
    reviewValidationIssues.push('Choose one Items Delivery/ Use Details option.');
  }
  if (!pranamiAmountValid) {
    reviewValidationIssues.push(`Enter at least Rs.${formatRupees(pranamiMinimum)}/- in whole rupees for Pranami Arpan, or leave that field blank.`);
  }
  if (!danVikshaAmountValid) {
    reviewValidationIssues.push('Enter a valid zero or positive Dan/ Viksha amount.');
  }
  const missingAcceptanceFields = getMissingPujaDraftAcceptanceFields(
    requestDeclarationAccepted,
    privacyNoticeAccepted,
  );
  if (missingAcceptanceFields.includes('requestDeclarationAccepted')) {
    reviewValidationIssues.push('Confirm that you are saving a draft only, not submitting a booking.');
  }
  if (missingAcceptanceFields.includes('privacyNoticeAccepted')) {
    reviewValidationIssues.push('Read and accept the saved-draft privacy notice.');
  }
  const selectArpanFulfilment = (value: 'delivered' | 'temple' | 'distressed') => {
    setArpanFulfilment(value);
  };
  const participantDetailsAvailable = participantSummaryRows.some(entry =>
     [entry.name, relationshipFor(entry), effectiveGotraFor(entry)].some(value => value.trim() !== ''),
  );
  const showParticipantSummary = completedPujaOptionId !== null
    && completedPujaOptionId === selectedPujaOptionId
    && participantCountIsAllowed
    && participantDetailsAvailable;
  const detailsDialog = detailsDialogOptionId ? pujaOptionDetails[detailsDialogOptionId] : null;
  const navigateFromReviewToEditor = (segment: PujaReviewEditSegment) => {
    const destination = resolvePujaReviewEditorDestination(
      segment,
      prefix,
      selectedPujaOptionId,
    );
    setReviewStage(false);
    setServerQuote(null);
    setReviewQuoteError('');
    if (destination.kind === 'dialog') {
      const selectedOption = regularPujaOptions.find(option => option.id === destination.packageId);
      if (selectedOption) {
        setDetailsDialogOptionId(selectedOption.id);
        setDialogStep(destination.step);
        return;
      }
    }
    const sectionId = destination.kind === 'section'
      ? destination.sectionId
      : `${prefix}-selection`;
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        const section = document.getElementById(sectionId);
        section?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        section?.focus({ preventScroll: true });
      });
    });
  };
  const buildDraftData = (): PujaDraftData | null => {
    if (!selectedPujaOption || !selectedPujaDate || !arpanFulfilment) return null;
    return {
      deitySlug,
      deityName,
      category: pujaCategory,
      packageId: selectedPujaOption.id,
      pujaDate: selectedPujaDate,
      commonGotra: commonGotra || null,
      commonGotraOther,
      participants: participantSummaryRows.map(person => ({
        name: person.name.trim(),
        relationship: relationshipFor(person).trim(),
        gotra: effectiveGotraFor(person),
        gotraOverride: person.gotraOverride || null,
        gotraOverrideOther: person.gotraOverrideOther,
      })),
      sankalp: sankalpText,
      fulfilment: arpanFulfilment,
      basicArpanPricingVersion: BASIC_ARPAN_PRICING_VERSION,
      basicArpanQuantity,
      pranamiAmount: pranamiAmount.trim(),
      additionalArpanQuantities: Object.fromEntries(
        additionalFixedArpanOfferings.map(offering => [
          offering.id,
          additionalArpanQuantities[offering.id] ?? 0,
        ]),
      ),
      jeevaSevaSelected,
      prasadSevaSelected,
      danVikshaAmount: danVikshaAmount.trim(),
      ...buildPujaDraftAcceptanceFields(requestDeclarationAccepted, privacyNoticeAccepted),
      privacyNoticeVersion: PUJA_DRAFT_PRIVACY_NOTICE_VERSION,
    };
  };
  const handleRequestReview = async () => {
    setReviewStage(true);
    setServerQuote(null);
    setReviewQuoteError('');
    if (platformScheduled && (!scheduleDetailsPublished || !selectedPujaOption || !selectedScheduledPackageRateReady)) {
      setReviewQuoteError(
        scheduleQuery.isError
          ? `The official ${deityName} schedule could not be verified. No quote or saved draft is available until it can be checked.`
          : !scheduleQuery.isFetched
            ? `Checking DEBI SAKTI’s official ${deityName} schedule and package rates. No quote or saved draft is available until they are verified.`
            : !scheduleDetailsPublished
              ? `The official ${deityName} date, venue, and timing are pending. This review remains available, but a quote and saved draft are not.`
              : !selectedPujaOption
                ? 'Select a participation package to calculate the quote.'
                : `The fixed ${selectedPujaOption.label} package rate is pending. This review remains available, but a quote and saved draft are not.`,
      );
      return;
    }
    const draftData = buildDraftData();
    if (!draftData) {
      setReviewQuoteError('Complete the puja details to calculate a server quote.');
      return;
    }
    const {
      privacyNoticeAccepted: _privacyAccepted,
      privacyNoticeVersion: _privacyVersion,
      requestDeclarationAccepted: _requestDeclaration,
      ...quoteInput
    } = draftData;
    setReviewQuoteLoading(true);
    try {
      const response = await fetch('/api/puja-drafts/quote', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(quoteInput),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.message || 'A server quote is unavailable. Review the required fields and retry.');
      setServerQuote((body as { quote: PujaDraftQuote }).quote);
    } catch (error) {
      setReviewQuoteError(error instanceof Error ? error.message : 'A server quote is unavailable. Review the required fields and retry.');
    } finally {
      setReviewQuoteLoading(false);
    }
  };
  const handleSaveDraft = async (): Promise<string | null> => {
    if (!selectedPujaOption || !selectedPujaDate || reviewValidationIssues.length > 0 || !isSignedIn) return null;
    setDraftSaving(true);
    setDraftSaveError('');
    setDraftSaveNotice('');
    const draftData = buildDraftData();
    if (!draftData) {
      setDraftSaveError('Complete the puja details before saving this draft.');
      setDraftSaving(false);
      return null;
    }
    const signature = JSON.stringify(draftData);
    const idempotencyKey = draftIdempotency?.signature === signature
      ? draftIdempotency.key
      : globalThis.crypto.randomUUID();
    if (!draftIdempotency || draftIdempotency.signature !== signature) {
      setDraftIdempotency({ signature, key: idempotencyKey });
    }
    const payload = { ...draftData, idempotencyKey };
    try {
      const response = await fetch(savedDraftId
        ? `/api/puja-drafts/${encodeURIComponent(savedDraftId)}`
        : '/api/puja-drafts', {
        method: savedDraftId ? 'PATCH' : 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.message || 'Draft could not be saved. Your entered details remain on this page.');
      const saved = (body as PujaDraftResponse).draft;
      setServerQuote(saved.quote);
      setSavedDraftId(saved.id);
      draftOwnerUserId.current = currentUserId;
      loadedDraftKey.current = `${currentUserId}:${saved.id}`;
      setLoadedDraftIdentity(`${currentUserId}:${saved.id}`);
      authHandoff.clear();
      const savedUrl = new URL(window.location.href);
      savedUrl.searchParams.set('draftId', saved.id);
      window.history.replaceState(window.history.state, '', savedUrl.pathname + savedUrl.search);
      setDraftSaveNotice(
        `${body.message || 'Draft saved to your account.'} Server-calculated total: Rs. ${formatRupees(saved.quote.grandTotal)}/-. Scheduled expiry: ${formatExpiryDate(saved.expiresAt)}.`,
      );
      setDraftIdempotency(null);
      checkoutIdempotencyKey.current = null;
      return saved.id;
    } catch (error) {
      setDraftSaveError(error instanceof Error ? error.message : 'Draft could not be saved. Your entered details remain on this page.');
      return null;
    } finally {
      setDraftSaving(false);
    }
  };
  const handleStartCheckout = async () => {
    setCheckoutStartError('');
    if (!checkoutEnabledForPage) {
      setCheckoutStartError('Pre-payment checkout is not enabled in this development Preview. No booking, address or payment was created.');
      return;
    }
    if (!isSignedIn) {
      setCheckoutStartError('Sign in and save this draft before continuing to checkout.');
      return;
    }
    const sourceDraftId = await handleSaveDraft();
    if (!sourceDraftId) return;
    const idempotencyKey = checkoutIdempotencyKey.current ?? globalThis.crypto.randomUUID();
    checkoutIdempotencyKey.current = idempotencyKey;
    try {
      const result = await createCheckout.mutateAsync({
        data: { sourceDraftId, idempotencyKey },
      });
      checkoutIdempotencyKey.current = null;
      window.location.assign(`/puja-checkout/${encodeURIComponent(result.checkout.id)}`);
    } catch (error) {
      const response = error as { payload?: { message?: string }; message?: string };
      setCheckoutStartError(
        response.payload?.message
          || response.message
          || 'Checkout could not be prepared. Your saved draft remains available; no booking or payment was created.',
      );
    }
  };

  if (clerkUiReady === false || authHandoff.restoring) {
    return (
      <main className="service-access-gate wrap" aria-busy="true" data-testid="service-account-loading">
        <section className="service-access-gate__card">
          <p role="status">Checking your DEBI SAKTI account…</p>
        </section>
      </main>
    );
  }

  if (!requestedDraftIsLoaded) {
    const signedOut = draftLoadState === 'sign-in-required';
    const failed = draftLoadState === 'failed';
    const loading = draftLoadState === 'loading' || draftLoadState === 'checking-owner';
    return (
      <main
        className="service-access-gate wrap"
        aria-busy={loading}
        data-testid={`${prefix}-draft-load-gate`}
      >
        <section className="service-access-gate__card">
          <span className="eyebrow">Saved Puja Draft</span>
          <h1>{failed ? 'We couldn’t load this draft' : signedOut ? 'Sign in to open this draft' : loading ? 'Loading your saved draft…' : 'Checking your account…'}</h1>
          <p
            role={failed ? 'alert' : 'status'}
            data-testid={`${prefix}-draft-load-status`}
          >
            {failed
              ? `${draftLoadError} The booking editor is locked until the saved draft loads.`
              : signedOut
                ? 'Sign in through Account to access your saved drafts. A draft link alone does not grant access to its contents.'
                : 'We’re checking your account and securely retrieving this draft. The booking editor will open after it loads successfully.'}
          </p>
          <div className="service-access-gate__actions">
            {failed && isSignedIn && (
              <button
                type="button"
                className="btn"
                data-testid={`${prefix}-draft-load-retry`}
                onClick={() => {
                  setDraftLoadError('');
                  setDraftLoadAttempt(attempt => attempt + 1);
                }}
              >
                Retry loading
              </button>
            )}
            <Link className="btn btn-outline" href="/account" data-testid={`${prefix}-draft-load-account`}>
              Return to Account
            </Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <>
    <Dialog
      open={detailsDialogOptionId !== null}
      onOpenChange={open => {
        if (!open) {
          setDetailsDialogOptionId(null);
          setDialogStep('details');
          setArpanDialogBounds(null);
        }
      }}
    >
    <main
      className={`tara-service-page deity-booking-page${showSharedInformationTiles || useTileStyle ? ' deity-booking-page--tile-style' : ''}`}
      data-testid={pageTestId}
    >
      {authHandoff.error && (
        <div className="booking-review__save-error" role="alert" data-testid={`${prefix}-handoff-recovery`}>
          <p>{authHandoff.error}</p>
          <Link href="/account" data-testid={`${prefix}-handoff-account`}>Open Account to resume a saved draft</Link>
        </div>
      )}
      {!isReviewStage && (
        <>
      <section className="tara-service-hero" aria-labelledby={`${prefix}-title`}>
        {profileImage ? (
          <figure
            className={`tara-service-hero__image${deitySlug === 'vishnu-sahasranam' ? ' tara-service-hero__image--vishnu-sahasranam' : ''}`}
          >
            <img
              src={profileImage.src}
              alt={profileImage.alt}
              width={profileImage.width}
              height={profileImage.height}
              decoding="async"
            />
            {deitySlug !== 'vishnu-sahasranam' && (
              <figcaption className={deitySlug === 'kali' ? 'deity-booking-page__kali-caption' : undefined}>
                {deitySlug === 'kali' ? 'Maa Kali of Kalighat' : deityName}
              </figcaption>
            )}
          </figure>
        ) : (
          <div
            className="tara-service-hero__image deity-booking-page__image-pending"
            role="img"
            aria-label={`${deityName} profile artwork not yet provided`}
          >
            <span>Official Puja artwork pending</span>
          </div>
        )}
        <div className="tara-service-hero__content">
          <h1 id={`${prefix}-title`}>Book Your Puja</h1>
          {deitySlug !== 'kali' && <h2>{deityName}</h2>}
          {deitySlug === 'kali' && (
            <p>
              For many devotees, sincere prayer serves as a divine shield—granting protection from negative forces and bringing swift relief from fear and enemy-related obstacles. Through devotion, seekers receive blessings of courage, strength, and inner power to overcome adversity, ultimately paving the way for lasting overall growth and prosperity in every aspect of life.
            </p>
          )}
          {!platformScheduled && pujaCategory !== 'Regular' && (
            <p>
              {selectedDateIsSpecial
                ? specialPricingActive
                  ? 'Special Day Puja uses provisional package and fixed-price Arpan/Seva rates on this marked date. These rates are not final approved prices.'
                  : 'Choose a future Tuesday or Saturday within the permitted date window to view Special Day Puja rates.'
                : 'Special Day Puja is configured only for Tuesdays and Saturdays; choose a marked date to view its provisional rates.'}
            </p>
          )}
          {!platformScheduled && (
            <div className="deity-booking-category-actions" role="group" aria-label="Puja category">
              {(['Regular', 'Special'] as const).map(category => (
                <button
                  key={category}
                  type="button"
                  className={pujaCategory === category ? 'btn' : 'btn btn-outline'}
                  aria-pressed={pujaCategory === category}
                  aria-controls={`${prefix}-selection`}
                  data-puja-category={category.toLowerCase()}
                  disabled={specialDayGateActive && category === 'Regular'}
                  onClick={() => {
                    setPujaCategory(category);
                    setReviewStage(false);
                  }}
                >
                  {category === 'Special' ? 'Special Day Puja' : 'Regular Puja'}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      <section
        id={`${prefix}-selection`}
        className="tara-service-panel"
        aria-label={`${pujaCategoryLabel} selection`}
        tabIndex={-1}
      >
        {!platformScheduled && (
          <div className="regular-puja-date-field">
            <span className="regular-puja-date-field__label">Select Puja Date</span>
            <PujaDateCalendar
              value={selectedPujaDate}
              minimumDate={minimumPujaDate}
              maximumDate={maximumPujaDate}
              onSelect={handlePujaDateSelect}
              basicArpanExtraUnitPrice={basicArpanExtraUnitPrice}
            />
          </div>
        )}
        {specialDateRequired && (
          <p className="puja-date-calendar__special-note" role="status">
            Choose a marked Tuesday or Saturday before selecting a Special Day Puja package.
          </p>
        )}
        {specialDatePricingPreviewActive && (
          <aside className="special-puja-pricing-notice special-puja-pricing-notice--selection" role="note">
            <h3>
              {pujaCategory === 'Special'
                ? 'Special Day Puja selected · provisional rates'
                : 'Your selected date falls on a Special Day'}
            </h3>
            <p
              className="special-puja-pricing-notice__instruction"
              role="status"
              data-testid="special-day-category-instruction"
            >
              You have chosen a special day puja. Press the Special Day Puja button to proceed.
            </p>
            {specialDayGateActive && (
              <p
                className="special-puja-pricing-notice__gate"
                role="status"
                data-testid="special-day-booking-gate"
              >
                Booking controls are paused. Change to an ordinary date, or press Special Day Puja to continue.
              </p>
            )}
            <p>
              {pujaCategory === 'Special'
                ? `The selected category uses provisional 150% rates, rounded up, for the package, fixed-price Arpan offerings, and fixed-price Dan/Seva services. Pranami minimum: Rs.${formatRupees(pranamiMinimum)}/-. Entered Dan/Viksha amounts are unchanged. These rates are not final approved prices.`
                : 'The participation prices shown on the buttons are indicative Special Day rates, calculated provisionally at 150% and rounded up. Regular Puja remains active, so your package, Arpan and Seva totals use Regular rates unless you explicitly select Special Day Puja. The provisional Special Day rates are not final approved prices.'}
            </p>
          </aside>
        )}
        <div
          className={`regular-puja-options${specialDayGateActive ? ' is-gated' : ''}`}
          role="group"
          aria-label={`${pujaCategoryLabel} participation options`}
          aria-disabled={specialDayGateActive || undefined}
        >
          {regularPujaOptions.map(option => (
            <button
              key={option.id}
              type="button"
              className={`regular-puja-option${selectedPujaOptionId === option.id ? ' is-selected' : ''}`}
              aria-pressed={selectedPujaOptionId === option.id}
              aria-label={participationButtonAriaLabel(option)}
              aria-disabled={specialDateRequired || specialDayGateActive || undefined}
              disabled={specialDateRequired || specialDayGateActive}
              data-testid={`regular-puja-option-${option.id}`}
              data-devotee-capacity={devoteeCapacityByOption[option.id]}
              onClick={() => {
                if (specialDateRequired || specialDayGateActive) return;
                if (selectedPujaOptionId !== option.id) setCompletedPujaOptionId(null);
                setSelectedPujaOptionId(option.id);
                setBasicArpanQuantity(current => Math.min(
                  current,
                  MAX_PUJA_ARPAN_ITEM_QUANTITY - complimentaryBasicBasketQuantityFor(option.id),
                ));
                const minimumCount = devoteeMinimumByOption[option.id];
                const maximumCount = devoteeCapacityByOption[option.id];
                const savedCount = participantCountsByOption[option.id];
                const nextParticipantCount = savedCount !== undefined
                  && savedCount >= minimumCount
                  && savedCount <= maximumCount
                  ? savedCount
                  : maximumCount;
                setSelectedParticipantCount(nextParticipantCount);
                setParticipantCountsByOption(current => ({
                  ...current,
                  [option.id]: nextParticipantCount,
                }));
                setDevoteeDetails(existing => Array.from(
                  { length: maximumCount },
                  (_, index) => {
                    const participant = existing[index] ?? emptyDevoteeDetails();
                    return option.id !== 'single' && participant.relationship === 'Not Applicable'
                      ? { ...participant, relationship: '' }
                      : participant;
                  },
                ));
                if (
                  option.id === 'single' ||
                  option.id === 'two-persons' ||
                  option.id === 'family' ||
                  option.id === 'large-family'
                ) {
                  setArpanDialogBounds(null);
                  setDetailsDialogOptionId(option.id);
                  setDialogStep('details');
                }
              }}
            >
              <span className="regular-puja-option__art">
                <PujaGroupIllustration group={option.illustration} />
                <span className="regular-puja-option__label">{option.label}</span>
              </span>
              <span className="regular-puja-option__details">
                <span className="regular-puja-option__people-count">{option.peopleCount}</span>
                <span className="regular-puja-option__price">{displayParticipationButtonPrice(option)}</span>
              </span>
            </button>
          ))}
        </div>
        {showParticipantSummary && !(pujaCategory === 'Special' && detailsDialogOptionId !== null) && (
          <section
            className="regular-puja-participant-summary"
            aria-label="Completed participant details"
            data-testid="regular-puja-participant-summary"
          >
            <h3>Participant details</h3>
            <div className="regular-puja-participant-summary__list">
              {participantSummaryRows.map((entry, index) => (
                <article className="regular-puja-participant-summary__person" key={index}>
                  <h4>Participant {index + 1}</h4>
                  <dl className="regular-puja-participant-summary__fields">
                    <div>
                      <dt>Name</dt>
                      <dd>{entry.name.trim() || '—'}</dd>
                    </div>
                    <div>
                      <dt>Relationship</dt>
                      <dd>{relationshipFor(entry).trim() || '—'}</dd>
                    </div>
                    <div>
                      <dt>Gotra for priest Sankalp</dt>
                      <dd>{effectiveGotraFor(entry) || '—'}</dd>
                    </div>
                  </dl>
                </article>
              ))}
            </div>
          </section>
        )}
        {!platformScheduled && (
          <div className="tara-service-fields">
            <label className="tara-service-fields__wide">
              {pujaCategoryLabel} {deityName} puja / service
              <select disabled defaultValue="" aria-describedby={`${prefix}-service-status`}>
                <option value="">Not configured</option>
              </select>
              <span id={`${prefix}-service-status`} className="tara-service-field-note">
                Service choices are unavailable until approved catalogue data is provided.
              </span>
            </label>
          </div>
        )}

        <div className="tara-service-optional-grid">
          <fieldset>
            <legend>Participation</legend>
            <div className="regular-puja-summary__items" aria-live="polite" data-testid={`${prefix}-participation-summary`}>
              {selectedPujaOption ? (
                <div className="regular-puja-summary__row">
                  <span>{selectedPujaOption.label}</span>
                  <strong>{displayPriceForOption(selectedPujaOption)}</strong>
                </div>
              ) : <p>No participation option selected</p>}
            </div>
          </fieldset>
          <fieldset>
            <legend>Arpan</legend>
            <div className="regular-puja-summary__items" aria-live="polite">
              {selectedArpanItems.length > 0 ? (
                <SummaryOfferingList items={selectedArpanItems} formatRupees={formatRupees} />
              ) : <p>No Arpan selected</p>}
            </div>
            <div className="regular-puja-summary__row">
              <span>Arpan subtotal</span>
              <strong>Rs. {formatRupees(arpanSubtotal)}/-</strong>
            </div>
          </fieldset>
          <fieldset>
            <legend>Seva</legend>
            <div className="regular-puja-summary__items" aria-live="polite">
              {selectedDanSevaItems.length > 0 ? (
                <SummaryOfferingList items={selectedDanSevaItems} formatRupees={formatRupees} />
              ) : <p>No Seva selected</p>}
            </div>
            <div className="regular-puja-summary__row">
              <span>Seva subtotal</span>
              <strong>Rs. {formatRupees(danSevaSubtotal)}/-</strong>
            </div>
          </fieldset>
        </div>
        <div className="regular-puja-summary__grand-total regular-puja-summary__grand-total--booking" aria-live="polite">
          <span>Grand Total</span>
          <strong>{scheduledPricePending
            ? 'Schedule / package rate pending'
            : specialDateRequired
              ? 'Choose a marked Tuesday or Saturday'
              : `Rs. ${formattedFinalTotal}/-`}</strong>
        </div>
      </section>

      <section
        id={`${prefix}-delivery-section`}
        className="regular-puja-summary"
        aria-labelledby={`${prefix}-selected-summary-title`}
        aria-live="polite"
          aria-disabled={specialDayGateActive || undefined}
        data-testid={`${prefix}-selected-summary`}
        tabIndex={-1}
      >
        <h3 id={`${prefix}-selected-summary-title`}>Items Delivery/ Use Details</h3>
        <fieldset
          className="regular-puja-destination"
          aria-labelledby={`${prefix}-selected-summary-title`}
          disabled={specialDayGateActive}
        >
          {([
            ['delivered', 'Delivered to you'],
            ['temple', 'Offer at Temple'],
            ['distressed', 'Distressed People'],
          ] as const).map(([value, label]) => (
            <label key={value} className={arpanFulfilment === value ? 'is-selected' : ''}>
              <input
                type="radio"
                name={`${prefix}-arpan-destination`}
                value={value}
                checked={arpanFulfilment === value}
                onChange={() => selectArpanFulfilment(value)}
                data-testid={`${prefix}-destination-${value}`}
              />
              <span>{label}</span>
            </label>
          ))}
        </fieldset>
        <p className="regular-puja-summary__note">
          Preference only. No recipient details or delivery fee are collected in this draft. If a future payment flow is enabled, delivery details will be requested there.
        </p>
      </section>

      <section
        id={`${prefix}-sankalp-section`}
        className={`tara-service-panel${specialDayGateActive ? ' is-special-day-gated' : ''}`}
        aria-labelledby={`${prefix}-devotee-title`}
        aria-disabled={specialDayGateActive || undefined}
        tabIndex={-1}
      >
        <div className="tara-service-section-heading">
          <span className="eyebrow">Step 3 · Purpose</span>
          <h2 id={`${prefix}-devotee-title`}>Sankalp / purpose</h2>
        </div>
        <div className="tara-service-fields">
          <label className="tara-service-fields__wide">
            <span className="sr-only">Sankalp or wish</span>
            <textarea
              rows={4}
              value={sankalpText}
              disabled={specialDayGateActive}
              onChange={event => setSankalpText(event.target.value)}
              placeholder="Write your Sankalp or wish here…"
              aria-describedby={`${prefix}-sankalp-note`}
              data-testid={`${prefix}-sankalp`}
            />
            <span id={`${prefix}-sankalp-note`} className="tara-service-field-note">
              Not saved unless you choose Save Draft. Saved Sankalp stays with your account draft under the privacy notice.
            </span>
          </label>
        </div>
      </section>
        </>
      )}

      {isReviewStage && (
        <header className="puja-review-stage__header">
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => {
              setReviewStage(false);
              setServerQuote(null);
              setReviewQuoteError('');
            }}
            data-testid={`${prefix}-review-back-to-edit`}
          >
            Edit this draft
          </button>
          <h1>Book Your Puja · {pujaCategoryLabel}</h1>
        </header>
      )}

      {isReviewStage ? (
      <section
        className={`tara-service-panel${specialDayGateActive ? ' is-special-day-gated' : ''}`}
        aria-labelledby={`${prefix}-review-title`}
        aria-disabled={specialDayGateActive || undefined}
      >
        <div className="tara-service-section-heading">
          <span className="eyebrow">Step 4 · Review request</span>
          <h2 id={`${prefix}-review-title`}>Review and booking status</h2>
        </div>
        {specialPricingActive && (
          <aside className="special-puja-pricing-notice" role="note" data-testid={`${prefix}-special-pricing-notice`}>
            <div>
              <h3>Provisional Special Day Puja pricing</h3>
              <p>
                Tuesday and Saturday are configured as Special Day Puja dates. Package rates, fixed-price Arpan offerings, and fixed-price Dan/Seva services use 150% of their Regular Puja rates, rounded up to the next whole rupee. This pricing is provisional only and is not final approved pricing. The Pranami minimum is Rs.{formatRupees(pranamiMinimum)}/-. Your entered Dan/Viksha amount is unchanged.
              </p>
            </div>
          </aside>
        )}
        <div className="booking-review__blocker" role="status" data-testid={`${prefix}-draft-status`}>
          <strong>Save a draft to your account.</strong>
          <span>
            Saving stores these details in your signed-in account for later editing. It does not submit a booking request,
            confirm puja or date availability, issue a booking reference, or take payment.
          </span>
        </div>
        {draftLoadError && <p className="booking-review__save-error" role="alert">{draftLoadError}</p>}
        {draftSaveError && <p className="booking-review__save-error" role="alert">{draftSaveError}</p>}
        {draftSaveNotice && <p className="booking-review__save-notice" role="status">{draftSaveNotice}</p>}

        <div className="booking-review__grid">
          <section className="booking-review__card" aria-labelledby={`${prefix}-review-request`}>
            <div className="booking-review__card-heading">
              <h3 id={`${prefix}-review-request`}>Request details</h3>
              <ReviewEditAction
                label={platformScheduled ? 'Edit package' : 'Edit date & package'}
                onClick={() => navigateFromReviewToEditor('booking-details')}
                testId={`${prefix}-edit-booking-details`}
              />
            </div>
            <dl className="booking-review__details">
              <div><dt>Deity</dt><dd>{deityName}</dd></div>
              <div><dt>{platformScheduled ? 'Booking model' : 'Puja category'}</dt><dd>{pujaCategoryLabel}</dd></div>
              {!platformScheduled && <div><dt>Specific puja/service</dt><dd>Not configured</dd></div>}
              <div>
                <dt>Participation package</dt>
                <dd>{selectedPujaOption
                  ? <>{selectedPujaOption.label} · {formatParticipantCount(participantSummaryRows.length)}</>
                  : 'Not selected'}</dd>
              </div>
              <div>
                <dt>{platformScheduled ? 'Official Puja date' : 'Requested date'}</dt>
                <dd>
                  {platformScheduled
                    ? scheduleQuery.isError
                      ? 'Unable to verify'
                      : scheduleQuery.isFetched
                        ? scheduledDate && parseCalendarDate(scheduledDate) ? formatCalendarDate(scheduledDate) : 'Pending publication'
                        : 'Not yet verified'
                    : parseCalendarDate(selectedPujaDate) ? formatCalendarDate(selectedPujaDate) : 'Not selected'}
                  {platformScheduled
                    ? <small>Fixed by DEBI SAKTI; participants cannot select or change it.</small>
                    : <small>Preferred date only; service availability and auspiciousness have not been verified.</small>}
                  {!platformScheduled && parseCalendarDate(selectedPujaDate) && selectedPujaDate < minimumPujaDate && (
                    <small className="booking-review__date-error">
                      Past puja dates cannot be selected. Today and same-day puja dates remain eligible.
                    </small>
                  )}
                  {!platformScheduled && parseCalendarDate(selectedPujaDate) && selectedPujaDate > maximumPujaDate && (
                    <small className="booking-review__date-error">
                      This date is more than three calendar months ahead; choose a date on or before {formatCalendarDate(maximumPujaDate)}.
                    </small>
                  )}
                </dd>
              </div>
              {platformScheduled && (
                <>
                  <div><dt>Official venue</dt><dd>{scheduleQuery.isError
                    ? 'Unable to verify'
                    : scheduleQuery.isFetched ? publishedSchedule?.venue || 'Pending publication' : 'Not yet verified'}</dd></div>
                  <div><dt>Official timing</dt><dd>{scheduleQuery.isError
                    ? 'Unable to verify'
                    : scheduleQuery.isFetched ? publishedSchedule?.timing || 'Pending publication' : 'Not yet verified'}</dd></div>
                </>
              )}
              <div>
                <dt>Items Delivery/ Use Details</dt>
                <dd>
                  {arpanFulfilment === 'delivered'
                    ? 'Delivered to you'
                    : arpanFulfilment === 'temple'
                      ? 'Offer at Temple'
                      : arpanFulfilment === 'distressed'
                        ? 'Distressed People'
                        : 'Not selected'}
                  <ReviewEditAction
                    label="Edit"
                    onClick={() => navigateFromReviewToEditor('delivery')}
                    testId={`${prefix}-edit-delivery`}
                  />
                </dd>
              </div>
            </dl>
          </section>

          <section className="booking-review__card" aria-labelledby={`${prefix}-review-participants`}>
            <div className="booking-review__card-heading">
              <h3 id={`${prefix}-review-participants`}>Participant details</h3>
              <ReviewEditAction
                label="Edit participants"
                onClick={() => navigateFromReviewToEditor('participants')}
                testId={`${prefix}-edit-participants`}
              />
            </div>
            {selectedPujaOption && participantSummaryRows.length > 0 ? (
              <ol className="booking-review__participants">
                {participantSummaryRows.map((entry, index) => (
                  <li key={index}>
                    <strong>Participant {index + 1}</strong>
                    <span><b>Name</b>{entry.name.trim() || 'Not entered'}</span>
                    <span><b>Relationship</b>{relationshipFor(entry).trim() || 'Not entered'}</span>
                    <span><b>Gotra for priest Sankalp</b>{effectiveGotraFor(entry) || 'Not entered'}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="booking-review__empty">Select a participation package to review participant details.</p>
            )}
          </section>

          <section className="booking-review__card" aria-labelledby={`${prefix}-review-sankalp`}>
            <div className="booking-review__card-heading">
              <h3 id={`${prefix}-review-sankalp`}>Sankalp / purpose</h3>
              <ReviewEditAction
                label="Edit Sankalp"
                onClick={() => navigateFromReviewToEditor('sankalp')}
                testId={`${prefix}-edit-sankalp`}
              />
            </div>
            <p className="booking-review__sankalp" data-testid={`${prefix}-sankalp-review`}>
              {sankalpText.trim() || 'No Sankalp entered'}
            </p>
            <p className="booking-review__muted">This is a browser-state draft and will not be submitted.</p>
          </section>

          <section
            className="booking-review__card booking-review__card--total"
            aria-labelledby={`${prefix}-review-total`}
            data-testid={`${prefix}-itemised-total`}
          >
            <h3 id={`${prefix}-review-total`}>Itemised Total</h3>
            {serverQuote && !specialDateRequired ? (
              <>
                <div className="booking-review__itemised-groups">
                  <section className="booking-review__itemised-group" aria-labelledby={`${prefix}-itemised-participation`}>
                    <div className="booking-review__itemised-heading">
                      <h4 id={`${prefix}-itemised-participation`}>Participation</h4>
                      <ReviewEditAction
                        label="Edit package"
                        onClick={() => navigateFromReviewToEditor('participation')}
                        testId={`${prefix}-edit-participation`}
                      />
                    </div>
                    <ul className="booking-review__items">
                      <li>
                        <span className="booking-review__line-description">
                          <strong>{serverQuote.package.name}</strong>
                          <small>{serverQuote.package.peopleCount}</small>
                        </span>
                        <span className="booking-review__line-amount">
                          <small>Package amount</small>
                          <strong>{formatInr(serverQuote.package.amount)}</strong>
                        </span>
                      </li>
                    </ul>
                  </section>

                  <section className="booking-review__itemised-group" aria-labelledby={`${prefix}-itemised-arpan`}>
                    <div className="booking-review__itemised-heading">
                      <h4 id={`${prefix}-itemised-arpan`}>Arpan</h4>
                      <ReviewEditAction
                        label="Edit Arpan"
                        onClick={() => navigateFromReviewToEditor('arpan')}
                        testId={`${prefix}-edit-arpan`}
                      />
                    </div>
                    {serverQuote.arpanItems.length > 0 ? (
                      <ul className="booking-review__items">
                        {serverQuote.arpanItems.map(item => (
                          <li key={item.id}>
                            <span className="booking-review__line-description">
                              <strong>{item.name}</strong>
                              <small>{quoteItemQuantityDescription(item)}</small>
                            </span>
                            <span className="booking-review__line-amount">
                              <small>Line amount</small>
                              {item.complimentaryQuantity && item.amount === 0
                                ? <strong>Included</strong>
                                : <strong>{formatInr(item.amount)}</strong>}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : <p className="booking-review__empty">No Arpan selected</p>}
                    <div className="booking-review__subtotal booking-review__subtotal--segment">
                      <span>Arpan subtotal</span>
                      <strong>{formatInr(serverQuote.arpanSubtotal)}</strong>
                    </div>
                  </section>

                  <section className="booking-review__itemised-group" aria-labelledby={`${prefix}-itemised-seva`}>
                    <div className="booking-review__itemised-heading">
                      <h4 id={`${prefix}-itemised-seva`}>Dan / Seva</h4>
                      <ReviewEditAction
                        label="Edit Dan / Seva"
                        onClick={() => navigateFromReviewToEditor('seva')}
                        testId={`${prefix}-edit-seva`}
                      />
                    </div>
                    {serverQuote.sevaItems.length > 0 ? (
                      <ul className="booking-review__items">
                        {serverQuote.sevaItems.map(item => (
                          <li key={item.id}>
                            <span className="booking-review__line-description">
                              <strong>{item.name}</strong>
                              <small>{quoteItemQuantityDescription(item)}</small>
                            </span>
                            <span className="booking-review__line-amount">
                              <small>Line amount</small>
                              <strong>{formatInr(item.amount)}</strong>
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : <p className="booking-review__empty">No Dan / Seva selected</p>}
                    <div className="booking-review__subtotal booking-review__subtotal--segment">
                      <span>Dan / Seva subtotal</span>
                      <strong>{formatInr(serverQuote.sevaSubtotal)}</strong>
                    </div>
                  </section>
                </div>
                <p className="booking-review__fee-note">
                  No separate fee or adjustment is included in this quote.
                </p>
              </>
            ) : (
              <p className="booking-review__quote-state" role={reviewQuoteError ? 'alert' : 'status'}>
                {platformScheduled && !scheduledBookingReady
                  ? scheduleQuery.isError
                    ? `The official ${deityName} schedule could not be verified, so no quote can be calculated.`
                    : !scheduleQuery.isFetched
                      ? `Checking the official ${deityName} schedule and package rates.`
                      : !scheduleDetailsPublished
                        ? `The official ${deityName} date, venue, and timing must be published before a quote can be calculated.`
                        : !selectedPujaOption
                          ? 'Select a participation package to calculate the quote.'
                          : `The fixed ${selectedPujaOption.label} package rate is pending publication.`
                  : specialDateRequired
                  ? 'Choose a marked date to calculate the quote.'
                  : reviewQuoteLoading
                    ? 'Calculating this itemised quote on the server. No booking or payment is submitted.'
                    : reviewQuoteError || 'A server quote will appear when the required booking details are valid.'}
              </p>
            )}
            <div className="booking-review__grand-total">
              <span className="booking-review__grand-total-label">Grand Total</span>
              <strong
                className={`booking-review__grand-total-value${serverQuote && !specialDateRequired ? ' booking-review__grand-total-value--amount' : ''}`}
              >
                {platformScheduled && !scheduledBookingReady
                  ? 'Schedule / package rate pending'
                  : specialDateRequired
                  ? 'Choose a marked date'
                  : serverQuote
                    ? formatInr(serverQuote.grandTotal)
                    : reviewQuoteLoading
                      ? 'Calculating…'
                      : 'Server quote unavailable'}
              </strong>
            </div>
            {serverQuote && !specialDateRequired && (
              <p className="booking-review__muted" role={reviewQuoteError ? 'alert' : 'status'}>
                Server-calculated quote using validated quantities and current catalogue prices. It is not a charge.
              </p>
            )}
          </section>
        </div>

        <section className="booking-review__readiness" aria-labelledby={`${prefix}-review-readiness`}>
          <h3 id={`${prefix}-review-readiness`}>Review checks</h3>
          {reviewValidationIssues.length > 0 ? (
            <ul>
              {reviewValidationIssues.map(issue => <li key={issue}>{issue}</li>)}
            </ul>
          ) : (
            <p>Required fields are complete for saving a draft. A draft is not a submitted booking, and no availability or payment is confirmed.</p>
          )}
        </section>

        <label className="booking-review__declaration">
          <input
            type="checkbox"
            checked={requestDeclarationAccepted}
            disabled={specialDayGateActive}
            onChange={event => setRequestDeclarationAccepted(event.target.checked)}
            data-testid={`${prefix}-request-declaration`}
          />
          <span>
            I confirm these details are correct. Saving stores a draft in my account only; it does not submit a
            booking request or confirm service/date availability.
          </span>
        </label>
        <details className="booking-review__privacy-notice">
          <summary>Privacy Notice – Saved Puja Drafts</summary>
          <div>
            {SAVED_PUJA_DRAFT_PRIVACY_NOTICE.split('\n').map((line, index) =>
              line.startsWith('- ')
                ? <p className="booking-review__privacy-bullet" key={index}>{line}</p>
                : line
                  ? <p key={index}>{line}</p>
                  : <br key={index} />,
            )}
          </div>
        </details>
        <label className="booking-review__declaration booking-review__privacy-acceptance">
          <input
            type="checkbox"
            checked={privacyNoticeAccepted}
            disabled={specialDayGateActive}
            onChange={event => setPrivacyNoticeAccepted(event.target.checked)}
            data-testid={`${prefix}-privacy-notice-consent`}
          />
          <span>I have read and consent to the Saved Puja Drafts Privacy Notice above.</span>
        </label>
        <div className="booking-review__statuses" aria-label="Booking and payment status">
          <div><strong>Booking status</strong><span>Draft only · not submitted or confirmed</span></div>
          <div><strong>Payment status</strong><span>Not Paid · Payment Not Started</span></div>
        </div>
        {clerkUiReady ? (
          <PujaDraftSaveAction
            onPrepareAuth={authHandoff.prepare}
            disabled={specialDayGateActive || reviewValidationIssues.length > 0}
            saving={draftSaving}
            hasSavedDraft={savedDraftId !== null}
            onSave={() => void handleSaveDraft()}
          />
        ) : (
          <button type="button" className="btn" disabled>Account sign-in is required to save this draft.</button>
        )}
        <section className="booking-review__checkout-action" aria-labelledby={`${prefix}-checkout-title`}>
          <h3 id={`${prefix}-checkout-title`}>Continue to pre-payment checkout</h3>
          <p>Checkout reloads your saved draft and recalculates its quote. It does not submit a Puja booking or start payment. An address is requested only for “Delivered to you” when the approved address feature is enabled.</p>
          {!checkoutEnabledForPage && <p className="booking-review__muted">{platformScheduled
            ? `Checkout and payment are not enabled for the centrally scheduled ${deityName} flow.`
            : 'This development checkout foundation is under review and is not enabled. No address or payment can be submitted.'}</p>}
          <button
            type="button"
            className="btn btn-outline"
            disabled={!checkoutEnabledForPage || !isSignedIn || specialDayGateActive || reviewValidationIssues.length > 0 || createCheckout.isPending || draftSaving}
            onClick={() => void handleStartCheckout()}
            data-testid={`${prefix}-continue-checkout`}
          >
            {createCheckout.isPending || draftSaving ? 'Preparing checkout…' : 'Continue to checkout'}
          </button>
          {checkoutStartError && <p className="booking-review__save-error" role="alert">{checkoutStartError}</p>}
        </section>
        <p className="booking-review__submit-status booking-review__muted">
          You may browse and review without an account. Sign in is required only to save this draft or submit a booking.
          A verified email is required for initial activation. Phone-only activation is not supported in this phase; any mobile number is not treated as verified. Booking submission is not enabled yet.
        </p>
      </section>
      ) : !showSharedInformationTiles ? (
        <div className={useTileStyle ? 'puja-review-stage__final-action' : 'puja-review-stage__prompt'}>
          <button
            type="button"
            className="btn"
              disabled={specialDateRequired || specialDayGateActive}
            onClick={() => void handleRequestReview()}
            data-testid={`${prefix}-open-review`}
          >
            Review booking details
          </button>
          {!useTileStyle && (
            <p>Review your selected participants, Arpan, Dan/Seva, Sankalp, delivery choice and total before proceeding.</p>
          )}
        </div>
      ) : null}

      {deitySlug !== 'kali' && (
        <nav className="tara-service-related" aria-label={`Related ${deityName} pages`}>
          {informationHref && <Link href={informationHref}>Know Your Deity: {deityName}</Link>}
          <Link href={relatedHref}>{relatedLabel}</Link>
        </nav>
      )}
      {showSharedInformationTiles && !isReviewStage && <PujaSharedInformationTiles includeRishikeshTile={false} />}
      {showSharedInformationTiles && !isReviewStage && (
        <div className="puja-review-stage__prompt">
          <button
            type="button"
            className="btn"
            disabled={specialDateRequired || specialDayGateActive}
            onClick={() => void handleRequestReview()}
            data-testid={`${prefix}-open-review`}
          >
            Review booking details
          </button>
        </div>
      )}
    </main>
    {detailsDialog && detailsDialogOptionId && (
      <DialogContent
        className={`puja-option-dialog${dialogStep !== 'details' ? ' puja-option-dialog--flow' : ''}`}
        data-testid={`${detailsDialogOptionId}-puja-${dialogStep}-dialog`}
        style={dialogStep !== 'details' && arpanDialogBounds
          ? { width: `${arpanDialogBounds.width}px`, height: `${arpanDialogBounds.height}px` }
          : undefined}
      >
        {dialogStep === 'details' ? (
          <>
            <DialogTitle className="puja-option-dialog__title">{detailsDialog.heading}</DialogTitle>
            <DialogDescription className="puja-option-dialog__intro">
              {detailsDialog.intro}
            </DialogDescription>
            <ul className="puja-option-dialog__benefits">
              {detailsDialog.benefits.map(benefit => <li key={benefit}>{benefit}</li>)}
            </ul>
            <section className="regular-puja-devotees" aria-labelledby={`${prefix}-devotee-details-title`}>
              <h3 id={`${prefix}-devotee-details-title`}>Devotee Details</h3>
              <p className="regular-puja-devotees__instruction">
                Complete one row for each participant. This package allows {selectedParticipantMinimum === selectedPujaCapacity
                  ? selectedPujaCapacity
                  : `${selectedParticipantMinimum}–${selectedPujaCapacity}`} {selectedPujaCapacity === 1 ? 'participant' : 'participants'}.
              </p>
              <p className="regular-puja-devotees__privacy">
                Details are saved only when you choose Save Draft and accept the saved-draft privacy notice.
              </p>
              {selectedParticipantMinimum < selectedPujaCapacity && (
                <label className="regular-puja-devotees__count" htmlFor={`${prefix}-participant-count`}>
                  Number of participants
                  <select
                    id={`${prefix}-participant-count`}
                    className="select-field"
                    value={selectedParticipantCount}
                    onChange={event => {
                      const count = Number(event.target.value);
                      setSelectedParticipantCount(count);
                      if (detailsDialogOptionId) {
                        setParticipantCountsByOption(current => ({
                          ...current,
                          [detailsDialogOptionId]: count,
                        }));
                      }
                    }}
                    data-testid={`${prefix}-participant-count`}
                  >
                    {Array.from(
                      { length: selectedPujaCapacity - selectedParticipantMinimum + 1 },
                      (_, index) => selectedParticipantMinimum + index,
                    ).map(count => (
                      <option value={count} key={count}>{formatParticipantCount(count)}</option>
                    ))}
                  </select>
                </label>
              )}
              <div className="regular-puja-devotees__common-gotra">
                <label htmlFor={`${prefix}-common-gotra`}>
                  Common Gotra
                  <select
                    id={`${prefix}-common-gotra`}
                    className="select-field"
                    value={commonGotra}
                    required
                    aria-required="true"
                    aria-describedby={`${prefix}-common-gotra-help`}
                    disabled={specialDayGateActive}
                    data-testid={`${prefix}-common-gotra`}
                    onChange={event => setCommonGotra(event.target.value as PujaGotraOption | '')}
                  >
                    <option value="">Select a Common Gotra</option>
                    {PUJA_GOTRA_OPTIONS.map(option => (
                      <option value={option} key={option}>{option}</option>
                    ))}
                  </select>
                </label>
                {commonGotra === 'Other' && (
                  <label htmlFor={`${prefix}-common-gotra-other`}>
                    Specify the Common Gotra
                    <input
                      id={`${prefix}-common-gotra-other`}
                      type="text"
                      className="select-field"
                      value={commonGotraOther}
                      maxLength={100}
                      required
                      aria-required="true"
                      disabled={specialDayGateActive}
                      data-testid={`${prefix}-common-gotra-other`}
                      onChange={event => setCommonGotraOther(event.currentTarget.value)}
                    />
                  </label>
                )}
                <p id={`${prefix}-common-gotra-help`}>
                  Used for every participant in the priest’s Sankalp unless an individual override is selected. Choose “Don’t Know” if you are unsure; no guess is required.
                </p>
              </div>
              <div
                className="regular-puja-devotees__table-scroll"
                role="region"
                aria-label="Devotee details table; scroll horizontally on small screens if needed"
                tabIndex={0}
              >
                <table className="regular-puja-devotees__table">
                  <thead>
                    <tr>
                      <th scope="col">Devotee</th>
                      <th scope="col">Devotee Name</th>
                      <th scope="col">Relationship</th>
                        <th scope="col">Individual Gotra override (optional)</th>
                        <th scope="col">Effective Gotra</th>
                    </tr>
                  </thead>
                  <tbody>
                    {devoteeDetails.slice(0, selectedParticipantCount).map((entry, index) => (
                      <tr key={index}>
                        <th scope="row">{index + 1}</th>
                        {([
                          ['name', 'Devotee Name'],
                          ['relationship', 'Relationship'],
                        ] as const).map(([field, label]) => (
                          <td key={field}>
                            <input
                              type="text"
                              autoComplete="off"
                              value={field === 'relationship' ? relationshipFor(entry) : entry.name}
                              readOnly={field === 'relationship' && selectedPujaOptionId === 'single'}
                              disabled={specialDayGateActive}
                              aria-label={`Devotee ${index + 1} ${label}`}
                              data-testid={`${prefix}-devotee-${index + 1}-${field}`}
                              onChange={event => {
                                if (field === 'relationship' && selectedPujaOptionId === 'single') return;
                                const value = event.target.value;
                                setDevoteeDetails(current => current.map((currentEntry, currentIndex) =>
                                  currentIndex === index
                                    ? { ...currentEntry, [field]: value }
                                    : currentEntry,
                                ));
                              }}
                            />
                          </td>
                        ))}
                        <td className="regular-puja-devotees__gotra-override">
                          <label htmlFor={`${prefix}-devotee-${index + 1}-gotra-override`}>
                            <span className="sr-only">Individual Gotra override for participant {index + 1}</span>
                            <select
                              id={`${prefix}-devotee-${index + 1}-gotra-override`}
                              className="select-field"
                              value={entry.gotraOverride}
                              disabled={specialDayGateActive}
                              aria-label={`Participant ${index + 1} individual Gotra override`}
                              data-testid={`${prefix}-devotee-${index + 1}-gotra-override`}
                              onChange={event => {
                                const value = event.target.value as PujaGotraOption | '';
                                setDevoteeDetails(current => current.map((currentEntry, currentIndex) =>
                                  currentIndex === index
                                    ? { ...currentEntry, gotraOverride: value }
                                    : currentEntry,
                                ));
                              }}
                            >
                              <option value="">Use Common Gotra</option>
                              {PUJA_GOTRA_OPTIONS.map(option => (
                                <option value={option} key={option}>{option}</option>
                              ))}
                            </select>
                            {entry.gotraOverride === 'Other' && (
                              <input
                                type="text"
                                value={entry.gotraOverrideOther}
                                maxLength={100}
                                disabled={specialDayGateActive}
                                aria-label={`Participant ${index + 1} other Gotra`}
                                data-testid={`${prefix}-devotee-${index + 1}-gotra-override-other`}
                                onChange={event => {
                                  const value = event.currentTarget.value;
                                  setDevoteeDetails(current => current.map((currentEntry, currentIndex) =>
                                    currentIndex === index
                                      ? { ...currentEntry, gotraOverrideOther: value }
                                      : currentEntry,
                                  ));
                                }}
                              />
                            )}
                          </label>
                        </td>
                        <td>
                          <span
                            className="regular-puja-devotees__effective-gotra"
                            data-testid={`${prefix}-devotee-${index + 1}-effective-gotra`}
                          >
                            {effectiveGotraFor(entry) || 'Choose a Common Gotra'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
            {specialPricingActive && (
              <aside className="puja-option-dialog__special-pricing" role="note">
                <p>
                  Package, fixed-price Arpan, and fixed-price Dan/Seva rates use provisional 150% pricing, rounded up to the next whole rupee.
                  This is not final approved pricing. The Pranami minimum is Rs.{formatRupees(pranamiMinimum)}/-; entered Dan/Viksha
                  amounts remain unchanged.
                </p>
              </aside>
            )}
            <div className="puja-option-dialog__footer">
              <div className="puja-option-dialog__offering">
                <span>{specialPricingActive ? 'Provisional total offering' : 'Total offering'}</span>
              <strong>{scheduledPricePending
                ? 'Package rate pending'
                : specialDateRequired ? 'Choose a marked date' : `Rs. ${formatRupees(selectedPujaPrice)}/-`}</strong>
              </div>
              <button
                type="button"
                className="puja-option-dialog__continue"
                disabled={specialDateRequired || specialDayGateActive}
                aria-describedby="puja-option-continue-status"
                data-testid={`${detailsDialogOptionId}-puja-continue`}
                onClick={event => {
                  const dialog = event.currentTarget.closest<HTMLElement>('[role="dialog"]');
                  if (dialog) {
                    const bounds = dialog.getBoundingClientRect();
                    setArpanDialogBounds({ width: bounds.width, height: bounds.height });
                  }
                  setDialogStep('arpan');
                }}
              >
                Continue
              </button>
            </div>
            <p id="puja-option-continue-status" className="puja-option-dialog__status">
              Continue opens the Arpan details area only; no booking or payment is submitted.
            </p>
          </>
        ) : dialogStep === 'arpan' ? (
          <>
            <DialogDescription className="sr-only">
              Choose optional Arpan offerings and review the updated total. No payment is taken.
            </DialogDescription>
            <div className="puja-arpan-page__header">
              <button
                type="button"
                className="puja-arpan-page__back"
                onClick={() => setDialogStep('details')}
                data-testid="puja-arpan-back"
              >
                <span aria-hidden="true">←</span> Back
              </button>
              <DialogTitle className="puja-arpan-page__title">Add Arpan to your Puja</DialogTitle>
            </div>
            <div className="puja-arpan-page__scroll" data-testid="puja-arpan-content">
              <section className="puja-arpan-offering" aria-label="Basic Arpan Basket offering">
                <img
                  className="puja-arpan-offering__image puja-arpan-offering__image--artwork"
                  src="/visuals/debi-sakti-basic-arpan-basket-user.jpg"
                  alt="User-supplied DEBI SAKTI Basic Arpan Basket artwork with embedded title"
                  data-testid="puja-arpan-basic-image"
                />
                <div className="puja-arpan-offering__heading">
                  <div>
                    <strong className="puja-arpan-offering__price">
                      Stated worth Rs.275/-
                      {basicArpanComplimentaryQuantity > 0
                        ? ` · ${basicArpanComplimentaryQuantity} included with this package`
                        : ''}
                    </strong>
                    <p className="puja-arpan-offering__unit-price">
                      {basicArpanComplimentaryQuantity > 0 ? 'Additional basket' : 'Basket'}: {basicArpanExtraPriceFor === null
                        ? 'current price unavailable'
                        : `Rs.${formatRupees(basicArpanExtraPriceFor)}/- each${specialPricingActive ? ' · provisional' : ''}`}
                    </p>
                  </div>
                  <div className="puja-arpan-offering__quantity">
                    <label htmlFor="puja-arpan-basic-quantity">Paid/additional basket quantity</label>
                    <input
                      id="puja-arpan-basic-quantity"
                      type="number"
                      min={0}
                      max={maxPaidBasicArpanQuantity}
                      step={1}
                      inputMode="numeric"
                      value={Number.isFinite(basicArpanQuantity) ? basicArpanQuantity : ''}
                      disabled={specialDayGateActive || basicArpanExtraUnitPrice === null}
                      aria-label={basicArpanComplimentaryQuantity > 0
                        ? `Basic Arpan Basket paid/additional quantity, ${basicArpanComplimentaryQuantity} basket included`
                        : 'Basic Arpan Basket paid quantity; set zero for none'}
                      aria-invalid={!Number.isInteger(basicArpanQuantity)
                        || basicArpanQuantity < 0
                        || basicArpanQuantity > maxPaidBasicArpanQuantity}
                      onChange={event => setBasicArpanQuantity(
                        event.target.value === '' ? Number.NaN : Number(event.target.value),
                      )}
                      data-testid="puja-arpan-basic-quantity"
                    />
                  </div>
                </div>
                <p className="puja-arpan-offering__quantity-help">
                  {basicArpanComplimentaryQuantity > 0
                    ? 'Family and Big Family packages include one basket. Set additional quantity to zero to keep only the included basket.'
                    : 'Single and Couple packages do not include a complimentary basket. Set quantity to zero for none, or choose paid baskets.'}
                  {' '}{arpanPricingLoadError}
                </p>
                <div className="puja-arpan-offering__contains">
                  <h3>Contains</h3>
                  <ul>
                    <li>a) flowers mostly red hibiscus, marigold &amp; Bilva Patra.</li>
                    <li>b) Incense &amp; Diya</li>
                    <li>c) Red dye and Vermilion (Alta &amp; Sindoor)</li>
                    <li>d) Prasad</li>
                  </ul>
                </div>
              </section>

              <section className="puja-arpan-offering" aria-label="Pranami Arpan contribution">
                <img
                  className="puja-arpan-offering__image puja-arpan-offering__image--artwork"
                  src="/visuals/pranami-arpan-pujariji-user.jpg"
                  alt="User-supplied Pranami Arpan to Pujariji artwork with embedded title"
                  data-testid="puja-arpan-pranami-image"
                />
                <div className="puja-arpan-offering__heading">
                  <div>
                    <p className="puja-arpan-offering__minimum">
                      Min. {formatRupees(pranamiMinimum)}/-{specialPricingActive ? ' · provisional' : ''}
                    </p>
                  </div>
                </div>
                <label className="puja-arpan-offering__amount-label">
                  <span className="puja-arpan-offering__amount-control">
                    <span aria-hidden="true">Rs.</span>
                    <input
                      type="number"
                      min={pranamiMinimum}
                      step="1"
                      inputMode="numeric"
                      value={pranamiAmount}
                      disabled={specialDayGateActive}
                      onChange={event => setPranamiAmount(event.target.value)}
                      aria-label="Pranami amount in rupees"
                      aria-describedby="puja-arpan-pranami-help"
                      aria-invalid={!pranamiAmountValid}
                       onInvalid={event => event.currentTarget.setCustomValidity(`Enter at least Rs.${formatRupees(pranamiMinimum)}/- in whole rupees or leave this field blank.`)}
                      onInput={event => event.currentTarget.setCustomValidity('')}
                      data-testid="puja-arpan-pranami-amount"
                    />
                  </span>
                </label>
                <p className="puja-arpan-offering__livelihood">
                  This contribution helps Pujariji to earn his livelihood
                </p>
                <p className="puja-arpan-offering__quantity-help">
                  Amount-based contribution; a product quantity does not apply.
                </p>
                <p
                  id="puja-arpan-pranami-help"
                  className={pranamiAmountValid ? 'puja-arpan-offering__help' : 'puja-arpan-offering__help is-invalid'}
                  role={pranamiAmountValid ? undefined : 'alert'}
                >
                  {!pranamiAmountValid && `Enter at least Rs.${formatRupees(pranamiMinimum)}/- in whole rupees or leave this field blank.`}
                </p>
              </section>

              <div className="puja-arpan-page__segment" data-testid="puja-arpan-second-segment">
                {additionalFixedArpanOfferings.map(offering => {
                  const quantity = additionalArpanQuantities[offering.id] ?? 0;
                  const isSelected = quantity > 0;
                  const titleId = `puja-arpan-additional-${offering.id}-title`;
                  const hasArtworkTitle = [
                    'red-garland',
                    'mustard-oil',
                    'black-sesame-urad-oil',
                    'coconut',
                    'fruit-basket',
                    'sweet-prasad',
                    'bhog',
                    'bastra-shari',
                  ].includes(offering.id);
                  return (
                    <section
                      key={offering.id}
                      className={`puja-arpan-offering puja-arpan-offering--selectable${isSelected ? ' is-selected' : ''}`}
                      aria-labelledby={hasArtworkTitle ? undefined : titleId}
                      aria-label={hasArtworkTitle ? `${offering.name} offering` : undefined}
                    >
                      {offering.id === 'red-garland' ? (
                        <img
                          className="puja-arpan-offering__image puja-arpan-offering__image--artwork"
                          src="/visuals/arpan-red-garland-user.jpg"
                          alt="User-supplied Red Garland artwork with embedded title"
                          width={2304}
                          height={1008}
                          loading="lazy"
                          decoding="async"
                          data-testid="puja-arpan-red-garland-image"
                        />
                      ) : offering.id === 'mustard-oil' ? (
                        <img
                          className="puja-arpan-offering__image puja-arpan-offering__image--artwork"
                          src="/visuals/arpan-mustard-oil-user.jpg"
                          alt="User-supplied Mustard Oil Arpan artwork with embedded title"
                          width={2304}
                          height={1008}
                          loading="lazy"
                          decoding="async"
                          data-testid="puja-arpan-mustard-oil-image"
                        />
                      ) : offering.id === 'black-sesame-urad-oil' ? (
                        <img
                          className="puja-arpan-offering__image puja-arpan-offering__image--artwork"
                          src="/visuals/arpan-black-sesame-urad-oil-user.jpg"
                          alt="User-supplied Black Sesame Seeds, Black Urad and Mustard Oil Arpan artwork with embedded title"
                          width={2304}
                          height={1008}
                          loading="lazy"
                          decoding="async"
                          data-testid="puja-arpan-black-sesame-urad-oil-image"
                        />
                      ) : offering.id === 'coconut' ? (
                        <img
                          className="puja-arpan-offering__image puja-arpan-offering__image--artwork"
                          src="/visuals/arpan-coconut-user.jpg"
                          alt="User-supplied Arpan Coconut artwork with embedded title"
                          width={2304}
                          height={1008}
                          loading="lazy"
                          decoding="async"
                          data-testid="puja-arpan-coconut-image"
                        />
                      ) : offering.id === 'fruit-basket' ? (
                        <img
                          className="puja-arpan-offering__image puja-arpan-offering__image--artwork"
                          src="/visuals/arpan-fruit-basket-user.jpg"
                          alt="User-supplied Arpan Fruits artwork with embedded title"
                          width={2304}
                          height={1008}
                          loading="lazy"
                          decoding="async"
                          data-testid="puja-arpan-fruit-basket-image"
                        />
                      ) : offering.id === 'sweet-prasad' ? (
                        <img
                          className="puja-arpan-offering__image puja-arpan-offering__image--artwork"
                          src="/visuals/arpan-sweet-prasad-user.jpg"
                          alt="User-supplied Arpan Sweets artwork with embedded title"
                          width={2304}
                          height={1008}
                          loading="lazy"
                          decoding="async"
                          data-testid="puja-arpan-sweet-prasad-image"
                        />
                      ) : offering.id === 'bhog' ? (
                        <img
                          className="puja-arpan-offering__image puja-arpan-offering__image--artwork"
                          src="/visuals/arpan-bhog-user.jpg"
                          alt="User-supplied Arpan Bhog artwork with embedded title"
                          width={2304}
                          height={1008}
                          loading="lazy"
                          decoding="async"
                          data-testid="puja-arpan-bhog-image"
                        />
                      ) : offering.id === 'bastra-shari' ? (
                        <img
                          className="puja-arpan-offering__image puja-arpan-offering__image--artwork"
                          src="/visuals/arpan-bastra-shari-user.jpg"
                          alt="User-supplied Arpan Bastra artwork with embedded title"
                          width={2304}
                          height={1008}
                          loading="lazy"
                          decoding="async"
                          data-testid="puja-arpan-bastra-shari-image"
                        />
                      ) : (
                        <div
                          className="puja-arpan-offering__image"
                          role="img"
                          aria-label="Offering artwork slot"
                        >
                          <span>Artwork slot</span>
                        </div>
                      )}
                      <div className="puja-arpan-offering__heading">
                        <div>
                          {!hasArtworkTitle && (
                            <h2 id={titleId}>{offering.number}. {offering.name}</h2>
                          )}
                          <strong className="puja-arpan-offering__price">Rs.{formatRupees(cataloguePriceFor(offering.price))}/- each</strong>
                        </div>
                        <div className="puja-arpan-offering__quantity">
                          <label htmlFor={`puja-arpan-quantity-${offering.id}`}>Quantity</label>
                          <input
                            id={`puja-arpan-quantity-${offering.id}`}
                            type="number"
                            min={0}
                            max={arpanMaxItemQuantity}
                            step={1}
                            inputMode="numeric"
                            value={Number.isFinite(quantity) ? quantity : ''}
                            disabled={specialDayGateActive}
                            aria-label={`${offering.name} quantity`}
                            aria-invalid={!Number.isInteger(quantity)
                              || quantity < 0
                              || quantity > arpanMaxItemQuantity}
                            onChange={event => setAdditionalArpanQuantities(current => ({
                              ...current,
                              [offering.id]: event.target.value === ''
                                ? 0
                                : Number(event.target.value),
                            }))}
                            data-testid={`puja-arpan-quantity-${offering.id}`}
                          />
                        </div>
                      </div>
                      {'note' in offering && offering.note && (
                        <p className="puja-arpan-offering__note">{offering.note}</p>
                      )}
                    </section>
                  );
                })}

                <div className="puja-arpan-page__continue-wrap">
                  <button
                    type="button"
                    className="puja-option-dialog__continue puja-arpan-page__continue"
                    disabled={specialDayGateActive}
                    onClick={() => setDialogStep('seva')}
                    data-testid="puja-arpan-continue-seva"
                  >
                    Continue
                  </button>
                  <span className="puja-option-dialog__status">
                    Continue opens the Dan/Seva selection step only; no booking or payment is submitted.
                  </span>
                </div>
              </div>
            </div>
            <div className="puja-arpan-page__total" data-testid="puja-arpan-total" aria-live="polite">
              <div className="puja-arpan-page__total-amount">
                <span>{specialPricingActive ? 'Provisional total' : 'Total offering'}</span>
                <strong>{scheduledPricePending ? 'Package rate pending' : `Rs. ${formattedArpanTotal}/-`}</strong>
              </div>
              <span className="puja-arpan-page__total-note">Selection only · no payment has been made.</span>
            </div>
          </>
        ) : (
          <>
            <div className="puja-arpan-page__header">
              <button
                type="button"
                className="puja-arpan-page__back"
                onClick={() => setDialogStep('arpan')}
                data-testid="puja-seva-back"
              >
                <span aria-hidden="true">←</span> Back
              </button>
              <DialogTitle className="puja-arpan-page__title">Choose Your Dan/Seva</DialogTitle>
            </div>
            <div className="puja-arpan-page__scroll puja-seva-page__scroll" data-testid="puja-seva-content">
              <section
                className={`puja-arpan-offering puja-arpan-offering--selectable${jeevaSevaSelected ? ' is-selected' : ''}`}
                aria-label="Jeeva Seva offering"
              >
                <img
                  className="puja-arpan-offering__image puja-arpan-offering__image--artwork"
                  src="/visuals/jeeva-seva-user.jpg"
                  alt="User-supplied Jeeva Seva artwork with embedded title"
                  width={2304}
                  height={1008}
                  loading="lazy"
                  decoding="async"
                  data-testid="puja-seva-jeeva-image"
                />
                <div className="puja-arpan-offering__heading">
                  <div>
                    <strong className="puja-arpan-offering__price">Rs.{formatRupees(cataloguePriceFor(fixedDanSevaOfferings[0].price))}/-</strong>
                  </div>
                  <label className="puja-arpan-offering__select puja-arpan-offering__select--additional">
                    <input
                      type="checkbox"
                      checked={jeevaSevaSelected}
                      disabled={specialDayGateActive}
                      onChange={event => setJeevaSevaSelected(event.target.checked)}
                      aria-label="Select Jeeva Seva"
                      data-testid="puja-seva-jeeva-toggle"
                    />
                    <span>Add service</span>
                  </label>
                </div>
              </section>

              <section
                className={`puja-arpan-offering puja-arpan-offering--selectable${prasadSevaSelected ? ' is-selected' : ''}`}
                aria-label="Prasad Seva offering"
              >
                <img
                  className="puja-arpan-offering__image puja-arpan-offering__image--artwork"
                  src="/visuals/prasad-seva-user.jpg"
                  alt="User-supplied Anna Seva artwork with embedded title, shown in the Prasad Seva slot"
                  width={2304}
                  height={1008}
                  loading="lazy"
                  decoding="async"
                  data-testid="puja-seva-prasad-image"
                />
                <div className="puja-arpan-offering__heading">
                  <div>
                    <strong className="puja-arpan-offering__price">Rs.{formatRupees(cataloguePriceFor(fixedDanSevaOfferings[1].price))}/-</strong>
                  </div>
                  <label className="puja-arpan-offering__select puja-arpan-offering__select--additional">
                    <input
                      type="checkbox"
                      checked={prasadSevaSelected}
                      disabled={specialDayGateActive}
                      onChange={event => setPrasadSevaSelected(event.target.checked)}
                      aria-label="Select Prasad Seva"
                      data-testid="puja-seva-prasad-toggle"
                    />
                    <span>Add service</span>
                  </label>
                </div>
              </section>

              <section className="puja-arpan-offering" aria-labelledby="puja-seva-dan-title">
                <img
                  className="puja-arpan-offering__image puja-arpan-offering__image--artwork"
                  src="/visuals/dan-viksha-user.jpg"
                  alt="User-supplied Dan/Viksha artwork with embedded title"
                  width={2304}
                  height={1008}
                  loading="lazy"
                  decoding="async"
                  data-testid="puja-seva-dan-image"
                />
                <div className="puja-arpan-offering__heading">
                  <div>
                    <h2 id="puja-seva-dan-title">3. Dan/ Viksha</h2>
                  </div>
                </div>
                <label className="puja-arpan-offering__amount-label">
                  <span>Enter contribution amount</span>
                  <span className="puja-arpan-offering__amount-control">
                    <span aria-hidden="true">Rs.</span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      inputMode="decimal"
                      value={danVikshaAmount}
                      disabled={specialDayGateActive}
                      onChange={event => setDanVikshaAmount(event.target.value)}
                      aria-label="Dan/ Viksha amount in rupees"
                      aria-describedby="puja-seva-dan-help"
                      aria-invalid={!danVikshaAmountValid}
                      onInvalid={event => event.currentTarget.setCustomValidity('Enter zero or a positive amount with up to two decimal places.')}
                      onInput={event => event.currentTarget.setCustomValidity('')}
                      data-testid="puja-seva-dan-amount"
                    />
                  </span>
                </label>
                <p
                  id="puja-seva-dan-help"
                  className={danVikshaAmountValid ? 'puja-arpan-offering__help' : 'puja-arpan-offering__help is-invalid'}
                  role={danVikshaAmountValid ? undefined : 'alert'}
                >
                  {!danVikshaAmountValid && 'Enter zero or a positive amount with up to two decimal places; negative amounts are not accepted.'}
                </p>
              </section>
            </div>
            <div className="puja-arpan-page__total puja-arpan-page__total--seva" data-testid="puja-seva-total" aria-live="polite">
              <div className="puja-arpan-page__total-amount">
                <span>{specialPricingActive ? 'Provisional total' : 'Total offering'}</span>
                <strong>{scheduledPricePending ? 'Package rate pending' : `Rs. ${formattedFinalTotal}/-`}</strong>
                <button
                  type="button"
                  className="puja-seva-page__continue"
                  disabled={specialDayGateActive || !danVikshaAmountValid}
                  onClick={() => {
                    if (detailsDialogOptionId !== null) {
                      setCompletedPujaOptionId(detailsDialogOptionId);
                    }
                    setDetailsDialogOptionId(null);
                    setDialogStep('details');
                    setArpanDialogBounds(null);
                  }}
                  data-testid="puja-seva-complete"
                >
                  Continue
                </button>
              </div>
              <span className="puja-arpan-page__total-note">Selection only · no payment has been made.</span>
            </div>
          </>
        )}
      </DialogContent>
    )}
    </Dialog>
    </>
  );
}
