import { Link } from 'wouter';
import { ArrowRight, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import OccasionBanner from './OccasionBanner';
import { getDailyReflection } from '../home-content';
import { entities } from '../data';
import { kaliPujaEvent, daysUntilEvent } from '../event-calendar';
import { PromotionSlot } from './PromotionSlot';
import { specimenPromotions } from './specimen-promotions';
import cosmicArtwork from '../../../../attached_assets/0_13177_1793393733930.png';
import './devotional-home.css';

export default function DevotionalHome({ language, now }: { language: string; now?: Date }) {
  const current = now ?? new Date();
  const reflection = getDailyReflection(current);
  const days = daysUntilEvent(current);
  const upcoming = days >= 0;
  const tagline = language === 'বাংলা' ? 'এক শক্তি। অনেক রূপ। এক জীবন্ত সংযোগ।'
    : language === 'हिन्दी' ? 'एक शक्ति। अनेक रूप। एक जीवंत जुड़ाव।'
    : 'One Shakti. Many Forms. A Living Connection.';
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const choicesRef = useRef<HTMLElement | null>(null);
  const enterFocusRef = useRef(false);
  const introSkippedRef = useRef(false);
  const [soundPlaying, setSoundPlaying] = useState(false);
  const [questionVisible, setQuestionVisible] = useState(false);
  const [choicesVisible, setChoicesVisible] = useState(false);
  const [skipUsed, setSkipUsed] = useState(false);
  const [showEnter, setShowEnter] = useState(false);
  const basePath = import.meta.env?.BASE_URL ?? '/';
  const audioSrc = `${basePath.endsWith('/') ? basePath : `${basePath}/`}audio/shankh-dhwani.wav`;
  const revealAll = () => {
    setQuestionVisible(true);
    setChoicesVisible(true);
  };
  const skipIntro = () => {
    introSkippedRef.current = true;
    setSkipUsed(true);
    setQuestionVisible(false);
    setChoicesVisible(true);
  };
  const toggleSound = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (soundPlaying) {
      audio.pause();
      setSoundPlaying(false);
      return;
    }
    try {
      if (audio.ended) audio.currentTime = 0;
      await audio.play();
      setSoundPlaying(true);
    } catch {
      setSoundPlaying(false);
    }
  };
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = 0.24;
    audio.play().then(() => setSoundPlaying(true)).catch(() => setSoundPlaying(false));
    return () => {
      audio.pause();
      audio.currentTime = 0;
    };
  }, []);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      revealAll();
      return;
    }
    const questionTimer = window.setTimeout(() => {
      if (!introSkippedRef.current) setQuestionVisible(true);
    }, 450);
    const choicesFallback = window.setTimeout(() => {
      if (!introSkippedRef.current) setChoicesVisible(true);
    }, 2850);
    return () => {
      window.clearTimeout(questionTimer);
      window.clearTimeout(choicesFallback);
    };
  }, []);
  useEffect(() => {
    if (!choicesVisible || !enterFocusRef.current) return;
    enterFocusRef.current = false;
    choicesRef.current?.focus();
    choicesRef.current?.scrollIntoView({ behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
  }, [choicesVisible]);
  useEffect(() => {
    let previousY = window.scrollY;
    const onScroll = () => {
      const currentY = window.scrollY;
      if (currentY < 150) setShowEnter(false);
      else if (currentY < previousY - 3) setShowEnter(true);
      else if (currentY > previousY + 3) setShowEnter(false);
      previousY = currentY;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return (
    <div className="dh">
      <section className="dh-welcome dh-band">
        <div className="dh-welcome__stage">
          <img className="dh-welcome__artwork" data-testid="img-cosmic-welcome-artwork" src={cosmicArtwork} alt="A many-armed universal Devi presence formed from galaxies, planets and radiant cosmic energy; not a specific deity." loading="eager" decoding="async" fetchPriority="high" />
          <h1 className={`dh-question${questionVisible ? ' is-visible' : ''}`} aria-label="What are you looking for?" aria-live="polite" hidden={!questionVisible}>
            {Array.from('What are you looking for?').map((character, index) => (
              <span key={`${character}-${index}`} className="dh-question__char" aria-hidden="true" style={{ animationDelay: `${index * 42}ms` }} onAnimationEnd={index === 24 ? () => setChoicesVisible(true) : undefined}>{character}</span>
            ))}
          </h1>
          {!choicesVisible && <button className="dh-skip" type="button" onClick={skipIntro}>Skip</button>}
          <nav ref={choicesRef} className={`dh-paths${skipUsed ? ' is-skipped' : ''}`} aria-label="Devotional choices" aria-hidden={!choicesVisible} tabIndex={-1} hidden={!choicesVisible}>
            <Link className="dh-path" href="/devis" data-testid="link-home-path-deity" aria-label="Deity"><span>Deity</span></Link>
            <Link className="dh-path" href="/sacred-temples" data-testid="link-home-path-temple" aria-label="Temple"><span>Temple</span></Link>
            <Link className="dh-path" href="/puja-seva" data-testid="link-home-path-puja" aria-label="Puja"><span>Puja</span></Link>
            <Link className="dh-path" href="/puja-seva#arpan" data-testid="link-home-path-arpan" aria-label="Arpan"><span>Arpan</span></Link>
            <Link className="dh-path" href="/puja-seva#personal-remedy" data-testid="link-home-path-remedy" aria-label="Remedy"><span>Remedy</span></Link>
            <Link className="dh-path" href="/ai-sevak" data-testid="link-home-path-sevak" aria-label="Sevak"><span>Sevak</span></Link>
          </nav>
        </div>
        <div className="wrap dh-welcome__details">
          <p className="eyebrow">দেবী শক্তি · देवी शक्ति · THE DIVINE WITHIN</p>
          <p className="dh-tagline">{tagline}</p>
          <button className="dh-sound" type="button" onClick={toggleSound} aria-label={soundPlaying ? 'Pause synthesized Shankh Dhwani' : 'Play synthesized Shankh Dhwani'} data-testid="button-shankh-audio">
            {soundPlaying ? <VolumeX size={17} aria-hidden="true" /> : <Volume2 size={17} aria-hidden="true" />}
            <span>{soundPlaying ? 'Pause Shankh Dhwani' : 'Play Shankh Dhwani'}</span>
          </button>
          <audio ref={audioRef} src={audioSrc} preload="auto" aria-hidden="true" onEnded={() => setSoundPlaying(false)} />
          <p className="dh-lead">Welcome, devotee. Sit with the traditions of Devi at your own pace: sacred places, festivals and living practice, from India to the world.</p>
        </div>
        <div className="wrap dh-banner"><OccasionBanner language={language} now={current} /></div>
      </section>
      {showEnter && <button className="dh-enter" type="button" onClick={() => {
        enterFocusRef.current = true;
        setChoicesVisible(true);
      }}>Enter <ArrowRight size={17} aria-hidden="true" /></button>}

      <section className="section" aria-labelledby="dh-daily">
        <div className="wrap">
          <p className="eyebrow">Daily spiritual content</p>
          <h2 id="dh-daily" className="dh-h2">Today's reflection</h2>
          <article className="dh-reflect">
            <h3>{reflection.name}</h3>
            <p>{reflection.description}</p>
            <p className="data-note">Owner-provided introductory devotional summary, not an exhaustive doctrinal definition. This is an editorial reading rotation by Kolkata calendar day, not a Panjika date or an auspicious-day association.</p>
            <Link className="btn-quiet" href={reflection.href} data-testid="link-home-reflection">Read more <ArrowRight size={14} /></Link>
          </article>
        </div>
      </section>

      <section className="section soft" aria-labelledby="dh-community">
        <div className="wrap">
          <p className="eyebrow">Bhakta community</p>
          <h2 id="dh-community" className="dh-h2">Readings devotees return to</h2>
          <p className="data-note dh-note">Illustrative editorial samples only. These are not posts, people or live activity.</p>
          <PromotionSlot promotions={specimenPromotions} />
          <div className="dh-grid">
            {entities.stories.map(s => (
              <Link key={s.name} className="card dh-card" href={s.href} data-testid={`link-home-story-${s.name.toLowerCase().replace(/\s+/g, '-')}`}>
                <span className="tag">Sample reading</span>
                <h3>{s.name}</h3>
                <p>{s.subtitle}</p>
              </Link>
            ))}
          </div>
          <p><Link className="btn-quiet" href="/community" data-testid="link-home-community">About the community <ArrowRight size={14} /></Link></p>
        </div>
      </section>

      <section className="section" aria-labelledby="dh-events">
        <div className="wrap">
          <p className="eyebrow">{upcoming ? 'Upcoming events' : 'Events'}</p>
          <h2 id="dh-events" className="dh-h2">{upcoming ? 'Gathering ahead' : 'Event archive'}</h2>
          {!upcoming && <p className="notice">No other dates are confirmed at this time. The approved event below is shown as an archive.</p>}
          <article className="dh-event">
            <span className="event-label">{kaliPujaEvent.dateLabel} · from approved brief; Panjika verification pending</span>
            <h3>{kaliPujaEvent.title}</h3>
            <p>{kaliPujaEvent.subtitle}</p>
            <p><strong>{kaliPujaEvent.supportLine}</strong></p>
            <p className="data-note">{kaliPujaEvent.venue} The Hindu Mission and Kalighat Temple are distinct institutions; no endorsement by either institution is implied.</p>
            <p className="data-note">{kaliPujaEvent.panjika}</p>
            {upcoming && <p className="data-note">{days === 0 ? 'Today by Kolkata calendar date.' : `${days} day${days === 1 ? '' : 's'} to go by calendar date.`}</p>}
            <p className="data-note">Event artwork: awaiting owner images.</p>
            <Link className="btn" href={kaliPujaEvent.href} data-testid="link-home-event-details">Event details <ArrowRight size={15} /></Link>
          </article>
        </div>
      </section>
    </div>
  );
}
