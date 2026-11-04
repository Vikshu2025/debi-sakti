import { useState } from 'react';
import { Link } from 'wouter';
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
  CircleHelp,
  Clock3,
  Compass,
  MapPin,
  Moon,
  Sun,
  Sunrise,
  Sunset,
} from 'lucide-react';
import './panchang-page.css';

export const IMD_RASHTRIYA_PANCHANG_URL = 'https://mausam.imd.gov.in/responsive/rashtriyPanchang.php';

const suggestedCities = [
  'Kolkata',
  'New Delhi',
  'Mumbai',
  'Chennai',
  'Bengaluru',
  'Hyderabad',
  'Guwahati',
  'Varanasi',
];

const specialItems = [
  {
    id: 'guidance',
    title: 'Do & don’t guidance',
    kicker: 'Daily observance',
    detail: 'Traditional guidance is not available for this selection. Please consult a trusted source or your family tradition.',
    icon: Compass,
  },
  {
    id: 'horoscope',
    title: 'Horoscope',
    kicker: 'Personal reading',
    detail: 'No verified horoscope source is connected. This page does not generate astrological readings.',
    icon: CircleHelp,
  },
  {
    id: 'mantra',
    title: 'Auspicious mantra',
    kicker: 'For reflection',
    detail: 'A mantra has not been supplied by an approved source for this date. No mantra is inferred here.',
    icon: Moon,
  },
];

const timingItems = [
  {
    id: 'auspicious',
    title: 'Auspicious timings',
    kind: 'Auspicious',
    detail: 'No verified auspicious timing is available for the selected city and date.',
  },
  {
    id: 'abhijit',
    title: 'Abhijit Muhurat',
    kind: 'Auspicious',
    detail: 'Abhijit Muhurat is unavailable because no approved city-specific Panchang feed is connected.',
  },
  {
    id: 'shubh',
    title: 'Shubh Muhurat',
    kind: 'Auspicious',
    detail: 'No verified Shubh Muhurat reading is available for this selection.',
  },
  {
    id: 'gulik',
    title: 'Gulik Kaal',
    kind: 'Inauspicious',
    detail: 'Gulik Kaal is not calculated or estimated on this page.',
  },
  {
    id: 'rahu',
    title: 'Rahu Kaal',
    kind: 'Inauspicious',
    detail: 'Rahu Kaal is not calculated or estimated on this page.',
  },
  {
    id: 'yamghant',
    title: 'Yamghant Kaal',
    kind: 'Inauspicious',
    detail: 'Yamghant Kaal is not calculated or estimated on this page.',
  },
];

const celestialItems = [
  { id: 'sunrise', title: 'Sunrise', icon: Sunrise },
  { id: 'sunset', title: 'Sunset', icon: Sunset },
  { id: 'moonrise', title: 'Moonrise', icon: Moon },
  { id: 'moonset', title: 'Moonset', icon: Moon },
];

const specialPujaItems = [
  { id: 'one', title: 'Sample puja entry 01', date: '12 Nov 2026' },
  { id: 'two', title: 'Sample puja entry 02', date: '18 Nov 2026' },
  { id: 'three', title: 'Sample puja entry 03', date: '24 Nov 2026' },
];

const tithiCategories = ['All', 'Holidays', 'Ekadashi', 'Amavasya'] as const;
type TithiCategory = typeof tithiCategories[number];

const tithiItems: { id: string; category: Exclude<TithiCategory, 'All'>; title: string; date: string }[] = [
  { id: 'holiday', category: 'Holidays', title: 'Sample holiday entry', date: '12 Nov 2026' },
  { id: 'ekadashi', category: 'Ekadashi', title: 'Sample Ekadashi entry', date: '18 Nov 2026' },
  { id: 'amavasya', category: 'Amavasya', title: 'Sample Amavasya entry', date: '24 Nov 2026' },
];

function getLocalDateValue() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDate(value: string) {
  if (!value) return null;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day, 12);
  if (Number.isNaN(date.getTime())) return null;
  return {
    weekday: new Intl.DateTimeFormat('en-IN', { weekday: 'long' }).format(date),
    long: new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }).format(date),
  };
}

