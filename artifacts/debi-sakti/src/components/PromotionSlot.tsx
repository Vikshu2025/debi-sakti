import './promotion-slot.css';

export type Promotion = {
  label: 'Advertisement' | 'Sponsored';
  title: string;
  description: string;
  href?: string;
};

/** Empty until an owner-approved promotion is configured. Never a service option. */
export function PromotionSlot({ promotions = [] }: { promotions?: readonly Promotion[] }) {
  const configuredPromotions = promotions.length
    ? promotions
    : [{ label: 'Advertisement' as const, title: 'No promotion configured.', description: '' }];

  return (
    <section className="promotion-strip" aria-label="Advertisement and sponsored promotions">
      <div className="promotion-strip__track" role="list" aria-label="Promotion tiles" tabIndex={0}>
        {configuredPromotions.map((promotion, index) => (
          <article className="promotion-strip__tile" role="listitem" key={`${promotion.label}-${promotion.title}-${index}`}>
            <span className="promotion-strip__label">{promotion.label}</span>
            <div className="promotion-strip__content">
              {promotion.href ? <a href={promotion.href}>{promotion.title}</a> : <strong>{promotion.title}</strong>}
              {promotion.description && <p>{promotion.description}</p>}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
