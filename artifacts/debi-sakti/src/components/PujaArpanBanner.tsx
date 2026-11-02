import './puja-arpan-banner.css';

export const pujaArpanBannerPath = '/visuals/puja-arpan-banner-user.jpg';

export function PujaArpanBanner() {
  return (
    <section className="puja-arpan-banner" aria-label="Puja / Arpan">
      <h1 className="puja-arpan-banner__heading">Puja / Arpan</h1>
      <img
        src={pujaArpanBannerPath}
        alt="User-supplied Puja / Arpan banner artwork."
        width={1920}
        height={1280}
        fetchPriority="high"
      />
    </section>
  );
}
