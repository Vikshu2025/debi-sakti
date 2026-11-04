import { useState } from 'react';
import { ExternalLink, MapPin, CalendarDays } from 'lucide-react';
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

function getLocalDateValue() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function PanchangPage() {
  const [city, setCity] = useState('Kolkata');
  const [date, setDate] = useState(getLocalDateValue);
  const selectedCity = city.trim();

  return (
    <article className="panchang-page">
      <header className="panchang-page__intro">
        <p className="panchang-page__eyebrow">Daily calendar reference</p>
        <h1>Panchang</h1>
        <p>
          Choose a city and date to check the scope of the available official reference.
          This page does not calculate or display unverified Panchang values.
        </p>
      </header>

      <section className="panchang-page__content" aria-label="Panchang location and date">
        <div className="panchang-page__selectors">
          <label className="panchang-page__field" htmlFor="panchang-city">
            <span><MapPin size={17} aria-hidden="true" /> City or location</span>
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
            <small>Starting selection only; your device location is not accessed.</small>
          </label>

          <label className="panchang-page__field" htmlFor="panchang-date">
            <span><CalendarDays size={17} aria-hidden="true" /> Date</span>
            <input
              id="panchang-date"
              name="date"
              type="date"
              value={date}
              onChange={event => setDate(event.target.value)}
              data-testid="panchang-date"
            />
            <small>Choose any date; no values are inferred for unavailable dates.</small>
          </label>
        </div>

        <section className="panchang-page__result" aria-live="polite" data-testid="panchang-result">
          <span className="panchang-page__result-label">Selected reference</span>
          <h2>{selectedCity || 'Choose a city'}{date ? ` · ${date}` : ''}</h2>
          <p className="panchang-page__unavailable">
            {selectedCity && date
              ? `No verified IMD Panchang values are connected in this app for ${selectedCity} on ${date}.`
              : 'Enter a city and select a date to see the source-availability notice.'}
          </p>
          <p>
            Changing the selection updates this notice only. This page does not calculate local
            sunrise, sunset, tithi, nakshatra, yoga, or planetary timings.
          </p>
        </section>

        <section className="panchang-page__source" aria-labelledby="panchang-source-title">
          <p className="panchang-page__eyebrow">Source and coverage</p>
          <h2 id="panchang-source-title">India Meteorological Department · Rashtriya Panchang</h2>
          <p>
            IMD’s official description says the Rashtriya Panchang includes tithis, nakshatras,
            yogas, solar and planetary transit/position information, and sunrise, sunset, moonrise
            and moonset timings for four metropolitan cities. Those timings are not presented here
            as results for every city a user selects.
          </p>
          <p>
            This app has no verified city-specific IMD data feed connected. To avoid guessed or
            stale values, consult the official publication directly.
          </p>
          <a
            className="panchang-page__source-link"
            href={IMD_RASHTRIYA_PANCHANG_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            Open official IMD Rashtriya Panchang <ExternalLink size={16} aria-hidden="true" />
          </a>
        </section>
      </section>
    </article>
  );
}
