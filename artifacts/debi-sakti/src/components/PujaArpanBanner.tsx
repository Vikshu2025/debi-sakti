import './puja-arpan-banner.css';

export const pujaArpanBannerPath = '/visuals/puja-arpan-banner-title-removed-user.jpg';

export type PujaOffering = 'Puja' | 'Arpan';

type PujaArpanBannerProps = {
  activeOffering: PujaOffering;
  onSelect: (offering: PujaOffering) => void;
};

export function PujaArpanBanner({ activeOffering, onSelect }: PujaArpanBannerProps) {
  return (
    <section className="puja-arpan-banner" aria-label="Puja and Arpan">
      <h1 className="puja-arpan-banner__heading">Puja and Arpan</h1>
      <div className="puja-arpan-banner__image-wrap">
        <img
          className="puja-arpan-banner__image"
          src={pujaArpanBannerPath}
          alt="User-supplied Puja and Arpan banner artwork with an empty title panel."
          width={2096}
          height={1184}
          fetchPriority="high"
        />
        <div className="puja-arpan-banner__controls" role="group" aria-label="Choose Puja or Arpan">
          {(['Puja', 'Arpan'] as const).map((offering) => (
            <button
              key={offering}
              type="button"
              className={`puja-arpan-banner__button${activeOffering === offering ? ' is-active' : ''}`}
              aria-pressed={activeOffering === offering}
              onClick={() => onSelect(offering)}
            >
              {offering}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
