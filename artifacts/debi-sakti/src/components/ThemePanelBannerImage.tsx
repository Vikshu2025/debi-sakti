import './theme-panel-banner-image.css';

type ThemePanelBannerImageProps = {
  src: string;
  overlaySrc: string;
  alt: string;
  width: number;
  height: number;
  fetchPriority?: 'high' | 'low' | 'auto';
  className?: string;
};

export function ThemePanelBannerImage({
  src,
  overlaySrc,
  alt,
  width,
  height,
  fetchPriority,
  className,
}: ThemePanelBannerImageProps) {
  return (
    <span className="theme-panel-banner-image">
      <img
        className={className}
        src={src}
        alt={alt}
        width={width}
        height={height}
        fetchPriority={fetchPriority}
      />
      <img
        className="theme-panel-banner-image__overlay"
        src={overlaySrc}
        alt=""
        aria-hidden="true"
        width={width}
        height={height}
        decoding="async"
        fetchPriority={fetchPriority}
      />
    </span>
  );
}
