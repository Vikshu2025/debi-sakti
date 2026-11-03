import './preface-intro-page.css';

export const PREFACE_BANNER_SRC = '/visuals/debi-sakti-home-welcome-user.jpg';
export const PREFACE_BANNER_ALT = 'User-supplied DEBI SAKTI welcome banner artwork with a lotus emblem and the words “From Distance to Divine.”';
export const PREFACE_SUBTITLE = 'We welcome you not as a casual visitor, but as a pilgrim on the path of the Divine Mother. Through every sacred Yajna, Homa, Vedic ritual, and act of Seva, we stand with you as family—bridging the distance between your heart and Her infinite grace';

export default function PrefaceIntroPage() {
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
    </article>
  );
}
