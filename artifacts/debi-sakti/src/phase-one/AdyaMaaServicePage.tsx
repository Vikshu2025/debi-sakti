import { Link } from 'wouter';
import { assetManifest } from '../asset-provenance';
import { adyaMaaInformationPath } from '../launch-menu';

const adyaProfileImage = '/visuals/maa-adya-profile-user.jpg';
const adyaProfileImageInfo = assetManifest.find(asset => asset.filename === adyaProfileImage)!;
if (!adyaProfileImageInfo) throw new Error('Maa Adya profile image provenance is missing.');

export function AdyaMaaServicePage() {
  return (
    <>
      <div className="page-hero">
        <div className="wrap">
          <figure className="tara-service-hero__image tara-profile-image">
            <img
              src={adyaProfileImage}
              alt={adyaProfileImageInfo.alt}
              width={adyaProfileImageInfo.pixels.width}
              height={adyaProfileImageInfo.pixels.height}
              decoding="async"
            />
            <figcaption>Maa Adya</figcaption>
          </figure>
          <div className="eyebrow">DEBI SAKTI · Service</div>
          <h1>Adya Maa</h1>
          <p>Service details have not yet been configured for Adya Maa.</p>
        </div>
      </div>
      <section className="section">
        <div className="wrap">
          <div className="notice" role="status">
            No approved Adya Maa service, package, price or availability is configured. Booking is unavailable.
          </div>
          <p>
            <Link className="btn btn-outline" href={adyaMaaInformationPath}>Know Your Deity</Link>
          </p>
        </div>
      </section>
    </>
  );
}
