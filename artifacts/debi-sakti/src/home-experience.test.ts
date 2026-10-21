import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { getOccasionSlides, getDailyReflection } from './home-content';
import { kaliPujaEvent } from './event-calendar';
import { mahavidyas } from './phase-one/mahavidya-content';
import { entities } from './data';
import DevotionalHome from './components/DevotionalHome';
import OccasionBanner, { BANNER_INTERVAL_MS } from './components/OccasionBanner';
import InformationPage, { informationPagePaths, ProfileControl } from './components/InformationPage';

const during = new Date('2026-10-21T12:00:00+05:30');
const render = (child: React.ReactNode) => renderToStaticMarkup(createElement(Router, { ssrPath: '/' }, child));

test('only the approved event enters the editorial banner window; no tithi is inferred', () => {
  for (const date of ['2026-10-09T00:00:00+05:30', '2026-11-08T23:59:00+05:30']) {
    const slides = getOccasionSlides(new Date(date));
    assert.equal(slides.length, 5);
    const event = slides.find(slide => slide.id === 'kali-puja-2026')!;
    assert.equal(event.title, kaliPujaEvent.title);
    assert.equal(event.dateLabel, kaliPujaEvent.dateLabel);
    assert.equal(event.href, kaliPujaEvent.href);
    assert.match(event.sourceNote, /approved event brief/);
    assert.ok(event.sourceNote.includes(kaliPujaEvent.panjika));
  }
});

test('outside the promotion window timeless slides remain, with no invented festival dates', () => {
  for (const date of ['2026-10-08T12:00:00+05:30', '2026-11-09T00:00:00+05:30', '2027-11-08T12:00:00+05:30']) {
    const slides = getOccasionSlides(new Date(date));
    assert.deepEqual(slides.map(slide => slide.id), ['kolkata-durga-pandal', 'kolkata-durga-idols', 'many-forms', 'sacred-places']);
    assert.ok(slides.every(slide => !slide.dateLabel));
    assert.deepEqual(slides.slice(-2).map(slide => slide.href), ['/dash-mahavidya', '/debi-peethas']);
  }
});

test('daily reading reuses exactly the owner-approved descriptions, with Kolkata-day stability', () => {
  const a = getDailyReflection(new Date('2026-10-21T20:00:00Z'));
  assert.deepEqual(a, getDailyReflection(new Date('2026-10-22T01:30:00+05:30')));
  assert.ok(mahavidyas.some(form => form.name === a.name && form.description === a.description && a.href.endsWith(form.slug)));
  const names = new Set(Array.from({ length: 10 }, (_, index) => getDailyReflection(new Date(Date.UTC(2026, 9, 1 + index))).name));
  assert.equal(names.size, 10);
});

test('home order is welcome/banner, daily reflection, illustrative community, approved events', () => {
  const html = render(createElement(DevotionalHome, { language: 'English', now: during }));
  assert.equal((html.match(/<h1/g) ?? []).length, 1);
  assert.match(html, /One Shakti. Many Forms. A Living Connection./);
  const positions = ['data-testid="occasion-banner"', 'id="dh-daily"', 'id="dh-community"', 'id="dh-events"'].map(marker => html.indexOf(marker));
  assert.ok(positions.every(position => position >= 0));
  assert.deepEqual(positions, [...positions].sort((a, b) => a - b));
  assert.match(html, /not an exhaustive doctrinal definition/);
  assert.match(html, /not a Panjika date or an auspicious-day association/);
  assert.match(html, /not posts, people or live activity/);
  for (const item of entities.stories) assert.ok(html.includes(item.name) && html.includes(item.href));
  for (const text of [kaliPujaEvent.title, kaliPujaEvent.subtitle, kaliPujaEvent.supportLine, kaliPujaEvent.venue, kaliPujaEvent.panjika]) assert.ok(html.includes(text));
  assert.match(html, /distinct institutions/);
  assert.doesNotMatch(html, /<form|<input|<textarea|href="\/account"/);
  assert.equal((html.match(/<img /g) ?? []).length, 1);
});

