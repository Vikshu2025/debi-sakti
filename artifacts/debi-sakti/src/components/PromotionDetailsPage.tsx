import { Link } from 'wouter';
import { assetManifest } from '../asset-provenance';
import './promotion-details-page.css';

export const kaliPujaPromotionPath = '/promotions/kali-puja-mahalakshmi';

const artworkPath = '/visuals/debi-sakti-kali-puja-mahalakshmi-promo-user.jpg';
const artwork = assetManifest.find(asset => asset.filename === artworkPath)!;
if (!artwork) throw new Error('Promotion artwork provenance is missing.');

export function PromotionDetailsPage() {
  return (
    <main className="promotion-details-page" data-testid="promotion-details-page">
      <div className="promotion-details-page__content">
        <p className="eyebrow">Promotion details</p>
        <h1>Promotion details</h1>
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
          <p>
            This user-supplied artwork is shown as a promotion specimen in the Maa Tara Page A strip.
            It is not a verified or approved Maa Tara service.
          </p>
          <p>No associated service details, dates, prices, availability, or booking are configured.</p>
        </div>
        <button type="button" disabled>Booking unavailable</button>
        <Link href="/dash-mahavidya/tara">Return to Maa Tara Page A</Link>
      </div>
    </main>
  );
}
