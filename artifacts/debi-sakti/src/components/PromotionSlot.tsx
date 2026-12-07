import './promotion-slot.css';
import { Link } from 'wouter';

export type Promotion = {
  label?: 'Advertisement' | 'Sponsored';
  title: string;
  description: string;
  href?: string;
  image?: {
    src: string;
    alt: string;
    width: number;
    height: number;
  };
};

/** Paid-status labels are optional and must only be set for confirmed paid placements. */
export function PromotionSlot({ promotions = [] }: { promotions?: readonly Promotion[] }) {
  const configuredPromotions = promotions.length
    ? promotions
    : [{ title: 'No promotion configured.', description: '' }];

  return (
    <section className="promotion-strip" aria-label="Promotional items">
      <div className="promotion-strip__track" role="list" aria-label="Promotion tiles" tabIndex={0}>
        {configuredPromotions.map((promotion, index) => (
          <article
            className={`promotion-strip__tile${promotion.image ? ' promotion-strip__tile--image' : ''}`}
            role="listitem"
            key={`${promotion.label ?? 'unlabelled'}-${promotion.title}-${index}`}
          >
            {promotion.image && promotion.href ? (
              <Link className="promotion-strip__image-link" href={promotion.href} aria-label={promotion.title}>
                <img
                  src={promotion.image.src}
                  alt={promotion.image.alt}
                  width={promotion.image.width}
                  height={promotion.image.height}
                />
              </Link>
            ) : promotion.image ? (
              <img
                className="promotion-strip__image"
                src={promotion.image.src}
                alt={promotion.image.alt}
                width={promotion.image.width}
                height={promotion.image.height}
              />
            ) : null}
            {promotion.label && <span className="promotion-strip__label">{promotion.label}</span>}
            {!promotion.image && (
              <div className="promotion-strip__content">
                {promotion.href
                  ? <Link href={promotion.href}>{promotion.title}</Link>
                  : <strong>{promotion.title}</strong>}
                {promotion.description && <p>{promotion.description}</p>}
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
