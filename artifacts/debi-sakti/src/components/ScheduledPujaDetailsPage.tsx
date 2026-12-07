import { useState } from 'react';
import { Link } from 'wouter';
import { ArrowLeft, CalendarDays, ChevronRight, MapPin, Share2 } from 'lucide-react';
import { PujaCountdownTimer } from './PujaCountdownTimer';
import { PujaSharedInformationTiles } from './PujaSharedInformationTiles';
import {
  scheduledPujaDetails,
  type ScheduledPujaDetailsSlug,
} from './scheduled-puja-details';

export function ScheduledPujaDetailsPage({
  deitySlug,
}: {
  deitySlug: ScheduledPujaDetailsSlug;
}) {
  const details = scheduledPujaDetails[deitySlug];
  const [shareStatus, setShareStatus] = useState('');

  const sharePage = async () => {
    const shareData = {
      title: `${details.deityName} Puja`,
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
    <article className="das-mahavidya-detail scheduled-puja-detail" data-testid={`scheduled-puja-details-${deitySlug}`}>
      <h1 className="sr-only">{details.deityName} Puja details</h1>
      <section
        className="das-mahavidya-detail__designs"
        aria-label={`${details.deityName} Puja artwork`}
      >
        <div className="das-mahavidya-detail__viewport" data-testid="scheduled-puja-artwork">
          <div
            className="das-mahavidya-detail__slide das-mahavidya-detail__slide--artwork"
            style={{ backgroundImage: `url("${details.artwork.src}")` }}
            role="group"
            aria-roledescription="slide"
            aria-label="1 of 1"
          >
            <img
              className={details.artwork.cropPosition ? 'scheduled-puja-detail__artwork--cropped' : undefined}
              style={details.artwork.cropPosition ? { objectPosition: details.artwork.cropPosition } : undefined}
              src={details.artwork.src}
              alt={details.artwork.alt}
              width={details.artwork.width}
              height={details.artwork.height}
              fetchPriority="high"
            />
          </div>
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
          aria-label={`Share the ${details.deityName} Puja page`}
          onClick={() => void sharePage()}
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
        aria-label={`${details.deityName} Puja location and date`}
        data-testid="static-tile-copy"
      >
        <p className="das-mahavidya-detail__location">
          <MapPin size={25} aria-hidden="true" />
          <strong>Devbhoomi Rishikesh</strong>
        </p>
        <p className="das-mahavidya-detail__date">
          <CalendarDays size={23} aria-hidden="true" />
          <strong>{details.dateLabel}</strong>
        </p>
        <PujaCountdownTimer
          targetDate={details.countdownTarget}
          ariaLabel={`Time remaining until ${details.dateLabel} in Asia/Kolkata`}
          testId={`puja-countdown-${deitySlug}`}
        />
      </section>

      <section
        className="das-mahavidya-detail__text-area das-mahavidya-detail__text-area--middle scheduled-puja-detail__blank-tile"
        aria-hidden="true"
        data-testid="blank-reasons-tile"
      />

      <PujaSharedInformationTiles />

      <Link
        className="btn das-mahavidya-detail__participate"
        href={details.bookingPath}
        aria-label={`Book ${details.deityName} Puja`}
        data-testid={`link-book-${deitySlug}`}
      >
        <span>Book Puja</span>
        <ChevronRight size={28} aria-hidden="true" />
      </Link>
    </article>
  );
}
