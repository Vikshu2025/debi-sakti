import { Link } from 'wouter';
import { assetManifest } from '../asset-provenance';
import { serviceCatalog } from '../service-catalog';
import { PromotionSlot } from './PromotionSlot';
import { kaliPujaPromotionPath, secondPromotionPath } from './PromotionDetailsPage';
import './maa-tara-service-page.css';
import { taraKnowYourDeityPath } from '../phase-one/mahavidya-content';

export const maaTaraServicePath = '/puja-seva/tara';
const taraImage = '/visuals/maa-tara-devotional-user.jpg';
const taraImageInfo = assetManifest.find(asset => asset.filename === taraImage)!;
const promotionArtworkPath = '/visuals/debi-sakti-kali-puja-mahalakshmi-promo-user.jpg';
const promotionArtwork = assetManifest.find(asset => asset.filename === promotionArtworkPath)!;
const secondPromotionArtworkPath = '/visuals/debi-sakti-promo-specimen-2-user.jpg';
const secondPromotionArtwork = assetManifest.find(asset => asset.filename === secondPromotionArtworkPath)!;
if (!taraImageInfo) throw new Error('Maa Tara image provenance is missing.');
if (!promotionArtwork) throw new Error('Promotion artwork provenance is missing.');
if (!secondPromotionArtwork) throw new Error('Second promotion artwork provenance is missing.');

export function MaaTaraServicePage() {
  const taraSpecificServices = serviceCatalog.filter(
    item => 'deity' in item && item.deity === 'Maa Tara',
  );

  return (
    <main className="tara-service-page" data-testid="maa-tara-service-page">
      <PromotionSlot promotions={[
        {
          title: 'View details for the existing user-supplied promotional artwork',
          description: '',
          href: kaliPujaPromotionPath,
          image: {
            src: promotionArtworkPath,
            alt: promotionArtwork.alt,
            width: promotionArtwork.pixels.width,
            height: promotionArtwork.pixels.height,
          },
        },
        {
          title: 'View details for the user-supplied Maa Bagalamukhi promotion',
          description: '',
          href: secondPromotionPath,
          image: {
            src: secondPromotionArtworkPath,
            alt: secondPromotionArtwork.alt,
            width: secondPromotionArtwork.pixels.width,
            height: secondPromotionArtwork.pixels.height,
          },
        },
      ]} />
      <section className="tara-service-hero" aria-labelledby="tara-service-title">
        <figure className="tara-service-hero__image">
          <img
            src={taraImage}
            alt={taraImageInfo.alt}
            width={taraImageInfo.pixels.width}
            height={taraImageInfo.pixels.height}
            decoding="async"
          />
          <figcaption>{taraImageInfo.attribution}</figcaption>
          <p className="tara-service-image-rights">
            Photographer and broader publication rights remain unknown/pending; the original upload is preserved unchanged.
          </p>
        </figure>
        <div className="tara-service-hero__content">
          <span className="eyebrow">Puja &amp; Seva · service page</span>
          <h1 id="tara-service-title">Maa Tara</h1>
          <h2>Service options</h2>
          <p>
            Service selection and booking are not available until Maa Tara-specific
            catalogue details and secure transaction support are configured.
          </p>
          <Link className="btn btn-outline" href={taraKnowYourDeityPath}>Know Your Deity</Link>
        </div>
      </section>

      <section className="tara-service-panel" aria-labelledby="tara-service-options-title">
        <div className="tara-service-section-heading">
          <span className="eyebrow">Operational journey</span>
          <h2 id="tara-service-options-title">Configure a service</h2>
        </div>

        {taraSpecificServices.length === 0 ? (
          <p className="tara-service-notice" role="status">
            Maa Tara packages are not yet configured in the central service catalogue.
            Existing catalogue entries are illustrative and are not identified as Maa Tara services.
          </p>
        ) : (
          <p className="tara-service-notice" role="status">
            Maa Tara catalogue entries are present, but live service settings still require owner review.
          </p>
        )}

        <div className="tara-service-fields">
          <label>
            Date
            <input type="date" disabled aria-describedby="tara-date-status" />
            <span id="tara-date-status" className="tara-service-field-note">Availability not configured.</span>
          </label>
          <label>
            Pax
            <input type="number" min="1" disabled aria-describedby="tara-pax-status" />
            <span id="tara-pax-status" className="tara-service-field-note">Participant limits not configured.</span>
          </label>
          <label className="tara-service-fields__wide">
            Package
            <select disabled aria-describedby="tara-package-status" defaultValue="">
              <option value="">Not configured</option>
            </select>
            <span id="tara-package-status" className="tara-service-field-note">
              No approved Maa Tara package is available to select.
            </span>
          </label>
        </div>

        <div className="tara-service-optional-grid">
          <fieldset>
            <legend>Arpan</legend>
            <p>Options not configured.</p>
            <button type="button" disabled>Choose Arpan · unavailable</button>
          </fieldset>
          <fieldset>
            <legend>Seva</legend>
            <p>Options not configured.</p>
            <button type="button" disabled>Choose Seva · unavailable</button>
          </fieldset>
        </div>

        <div className="tara-service-total" aria-live="polite">
          <span>Bill / total</span>
          <strong>Not available</strong>
          <p>Catalogue prices are illustrative/demo only; no live total can be calculated.</p>
        </div>
      </section>

      <section className="tara-service-panel" aria-labelledby="tara-service-next-title">
        <div className="tara-service-section-heading">
          <span className="eyebrow">Next steps</span>
          <h2 id="tara-service-next-title">Account, terms and confirmation</h2>
        </div>
        <ol className="tara-service-journey">
          <li><strong>Registration or sign-in</strong><span>Secure account flow not configured.</span></li>
          <li><strong>Terms acceptance</strong><span>Service-specific terms are not yet configured.</span></li>
          <li><strong>Booking and payment</strong><span>Disabled; no request or transaction will be submitted.</span></li>
          <li><strong>Confirmation or updates</strong><span>No booking reference or confirmation can be issued.</span></li>
        </ol>
        <label className="tara-service-terms">
          <input type="checkbox" disabled />
          <span>Terms acceptance is unavailable until approved service terms are configured.</span>
        </label>
        <button type="button" className="btn" disabled aria-disabled="true">
          Booking &amp; payment · unavailable
        </button>
        <p className="tara-service-safety">
          Do not enter personal, contact, health or devotional-intention information here.
          No service, ritual, availability, or outcome is promised.
        </p>
      </section>

      <nav className="tara-service-related" aria-label="Related Maa Tara pages">
        <Link href={taraKnowYourDeityPath}>Know Your Deity: Maa Tara</Link>
        <Link href="/puja-seva">Browse the general Puja &amp; Seva catalogue preview</Link>
      </nav>
    </main>
  );
}