function UnavailableCard({
  id,
  title,
  category,
  detail,
  icon: Icon,
  expanded,
  onToggle,
}: {
  id: string;
  title: string;
  category: string;
  detail: string;
  icon: typeof CircleHelp;
  expanded: boolean;
  onToggle: () => void;
}) {
  const detailId = `panchang-detail-${id}`;
  return (
    <article className={`panchang-card${expanded ? ' is-open' : ''}`}>
      <button
        className="panchang-card__toggle"
        type="button"
        aria-expanded={expanded}
        aria-controls={detailId}
        onClick={onToggle}
        data-testid={`button-panchang-card-${id}`}
      >
        <span className="panchang-card__topline">
          <span className="panchang-card__icon"><Icon size={18} aria-hidden="true" /></span>
          <span className="panchang-card__category">{category}</span>
          <ChevronDown className="panchang-card__chevron" size={17} aria-hidden="true" />
        </span>
        <span className="panchang-card__title">{title}</span>
        <span className="panchang-card__value">Not available</span>
        <span className="panchang-card__action">{expanded ? 'Hide details' : 'View details'}</span>
      </button>
      <div
        className="panchang-card__detail"
        id={detailId}
        role="region"
        aria-label={`${title} details`}
        hidden={!expanded}
      >
        <p>{detail}</p>
      </div>
    </article>
  );
}

