import { Link } from 'wouter';
import { ArrowRight } from 'lucide-react';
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
  const h1 = language === 'বাংলা' ? 'এক শক্তি। অনেক রূপ। এক জীবন্ত সংযোগ।'
    : language === 'हिन्दी' ? 'एक शक्ति। अनेक रूप। एक जीवंत जुड़ाव।'
    : 'One Shakti. Many Forms. A Living Connection.';
  return (
    <div className="dh">
      <section className="dh-welcome dh-band">
        <div className="wrap">
          <p className="eyebrow">দেবী শক্তি · देवी शक्ति · THE DIVINE WITHIN</p>
          <h1>{h1}</h1>
          <p className="dh-lead">Welcome, devotee. Sit with the traditions of Devi at your own pace: sacred places, festivals and living practice, from India to the world.</p>
          <div className="dh-actions">
            <Link className="btn" href="/devis" data-testid="link-home-explore-devi">Explore Devi <ArrowRight size={15} /></Link>
            <Link className="btn btn-outline" href="/sacred-sites" data-testid="link-home-sacred-sites">Sacred sites</Link>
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
