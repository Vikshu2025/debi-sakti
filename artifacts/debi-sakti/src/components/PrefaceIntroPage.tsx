import { useEffect, useRef, useState } from 'react';
import { Link } from 'wouter';
import { kaliPujaEvent } from '../event-calendar';
import './preface-intro-page.css';

export const PREFACE_BANNER_SRC = '/visuals/debi-sakti-home-welcome-user.jpg';
export const PREFACE_BANNER_ALT = 'User-supplied DEBI SAKTI welcome banner artwork with a lotus emblem and the words “From Distance to Divine.”';
export const PREFACE_BANNER_PROMOTION_IMAGE_SRC = '/visuals/preface-ganga-promotion-user.jpg';
export const PREFACE_BANNER_PROMOTION_IMAGE_ALT = 'User-supplied Maa Ganga devotional promotional artwork with embedded Bengali and English copy and contact details.';
export const PREFACE_DURGA_PUJA_IMAGE_SRC = '/visuals/recent-durga-puja-user.jpg';
export const PREFACE_DURGA_PUJA_IMAGE_ALT = 'User-supplied Durga Puja poster featuring a photograph of devotees and idols, with embedded event text.';
export const PREFACE_SUBTITLE = 'We welcome you not as a casual visitor, but as a pilgrim on the path of the Divine Mother. Through every sacred Yajna, Homa, Vedic ritual, and act of Seva, we stand with you as family—bridging the distance between your heart and Her infinite grace';
export const PREFACE_PROMO_ARTWORKS = [
  {
    src: '/visuals/preface-nabagraha-shanti-promotion-user.jpg',
    alt: 'User-supplied DEBI SAKTI promotional artwork reading “Nabagraha Shanti - Vedic Remedy for Peace & Protection”.',
    title: 'Nabagraha Shanti - Vedic Remedy for Peace & Protection',
  },
  {
    src: '/visuals/preface-rudrabhishek-promotion-user.jpg',
    alt: 'User-supplied DEBI SAKTI promotional artwork reading “Rudrabhishek - Sacred Abhishekam for Blessings & Purification”.',
    title: 'Rudrabhishek - Sacred Abhishekam for Blessings & Purification',
  },
  {
    src: '/visuals/preface-das-mahavidya-havan-promotion-user.jpg',
    alt: 'User-supplied DEBI SAKTI promotional artwork reading “Das Mahavidya Havan - Sacred Invocation for Power & Protection”.',
    title: 'Das Mahavidya Havan - Sacred Invocation for Power & Protection',
  },
] as const;
export const PREFACE_TOPICS = ['Panchang', 'Recent Planetary Transition', 'Forthcoming Events', 'Good News'] as const;
export const PREFACE_PANCHANG_IMAGE_SRC = '/visuals/preface-panchang-user.jpg';
export const PREFACE_PLANETARY_TRANSITION_IMAGE_SRC = '/visuals/preface-recent-planetary-transition-user.jpg';
export const PREFACE_FORTHCOMING_EVENTS_IMAGE_SRC = '/visuals/preface-forthcoming-events-user.jpg';
export const PREFACE_GOOD_NEWS_IMAGE_SRC = '/visuals/preface-good-news-user.jpg';
export const PREFACE_LOWER_PROMOTION_IMAGE_SRC = '/visuals/preface-shani-dosh-nivaran-puja-user.jpg';
export const PREFACE_SECOND_PROMOTION_IMAGE_SRC = '/visuals/preface-manglik-dosh-nivaran-puja-user.jpg';
export const PREFACE_THIRD_PROMOTION_IMAGE_SRC = '/visuals/preface-rahu-ketu-dosh-nivaran-puja-user.jpg';
export const PREFACE_PORTRAIT_PROMOTION_IMAGE_SRC = '/visuals/preface-bagalamukhi-shatru-daman-puja-user.jpg';
export const PREFACE_PORTRAIT_PROMOTION_IMAGE_ALT = 'User-supplied Maa Bagalamukhi Shatru Daman Puja promotional artwork, preserved in its full 3:5 frame.';
const topicRoutes: Partial<Record<typeof PREFACE_TOPICS[number], string>> = {
  Panchang: '/panchang',
  'Forthcoming Events': '/events',
};
const topicArtwork: Partial<Record<typeof PREFACE_TOPICS[number], {
  src: string;
  alt: string;
  width: number;
  height: number;
}>> = {
  Panchang: {
    src: PREFACE_PANCHANG_IMAGE_SRC,
    alt: 'User-supplied Panchang artwork depicting a reader beside an ornate zodiac wheel.',
    width: 1200,
    height: 900,
  },
  'Recent Planetary Transition': {
    src: PREFACE_PLANETARY_TRANSITION_IMAGE_SRC,
    alt: 'User-supplied planetary transition artwork depicting a zodiac wheel and planets.',
    width: 1200,
    height: 900,
  },
  'Forthcoming Events': {
    src: PREFACE_FORTHCOMING_EVENTS_IMAGE_SRC,
    alt: 'User-supplied forthcoming events artwork depicting a decorated temple and a devotional gathering.',
    width: 1200,
    height: 900,
  },
  'Good News': {
    src: PREFACE_GOOD_NEWS_IMAGE_SRC,
    alt: 'User-supplied Good News artwork depicting devotees viewing a glowing devotional scroll.',
    width: 1792,
    height: 1344,
  },
};
const promotionSlots = ['promotion-slot-1', 'promotion-slot-2', 'promotion-slot-3'];
const lowerPromotionSlots = ['lower-promotion-slot-1', 'lower-promotion-slot-2', 'lower-promotion-slot-3'];
const portraitPromotionSlots = ['portrait-promotion-slot-1', 'portrait-promotion-slot-2', 'portrait-promotion-slot-3'];

