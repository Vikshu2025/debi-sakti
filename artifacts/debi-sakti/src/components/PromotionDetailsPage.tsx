import { Link } from 'wouter';
import { assetManifest } from '../asset-provenance';
import { kaliPujaPromotionPath, secondPromotionPath } from './specimen-promotions';
import './promotion-details-page.css';

export { kaliPujaPromotionPath, secondPromotionPath } from './specimen-promotions';

const originalArtworkPath = '/visuals/debi-sakti-kali-puja-mahalakshmi-promo-user.jpg';
const secondArtworkPath = '/visuals/debi-sakti-promo-specimen-2-user.jpg';

type PromotionDetailsPageProps = {
  artworkPath?: string;
  specimenDescription?: string;
  pageTitle?: string;
};

export function PromotionDetailsPage({
  artworkPath = originalArtworkPath,
  specimenDescription = 'This user-supplied artwork is shown as a promotion specimen in the Maa Tara Page A strip. It is not a verified or approved Maa Tara service.',
  pageTitle = 'Promotion details',
}: PromotionDetailsPageProps = {}) {
  const artwork = assetManifest.find(asset => asset.filename === artworkPath);
  if (!artwork) throw new Error(`Promotion artwork provenance is missing for ${artworkPath}.`);

  return (
    <main className="promotion-details-page" data-testid="promotion-details-page">
      <div className="promotion-details-page__content">
        <p className="eyebrow">Promotion details</p>
        <h1>{pageTitle}</h1>
        <figure>
          <img
            src={artworkPath}
            alt={artwork.alt}
            width={artwork.pixels.width}
            height={artwork.pixels.height}
          />
          <figcaption>{artwork.attribution}</figcaption>
        </figure>
        <div className="promotion-details-page__notice" role="status">
          <strong>Details not yet configured.</strong>
          <p>{specimenDescription}</p>
          <p>No associated service details, dates, prices, availability, or booking are configured.</p>
        </div>
        <button type="button" disabled>Booking unavailable</button>
        <Link href="/dash-mahavidya/tara">Return to Maa Tara Page A</Link>
      </div>
    </main>
  );
}

export function SecondPromotionDetailsPage() {
  return (
    <PromotionDetailsPage
      artworkPath={secondArtworkPath}
      pageTitle="Maa Bagalamukhi promotion"
      specimenDescription="This user-supplied artwork is shown as a separate promotion specimen in the Maa Tara Page A strip. It does not confirm an approved or active service."
    />
  );
}
