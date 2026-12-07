import './puja-promotion-tiles.css';
import { Link } from 'wouter';
import { scheduledPujaDetailsPaths } from './scheduled-puja-details';

export const pujaPromotionTiles = [
  {
    src: '/visuals/puja-das-mahavidya-hawan-user.jpg',
    alt: 'User-supplied Das Mahavidya Puja, Hawan & Yagya artwork for Devbhoomi Rishikesh, with a selective Agrahayan date and embedded Participate invitation.',
    testId: 'puja-promotion-das-mahavidya',
    linkLabel: 'Open Das Mahavidya Puja details',
    detailPath: '/puja-seva/das-mahavidya',
  },
  {
    src: '/visuals/puja-shri-narayan-sahasranam-abhishek-yagya-user.jpg',
    alt: 'User-supplied Vishnu Sahasranam, Abhishekh & Yagya promotional artwork.',
    testId: 'puja-promotion-shri-narayan',
    linkLabel: 'Open Vishnu Sahasranam Puja details',
    detailPath: scheduledPujaDetailsPaths['vishnu-sahasranam'],
  },
  {
    src: '/visuals/puja-neel-saraswati-hawan-user.jpg',
    alt: 'User-supplied Neel Saraswati Puja, Hawan & Yagya promotional artwork.',
    testId: 'puja-promotion-neel-saraswati',
    linkLabel: 'Open Neel Saraswati Puja details',
    detailPath: scheduledPujaDetailsPaths['neel-saraswati'],
  },
  {
    src: '/visuals/puja-bagalamukhi-shatru-daman-user.jpg',
    alt: 'User-supplied Maa Bagalamukhi Shatru Daman Puja, Hawan & Yagya promotional artwork.',
    testId: 'puja-promotion-bagalamukhi',
    linkLabel: 'Open Maa Bagalamukhi Puja details',
    detailPath: scheduledPujaDetailsPaths.bagalamukhi,
  },
] as const;

export function PujaPromotionTiles() {
  return (
    <section className="puja-promotion-tiles" aria-label="Puja and Arpan offerings">
      <div className="puja-promotion-tiles__list">
        {pujaPromotionTiles.map((tile) => (
          tile.detailPath ? (
            <Link
              className="puja-promotion-tiles__link"
              href={tile.detailPath}
              aria-label={tile.linkLabel}
              key={tile.src}
              data-testid={`${tile.testId}-link`}
            >
              <figure className="puja-promotion-tiles__tile" data-testid={tile.testId}>
                <img
                  src={tile.src}
                  alt={tile.alt}
                  width={960}
                  height={1200}
                  loading="lazy"
                  decoding="async"
                />
              </figure>
            </Link>
          ) : null
        ))}
      </div>
    </section>
  );
}
