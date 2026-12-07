import './seva-dan-banner.css';
import { ThemePanelBannerImage } from './ThemePanelBannerImage';

const sevaDanBannerPath = '/visuals/seva-dan-banner-user.jpg';
const sevaDanBannerOverlayPath = '/visuals/seva-dan-banner-title-panel-theme-overlay.webp';

const sevaDanTiles = [
  {
    src: '/visuals/seva-jeeva-tile-user.jpg',
    alt: 'User-supplied Jeeva Seva artwork showing Rs. 150 and an embedded Add graphic.',
    testId: 'seva-dan-jeeva-tile',
  },
  {
    src: '/visuals/seva-anna-tile-user.jpg',
    alt: 'User-supplied Anna Seva artwork showing Rs. 250 and an embedded Add graphic.',
    testId: 'seva-dan-anna-tile',
  },
  {
    src: '/visuals/seva-dan-viksha-tile-user.jpg',
    alt: 'User-supplied Dan/Viksha artwork with an amount entry graphic and embedded Add graphic.',
    testId: 'seva-dan-viksha-tile',
  },
] as const;

export function SevaDanPage() {
  return (
    <>
      <section className="seva-dan-banner" aria-label="Seva/Dan banner">
        <h1 className="seva-dan-banner__heading">Seva/Dan</h1>
        <ThemePanelBannerImage
          src={sevaDanBannerPath}
          overlaySrc={sevaDanBannerOverlayPath}
          alt="User-supplied Seva/Dan banner artwork."
          width={2048}
          height={1152}
          fetchPriority="high"
        />
      </section>
      <section className="seva-dan-introduction" aria-label="Seva/Dan introduction">
        <figure className="seva-dan-introduction__tile">
          <img
            src="/visuals/seva-dan-introduction-user.jpg"
            alt="User-supplied Bengali Seva and Dan information tile."
            width={1024}
            height={1280}
            loading="lazy"
            decoding="async"
          />
        </figure>
      </section>
      <section className="seva-dan-offerings" aria-label="Seva and Dan offerings">
        <div className="seva-dan-offerings__list">
          {sevaDanTiles.map((tile) => (
            <figure className="seva-dan-offerings__tile" key={tile.src} data-testid={tile.testId}>
              <img
                src={tile.src}
                alt={tile.alt}
                width={1280}
                height={726}
                loading="lazy"
                decoding="async"
              />
            </figure>
          ))}
        </div>
      </section>
    </>
  );
}
