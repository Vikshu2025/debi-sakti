import { useState } from 'react';
import { Link } from 'wouter';
import { PromotionSlot, type Promotion } from './PromotionSlot';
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

export function DeityPujaBookingPage({
  deityName,
  deitySlug,
  profileImage,
  informationHref,
  promotions,
  relatedHref,
  relatedLabel,
}: DeityPujaBookingPageProps) {
  const pageTestId = `deity-booking-page-${deitySlug}`;
  const prefix = `deity-booking-${deitySlug}`;
  const [pujaCategory, setPujaCategory] = useState<'Regular' | 'Special'>('Regular');

  return (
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
          <p>
            The {deityName} service page will show approved puja and service
            choices when its catalogue and secure booking support are configured.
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
                onClick={() => setPujaCategory(category)}
              >
                {category} Puja
              </button>
            ))}
          </div>
          <Link className="btn btn-outline" href={informationHref}>Know Your Deity</Link>
        </div>
      </section>

      <section id={`${prefix}-selection`} className="tara-service-panel" aria-labelledby={`${prefix}-selection-title`}>
        <div className="tara-service-section-heading">
          <span className="eyebrow">Step 1 · Service selection</span>
          <h2 id={`${prefix}-selection-title`}>Choose a {pujaCategory.toLowerCase()} puja or service</h2>
        </div>
        <p className="tara-service-category-status" role="status" aria-live="polite">
          {pujaCategory} Puja selected. Service choices are unavailable until approved catalogue data is provided.
        </p>
        <p className="tara-service-notice" role="status">
          No approved {deityName}-specific puja, package, price or availability is configured.
          General demo catalogue entries are not assigned to this deity.
        </p>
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
          <label>
            Date
            <input type="date" disabled aria-describedby={`${prefix}-date-status`} />
            <span id={`${prefix}-date-status`} className="tara-service-field-note">
              Dates and availability are not configured.
            </span>
          </label>
          <label>
            Participants
            <input type="number" min="1" disabled aria-describedby={`${prefix}-participants-status`} />
            <span id={`${prefix}-participants-status`} className="tara-service-field-note">
              Participant limits are not configured.
            </span>
          </label>
          <label className="tara-service-fields__wide">
            Package
            <select disabled defaultValue="" aria-describedby={`${prefix}-package-status`}>
              <option value="">Not configured</option>
            </select>
            <span id={`${prefix}-package-status`} className="tara-service-field-note">
              No approved package is available to select.
            </span>
          </label>
        </div>

        <div className="tara-service-optional-grid">
          <fieldset>
            <legend>Arpan</legend>
            <p>Options are not configured.</p>
            <button type="button" disabled>Choose Arpan · unavailable</button>
          </fieldset>
          <fieldset>
            <legend>Seva</legend>
            <p>Options are not configured.</p>
            <button type="button" disabled>Choose Seva · unavailable</button>
          </fieldset>
        </div>
        <p className="tara-service-notice" role="status">
          Other service-specific choices, including Bidhi where applicable, are not configured.
        </p>
      </section>

      <section className="tara-service-panel" aria-labelledby={`${prefix}-devotee-title`}>
        <div className="tara-service-section-heading">
          <span className="eyebrow">Steps 2–3 · Devotee and purpose</span>
          <h2 id={`${prefix}-devotee-title`}>Devotee details and Sankalp / purpose</h2>
        </div>
        <p className="tara-service-notice" role="status">
          These fields are disabled. Do not enter personal or devotional information; secure
          registration and data handling are not configured.
        </p>
        <div className="tara-service-fields">
          <label>
            Devotee name
            <input type="text" disabled placeholder="Not configured" />
          </label>
          <label>
            Contact details
            <input type="text" disabled placeholder="Not configured" />
          </label>
          <label className="tara-service-fields__wide">
            Sankalp / purpose
            <textarea disabled rows={4} placeholder="Not configured" />
          </label>
        </div>
      </section>

      <section className="tara-service-panel" aria-labelledby={`${prefix}-location-title`}>
        <div className="tara-service-section-heading">
          <span className="eyebrow">Step 4 · Location</span>
          <h2 id={`${prefix}-location-title`}>Choose location and participation mode</h2>
        </div>
        <p className="tara-service-notice" role="status">
          No service-specific location or participation mode has been approved or configured.
        </p>
        <div className="tara-service-fields">
          <label>
            Location
            <select disabled defaultValue="">
              <option value="">Not configured</option>
            </select>
          </label>
          <label>
            Participation mode
            <select disabled defaultValue="">
              <option value="">Not configured</option>
            </select>
          </label>
        </div>
      </section>

      <section className="tara-service-panel" aria-labelledby={`${prefix}-review-title`}>
        <div className="tara-service-section-heading">
          <span className="eyebrow">Steps 5–8 · Review and confirmation</span>
          <h2 id={`${prefix}-review-title`}>Review and booking status</h2>
        </div>
        <p className="tara-service-notice" role="status">
          Review and booking cannot begin until approved service details and secure backend support are available.
        </p>
        <ol className="tara-service-journey">
          <li><strong>Review request</strong><span>Not configured.</span></li>
          <li><strong>Terms acceptance</strong><span>Approved service-specific terms are not configured.</span></li>
          <li><strong>Booking and payment</strong><span>Disabled; no request or transaction will be submitted.</span></li>
          <li><strong>Confirmation and updates</strong><span>No booking reference or confirmation can be issued.</span></li>
        </ol>
        <label className="tara-service-terms">
          <input type="checkbox" disabled />
          <span>Terms acceptance is unavailable until approved terms are configured.</span>
        </label>
        <div className="tara-service-total" aria-live="polite">
          <span>Bill / total</span>
          <strong>Not available</strong>
          <p>No approved prices or calculation rules are configured.</p>
        </div>
        <button type="button" className="btn" disabled aria-disabled="true" data-testid={`${prefix}-booking-unavailable`}>
          Booking &amp; payment · unavailable
        </button>
        <p className="tara-service-safety">
          No puja, package, price, date, availability, eligibility or outcome is promised.
        </p>
      </section>

      <nav className="tara-service-related" aria-label={`Related ${deityName} pages`}>
        <Link href={informationHref}>Know Your Deity: {deityName}</Link>
        <Link href={relatedHref}>{relatedLabel}</Link>
      </nav>
    </main>
  );
}
