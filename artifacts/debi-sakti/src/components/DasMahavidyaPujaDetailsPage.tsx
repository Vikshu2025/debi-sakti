import { useState } from 'react';
import { Link } from 'wouter';
import { ArrowLeft, CalendarDays, ChevronRight, MapPin, Share2 } from 'lucide-react';
import { PujaSharedInformationTiles } from './PujaSharedInformationTiles';
import { PujaCountdownTimer } from './PujaCountdownTimer';
import './das-mahavidya-puja-details.css';

export const dasMahavidyaPujaPath = '/puja-seva/das-mahavidya';
export const dasMahavidyaBookingPath = `${dasMahavidyaPujaPath}/book`;
export const dasMahavidyaDesignImage = '/visuals/puja-das-mahavidya-hawan-yagya-wide-user.jpg';
export const dasMahavidyaSecondDesignImage = '/visuals/puja-das-mahavidya-ten-goddesses-wide-user.jpg';

export const dasMahavidyaDesigns = [
  {
    kind: 'image',
    id: 'design-1',
    src: dasMahavidyaDesignImage,
    alt: 'User-supplied Das Mahavidya Puja, Hawan & Yagya artwork with ten goddess figures and an ornate frame.',
    width: 1599,
    height: 999,
  },
  {
    kind: 'image',
    id: 'design-2',
    src: dasMahavidyaSecondDesignImage,
    alt: 'User-supplied Das Mahavidya artwork showing the ten Mahavidyas around the central Dasa Mahavidya title.',
    width: 1599,
    height: 999,
  },
  { kind: 'blank', id: 'design-3', number: '3' },
  { kind: 'blank', id: 'design-4', number: '4' },
] as const;

export function DasMahavidyaPujaDetailsPage() {
  const [reasonsExpanded, setReasonsExpanded] = useState(false);
  const [shareStatus, setShareStatus] = useState('');

  const sharePage = async () => {
    const shareData = {
      title: 'Das Mahavidya Puja & Yagya',
      url: window.location.href,
    };

    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(shareData);
        return;
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(shareData.url);
      setShareStatus('Link copied');
    } catch {
      setShareStatus('Sharing is unavailable on this device');
    }
  };

  return (
    <article className="das-mahavidya-detail">
      <section className="das-mahavidya-detail__designs" aria-label="Das Mahavidya Puja design carousel">
        <div className="das-mahavidya-detail__viewport" data-testid="design-viewport">
          {dasMahavidyaDesigns.map((design, index) => (
            <div
              className={`das-mahavidya-detail__slide${design.kind === 'image' ? ' das-mahavidya-detail__slide--artwork' : ''}`}
                  style={design.kind === 'image' ? { backgroundImage: `url("${design.src}")` } : undefined}
              key={design.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${dasMahavidyaDesigns.length}`}
              data-testid={`das-mahavidya-design-${index + 1}`}
            >
              {design.kind === 'image' ? (
                <img
                  src={design.src}
                  alt={design.alt}
                  width={design.width}
                  height={design.height}
                  fetchPriority={index === 0 ? 'high' : 'auto'}
                />
              ) : (
                <div className="das-mahavidya-detail__blank-design" role="img" aria-label={`Blank design ${design.number}`}>
                  <span aria-hidden="true">{design.number}</span>
                </div>
              )}
            </div>
          ))}
        </div>
        <Link
          className="das-mahavidya-detail__design-action das-mahavidya-detail__design-action--back"
          href="/puja-seva"
          aria-label="Back to Puja"
          data-testid="link-back-to-puja"
        >
          <ArrowLeft size={21} aria-hidden="true" />
        </Link>
        <button
          className="das-mahavidya-detail__design-action das-mahavidya-detail__design-action--share"
          type="button"
          aria-label="Share this Puja page"
          onClick={sharePage}
          data-testid="button-share-puja"
        >
          <Share2 size={20} aria-hidden="true" />
        </button>
        <span className="das-mahavidya-detail__share-status" role="status" aria-live="polite">
          {shareStatus}
        </span>
      </section>

      <section
        className="das-mahavidya-detail__fixed-copy"
        aria-label="Puja location and date"
        data-testid="static-tile-copy"
      >
        <p className="das-mahavidya-detail__location">
          <MapPin size={25} aria-hidden="true" />
          <strong>Devbhoomi Rishikesh</strong>
        </p>
        <p className="das-mahavidya-detail__date">
          <CalendarDays size={23} aria-hidden="true" />
          <strong>15th January 2027</strong>
        </p>
        <PujaCountdownTimer
          targetDate="2027-01-15T00:00:00+05:30"
          ariaLabel="Time remaining until 15 January 2027 in Asia/Kolkata"
        />
      </section>

      <section
        className={`das-mahavidya-detail__text-area das-mahavidya-detail__text-area--middle${reasonsExpanded ? ' is-expanded' : ''}`}
        aria-label="Reasons to perform Das Mahavidya Puja and Yagya"
        data-testid="middle-expandable-content"
      >
        <div
          className="das-mahavidya-detail__reasons-copy"
          id="das-mahavidya-reasons-copy"
          data-testid="reasons-copy"
        >
          <p className="das-mahavidya-detail__reasons-intro">
            The four major reasons to perform Das Mahavidya Puja and Yagya are holistic protection, material prosperity (Bhoga), spiritual liberation (Moksha), and inner transformation.
          </p>
          <p>
            <strong>Holistic Protection:</strong> Invoking all ten goddesses creates a complete shield against negativity, adverse energies, and major life obstacles.
          </p>
          <p>
            <strong>Material Prosperity (Bhoga):</strong> The fire ritual helps attract financial stability, career growth, and success while clearing personal stagnation.
          </p>
          <p>
            <strong>Spiritual Liberation (Moksha):</strong> Worshiping these cosmic wisdom forms removes spiritual ignorance and guides the seeker toward higher consciousness.
          </p>
          <p>
            <strong>Inner Transformation:</strong> The practice helps devotees master difficult emotions by turning fear into courage and anger into focused strength.
          </p>
        </div>
        <button
          className="das-mahavidya-detail__more"
          type="button"
          aria-expanded={reasonsExpanded}
          aria-controls="das-mahavidya-reasons-copy"
          onClick={() => setReasonsExpanded(expanded => !expanded)}
          data-testid="button-toggle-reasons"
        >
          {reasonsExpanded ? 'Less' : 'More'}
        </button>
      </section>

      <PujaSharedInformationTiles />

      <Link
        className="btn das-mahavidya-detail__participate"
        href={dasMahavidyaBookingPath}
        aria-label="Book Das Mahavidya Puja"
        data-testid="link-book-das-mahavidya"
      >
        <span>Book Puja</span>
        <ChevronRight size={28} aria-hidden="true" />
      </Link>
    </article>
  );
}
