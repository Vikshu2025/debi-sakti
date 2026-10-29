import './promotion-slot.css';

export type Promotion = {
  label: 'Advertisement' | 'Sponsored';
  title: string;
  description: string;
  href?: string;
};

/** Empty until an owner-approved promotion is configured. Never a service option. */
export function PromotionSlot({ promotion }: { promotion?: Promotion }) {
  return (
    <aside className="promotion-slot" aria-label={promotion?.label ?? 'Advertisement'}>
      <span className="promotion-slot__label">{promotion?.label ?? 'Advertisement'}</span>
      {promotion ? (
        <div className="promotion-slot__content">
          {promotion.href ? <a href={promotion.href}>{promotion.title}</a> : <strong>{promotion.title}</strong>}
          <p>{promotion.description}</p>
        </div>
      ) : (
        <p className="promotion-slot__empty">No promotion configured.</p>
      )}
    </aside>
  );
}
