import { useState } from 'react';
import { Link } from 'wouter';
import './preface-intro-page.css';

export const PREFACE_BANNER_SRC = '/visuals/debi-sakti-home-welcome-user.jpg';
export const PREFACE_BANNER_ALT = 'User-supplied DEBI SAKTI welcome banner artwork with a lotus emblem and the words “From Distance to Divine.”';
export const PREFACE_SUBTITLE = 'We welcome you not as a casual visitor, but as a pilgrim on the path of the Divine Mother. Through every sacred Yajna, Homa, Vedic ritual, and act of Seva, we stand with you as family—bridging the distance between your heart and Her infinite grace';
export const PREFACE_PROMO_ARTWORK_SRC = '/visuals/preface-nabagraha-shanti-promotion-user.jpg';
export const PREFACE_PROMO_ARTWORK_ALT = 'User-supplied DEBI SAKTI promotional artwork reading “Nabagraha Shanti - Vedic Remedy for Peace & Protection”.';
export const PREFACE_TOPICS = ['Panchang', 'Recent Planetary Transition', 'Forthcoming Events', 'Good News'] as const;
const promotionSlots = ['promotion-slot-1', 'promotion-slot-2', 'promotion-slot-3'];

export default function PrefaceIntroPage() {
  const [pendingTopic, setPendingTopic] = useState<string | null>(null);
  const topicTileContent = (topic: typeof PREFACE_TOPICS[number]) => (
    <>
      <span className="preface-intro__topic-media" aria-hidden="true" />
      <span className="preface-intro__topic-label">{topic}</span>
    </>
  );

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
      <section className="preface-intro__copy" aria-label="Preface">
        <h1>{PREFACE_SUBTITLE}</h1>
      </section>
      <section className="preface-intro__promotions" aria-label="Promotions">
        <div className="preface-intro__promo-track" role="group" aria-label="Promotional tiles" tabIndex={0}>
          {promotionSlots.map((slot, index) => (
              <div
                className="preface-intro__promo-slot"
                key={slot}
                data-testid={slot}
                aria-label={index === 0
                  ? 'Promotional artwork: Nabagraha Shanti - Vedic Remedy for Peace & Protection'
                  : `Promotion slot ${index + 1}; content not provided`}
              >
                {index === 0 ? (
                  <img
                    className="preface-intro__promo-image"
                    src={PREFACE_PROMO_ARTWORK_SRC}
                    alt={PREFACE_PROMO_ARTWORK_ALT}
                    width={2448}
                    height={960}
                    loading="lazy"
                    decoding="async"
                  />
                ) : 'Promotion slot'}
            </div>
          ))}
        </div>
      </section>
      <section className="preface-intro__topics" aria-label="Topics">
        <div className="preface-intro__topic-grid">
          {PREFACE_TOPICS.map(topic => topic === 'Forthcoming Events' ? (
            <Link className="preface-intro__topic" href="/events" key={topic} data-testid="preface-topic-forthcoming-events">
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
    </article>
  );
}
