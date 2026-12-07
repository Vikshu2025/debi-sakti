import './arpan-promotion-tiles.css';

export const arpanPromotionTiles = [
  {
    src: '/visuals/arpan-basic-basket-tile-user.jpg',
    alt: 'User-supplied DEBI SAKTI Arpan Basket artwork showing Rs. 275 and an embedded Add graphic.',
    testId: 'arpan-promotion-basic-basket',
  },
  {
    src: '/visuals/arpan-red-garland-tile-user.jpg',
    alt: 'User-supplied Arpan Red Garland artwork showing Rs. 150 and an embedded Add graphic.',
    testId: 'arpan-promotion-red-garland',
  },
  {
    src: '/visuals/arpan-mustard-oil-tile-user.jpg',
    alt: 'User-supplied Arpan Mustard Oil artwork showing Rs. 150 and an embedded Add graphic.',
    testId: 'arpan-promotion-mustard-oil',
  },
  {
    src: '/visuals/arpan-black-sesame-urad-mustard-tile-user.jpg',
    alt: 'User-supplied Arpan Black Sesame Seeds, Black Urad and Mustard Oil artwork showing Rs. 150 and an embedded Add graphic.',
    testId: 'arpan-promotion-black-sesame-urad-mustard',
  },
  {
    src: '/visuals/arpan-coconut-tile-user.jpg',
    alt: 'User-supplied Arpan Coconut artwork showing Rs. 150 and an embedded Add graphic.',
    testId: 'arpan-promotion-coconut',
  },
  {
    src: '/visuals/arpan-fruits-tile-user.jpg',
    alt: 'User-supplied Arpan Fruits artwork showing Rs. 250 and an embedded Add graphic.',
    testId: 'arpan-promotion-fruits',
  },
  {
    src: '/visuals/arpan-sweets-tile-user.jpg',
    alt: 'User-supplied Arpan Sweets artwork showing Rs. 250 and an embedded Add graphic.',
    testId: 'arpan-promotion-sweets',
  },
  {
    src: '/visuals/arpan-bhog-tile-user.jpg',
    alt: 'User-supplied Arpan Bhog artwork showing Rs. 350 and an embedded Add graphic.',
    testId: 'arpan-promotion-bhog',
  },
  {
    src: '/visuals/arpan-bastro-tile-user.jpg',
    alt: 'User-supplied Arpan Bastra artwork, shown as Bastro, displaying Rs. 950 and an embedded Add graphic.',
    testId: 'arpan-promotion-bastro',
  },
] as const;

export function ArpanPromotionTiles() {
  return (
    <section className="arpan-promotion-tiles" aria-label="Arpan offerings">
      <div className="arpan-promotion-tiles__list">
        {arpanPromotionTiles.map((tile) => (
          <figure
            className="arpan-promotion-tiles__tile"
            key={tile.src}
            data-testid={tile.testId}
          >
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
  );
}
