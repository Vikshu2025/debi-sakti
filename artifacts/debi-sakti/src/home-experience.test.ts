import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { getOccasionSlides, getDailyReflection } from './home-content';
import { kaliPujaEvent } from './event-calendar';
import { mahavidyas } from './phase-one/mahavidya-content';
import { entities, navItems } from './data';
import DevotionalHome from './components/DevotionalHome';
import { welcomeChoices } from './launch-menu';
import OccasionBanner, { BANNER_INTERVAL_MS } from './components/OccasionBanner';
import InformationPage, { informationPagePaths, ProfileControl, AccountControl } from './components/InformationPage';
import { profileSections, accountSections, activityDistinctions, personalReadinessNotice } from './identity-content';

const during = new Date('2026-10-21T12:00:00+05:30');
const render = (child: React.ReactNode) => renderToStaticMarkup(createElement(Router, { ssrPath: '/' }, child));

test('only the approved event enters the editorial banner window; no tithi is inferred', () => {
  for (const date of ['2026-10-09T00:00:00+05:30', '2026-11-08T23:59:00+05:30']) {
    const slides = getOccasionSlides(new Date(date));
    assert.equal(slides.length, 6);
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
    assert.deepEqual(slides.map(slide => slide.id), ['kolkata-durga-pandal', 'kolkata-durga-idols', 'debi-sakti-welcome-artwork', 'many-forms', 'sacred-places']);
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
  assert.match(html, /<h1[^>]*aria-label="What are you looking for\?"/);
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
  assert.equal((html.match(/<img /g) ?? []).length, 4);
  const community = html
    .split('<section class="section soft" aria-labelledby="dh-community">')[1]
    .split('<section class="section" aria-labelledby="dh-events">')[0];
  assert.match(community, /<h2 id="dh-community" class="dh-h2">Readings devotees return to<\/h2>/);
  assert.equal((community.match(/promotion-strip__tile--image/g) ?? []).length, 2);
  assert.ok(community.includes('href="/promotions/kali-puja-mahalakshmi"'));
  assert.ok(community.includes('href="/promotions/specimen-two"'));
  assert.ok(community.includes('src="/visuals/debi-sakti-kali-puja-mahalakshmi-promo-user.jpg"'));
  assert.ok(community.includes('src="/visuals/debi-sakti-promo-specimen-2-user.jpg"'));
  assert.doesNotMatch(community, />Advertisement<\/span>|>Sponsored<\/span>/);
});

test('cosmic welcome keeps the six approved devotional shortcuts without a visible Shankh control', () => {
  const html = render(createElement(DevotionalHome, { language: 'English', now: during }));
  const choices = [
    ['Deity', '/deity-selection'],
    ['Temple', '/sacred-temples'],
    ['Puja/ Arpan', '/puja-seva'],
    ['Kriya/ Remedy', '/remedy'],
    ['Seva/Dan', '/seva-dan'],
    ['Community', '/community'],
  ] as const;
  assert.deepEqual(welcomeChoices.map(({ label, href }) => [label, href]), choices);
  const menuPositions = choices.map(([label]) => html.indexOf(`aria-label="${label}"`));
  assert.ok(menuPositions.every((position, index) => position >= 0 && (index === 0 || position > menuPositions[index - 1])));
  for (const [label, href] of choices) {
    assert.ok(html.includes(`href="${href}"`), `missing destination for ${label}`);
    assert.ok(html.includes(`aria-label="${label}"`), `missing accessible choice name ${label}`);
    assert.match(html, new RegExp(`<span[^>]*>${label}</span>`), `missing exact choice label ${label}`);
  }
  assert.match(html, /aria-label="What are you looking for\?"/);
  assert.match(html, /class="dh-question"[^>]*hidden=""/);
  assert.doesNotMatch(html, />Skip<\/button>/);
  assert.match(html, /aria-label="Devotional choices"/);
  assert.match(html, /class="dh-paths"[^>]*aria-hidden="true"[^>]*hidden=""/);
  assert.match(html, /data-testid="button-welcome-enter"[^>]*>Enter With Devotion/);
  assert.doesNotMatch(html, /button-welcome-skip|class="dh-skip"/);
  assert.ok(html.includes('audio/shankh-dhwani.wav'));
  assert.doesNotMatch(html, /button-shankh-audio|Play Shankh Dhwani|Pause Shankh Dhwani/);
  const component = readFileSync('artifacts/debi-sakti/src/components/DevotionalHome.tsx', 'utf8');
  assert.match(component, /audio\.play\(\)/);
   assert.match(component, /const openPreface = \(\) => navigate\('\/preface'\);/);
   assert.match(component, /setTimeout\(\(\) => \{\s*if \(!introSkippedRef\.current\) setQuestionVisible\(true\);\s*\}, 300\)/);
   assert.match(component, /animationDelay: `\$\{index \* 20\}ms`/);
  assert.match(component, /dataset\.debiWelcome = 'true'/);
  assert.match(component, /delete document\.body\.dataset\.debiWelcome/);
   assert.match(component, /onClick=\{openPreface\} data-testid="button-welcome-enter"/);
   assert.doesNotMatch(component, /onClick=\{leaveWelcome\}|navigate\('\/home'\)/);
  assert.match(component, /aria-hidden=\{!choicesVisible\} tabIndex=\{-1\} hidden=\{!choicesVisible\}/);
  const homeCss = readFileSync('artifacts/debi-sakti/src/components/devotional-home.css', 'utf8');
  assert.match(homeCss, /\.dh\.is-stage-one \.dh-welcome__artwork[\s\S]*?object-fit: cover/);
   assert.match(homeCss, /font-family: 'Caveat'[\s\S]*?Caveat-wght\.ttf/);
   assert.match(homeCss, /'Caveat', cursive/);
    assert.match(homeCss, /\.dh\.is-stage-one \.dh-question \{[\s\S]*?top: 81%/);
  assert.match(homeCss, /@keyframes dh-char-arrive/);
  assert.match(homeCss, /@keyframes dh-capsule-arrive/);
   assert.match(homeCss, /\.dh-path:nth-child\(odd\) \{ grid-column: 1; \}/);
    assert.match(homeCss, /\.dh-path:nth-child\(6\) \{ grid-row: 3; \}/);
    assert.match(homeCss, /grid-template-rows: repeat\(3, minmax\(42px, 1fr\)\)/);
   assert.match(homeCss, /\.dh\.is-stage-one \.dh-enter \{[\s\S]*?bottom: 0;[\s\S]*?background: #461734/);
   assert.match(homeCss, /body\[data-debi-welcome="true"\] \.bottom-nav \{\s*display: none;\s*\}/);
  assert.match(homeCss, /body\[data-debi-welcome="true"\] \.header \.brand-img \{\s*content: url\('\/brand\/debi-sakti-landing-white-wordmark\.png'\);\s*\}/);
  assert.match(homeCss, /\.dh\.is-stage-one \.dh-question \{[\s\S]*?top: 81%/);
  assert.match(homeCss, /body\[data-debi-welcome="true"\] \.header \.identity-controls \{[\s\S]*?top: max\(5px, env\(safe-area-inset-top, 0px\)\)/);
   assert.match(homeCss, /body\[data-debi-welcome="true"\] \.header \.nav-utility \{[\s\S]*?top: calc\(max\(5px, env\(safe-area-inset-top, 0px\)\) \+ 50px\)/);
  assert.match(homeCss, /body\[data-debi-welcome="true"\] \.footer \{ display: none; \}/);
  assert.match(homeCss, /\.dh\.is-stage-one > section:not\(\.dh-welcome\) \{ display: none; \}/);
  assert.match(homeCss, /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.dh-question\.is-visible \.dh-question__char \{ animation: none/);
  assert.doesNotMatch(homeCss, /\.dh-welcome__stage[\s\S]*?background:[^;]*url\(/);
});

test('the new main navigation label uses the existing Puja route without replacing the Acharya section', () => {
  assert.ok(navItems.some(([label, href]) => label === 'Puja & Kriya' && href === '/puja-seva'));
  assert.ok(navItems.some(([label, href]) => label === 'Kriya & Acharya' && href === '/practice-practitioner'));
  assert.doesNotMatch(navItems.map(([label]) => label).join('|'), /Puja & Seva/);
  const app = readFileSync('artifacts/debi-sakti/src/App.tsx', 'utf8');
  const catalog = readFileSync('artifacts/debi-sakti/src/service-catalog.ts', 'utf8');
  assert.match(catalog, /Vedic Bidhi/);
  assert.match(catalog, /Tantra Bidhi/);
  assert.match(app, /kriyaBidhiOptions\.map/);
  assert.match(app, /aria-pressed=\{activeOffering==='Kriya'\}/);
  assert.match(app, /aria-label="Puja and Kriya"/);
  assert.match(app, /id="arpan"/);
  assert.match(app, /path==='\/remedy'\) return <RemedyPage\/>/);
  assert.doesNotMatch(app, /personal-remedy/);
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
  assert.match(html, /aria-label="1 of 6"/);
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

test('the new user-supplied welcome artwork is a separate timeless slide and preserves the Durga photo slides', () => {
  const slides = getOccasionSlides(new Date('2026-11-20T12:00:00+05:30'));
  assert.deepEqual(slides.slice(0, 2).map(slide => slide.id), ['kolkata-durga-pandal', 'kolkata-durga-idols']);
  const welcome = slides.find(slide => slide.id === 'debi-sakti-welcome-artwork')!;
  assert.ok(welcome);
  assert.equal(welcome.title, 'From Distance to Divine.');
  assert.equal(welcome.message, 'One Shakti. Many Forms. A Living Connection.');
  assert.equal(welcome.href, '/deity-selection');
  assert.equal(welcome.linkLabel, 'Deity');
  assert.equal(welcome.dateLabel, undefined);
  assert.match(welcome.sourceNote, /creator and broader publication rights unknown\/pending/);
  assert.deepEqual(welcome.photo, {
    src: '/visuals/debi-sakti-home-welcome-user.jpg',
    alt: 'User-supplied DEBI SAKTI banner artwork with a lotus emblem and the words “From Distance to Divine.”',
    width: 2096,
    height: 1184,
    focalPosition: '50% 50%',
  });
});

test('profile and community destinations are curated, non-transactional and do not expose accounts', () => {
  assert.deepEqual(informationPagePaths, ['/profile', '/account', '/community']);
  for (const path of ['/profile', '/account']) {
    const html = render(createElement(InformationPage, { path }));
    assert.equal((html.match(/<h1/g) ?? []).length, 1);
    assert.doesNotMatch(html, /<form|<input|<textarea|<button|href="\/admin"|href="\/cart"|href="\/checkout"/);
    assert.match(html, /coming soon|Content being prepared/);
  }
  const community = render(createElement(InformationPage, { path: '/community' }));
  assert.equal((community.match(/<h1/g) ?? []).length, 1);
  assert.match(community, /Interactive prototype/);
  assert.doesNotMatch(community, /href="\/admin"|href="\/cart"|href="\/checkout"/);
  const profile = render(createElement(ProfileControl, { active: true, onNavigate: () => {} }));
  assert.match(profile, /href="\/profile"/);
  assert.match(profile, /<span>Profile<\/span>/);
  assert.match(profile, /aria-current="page"/);
  const app = readFileSync('artifacts/debi-sakti/src/App.tsx', 'utf8');
  assert.match(app, /\.\.\.informationPagePaths/);
  assert.match(app, /return <InformationPage path=\{path\}/);
  assert.match(app, /<ProfileControl active=/);
});

test('Profile and Account have separate planned sections, without user data or fake records', () => {
  assert.equal(profileSections.length, 5);
  assert.deepEqual(accountSections.map(section => section.title), ['Puja Bookings', 'Cart', 'Daan/Viksha', 'Prasadam', 'Notifications', 'Live & Media']);
  for (const [path, sections] of [['/profile', profileSections], ['/account', accountSections]] as const) {
    const html = render(createElement(InformationPage, { path }));
    assert.equal((html.match(/<h1/g) ?? []).length, 1);
    assert.doesNotMatch(html, /<main|<form|<input|<select|<button|<iframe|<video|<audio/);
    for (const section of sections) {
      assert.ok(html.includes(`id="${path.slice(1)}-${section.id}"`));
      assert.ok(html.includes(section.note.replaceAll('&', '&amp;')));
      assert.ok(html.includes(section.title.replaceAll('&', '&amp;')));
    }
    assert.ok(html.includes(personalReadinessNotice));
    assert.doesNotMatch(html, /Ananya|DSK-ORDER-|Demo account|debi-account-name/);
  }
  assert.match(profileSections[4].note, /No consent is collected or implied/);
  assert.match(accountSections[0].fields.join(' '), /pending, confirmed, scheduled, completed, cancelled/);
  const account = render(createElement(InformationPage, { path: '/account' }));
  for (const statement of activityDistinctions) assert.ok(account.includes(statement));
  assert.match(account, /Receipt only where applicable/);
  assert.match(account, /no tax deductibility is claimed/);
});

test('adjacent labelled header controls replace demo sign-in, without changing the bottom navigation', () => {
  const profile = render(createElement(ProfileControl, { active: false, onNavigate: () => {} }));
  const account = render(createElement(AccountControl, { active: true, onNavigate: () => {} }));
  assert.match(account, /href="\/account"/);
  assert.match(account, /<span>Account<\/span>/);
  assert.match(account, /aria-current="page"/);
  assert.doesNotMatch(profile, /aria-current/);
  const app = readFileSync('artifacts/debi-sakti/src/App.tsx', 'utf8');
  assert.match(app, /<nav className="identity-controls" aria-label="Profile and Account">/);
  assert.ok(app.indexOf('<ProfileControl') < app.indexOf('<AccountControl'));
  assert.doesNotMatch(app, /button-account-toggle|toggleAccount|return <AccountPage/);
  assert.match(app, /function LegacyAccountPage/);
  const css = readFileSync('artifacts/debi-sakti/src/components/profile-information.css', 'utf8');
  assert.match(css, /grid-template-columns:minmax\(0,1fr\) auto/);
  assert.doesNotMatch(css, /\.profile-control__text\s*\{\s*display:none/);
  for (const file of ['artifacts/debi-sakti/src/components/PersonalPage.tsx', 'artifacts/debi-sakti/src/identity-content.ts']) {
    assert.doesNotMatch(readFileSync(file, 'utf8'), /localStorage|sessionStorage|fetch\(|useQuery|useMutation|Notification\.requestPermission/);
  }
});