test('past approved event is archived rather than relabelled as an upcoming festival', () => {
  const html = render(createElement(DevotionalHome, { language: 'English', now: new Date('2026-11-09T12:00:00+05:30') }));
  assert.match(html, /Event archive/);
  assert.match(html, /No other dates are confirmed/);
  assert.doesNotMatch(html, /Upcoming events|data-slide-id="kali-puja-2026"/);
});

test('banner has manual controls, safe initial reduced-motion state and no hidden focusable slides', () => {
  const html = render(createElement(OccasionBanner, { now: during }));
  assert.equal(BANNER_INTERVAL_MS, 8000);
  assert.match(html, /aria-roledescription="carousel"/);
  assert.match(html, /aria-label="1 of 5"/);
  assert.match(html, /data-autoplay="false"/);
  assert.match(html, /aria-live="polite"/);
  assert.match(html, /Previous banner slide/);
  assert.match(html, /Next banner slide/);
  assert.match(html, /Automatic rotation off for reduced motion/);
  assert.equal((html.match(/<a /g) ?? []).length, 1);
  const code = readFileSync('artifacts/debi-sakti/src/components/OccasionBanner.tsx', 'utf8');
  for (const safeguard of ['!paused', '!reducedMotion', '!hovered', '!focused', '!hidden', 'clearInterval(timer)', "removeEventListener('visibilitychange'"]) assert.ok(code.includes(safeguard));
});

test('the two exact owner photo derivatives lead the banner without inventing dates or venues', () => {
  const slides = getOccasionSlides(during);
  assert.deepEqual(slides.slice(0, 2).map(slide => slide.id), ['kolkata-durga-pandal', 'kolkata-durga-idols']);
  for (const slide of slides.slice(0, 2)) {
    assert.equal(slide.href, '/devis/durga');
    assert.equal(slide.dateLabel, undefined);
    assert.match(slide.eyebrow!, /User-supplied Kolkata/);
    assert.match(slide.sourceNote, /not the DEBI SAKTI event venue/);
    assert.match(slide.sourceNote, /capture date unconfirmed/);
    assert.ok(slide.photo?.alt && slide.photo.width === 1920 && slide.photo.height > 0);
    assert.ok(slide.photo.src.endsWith('-user.webp'));
  }
  const html = render(createElement(OccasionBanner, { now: during }));
  assert.match(html, /kolkata-durga-puja-pandal-user.webp/);
  assert.match(html, /alt="Red-and-gold Durga Puja pandal exterior/);
  assert.match(html, /Celebrating the Spirit of Durga Puja in Kolkata/);
  assert.doesNotMatch(html, /stock|generated|imagery awaits owner-supplied/);
});

test('profile and community destinations are curated, non-transactional and do not expose accounts', () => {
  assert.deepEqual(informationPagePaths, ['/profile', '/community']);
  for (const path of informationPagePaths) {
    const html = render(createElement(InformationPage, { path }));
    assert.equal((html.match(/<h1/g) ?? []).length, 1);
    assert.doesNotMatch(html, /<form|<input|<textarea|<button|href="\/account"|href="\/admin"/);
    assert.match(html, /coming soon|Content being prepared/);
  }
  const profile = render(createElement(ProfileControl, { active: true, onNavigate: () => {} }));
  assert.match(profile, /href="\/profile"/);
  assert.match(profile, /aria-label="User Profile"/);
  assert.match(profile, /aria-current="page"/);
  const app = readFileSync('artifacts/debi-sakti/src/App.tsx', 'utf8');
  assert.match(app, /\.\.\.informationPagePaths/);
  assert.match(app, /return <InformationPage path=\{path\}/);
  assert.match(app, /<ProfileControl active=/);
});