export default function PrefaceIntroPage() {
  const [pendingTopic, setPendingTopic] = useState<string | null>(null);
  const [reminderOpen, setReminderOpen] = useState(false);
  const [portraitPromotionPreviewOpen, setPortraitPromotionPreviewOpen] = useState(false);
  const portraitPromotionDialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = portraitPromotionDialogRef.current;
    if (!dialog) return;
    if (portraitPromotionPreviewOpen && !dialog.open) dialog.showModal();
    if (!portraitPromotionPreviewOpen && dialog.open) dialog.close();
  }, [portraitPromotionPreviewOpen]);
  const topicTileContent = (topic: typeof PREFACE_TOPICS[number]) => {
    const artwork = topicArtwork[topic];
    return (
      <>
        {artwork ? (
          <img
            className="preface-intro__topic-media preface-intro__topic-image"
            src={artwork.src}
            alt={artwork.alt}
            width={artwork.width}
            height={artwork.height}
            loading="lazy"
            decoding="async"
          />
        ) : (
          <span className="preface-intro__topic-media" aria-hidden="true" />
        )}
        <span className="preface-intro__topic-label">{topic}</span>
      </>
    );
  };

  return (
    <article className="preface-intro" data-testid="preface-intro-page">
      <figure className="preface-intro__banner">
        <img
          src={PREFACE_BANNER_SRC}
          alt={PREFACE_BANNER_ALT}
          width={2096}
          height={1184}
          loading="eager"
          decoding="async"
          fetchPriority="high"
        />
      </figure>
      <section className="preface-intro__banner-promotion" aria-label="Promotion below welcome banner">
        <div
          className="preface-intro__banner-promotion-slot"
          data-testid="preface-banner-promotion-slot"
        >
          <img
            className="preface-intro__banner-promotion-image"
            src={PREFACE_BANNER_PROMOTION_IMAGE_SRC}
            alt={PREFACE_BANNER_PROMOTION_IMAGE_ALT}
            width={1280}
            height={1600}
            loading="lazy"
            decoding="async"
          />
        </div>
      </section>
      <section className="preface-intro__copy" aria-label="Preface">
        <h1>{PREFACE_SUBTITLE}</h1>
      </section>
      <section className="preface-intro__reminder" aria-label="Recent events and occasions">
        <button
          className="preface-intro__reminder-button"
          type="button"
          data-testid="preface-reminder-button"
          aria-expanded={reminderOpen}
          aria-controls="preface-reminder-content"
          onClick={() => setReminderOpen(open => !open)}
        >
          Reminder
        </button>
        {reminderOpen && (
          <div className="preface-intro__reminder-content" id="preface-reminder-content">
            <h2 className="preface-intro__reminder-heading">Recent events and occasions</h2>
            <article className="preface-intro__reminder-event">
              <span className="preface-intro__reminder-status">Approved event information</span>
              <h3>{kaliPujaEvent.title}</h3>
              <p><time dateTime={kaliPujaEvent.date}>{kaliPujaEvent.dateLabel}</time></p>
              <p>{kaliPujaEvent.venue}</p>
              <p className="preface-intro__reminder-note">
                Event date and venue are from the approved event brief. Programme and Panchang
                details are still awaiting verification.
              </p>
            </article>
            <article className="preface-intro__reminder-durga" data-testid="recent-durga-puja-card">
              <img
                className="preface-intro__reminder-durga-image"
                src={PREFACE_DURGA_PUJA_IMAGE_SRC}
                alt={PREFACE_DURGA_PUJA_IMAGE_ALT}
                width={1344}
                height={1792}
                loading="lazy"
                decoding="async"
              />
            </article>
          </div>
        )}
      </section>
      <section className="preface-intro__promotions" aria-label="Promotions">
        <div className="preface-intro__promo-track" role="group" aria-label="Promotional tiles" tabIndex={0}>
          {promotionSlots.map((slot, index) => {
            const artwork = PREFACE_PROMO_ARTWORKS[index];
            return (
              <div
                className="preface-intro__promo-slot"
                key={slot}
                data-testid={slot}
                aria-label={artwork
                  ? `Promotional artwork: ${artwork.title}`
                  : `Promotion slot ${index + 1}; content not provided`}
              >
                {artwork ? (
                  <img
                    className="preface-intro__promo-image"
                    src={artwork.src}
                    alt={artwork.alt}
                    width={2448}
                    height={960}
                    loading="lazy"
                    decoding="async"
                  />
                ) : 'Promotion slot'}
            </div>
            );
          })}
        </div>
      </section>
      <section className="preface-intro__topics" aria-label="Topics">
        <div className="preface-intro__topic-grid">
          {PREFACE_TOPICS.map(topic => topicRoutes[topic] ? (
            <Link
              className="preface-intro__topic"
              href={topicRoutes[topic]!}
              key={topic}
              data-testid={`preface-topic-${topic.toLowerCase().replaceAll(' ', '-')}`}
            >
              {topicTileContent(topic)}
            </Link>
          ) : (
            <button
              className="preface-intro__topic"
              type="button"
              key={topic}
              data-testid={`preface-topic-${topic.toLowerCase().replaceAll(' ', '-')}`}
              aria-pressed={pendingTopic === topic}
              onClick={() => setPendingTopic(topic)}
            >
              {topicTileContent(topic)}
            </button>
          ))}
        </div>
        {pendingTopic && <p className="preface-intro__topic-status" role="status" aria-live="polite">{pendingTopic} content is being prepared.</p>}
      </section>
      <section className="preface-intro__promotions" aria-label="Additional promotions">
        <div className="preface-intro__promo-track" role="group" aria-label="New promotional artwork slots" tabIndex={0}>
          {lowerPromotionSlots.map((slot, index) => (
            <div
              className="preface-intro__promo-slot"
              key={slot}
              data-testid={slot}
              aria-label={index === 0
                ? 'User-supplied promotional artwork: Shani Dosh Nivaran Puja'
                : index === 1
                  ? 'User-supplied promotional artwork: Manglik Dosh Nivaran Puja'
                  : 'User-supplied promotional artwork: Rahu Ketu Dosh Nivaran Puja'}
            >
              {index === 0 || index === 1 || index === 2 ? (
                <img
                  className="preface-intro__lower-promo-image"
                  src={index === 0
                    ? PREFACE_LOWER_PROMOTION_IMAGE_SRC
                    : index === 1
                      ? PREFACE_SECOND_PROMOTION_IMAGE_SRC
                      : PREFACE_THIRD_PROMOTION_IMAGE_SRC}
                  alt={index === 0
                    ? 'User-supplied promotional artwork reading “Shani Dosh Nivaran Puja”.'
                    : index === 1
                      ? 'User-supplied promotional artwork reading “Manglik Dosh Nivaran Puja”.'
                      : 'User-supplied promotional artwork reading “Rahu Ketu Dosh Nivaran Puja”.'}
                  width={1599}
                  height={999}
                  loading="lazy"
                  decoding="async"
                />
              ) : `Artwork slot ${index + 1}`}
            </div>
          ))}
        </div>
      </section>
      <section className="preface-intro__portrait-promotions" aria-label="Portrait promotional placeholders">
        <div
          className="preface-intro__portrait-promo-track"
          role="group"
          aria-label="Three portrait promotional slots; artwork and text to be supplied"
          tabIndex={0}
        >
          {portraitPromotionSlots.map((slot, index) => (
            index === 1 ? (
              <button
                className="preface-intro__portrait-promo-slot preface-intro__portrait-promo-slot--middle"
                type="button"
                key={slot}
                data-testid={slot}
                aria-label="Open Maa Bagalamukhi Shatru Daman Puja promotional artwork preview"
                aria-haspopup="dialog"
                onClick={() => setPortraitPromotionPreviewOpen(true)}
              >
                <div className="preface-intro__portrait-promo-artwork">
                  <img
                    src={PREFACE_PORTRAIT_PROMOTION_IMAGE_SRC}
                    alt={PREFACE_PORTRAIT_PROMOTION_IMAGE_ALT}
                    width={1200}
                    height={2000}
                    loading="eager"
                    decoding="async"
                  />
                </div>
                <div className="preface-intro__portrait-promo-copy">
                  Maa Bagalamukhi Shatru Daman Puja
                </div>
              </button>
            ) : (
              <article
                className="preface-intro__portrait-promo-slot"
                key={slot}
                data-testid={slot}
                aria-label={`Portrait promotional slot ${index === 0 ? '1' : '3'}; artwork and text not provided`}
              >
                <div className="preface-intro__portrait-promo-artwork">
                  Artwork to be supplied
                </div>
                <div className="preface-intro__portrait-promo-copy">
                  Text to be supplied
                </div>
              </article>
            )
          ))}
        </div>
      </section>
      <dialog
        ref={portraitPromotionDialogRef}
        className="preface-intro__portrait-promo-dialog"
        aria-labelledby="preface-portrait-promo-dialog-title"
        onCancel={event => {
          event.preventDefault();
          setPortraitPromotionPreviewOpen(false);
        }}
        onClose={() => setPortraitPromotionPreviewOpen(false)}
      >
        <div className="preface-intro__portrait-promo-dialog-content">
          <button
            className="preface-intro__portrait-promo-dialog-close"
            type="button"
            aria-label="Close promotional artwork preview"
            onClick={() => setPortraitPromotionPreviewOpen(false)}
          >
            Close
          </button>
          <h2 id="preface-portrait-promo-dialog-title">Maa Bagalamukhi Shatru Daman Puja</h2>
          <img
            src={PREFACE_PORTRAIT_PROMOTION_IMAGE_SRC}
            alt={PREFACE_PORTRAIT_PROMOTION_IMAGE_ALT}
            width={1200}
            height={2000}
          />
        </div>
      </dialog>
    </article>
  );
}
