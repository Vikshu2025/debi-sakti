import { Link } from 'wouter';
import { ArrowRight } from 'lucide-react';
import { assetManifest } from '../asset-provenance';
import { moreDeityItems } from '../launch-menu';
import { ThemePanelBannerImage } from './ThemePanelBannerImage';
import './launch-selections.css';
import './banner-directory-tiles.css';

const deityBannerPath = '/visuals/deity-selection-banner-user.jpg';
const deityBannerOverlayPath = '/visuals/deity-selection-banner-title-panel-theme-overlay.webp';
const deityProfileImagePaths: Record<string, string | undefined> = {
  Kali: '/visuals/kali-profile-user.jpg',
  Tara: '/visuals/maa-tara-devotional-user.jpg',
  Bhavatarini: '/visuals/bhavatarini-profile-user.jpg',
  'Adya Maa': '/visuals/maa-adya-profile-user.jpg',
};

export function DeitySelectionPage() {
  return (
    <>
      <section className="deity-selection-banner" aria-label="Deity banner">
        <h1 className="deity-selection-banner__heading">Deity</h1>
        <ThemePanelBannerImage
          src={deityBannerPath}
          overlaySrc={deityBannerOverlayPath}
          alt="User-supplied Deity banner artwork."
          width={2096}
          height={1184}
          fetchPriority="high"
        />
      </section>
      <section className="section">
        <div className="wrap">
          <div className="launch-selection__grid launch-selection__grid--deity banner-directory-grid">
            {moreDeityItems.map((deity) => {
              const pageA = 'pageA' in deity ? deity.pageA : 'servicePage' in deity ? deity.servicePage : undefined;
              const pageB = 'pageB' in deity ? deity.pageB : 'information' in deity ? deity.information : undefined;
              const imagePath = deityProfileImagePaths[deity.name];
              const image = imagePath ? assetManifest.find(asset => asset.filename === imagePath) : undefined;
              if (imagePath && !image) throw new Error(`Deity tile image provenance is missing: ${imagePath}`);

              return (
                <article className="card launch-selection__card launch-selection__card--deity banner-directory-tile" key={deity.name}>
                  <div className="launch-selection__deity-identity">
                    <figure className="launch-selection__deity-image">
                      {image ? (
                        <img src={image.filename} alt={image.alt} width={image.pixels.width} height={image.pixels.height} loading="lazy" decoding="async" />
                      ) : (
                        <div className="launch-selection__deity-image-placeholder" role="img" aria-label={`Approved image for ${deity.name} has not been provided`}>
                          Image not provided
                        </div>
                      )}
                    </figure>
                    <h2>{deity.name}</h2>
                  </div>
                  <div className="card-body launch-selection__deity-content">
                    <div className="launch-selection__actions">
                      {pageA ? (
                        <Link className="btn" href={pageA} aria-label={`Book a service for ${deity.name}`}>Book Your Service</Link>
                      ) : (
                        <button type="button" className="btn" disabled aria-disabled="true">Book Your Service</button>
                      )}
                      {pageB ? (
                        <Link className="btn btn-outline" href={pageB} aria-label={`Know your deity: ${deity.name}`}>Know Your Deity <ArrowRight size={14} aria-hidden="true" /></Link>
                      ) : (
                        <span className="data-note">Deity information is not configured.</span>
                      )}
                    </div>
                    {!pageA && <p className="data-note">Service page not configured; booking is unavailable.</p>}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}

export function MoreDeitiesPage() {
  return (
    <>
      <div className="page-hero">
        <div className="wrap">
          <div className="eyebrow">DEBI SAKTI · More</div>
          <h1>More Deities</h1>
          <p>Open the existing Page A or “Know Your Deity” page where available.</p>
        </div>
      </div>
      <section className="section">
        <div className="wrap launch-selection__grid launch-selection__grid--more">
          {moreDeityItems.map((deity) => (
            <article className="card launch-selection__card" key={deity.name}>
              <div className="card-body">
                <span className="eyebrow">Deity</span>
                <h2>{deity.name}</h2>
                {'pageA' in deity ? (
                  <div className="launch-selection__actions">
                    <Link className="btn btn-outline" href={deity.pageA}>{deity.name} · Page A</Link>
                    <Link className="btn-quiet" href={deity.pageB}>Know Your Deity</Link>
                  </div>
                ) : (
                  <>
                    <Link className="btn btn-outline" href={deity.information}>Open existing information</Link>
                    <p className="data-note">{deity.unavailableNote}</p>
                  </>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
