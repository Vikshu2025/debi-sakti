import { Link } from 'wouter';
import { ArrowRight, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import OccasionBanner from './OccasionBanner';
import { getDailyReflection } from '../home-content';
import { entities } from '../data';
import { kaliPujaEvent, daysUntilEvent } from '../event-calendar';
import { PromotionSlot } from './PromotionSlot';
import { specimenPromotions } from './specimen-promotions';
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
  const [soundPlaying, setSoundPlaying] = useState(false);
  const basePath = import.meta.env?.BASE_URL ?? '/';
  const audioSrc = `${basePath.endsWith('/') ? basePath : `${basePath}/`}audio/shankh-dhwani.wav`;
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
  return (
    <div className="dh">
      <section className="dh-welcome dh-band">
        <div className="wrap">
          <div className="dh-welcome__main">
            <div className="dh-welcome__copy">
              <p className="eyebrow">দেবী শক্তি · देवी शक्ति · THE DIVINE WITHIN</p>
              <h1>What are you looking for?</h1>
              <p className="dh-tagline">{tagline}</p>
              <button className="dh-sound" type="button" onClick={toggleSound} aria-label={soundPlaying ? 'Pause synthesized Shankh Dhwani' : 'Play synthesized Shankh Dhwani'} data-testid="button-shankh-audio">
                {soundPlaying ? <VolumeX size={17} aria-hidden="true" /> : <Volume2 size={17} aria-hidden="true" />}
                <span>{soundPlaying ? 'Pause Shankh Dhwani' : 'Play Shankh Dhwani'}</span>
              </button>
              <audio ref={audioRef} src={audioSrc} preload="auto" aria-hidden="true" onEnded={() => setSoundPlaying(false)} />
              <p className="dh-lead">Welcome, devotee. Sit with the traditions of Devi at your own pace: sacred places, festivals and living practice, from India to the world.</p>
            </div>
            <div className="dh-cosmos" aria-hidden="true">
              <span className="dh-cosmos__orbit dh-cosmos__orbit--outer" />
              <span className="dh-cosmos__orbit dh-cosmos__orbit--inner" />
              <span className="dh-cosmos__star dh-cosmos__star--one" />
              <span className="dh-cosmos__star dh-cosmos__star--two" />
              <svg className="dh-cosmos__figure" viewBox="0 0 440 500" fill="none" role="presentation">
                <defs>
                  <linearGradient id="shakti-flow" x1="220" y1="76" x2="220" y2="436" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#F5DFA9" />
                    <stop offset=".46" stopColor="#D79D8E" />
                    <stop offset="1" stopColor="#8F4267" />
                  </linearGradient>
                  <radialGradient id="shakti-core" cx="0" cy="0" r="1" gradientTransform="matrix(0 173 -134 0 220 219)" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#FFF1C8" stopOpacity=".92" />
                    <stop offset=".54" stopColor="#EFC495" stopOpacity=".55" />
                    <stop offset="1" stopColor="#B25D75" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <path d="M220 55c-27 41-62 66-95 89-44 31-69 73-65 119 5 54 54 73 75 112 16 29 20 54 12 83 31-20 54-42 73-72 19 30 42 52 73 72-8-29-4-54 12-83 21-39 70-58 75-112 4-46-21-88-65-119-33-23-68-48-95-89Z" fill="url(#shakti-core)" />
                <path d="M220 61c-24 57-66 91-102 126-38 38-42 82-17 119 21 31 57 50 67 101m52-346c24 57 66 91 102 126 38 38 42 82 17 119-21 31-57 50-67 101" stroke="url(#shakti-flow)" strokeWidth="3" strokeLinecap="round" />
                <path d="M220 89c-14 61-17 113 0 158 17-45 14-97 0-158Zm0 159c-31 35-51 76-52 126m52-126c31 35 51 76 52 126m-52-126v157" stroke="#9C5B68" strokeOpacity=".72" strokeWidth="2" strokeLinecap="round" />
                <path d="M124 193c30 7 61 20 96 55 35-35 66-48 96-55m-225 58c43 5 87 30 129 78 42-48 86-73 129-78" stroke="#B67874" strokeOpacity=".72" strokeWidth="1.5" />
                <circle cx="220" cy="219" r="10" fill="#FFF1C8" fillOpacity=".84" />
              </svg>
              <span className="dh-cosmos__caption">A living presence · beyond form</span>
            </div>
          </div>
          <div className="dh-discover">
            <nav className="dh-paths" aria-label="What are you looking for?">
              <Link className="dh-path" href="/devis" data-testid="link-home-path-deity"><span className="dh-path__index" aria-hidden="true">01</span><span>Deity</span><ArrowRight size={17} aria-hidden="true" /></Link>
              <Link className="dh-path" href="/sacred-temples" data-testid="link-home-path-temple"><span className="dh-path__index" aria-hidden="true">02</span><span>Temple</span><ArrowRight size={17} aria-hidden="true" /></Link>
              <Link className="dh-path" href="/puja-seva" data-testid="link-home-path-puja"><span className="dh-path__index" aria-hidden="true">03</span><span>Puja</span><ArrowRight size={17} aria-hidden="true" /></Link>
              <Link className="dh-path" href="/puja-seva#arpan" data-testid="link-home-path-arpan"><span className="dh-path__index" aria-hidden="true">04</span><span>Arpan</span><ArrowRight size={17} aria-hidden="true" /></Link>
              <Link className="dh-path" href="/puja-seva#personal-remedy" data-testid="link-home-path-remedy"><span className="dh-path__index" aria-hidden="true">05</span><span>Personal Remedy</span><ArrowRight size={17} aria-hidden="true" /></Link>
              <Link className="dh-path" href="/ai-sevak" data-testid="link-home-path-sevak"><span className="dh-path__index" aria-hidden="true">06</span><span>Ask Sevak</span><ArrowRight size={17} aria-hidden="true" /></Link>
            </nav>
          </div>
        </div>
        <div className="wrap dh-banner"><OccasionBanner language={language} now={current} /></div>
      </section>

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
