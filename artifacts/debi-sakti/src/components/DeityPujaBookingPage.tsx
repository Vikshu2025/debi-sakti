import { useState } from 'react';
import { PromotionSlot, type Promotion } from './PromotionSlot';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './ui/dialog';
import './maa-tara-service-page.css';
import './deity-puja-booking-page.css';

type ProfileImage = {
  src: string;
  alt: string;
  width: number;
  height: number;
};

type DeityPujaBookingPageProps = {
  deityName: string;
  deitySlug: string;
  profileImage: ProfileImage;
  informationHref: string;
  promotions?: readonly Promotion[];
  relatedHref: string;
  relatedLabel: string;
};

const journeySteps = [
  ['Choose Puja / service', 'No approved deity-specific service is available to select.'],
  ['Service options', 'Relevant service options are not configured.'],
  ['Devotee details', 'Secure registration is unavailable; no personal details are collected.'],
  ['Sankalp / purpose', 'Secure handling for devotional details is not configured.'],
  ['Location / participation', 'Approved locations and participation modes are not configured.'],
  ['Review request', 'A review summary cannot be prepared until service details are approved.'],
  ['Booking and payment', 'Unavailable; no request or payment will be submitted.'],
  ['Confirmation / updates', 'Confirmation and update services are not configured.'],
] as const;

type PujaIllustrationType = 'single' | 'couple' | 'family' | 'large-family';

type IllustratedPerson = {
  x: number;
  scale: number;
  clothing: string;
  accent: string;
  skin: string;
};

const regularPujaOptions = [
  { id: 'single', illustration: 'single', label: 'Single', peopleCount: '1 Person', price: '₹999/-' },
  { id: 'two-persons', illustration: 'couple', label: 'Couple', peopleCount: '2 Persons', price: '₹1,499/-' },
  { id: 'family', illustration: 'family', label: 'Family', peopleCount: '3–4 Persons', price: '₹1,899/-' },
  { id: 'large-family', illustration: 'large-family', label: 'Big Family', peopleCount: '5–6 Persons', price: '₹2,399/-' },
] as const satisfies ReadonlyArray<{
  id: string;
  illustration: PujaIllustrationType;
  label: string;
  peopleCount: string;
  price: string;
}>;

type PujaDetailsOptionId = 'single' | 'two-persons' | 'family' | 'large-family';

const additionalFixedArpanOfferings = [
  { number: 3, id: 'red-garland', name: 'Red Garland', price: 147 },
  { number: 4, id: 'mustard-oil', name: 'Mustard Oil', price: 147 },
  { number: 5, id: 'black-sesame-urad-oil', name: 'Black Sesame Seeds, Black Urad & Mustard Oil', price: 147 },
  { number: 6, id: 'coconut', name: 'Coconut', price: 147 },
  { number: 7, id: 'fruit-basket', name: 'Fruit Basket', price: 258, note: 'Contains five number of fruits including Coconut' },
  { number: 8, id: 'sweet-prasad', name: 'Sweet Prasad', price: 258 },
  { number: 9, id: 'bhog', name: 'Bhog', price: 369 },
  { number: 10, id: 'bastra-shari', name: 'Bastra (Shari)', price: 963 },
] as const;

type AdditionalFixedArpanOfferingId = typeof additionalFixedArpanOfferings[number]['id'];

type DevoteeDetails = {
  name: string;
  relationship: string;
  gotra: string;
};

type DialogBounds = {
  width: number;
  height: number;
};

type SummaryOffering = {
  id: string;
  name: string;
  amount: number;
  displayAmount?: string;
  artworkSrc?: string;
  artworkAlt?: string;
};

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
          <span className="regular-puja-summary__offering-name">{item.name}</span>
          <strong>Rs. {item.displayAmount ?? formatRupees(item.amount)}/-</strong>
        </li>
      ))}
    </ul>
  );
}

const devoteeCapacityByOption: Record<PujaDetailsOptionId, number> = {
  single: 1,
  'two-persons': 2,
  family: 4,
  'large-family': 6,
};

const emptyDevoteeDetails = (): DevoteeDetails => ({
  name: '',
  relationship: '',
  gotra: '',
});

function isCalendarDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

const pujaOptionDetails: Record<PujaDetailsOptionId, {
  heading: string;
  intro: string;
  benefits: readonly string[];
  offering: string;
}> = {
  single: {
    heading: 'Single / 1 Devotee',
    intro: 'In this group puja, the priest will recite mantras and offer samagri in your name and gotra.',
    benefits: [
      'The Puja will be performed by the Pujariji with proper procedure in your name and gotra.',
      'The Puja picture and/or video will be sent to your registered mobile number.',
      'The Puja will be conducted during an auspicious Muhurat for the best spiritual benefits.',
    ],
    offering: 'Rs. 999/-',
  },
  'two-persons': {
    heading: 'People With Spouse / 2 Devotees',
    intro: "In this group puja, the priest will recite mantras and offer samagri in your and your spouse's name and gotra.",
    benefits: [
      'The Puja will be performed by the Pujariji with proper procedure in your names and gotra.',
      'The Puja picture and/or video will be sent to your registered mobile number.',
      'The Puja will be conducted during an auspicious Muhurat for the best spiritual benefits.',
    ],
    offering: 'Rs.1,499/-',
  },
  family: {
    heading: 'Family / 4 Devotees',
    intro: 'In this group puja, the priest will recite mantras and offer samagri in the name and gotras of up to 4 family members.',
    benefits: [
      'The Puja will be performed by the Pujariji with proper procedure in all your names and gotra.',
      'The Puja picture and/or video will be sent to your registered mobile number.',
      'The Puja will be conducted during an auspicious Muhurat for the best spiritual benefits.',
    ],
    offering: 'Rs. 1,899/-',
  },
  'large-family': {
    heading: 'Big Family / up to 6 Devotees',
    intro: 'In this group puja, the priest will recite mantras and offer samagri in the name and gotras of up to 6 family members.',
    benefits: [
      'The Puja will be performed by the Pujariji with proper procedure in all your names and gotra.',
      'The Puja picture and/or video will be sent to your registered mobile number.',
      'The Puja will be conducted during an auspicious Muhurat for the best spiritual benefits.',
    ],
    offering: 'Rs.2,399/-',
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
  promotions,
}: DeityPujaBookingPageProps) {
  const pageTestId = `deity-booking-page-${deitySlug}`;
  const prefix = `deity-booking-${deitySlug}`;
  const [pujaCategory, setPujaCategory] = useState<'Regular' | 'Special'>('Regular');
  const [selectedPujaOptionId, setSelectedPujaOptionId] = useState<string | null>(null);
  const [selectedPujaDate, setSelectedPujaDate] = useState('');
  const [devoteeDetails, setDevoteeDetails] = useState<DevoteeDetails[]>([]);
  const [sankalpText, setSankalpText] = useState('');
  const [completedPujaOptionId, setCompletedPujaOptionId] = useState<PujaDetailsOptionId | null>(null);
  const [detailsDialogOptionId, setDetailsDialogOptionId] = useState<PujaDetailsOptionId | null>(null);
  const [dialogStep, setDialogStep] = useState<'details' | 'arpan' | 'seva'>('details');
  const [basicArpanSelected, setBasicArpanSelected] = useState(false);
  const [pranamiAmount, setPranamiAmount] = useState('');
  const [additionalArpanSelections, setAdditionalArpanSelections] = useState<Partial<Record<AdditionalFixedArpanOfferingId, boolean>>>({});
  const [arpanFulfilment, setArpanFulfilment] = useState<'delivered' | 'temple' | 'distressed' | null>(null);
  const [jeevaSevaSelected, setJeevaSevaSelected] = useState(false);
  const [prasadSevaSelected, setPrasadSevaSelected] = useState(false);
  const [danVikshaAmount, setDanVikshaAmount] = useState('');
  const [requestDeclarationAccepted, setRequestDeclarationAccepted] = useState(false);
  const [arpanDialogBounds, setArpanDialogBounds] = useState<DialogBounds | null>(null);
  const selectedPujaOption = regularPujaOptions.find(option => option.id === selectedPujaOptionId);
  const selectedPujaPrice = selectedPujaOption
    ? Number.parseInt(selectedPujaOption.price.replace(/\D/g, ''), 10)
    : 0;
  const enteredPranamiAmount = pranamiAmount.trim() === '' ? null : Number(pranamiAmount);
  const pranamiAmountValid = enteredPranamiAmount === null
    || (Number.isFinite(enteredPranamiAmount) && enteredPranamiAmount >= 501);
  const enteredDanVikshaAmount = danVikshaAmount.trim() === '' ? null : Number(danVikshaAmount);
  const danVikshaAmountValid = enteredDanVikshaAmount === null
    || (
      Number.isFinite(enteredDanVikshaAmount)
      && enteredDanVikshaAmount >= 0
      && Math.abs(enteredDanVikshaAmount * 100 - Math.round(enteredDanVikshaAmount * 100)) < 1e-8
    );
  const selectedArpanItems: SummaryOffering[] = [
    ...(basicArpanSelected
      ? [{ id: 'basic-arpan', name: 'Debi Sakti Basic Arpan Basket', amount: 369 }]
      : []),
    ...(enteredPranamiAmount !== null && pranamiAmountValid
      ? [{
        id: 'first-pranami',
        name: 'Pranami Arpan to Pujariji',
        amount: enteredPranamiAmount,
        displayAmount: pranamiAmount.trim(),
      }]
      : []),
    ...additionalFixedArpanOfferings
      .filter(offering => additionalArpanSelections[offering.id])
      .map(offering => ({ id: offering.id, name: offering.name, amount: offering.price })),
  ];
  const arpanSubtotal = selectedArpanItems.reduce((sum, offering) => sum + offering.amount, 0);
  const arpanTotal = selectedPujaPrice
    + arpanSubtotal;
  const selectedDanSevaItems: SummaryOffering[] = [
    ...(jeevaSevaSelected ? [{ id: 'jeeva-seva', name: 'Jeeva Seva', amount: 258 }] : []),
    ...(prasadSevaSelected ? [{ id: 'prasad-seva', name: 'Prasad Seva', amount: 963 }] : []),
    ...(enteredDanVikshaAmount !== null && enteredDanVikshaAmount > 0 && danVikshaAmountValid
      ? [{
        id: 'dan-viksha',
        name: 'Dan/ Viksha',
        amount: enteredDanVikshaAmount,
        displayAmount: danVikshaAmount.trim(),
      }]
      : []),
  ];
  const danSevaSubtotal = selectedDanSevaItems.reduce((sum, offering) => sum + offering.amount, 0);
  const finalTotal = arpanTotal + danSevaSubtotal;
  const formatRupees = (amount: number) => new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(amount);
  const formattedArpanTotal = formatRupees(arpanTotal);
  const formattedFinalTotal = formatRupees(finalTotal);
  const selectedPujaCapacity = selectedPujaOption
    ? devoteeCapacityByOption[selectedPujaOption.id as PujaDetailsOptionId]
    : 0;
  const participantSummaryRows = devoteeDetails.slice(0, selectedPujaCapacity);
  const reviewValidationIssues: string[] = [];
  if (pujaCategory !== 'Regular') {
    reviewValidationIssues.push('Special Puja options are not configured.');
  }
  if (!selectedPujaOption) {
    reviewValidationIssues.push('Select a participation package.');
  }
  if (!isCalendarDate(selectedPujaDate)) {
    reviewValidationIssues.push('Select a valid puja date.');
  }
  if (selectedPujaCapacity > 0) {
    if (participantSummaryRows.length !== selectedPujaCapacity) {
      reviewValidationIssues.push(`Enter details for all ${selectedPujaCapacity} participant rows.`);
    } else if (participantSummaryRows.some(entry =>
      !entry.name.trim() || !entry.relationship.trim() || !entry.gotra.trim(),
    )) {
      reviewValidationIssues.push('Complete each participant’s name, relationship, and gotra.');
    }
  }
  if (!arpanFulfilment) {
    reviewValidationIssues.push('Choose one Items Delivery/ Use Details option.');
  }
  if (!pranamiAmountValid) {
    reviewValidationIssues.push('Enter at least Rs.501/- for Pranami Arpan or leave that field blank.');
  }
  if (!danVikshaAmountValid) {
    reviewValidationIssues.push('Enter a valid zero or positive Dan/ Viksha amount.');
  }
  if (!requestDeclarationAccepted) {
    reviewValidationIssues.push('Confirm the booking-request declaration.');
  }
  const requestSubmissionAvailable = false;
  const participantDetailsAvailable = participantSummaryRows.some(entry =>
    [entry.name, entry.relationship, entry.gotra].some(value => value.trim() !== ''),
  );
  const showParticipantSummary = completedPujaOptionId !== null
    && completedPujaOptionId === selectedPujaOptionId
    && selectedPujaCapacity > 0
    && participantSummaryRows.length === selectedPujaCapacity
    && participantDetailsAvailable;
  const detailsDialog = detailsDialogOptionId ? pujaOptionDetails[detailsDialogOptionId] : null;

  return (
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
    <main className="tara-service-page deity-booking-page" data-testid={pageTestId}>
      <PromotionSlot promotions={promotions} />

      <section className="tara-service-hero" aria-labelledby={`${prefix}-title`}>
        <figure className="tara-service-hero__image">
          <img
            src={profileImage.src}
            alt={profileImage.alt}
            width={profileImage.width}
            height={profileImage.height}
            decoding="async"
          />
          <figcaption>{deityName}</figcaption>
        </figure>
        <div className="tara-service-hero__content">
          <span className="eyebrow">DEBI SAKTI · PUJA &amp; KRIYA</span>
          <h1 id={`${prefix}-title`}>Book Your Puja</h1>
          <h2>{deityName}</h2>
          {deitySlug === 'kali' && (
            <p>
              For many devotees, sincere prayer serves as a divine shield—granting protection from negative forces and bringing swift relief from fear and enemy-related obstacles. Through devotion, seekers receive blessings of courage, strength, and inner power to overcome adversity, ultimately paving the way for lasting overall growth and prosperity in every aspect of life.
            </p>
          )}
          <p>
            {pujaCategory === 'Regular'
              ? 'Select a participant option below. Specific puja services and secure booking are not configured.'
              : 'Special Puja service choices have not been configured.'}
          </p>
          <div className="deity-booking-category-actions" role="group" aria-label="Puja category">
            {(['Regular', 'Special'] as const).map(category => (
              <button
                key={category}
                type="button"
                className={pujaCategory === category ? 'btn' : 'btn btn-outline'}
                aria-pressed={pujaCategory === category}
                aria-controls={`${prefix}-selection`}
                data-puja-category={category.toLowerCase()}
                onClick={() => {
                  setPujaCategory(category);
                  if (category === 'Special') {
                    setSelectedPujaOptionId(null);
                    setDevoteeDetails([]);
                  }
                }}
              >
                {category} Puja
              </button>
            ))}
          </div>
        </div>
      </section>

      <section
        id={`${prefix}-selection`}
        className="tara-service-panel"
        aria-label={`${pujaCategory} Puja selection`}
      >
        {pujaCategory === 'Regular' ? (
          <>
            <label className="regular-puja-date-field">
              <span className="regular-puja-date-field__label">Select Puja Date</span>
              <span className="regular-puja-date-field__control">
                <input
                  type="date"
                  value={selectedPujaDate}
                  onChange={event => setSelectedPujaDate(event.target.value)}
                  aria-describedby={`${prefix}-date-selection-note`}
                  data-testid={`${prefix}-puja-date`}
                />
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path d="M7 2v4M17 2v4M3.5 9h17M5 4.5h14a1.5 1.5 0 0 1 1.5 1.5v13A1.5 1.5 0 0 1 19 20.5H5A1.5 1.5 0 0 1 3.5 19V6A1.5 1.5 0 0 1 5 4.5Z" />
                  <path d="M7.5 12.5h2m5 0h2m-9 4h2m5 0h2" />
                </svg>
              </span>
              <span id={`${prefix}-date-selection-note`} className="regular-puja-date-field__note">
                Date selection only; availability and booking are not confirmed.
              </span>
            </label>
            <div className="regular-puja-options" role="group" aria-label="Regular Puja participant options">
              {regularPujaOptions.map(option => (
                <button
                  key={option.id}
                  type="button"
                  className={`regular-puja-option${selectedPujaOptionId === option.id ? ' is-selected' : ''}`}
                  aria-pressed={selectedPujaOptionId === option.id}
                  aria-label={`${option.label}, ${option.peopleCount}, ${option.price}`}
                  data-testid={`regular-puja-option-${option.id}`}
                  data-devotee-capacity={devoteeCapacityByOption[option.id]}
                  onClick={() => {
                    if (selectedPujaOptionId !== option.id) setCompletedPujaOptionId(null);
                    setSelectedPujaOptionId(option.id);
                    setDevoteeDetails(existing => Array.from(
                      { length: devoteeCapacityByOption[option.id] },
                      (_, index) => existing[index] ?? emptyDevoteeDetails(),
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
                    <span className="regular-puja-option__price">{option.price}</span>
                  </span>
                </button>
              ))}
            </div>
            {showParticipantSummary && (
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
                          <dd>{entry.relationship.trim() || '—'}</dd>
                        </div>
                        <div>
                          <dt>Gotra</dt>
                          <dd>{entry.gotra.trim() || '—'}</dd>
                        </div>
                      </dl>
                    </article>
                  ))}
                </div>
              </section>
            )}
          </>
        ) : (
          <div className="tara-service-section-heading">
            <span className="eyebrow">Step 1 · Service selection</span>
            <h2>Special Puja</h2>
            <p className="tara-service-notice">Special Puja options have not been configured.</p>
          </div>
        )}
        {pujaCategory === 'Special' && (
          <p className="tara-service-notice" role="status">
            Special Puja services, prices, dates and availability are not configured. General demo catalogue entries are not assigned to this deity.
          </p>
        )}
        <div className="tara-service-fields">
          <label className="tara-service-fields__wide">
            {pujaCategory} {deityName} puja / service
            <select disabled defaultValue="" aria-describedby={`${prefix}-service-status`}>
              <option value="">Not configured</option>
            </select>
            <span id={`${prefix}-service-status`} className="tara-service-field-note">
              Service choices are unavailable until approved catalogue data is provided.
            </span>
          </label>
        </div>

        <div className="tara-service-optional-grid">
          <fieldset>
            <legend>Participation</legend>
            <div className="regular-puja-summary__items" aria-live="polite" data-testid={`${prefix}-participation-summary`}>
              {selectedPujaOption ? (
                <div className="regular-puja-summary__row">
                  <span>{selectedPujaOption.label}</span>
                  <strong>{selectedPujaOption.price}</strong>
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
          <strong>Rs. {formattedFinalTotal}/-</strong>
        </div>
      </section>

      <section
        className="regular-puja-summary"
        aria-labelledby={`${prefix}-selected-summary-title`}
        aria-live="polite"
        data-testid={`${prefix}-selected-summary`}
      >
        <h3 id={`${prefix}-selected-summary-title`}>Items Delivery/ Use Details</h3>
        <fieldset
          className="regular-puja-destination"
          aria-labelledby={`${prefix}-selected-summary-title`}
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
                onChange={() => setArpanFulfilment(value)}
              />
              <span>{label}</span>
            </label>
          ))}
        </fieldset>
        <p className="regular-puja-summary__note">Summary only · no booking or payment has been submitted.</p>
      </section>

      <section className="tara-service-panel" aria-labelledby={`${prefix}-devotee-title`}>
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
              onChange={event => setSankalpText(event.target.value)}
              placeholder="Write your Sankalp or wish here…"
              aria-describedby={`${prefix}-sankalp-note`}
              data-testid={`${prefix}-sankalp`}
            />
            <span id={`${prefix}-sankalp-note`} className="tara-service-field-note">
              Your Sankalp remains in this page’s browser state only; it is not submitted or saved to a secure booking service.
            </span>
          </label>
        </div>
      </section>

      <section className="tara-service-panel" aria-labelledby={`${prefix}-review-title`}>
        <div className="tara-service-section-heading">
          <span className="eyebrow">Step 4 · Review request</span>
          <h2 id={`${prefix}-review-title`}>Review and booking status</h2>
        </div>
        <div className="booking-review__blocker" role="status" data-testid={`${prefix}-submission-prerequisite`}>
          <strong>Booking-request submission is not available yet.</strong>
          <span>
            This app does not currently have secure devotee accounts, authorised staff access, or an approved
            service catalogue for this request. Your selections remain in this page’s browser state only.
            Nothing will be submitted or stored, no reference will be issued, and no payment will be taken.
          </span>
        </div>

        <div className="booking-review__grid">
          <section className="booking-review__card" aria-labelledby={`${prefix}-review-request`}>
            <h3 id={`${prefix}-review-request`}>Request details</h3>
            <dl className="booking-review__details">
              <div><dt>Deity</dt><dd>{deityName}</dd></div>
              <div><dt>Puja category</dt><dd>{pujaCategory} Puja</dd></div>
              <div><dt>Specific puja/service</dt><dd>Not configured</dd></div>
              <div>
                <dt>Participation package</dt>
                <dd>{selectedPujaOption
                  ? <>{selectedPujaOption.label} · {selectedPujaOption.peopleCount} · {selectedPujaOption.price}</>
                  : 'Not selected'}</dd>
              </div>
              <div>
                <dt>Requested date</dt>
                <dd>
                  {isCalendarDate(selectedPujaDate) ? selectedPujaDate : 'Not selected'}
                  <small>Preferred date only; service availability and auspiciousness have not been verified.</small>
                </dd>
              </div>
              <div>
                <dt>Items Delivery/ Use Details</dt>
                <dd>{arpanFulfilment === 'delivered'
                  ? 'Delivered to you'
                  : arpanFulfilment === 'temple'
                    ? 'Offer at Temple'
                    : arpanFulfilment === 'distressed'
                      ? 'Distressed People'
                      : 'Not selected'}</dd>
              </div>
            </dl>
          </section>

          <section className="booking-review__card" aria-labelledby={`${prefix}-review-participants`}>
            <h3 id={`${prefix}-review-participants`}>Participant details</h3>
            {selectedPujaOption && participantSummaryRows.length > 0 ? (
              <ol className="booking-review__participants">
                {participantSummaryRows.map((entry, index) => (
                  <li key={index}>
                    <strong>Participant {index + 1}</strong>
                    <span><b>Name</b>{entry.name.trim() || 'Not entered'}</span>
                    <span><b>Relationship</b>{entry.relationship.trim() || 'Not entered'}</span>
                    <span><b>Gotra</b>{entry.gotra.trim() || 'Not entered'}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="booking-review__empty">Select a participation package to review participant details.</p>
            )}
          </section>

          <section className="booking-review__card" aria-labelledby={`${prefix}-review-sankalp`}>
            <h3 id={`${prefix}-review-sankalp`}>Sankalp / purpose</h3>
            <p className="booking-review__sankalp" data-testid={`${prefix}-sankalp-review`}>
              {sankalpText.trim() || 'No Sankalp entered'}
            </p>
            <p className="booking-review__muted">This is a browser-state draft and will not be submitted.</p>
          </section>

          <section className="booking-review__card" aria-labelledby={`${prefix}-review-arpan`}>
            <h3 id={`${prefix}-review-arpan`}>Arpan</h3>
            {selectedArpanItems.length > 0 ? (
              <ul className="booking-review__items">
                {selectedArpanItems.map(item => (
                  <li key={item.id}>
                    <span>{item.name}</span>
                    <strong>Rs. {item.displayAmount ?? formatRupees(item.amount)}/-</strong>
                  </li>
                ))}
              </ul>
            ) : <p className="booking-review__empty">No Arpan selected</p>}
            <div className="booking-review__subtotal"><span>Arpan subtotal</span><strong>Rs. {formatRupees(arpanSubtotal)}/-</strong></div>
          </section>

          <section className="booking-review__card" aria-labelledby={`${prefix}-review-seva`}>
            <h3 id={`${prefix}-review-seva`}>Seva / Dan</h3>
            {selectedDanSevaItems.length > 0 ? (
              <ul className="booking-review__items">
                {selectedDanSevaItems.map(item => (
                  <li key={item.id}>
                    <span>{item.name}</span>
                    <strong>Rs. {item.displayAmount ?? formatRupees(item.amount)}/-</strong>
                  </li>
                ))}
              </ul>
            ) : <p className="booking-review__empty">No Seva selected</p>}
            <div className="booking-review__subtotal"><span>Seva / Dan subtotal</span><strong>Rs. {formatRupees(danSevaSubtotal)}/-</strong></div>
          </section>

          <section className="booking-review__card booking-review__card--total" aria-labelledby={`${prefix}-review-total`}>
            <h3 id={`${prefix}-review-total`}>Itemised total</h3>
            <div className="booking-review__subtotal">
              <span>{selectedPujaOption ? `${selectedPujaOption.label} package` : 'Participation package'}</span>
              <strong>Rs. {formatRupees(selectedPujaPrice)}/-</strong>
            </div>
            <div className="booking-review__subtotal"><span>Arpan</span><strong>Rs. {formatRupees(arpanSubtotal)}/-</strong></div>
            <div className="booking-review__subtotal"><span>Seva / Dan</span><strong>Rs. {formatRupees(danSevaSubtotal)}/-</strong></div>
            <div className="booking-review__grand-total">
              <span>Grand Total</span>
              <strong>Rs. {formattedFinalTotal}/-</strong>
            </div>
            <p className="booking-review__muted">Displayed total is calculated in this browser and has not been server-validated. It is not a charge.</p>
          </section>
        </div>

        <section className="booking-review__readiness" aria-labelledby={`${prefix}-review-readiness`}>
          <h3 id={`${prefix}-review-readiness`}>Review checks</h3>
          {reviewValidationIssues.length > 0 ? (
            <ul>
              {reviewValidationIssues.map(issue => <li key={issue}>{issue}</li>)}
            </ul>
          ) : (
            <p>Required review fields are complete in this browser. The request still cannot be submitted until secure account/staff access and approved service data are configured.</p>
          )}
        </section>

        <label className="booking-review__declaration">
          <input
            type="checkbox"
            checked={requestDeclarationAccepted}
            onChange={event => setRequestDeclarationAccepted(event.target.checked)}
            data-testid={`${prefix}-request-declaration`}
          />
          <span>
            I confirm these details are correct. I understand that this action submits a booking request for
            verification only; it is not a confirmed booking, and no payment will be taken.
          </span>
        </label>
        <p className="booking-review__terms-note">
          No approved service-specific terms are configured. This declaration does not accept or imply any such terms.
        </p>
        <div className="booking-review__statuses" aria-label="Booking and payment status">
          <div><strong>Booking status</strong><span>Not submitted · no booking record or reference exists</span></div>
          <div><strong>Payment status</strong><span>Not Paid · Payment Not Started</span></div>
        </div>
        <button
          type="button"
          className="btn"
          disabled={!requestSubmissionAvailable || reviewValidationIssues.length > 0}
          aria-describedby={`${prefix}-submit-status`}
          data-testid={`${prefix}-submit-request`}
        >
          Submit booking request
        </button>
        <p id={`${prefix}-submit-status`} className="booking-review__submit-status booking-review__muted">
          Submission stays disabled until secure user identity, authorised staff review, approved service data,
          and server-side validation and persistence are available. No payment is connected.
        </p>
      </section>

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
                Complete one row for each of the {selectedPujaCapacity} devotee entries allowed by this package.
              </p>
              <p className="regular-puja-devotees__privacy">
                These details stay on this page only; they are not submitted or saved.
              </p>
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
                      <th scope="col">Gotra</th>
                    </tr>
                  </thead>
                  <tbody>
                    {devoteeDetails.slice(0, selectedPujaCapacity).map((entry, index) => (
                      <tr key={index}>
                        <th scope="row">{index + 1}</th>
                        {([
                          ['name', 'Devotee Name'],
                          ['relationship', 'Relationship'],
                          ['gotra', 'Gotra'],
                        ] as const).map(([field, label]) => (
                          <td key={field}>
                            <input
                              type="text"
                              autoComplete="off"
                              value={entry[field]}
                              aria-label={`Devotee ${index + 1} ${label}`}
                              data-testid={`${prefix}-devotee-${index + 1}-${field}`}
                              onChange={event => {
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
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
            <div className="puja-option-dialog__footer">
              <div className="puja-option-dialog__offering">
                <span>Total offering</span>
                <strong>{detailsDialog.offering}</strong>
              </div>
              <button
                type="button"
                className="puja-option-dialog__continue"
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
                    <strong className="puja-arpan-offering__price">Rs.369/-</strong>
                  </div>
                  <label className="puja-arpan-offering__select">
                    <input
                      type="checkbox"
                      checked={basicArpanSelected}
                      onChange={event => setBasicArpanSelected(event.target.checked)}
                      data-testid="puja-arpan-basic-toggle"
                    />
                    <span>Add offering</span>
                  </label>
                </div>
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
                    <p className="puja-arpan-offering__minimum">Min. 501/-</p>
                  </div>
                </div>
                <label className="puja-arpan-offering__amount-label">
                  <span className="puja-arpan-offering__amount-control">
                    <span aria-hidden="true">Rs.</span>
                    <input
                      type="number"
                      min="501"
                      step="1"
                      inputMode="numeric"
                      value={pranamiAmount}
                      onChange={event => setPranamiAmount(event.target.value)}
                      aria-label="Pranami amount in rupees"
                      aria-describedby="puja-arpan-pranami-help"
                      aria-invalid={!pranamiAmountValid}
                      onInvalid={event => event.currentTarget.setCustomValidity('Enter at least Rs.501/- or leave this field blank.')}
                      onInput={event => event.currentTarget.setCustomValidity('')}
                      data-testid="puja-arpan-pranami-amount"
                    />
                  </span>
                </label>
                <p className="puja-arpan-offering__livelihood">
                  This contribution helps Pujariji to earn his livelihood
                </p>
                <p
                  id="puja-arpan-pranami-help"
                  className={pranamiAmountValid ? 'puja-arpan-offering__help' : 'puja-arpan-offering__help is-invalid'}
                  role={pranamiAmountValid ? undefined : 'alert'}
                >
                  {!pranamiAmountValid && 'Enter at least Rs.501/- or leave this field blank.'}
                </p>
              </section>

              <div className="puja-arpan-page__segment" data-testid="puja-arpan-second-segment">
                {additionalFixedArpanOfferings.map(offering => {
                  const isSelected = Boolean(additionalArpanSelections[offering.id]);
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
                          <strong className="puja-arpan-offering__price">Rs.{offering.price}/-</strong>
                        </div>
                        <label className="puja-arpan-offering__select puja-arpan-offering__select--additional">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            aria-label={`Select ${offering.name}`}
                            onChange={event => setAdditionalArpanSelections(current => ({
                              ...current,
                              [offering.id]: event.target.checked,
                            }))}
                            data-testid={`puja-arpan-additional-${offering.id}-toggle`}
                          />
                          <span>Add offering</span>
                        </label>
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
                <span>Total offering</span>
                <strong>Rs. {formattedArpanTotal}/-</strong>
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
                    <strong className="puja-arpan-offering__price">Rs.258/-</strong>
                  </div>
                  <label className="puja-arpan-offering__select puja-arpan-offering__select--additional">
                    <input
                      type="checkbox"
                      checked={jeevaSevaSelected}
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
                    <strong className="puja-arpan-offering__price">Rs.963/-</strong>
                  </div>
                  <label className="puja-arpan-offering__select puja-arpan-offering__select--additional">
                    <input
                      type="checkbox"
                      checked={prasadSevaSelected}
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
                <span>Total offering</span>
                <strong>Rs. {formattedFinalTotal}/-</strong>
                <button
                  type="button"
                  className="puja-seva-page__continue"
                  disabled={!danVikshaAmountValid}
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
  );
}