export default function PanchangPage() {
  const [city, setCity] = useState('Kolkata');
  const [date, setDate] = useState(getLocalDateValue);
  const [activeDetail, setActiveDetail] = useState<string | null>(null);
  const [activeTithiCategory, setActiveTithiCategory] = useState<TithiCategory>('All');
  const selectedCity = city.trim();
  const formattedDate = formatDate(date);
  const toggleDetail = (id: string) => setActiveDetail(current => current === id ? null : id);
  const visibleTithiItems = tithiItems.filter(item => activeTithiCategory === 'All' || item.category === activeTithiCategory);

  return (
    <article className="panchang-page" data-testid="panchang-page">
      <div className="panchang-page__shell">
        <header className="panchang-page__header">
          <Link className="panchang-page__back" href="/preface" data-testid="button-panchang-back">
            <ArrowLeft size={18} aria-hidden="true" />
            <span>Back</span>
          </Link>
          <div className="panchang-page__heading">
            <span className="panchang-page__eyebrow">DEBI SAKTI · Daily reference</span>
            <h1>Panchang</h1>
            <p>A clear view of what is—and isn’t—verified for your selection.</p>
          </div>
          <label className="panchang-control panchang-control--header" htmlFor="panchang-city">
            <span className="panchang-control__label"><MapPin size={16} aria-hidden="true" /> City or location</span>
            <input
              id="panchang-city"
              name="city"
              type="text"
              list="panchang-city-suggestions"
              autoComplete="address-level2"
              value={city}
              onChange={event => setCity(event.target.value)}
              placeholder="Enter a city or location"
              data-testid="panchang-city"
            />
            <datalist id="panchang-city-suggestions">
              {suggestedCities.map(suggestion => <option key={suggestion} value={suggestion} />)}
            </datalist>
          </label>
        </header>

        <section className="panchang-controls" aria-label="Select city and date">
          <label className="panchang-control" htmlFor="panchang-date">
            <span className="panchang-control__label"><CalendarDays size={16} aria-hidden="true" /> Date</span>
            <input
              id="panchang-date"
              name="date"
              type="date"
              value={date}
              onChange={event => setDate(event.target.value)}
              data-testid="panchang-date"
            />
          </label>
          <p className="panchang-controls__note">
            Your location is not accessed. Changing city or date updates this reference only; it does not compute readings.
          </p>
        </section>

        <section className="panchang-day" aria-labelledby="panchang-day-title" aria-live="polite">
          <div className="panchang-day__date-mark" aria-hidden="true">
            <span>{date ? date.split('-')[2] : '—'}</span>
            <small>{date ? new Intl.DateTimeFormat('en-IN', { month: 'short' }).format(new Date(`${date}T12:00:00`)) : 'DATE'}</small>
          </div>
          <div className="panchang-day__copy">
            <span className="panchang-day__eyebrow">Selected day</span>
            <h2 id="panchang-day-title">
              {formattedDate ? `${formattedDate.weekday}, ${formattedDate.long}` : 'Choose a date'}
            </h2>
            <p>{selectedCity || 'Choose a city or location'} <span aria-hidden="true">·</span> Gregorian calendar</p>
          </div>
          <div className="panchang-day__status"><span aria-hidden="true" /> Source data unavailable</div>
        </section>

        <div className="panchang-scope" role="note">
          <span className="panchang-scope__mark"><CircleHelp size={17} aria-hidden="true" /></span>
          <p>
            <strong>Nothing here is estimated.</strong> Panchang readings for this city and date are not connected. Each unavailable item below is shown individually so you can distinguish missing data from a real timing.
          </p>
        </div>

        <section className="panchang-section" aria-labelledby="panchang-special-title">
          <div className="panchang-section__heading">
            <div>
              <span className="panchang-section__index">01 / TODAY</span>
              <h2 id="panchang-special-title">Special for Today</h2>
            </div>
            <p>Three useful reference points, with no unsupported readings filled in.</p>
          </div>
          <div className="panchang-special-grid">
            {specialItems.map(({ id, title, kicker, detail, icon }) => (
              <UnavailableCard
                key={id}
                id={`special-${id}`}
                title={title}
                category={kicker}
                detail={detail}
                icon={icon}
                expanded={activeDetail === `special-${id}`}
                onToggle={() => toggleDetail(`special-${id}`)}
              />
            ))}
          </div>
        </section>

        <section className="panchang-section panchang-section--timings" aria-labelledby="panchang-timings-title">
          <div className="panchang-section__heading">
            <div>
              <span className="panchang-section__index">02 / MUHURAT</span>
              <h2 id="panchang-timings-title">Auspicious &amp; Inauspicious Timings</h2>
            </div>
            <p>Timings depend on location and a verified Panchang source.</p>
          </div>
          <div className="panchang-timing-grid">
            {timingItems.map(item => (
              <UnavailableCard
                key={item.id}
                id={`timing-${item.id}`}
                title={item.title}
                category={item.kind}
                detail={item.detail}
                icon={Clock3}
                expanded={activeDetail === `timing-${item.id}`}
                onToggle={() => toggleDetail(`timing-${item.id}`)}
              />
            ))}
          </div>
        </section>

        <section className="panchang-celestial" aria-labelledby="panchang-celestial-title">
          <div className="panchang-celestial__heading">
            <div className="panchang-celestial__sun" aria-hidden="true"><Sun size={22} /></div>
            <div>
              <span className="panchang-section__index">03 / CELESTIAL TIMES</span>
              <h2 id="panchang-celestial-title">Sky at a glance</h2>
            </div>
          </div>
          <div className="panchang-celestial__grid">
            {celestialItems.map(({ id, title, icon: Icon }) => {
              const expanded = activeDetail === `celestial-${id}`;
              const detailId = `panchang-detail-celestial-${id}`;
              return (
                <div className="panchang-celestial__item" key={id}>
                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={detailId}
                    onClick={() => toggleDetail(`celestial-${id}`)}
                    data-testid={`button-panchang-card-${id}`}
                  >
                    <Icon size={18} aria-hidden="true" />
                    <span>{title}</span>
                    <strong>Not available</strong>
                    <span className="panchang-celestial__action">{expanded ? 'Hide details' : 'Details'}</span>
                  </button>
                  <p
                    className="panchang-celestial__detail"
                    id={detailId}
                    role="region"
                    aria-label={`${title} details`}
                    hidden={!expanded}
                  >
                    No verified {title.toLowerCase()} time is available for this selection.
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="panchang-section panchang-demo-section" aria-labelledby="panchang-pujas-title" data-testid="panchang-special-pujas">
          <div className="panchang-section__heading">
            <div>
              <span className="panchang-section__index">04 / DEMO ONLY · SAMPLE DATES—NOT REAL</span>
              <h2 id="panchang-pujas-title">Special Pujas</h2>
            </div>
            <p>Demo placeholders only. No puja details, schedule, offer, availability, or booking is configured.</p>
          </div>
          <div className="panchang-puja-list">
            {specialPujaItems.map(item => {
              const expanded = activeDetail === `puja-${item.id}`;
              const detailId = `panchang-puja-detail-${item.id}`;
              return (
                <article className={`panchang-puja-card${expanded ? ' is-open' : ''}`} key={item.id} data-testid={`card-panchang-demo-puja-${item.id}`}>
                  <div className="panchang-puja-card__art" aria-hidden="true">
                    <span>DEMO ARTWORK PLACEHOLDER</span>
                  </div>
                  <div className="panchang-puja-card__body">
                    <div className="panchang-puja-card__meta">
                      <span className="panchang-demo-label">DEMO · SAMPLE DATE—NOT REAL</span>
                      <span className="panchang-puja-card__date">{item.date}</span>
                    </div>
                    <h3>{item.title}</h3>
                    <p>Illustrative placeholder only; no real puja information is supplied.</p>
                    <button
                      className="panchang-puja-card__action"
                      type="button"
                      aria-expanded={expanded}
                      aria-controls={detailId}
                      onClick={() => toggleDetail(`puja-${item.id}`)}
                      data-testid={`button-panchang-demo-puja-${item.id}`}
                    >
                      {expanded ? 'Hide demo note' : 'View demo note'}
                    </button>
                    <div className="panchang-puja-card__detail" id={detailId} role="region" aria-label={`${item.title} demo details`} hidden={!expanded} data-testid={`detail-panchang-demo-puja-${item.id}`}>
                      <p>Details not configured. No booking is available.</p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section className="panchang-section panchang-tithi-section" aria-labelledby="panchang-tithi-title" data-testid="panchang-upcoming-tithi">
          <div className="panchang-section__heading">
            <div>
              <span className="panchang-section__index">05 / ILLUSTRATIVE PLACEHOLDERS</span>
              <h2 id="panchang-tithi-title">Upcoming Tithi &amp; Holidays</h2>
            </div>
            <p>Entries and dates are illustrative placeholders, not verified upcoming observances.</p>
          </div>
          <div className="panchang-tithi-notice" role="note" data-testid="notice-panchang-tithi-demo">
            DEMO ONLY · These sample entries and dates are not verified upcoming observances.
          </div>
          <div className="panchang-tithi-filters" role="group" aria-label="Filter sample tithi and holiday entries" data-testid="panchang-tithi-filters">
            {tithiCategories.map(category => (
              <button
                key={category}
                type="button"
                className={`panchang-tithi-filter${activeTithiCategory === category ? ' is-active' : ''}`}
                aria-pressed={activeTithiCategory === category}
                onClick={() => setActiveTithiCategory(category)}
                data-testid={`button-panchang-tithi-filter-${category.toLowerCase()}`}
              >
                {category}
              </button>
            ))}
          </div>
          {visibleTithiItems.length > 0 ? (
            <div className="panchang-tithi-list" aria-live="polite" data-testid="list-panchang-tithi-entries">
              {visibleTithiItems.map(item => (
                <article className="panchang-tithi-card" key={item.id} data-testid={`card-panchang-tithi-${item.id}`}>
                  <div className="panchang-tithi-card__art" aria-hidden="true"><span>DEMO PLACEHOLDER</span></div>
                  <div className="panchang-tithi-card__body">
                    <span className="panchang-tithi-card__category">{item.category} · DEMO ONLY</span>
                    <h3>{item.title}</h3>
                    <span className="panchang-tithi-card__date">Sample date—not real · {item.date}</span>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="panchang-tithi-empty" role="status" data-testid="empty-panchang-tithi">
              No demo entries are available in this category.
            </p>
          )}
        </section>

        <section className="panchang-source" aria-labelledby="panchang-source-title">
          <div className="panchang-source__seal"><Sun size={22} aria-hidden="true" /></div>
          <div className="panchang-source__content">
            <span className="panchang-section__index">SOURCE &amp; COVERAGE</span>
            <h2 id="panchang-source-title">India Meteorological Department · Rashtriya Panchang</h2>
            <p>
              IMD’s publication description includes tithis, nakshatras, yogas, solar and planetary information, and sunrise, sunset, moonrise and moonset timings for four metropolitan cities. Those four-city daily celestial times do not represent every city a visitor may select.
            </p>
            <p>
              No approved city/date Panchang feed is connected to DEBI SAKTI. Changing the selection does not calculate or fetch readings; consult the official publication for its published coverage.
            </p>
            <a
              className="panchang-source__link"
              href={IMD_RASHTRIYA_PANCHANG_URL}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="link-official-imd-panchang"
            >
              Open official IMD Rashtriya Panchang <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          </div>
        </section>
        <footer className="panchang-page__footer">
          <span>DEBI SAKTI</span>
          <span>Source-aware by design</span>
        </footer>
      </div>
    </article>
  );
}
