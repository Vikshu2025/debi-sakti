import './puja-arpan-banner.css';
import { ThemePanelBannerImage } from './ThemePanelBannerImage';

export const pujaArpanBannerPath = '/visuals/puja-arpan-banner-user.jpg';
const pujaArpanBannerOverlayPath = '/visuals/puja-arpan-banner-title-panel-theme-overlay.webp';

export function PujaArpanBanner() {
  return (
    <section className="puja-arpan-banner" aria-label="Puja / Arpan">
      <h1 className="puja-arpan-banner__heading">Puja / Arpan</h1>
      <ThemePanelBannerImage
        src={pujaArpanBannerPath}
        overlaySrc={pujaArpanBannerOverlayPath}
        alt="User-supplied Puja / Arpan banner artwork."
        width={2096}
        height={1184}
        fetchPriority="high"
      />
    </section>
  );
}
