import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import test from 'node:test';
import { Router } from 'wouter';
import PanchangPage, { IMD_RASHTRIYA_PANCHANG_URL } from './PanchangPage';
import { kaliPujaEvent } from '../event-calendar';
import PrefaceIntroPage, {
  PREFACE_BANNER_SRC,
  PREFACE_BANNER_PROMOTION_IMAGE_SRC,
  PREFACE_BANNER_PROMOTION_IMAGE_ALT,
  PREFACE_DURGA_PUJA_IMAGE_SRC,
  PREFACE_PANCHANG_IMAGE_SRC,
  PREFACE_PLANETARY_TRANSITION_IMAGE_SRC,
  PREFACE_FORTHCOMING_EVENTS_IMAGE_SRC,
  PREFACE_GOOD_NEWS_IMAGE_SRC,
  PREFACE_SUBTITLE,
  PREFACE_TOPICS,
} from './PrefaceIntroPage';

const renderPreface = () => renderToStaticMarkup(
  createElement(Router, { ssrPath: '/preface' }, createElement(PrefaceIntroPage)),
);

test('the new preface renders the supplied banner intact above the exact subtitle without a carousel', () => {
  const html = renderPreface();
  const bannerIndex = html.indexOf(`<img src="${PREFACE_BANNER_SRC}"`);
  const portraitPromotionIndex = html.indexOf('data-testid="preface-banner-promotion-slot"');
  const portraitPromotionImageIndex = html.indexOf(`src="${PREFACE_BANNER_PROMOTION_IMAGE_SRC}"`);
  const subtitleIndex = html.indexOf(PREFACE_SUBTITLE);

  assert.ok(bannerIndex >= 0);
  assert.ok(portraitPromotionIndex > bannerIndex);
  assert.ok(portraitPromotionImageIndex > portraitPromotionIndex && subtitleIndex > portraitPromotionImageIndex);
  assert.match(html, new RegExp(`src="${PREFACE_BANNER_PROMOTION_IMAGE_SRC}" alt="${PREFACE_BANNER_PROMOTION_IMAGE_ALT.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}" width="1280" height="1600"`));
  assert.equal((html.match(/class="preface-intro__banner-promotion-image"/g) ?? []).length, 1);
  assert.match(html, /width="2096" height="1184"/);
  assert.doesNotMatch(html, /occasion-banner|kolkata-durga|kali-puja-2026/);
  assert.equal(html.includes(PREFACE_SUBTITLE), true);

  const css = readFileSync('artifacts/debi-sakti/src/components/preface-intro-page.css', 'utf8');
  assert.match(css, /width:\s*100%/);
  assert.match(css, /height:\s*auto/);
  assert.match(css, /object-fit:\s*contain/);
  assert.match(css, /\.preface-intro__banner-promotion-slot\s*\{[^}]*aspect-ratio:\s*4\s*\/\s*5/);
  assert.match(css, /\.preface-intro__banner-promotion\s*\{[^}]*width:\s*min\(calc\(100% - 32px\),\s*432px\)/);
  assert.match(css, /\.preface-intro__banner-promotion-image\s*\{[^}]*object-fit:\s*contain/);
  assert.match(css, /@media\s*\(max-width:\s*600px\)\s*\{[\s\S]*?\.preface-intro\s*\{[^}]*padding-bottom:\s*calc\(var\(--bottom-nav-total,\s*6\.125rem\)\s*\+\s*32px\)/);
});

test('Reminder sits between the Preface text and promotional row and uses only approved event details', () => {
  const html = renderPreface();
  const copyIndex = html.indexOf(`>${PREFACE_SUBTITLE}</h1>`);
  const reminderIndex = html.indexOf('data-testid="preface-reminder-button"');
  const promotionsIndex = html.indexOf('aria-label="Promotions"');
  const component = readFileSync('artifacts/debi-sakti/src/components/PrefaceIntroPage.tsx', 'utf8');
  const css = readFileSync('artifacts/debi-sakti/src/components/preface-intro-page.css', 'utf8');

  assert.ok(copyIndex >= 0 && copyIndex < reminderIndex && reminderIndex < promotionsIndex);
  assert.match(html, /aria-expanded="false"[^>]*aria-controls="preface-reminder-content"[^>]*>Reminder<\/button>/);
  assert.equal((html.match(/data-testid="promotion-slot-/g) ?? []).length, 3);
  assert.match(component, /onClick=\{\(\) => setReminderOpen\(open => !open\)\}/);
  assert.match(component, /<h3>\{kaliPujaEvent\.title\}<\/h3>/);
  assert.match(component, /dateTime=\{kaliPujaEvent\.date\}>\{kaliPujaEvent\.dateLabel\}/);
  assert.match(component, /\{kaliPujaEvent\.venue\}/);
  assert.match(component, /Programme and Panchang\s+details are still awaiting verification/);
  assert.match(component, /data-testid="recent-durga-puja-card"/);
  assert.doesNotMatch(component, /Recently concluded · Past event|<h3>Durga Puja<\/h3>|User-supplied photo from the celebration/);
  assert.equal(PREFACE_DURGA_PUJA_IMAGE_SRC, '/visuals/recent-durga-puja-user.jpg');
  assert.match(component, /className="preface-intro__reminder-durga-image"[\s\S]*?src=\{PREFACE_DURGA_PUJA_IMAGE_SRC\}[\s\S]*?width=\{1344\}[\s\S]*?height=\{1792\}/);
  assert.match(component, /<p>User-supplied photo from the celebration\.<\/p>/);
  assert.doesNotMatch(component, /dateTime=.*Durga|Durga Puja[^<]*(?:Kolkata|venue|date)/);
  assert.match(css, /\.preface-intro__reminder-durga-image\s*\{[^}]*width:\s*100%[^}]*height:\s*auto[^}]*object-fit:\s*contain/);
  assert.match(css, /@media\s*\(max-width:\s*600px\)\s*\{[\s\S]*?\.preface-intro__reminder-durga\s*\{[^}]*grid-template-columns:\s*1fr/);
  assert.equal(kaliPujaEvent.source, 'Approved DEBI SAKTI event brief');
  assert.match(css, /\.preface-intro__reminder-button\s*\{[^}]*width:\s*100%[^}]*height:\s*clamp\(60px,\s*9\.5vw,\s*90px\)/);
  assert.match(css, /@media\s*\(max-width:\s*600px\)\s*\{[\s\S]*?\.preface-intro__reminder-button\s*\{[^}]*height:\s*clamp\(54px,\s*19\.5vw,\s*77\.5px\)/);
});

test('the original Home experience remains the initial route and the Preface is opened separately', () => {
  const app = readFileSync('artifacts/debi-sakti/src/App.tsx', 'utf8');
  assert.match(app, /if\(path==='\/'\|\|path==='\/home'\) return <Home\/>;/);
  assert.match(app, /if\(path==='\/preface'\) return <PrefaceIntroPage\/>;/);
  assert.match(app, /function Home\(\) \{\s*return <DevotionalHome language=\{useLanguage\(\)\}\/>;\s*\}/);
  assert.match(app, /'\/preface','\/home'/);
  const navigation = readFileSync('artifacts/debi-sakti/src/components/BottomNavigation.tsx', 'utf8');
  assert.match(navigation, /id: 'home', label: 'Home', href: '\/preface'/);
});

test('Preface shows the three supplied promotional artworks in order and keeps the four topic destinations', () => {
  const html = renderPreface();
  assert.deepEqual(PREFACE_TOPICS, ['Panchang', 'Recent Planetary Transition', 'Forthcoming Events', 'Good News']);
  assert.equal((html.match(/data-testid="promotion-slot-/g) ?? []).length, 3);
  const firstArtworkIndex = html.indexOf('src="/visuals/preface-nabagraha-shanti-promotion-user.jpg"');
  const secondArtworkIndex = html.indexOf('src="/visuals/preface-rudrabhishek-promotion-user.jpg"');
  const thirdArtworkIndex = html.indexOf('src="/visuals/preface-das-mahavidya-havan-promotion-user.jpg"');
  assert.ok(firstArtworkIndex >= 0);
  assert.ok(secondArtworkIndex > firstArtworkIndex);
  assert.ok(thirdArtworkIndex > secondArtworkIndex);
  assert.equal((html.match(/width="2448" height="960"/g) ?? []).length, 3);
  assert.match(html, /alt="User-supplied DEBI SAKTI promotional artwork reading “Nabagraha Shanti/);
  assert.match(html, /alt="User-supplied DEBI SAKTI promotional artwork reading “Rudrabhishek/);
  assert.match(html, /alt="User-supplied DEBI SAKTI promotional artwork reading “Das Mahavidya Havan/);
  assert.doesNotMatch(html, />Promotion slot</);
  assert.match(html, /class="preface-intro__promo-track"[^>]*aria-label="Promotional tiles"/);
  for (const topic of PREFACE_TOPICS) assert.ok(html.includes(topic));
  assert.match(html, /data-testid="preface-topic-forthcoming-events" href="\/events"/);
  for (const id of ['panchang', 'recent-planetary-transition', 'good-news']) {
    assert.match(html, new RegExp(`data-testid="preface-topic-${id}"`));
  }
  assert.match(
    html,
    new RegExp(`<img class="preface-intro__topic-media preface-intro__topic-image" src="${PREFACE_PANCHANG_IMAGE_SRC}" alt="User-supplied Panchang artwork depicting a reader beside an ornate zodiac wheel." width="1200" height="900"`),
  );
  const panchangTopicIndex = html.indexOf(`data-testid="preface-topic-panchang"`);
  const planetaryTopicIndex = html.indexOf(`data-testid="preface-topic-recent-planetary-transition"`);
  const forthcomingTopicIndex = html.indexOf(`data-testid="preface-topic-forthcoming-events"`);
  const goodNewsTopicIndex = html.indexOf(`data-testid="preface-topic-good-news"`);
  const panchangArtworkIndex = html.indexOf(`src="${PREFACE_PANCHANG_IMAGE_SRC}"`);
  const planetaryArtworkIndex = html.indexOf(`src="${PREFACE_PLANETARY_TRANSITION_IMAGE_SRC}"`);
  const forthcomingArtworkIndex = html.indexOf(`src="${PREFACE_FORTHCOMING_EVENTS_IMAGE_SRC}"`);
  const goodNewsArtworkIndex = html.indexOf(`src="${PREFACE_GOOD_NEWS_IMAGE_SRC}"`);
  assert.ok(panchangTopicIndex >= 0 && panchangTopicIndex < panchangArtworkIndex);
  assert.ok(panchangArtworkIndex < planetaryTopicIndex && planetaryTopicIndex < planetaryArtworkIndex);
  assert.ok(planetaryArtworkIndex < forthcomingTopicIndex && forthcomingTopicIndex < forthcomingArtworkIndex);
  assert.ok(forthcomingArtworkIndex < goodNewsTopicIndex && goodNewsTopicIndex < goodNewsArtworkIndex);
  assert.match(
    html,
    new RegExp(`<img class="preface-intro__topic-media preface-intro__topic-image" src="${PREFACE_PLANETARY_TRANSITION_IMAGE_SRC}" alt="User-supplied planetary transition artwork depicting a zodiac wheel and planets." width="1200" height="900"`),
  );
  assert.match(
    html,
    new RegExp(`<img class="preface-intro__topic-media preface-intro__topic-image" src="${PREFACE_FORTHCOMING_EVENTS_IMAGE_SRC}" alt="User-supplied forthcoming events artwork depicting a decorated temple and a devotional gathering." width="1200" height="900"`),
  );
  assert.match(
    html,
    new RegExp(`<img class="preface-intro__topic-media preface-intro__topic-image" src="${PREFACE_GOOD_NEWS_IMAGE_SRC}" alt="User-supplied Good News artwork depicting devotees viewing a glowing devotional scroll." width="1792" height="1344"`),
  );
  assert.ok(html.includes('data-testid="preface-topic-panchang"'));
  assert.ok(html.includes('href="/panchang"'));
  assert.equal(readFileSync(`artifacts/debi-sakti/public${PREFACE_PANCHANG_IMAGE_SRC}`).length > 0, true);
  assert.equal(readFileSync(`artifacts/debi-sakti/public${PREFACE_PLANETARY_TRANSITION_IMAGE_SRC}`).length > 0, true);
  assert.equal(readFileSync(`artifacts/debi-sakti/public${PREFACE_FORTHCOMING_EVENTS_IMAGE_SRC}`).length > 0, true);
  assert.equal(readFileSync(`artifacts/debi-sakti/public${PREFACE_GOOD_NEWS_IMAGE_SRC}`).length > 0, true);
  const css = readFileSync('artifacts/debi-sakti/src/components/preface-intro-page.css', 'utf8');
  const sharedStyles = readFileSync('artifacts/debi-sakti/src/index.css', 'utf8');
  assert.match(sharedStyles, /\.btn\s*\{[^}]*background:\s*#8d174c/);
  assert.match(css, /\.preface-intro__promo-slot\s*\{[^}]*border:\s*1px solid #8d174c[^}]*background:\s*#8d174c[^}]*color:\s*#fff/);
  assert.match(css, /\.preface-intro__topic\s*\{[^}]*background:\s*#8d174c[^}]*color:\s*#fff/);
  assert.match(css, /\.preface-intro__topic-label\s*\{[^}]*color:\s*#fff/);
  assert.match(css, /\.preface-intro__topic-image\s*\{[^}]*object-fit:\s*contain/);
  assert.match(css, /\.preface-intro__promo-track\s*\{[^}]*overflow-x:\s*auto/);
  assert.match(css, /\.preface-intro__promo-slot\s*\{[^}]*aspect-ratio:\s*8\s*\/\s*5/);
  assert.match(css, /\.preface-intro__promo-slot\s*\{[^}]*flex:\s*0 0 clamp\(192px,\s*30\.4vw,\s*288px\)/);
  assert.match(css, /\.preface-intro__promo-image\s*\{[^}]*object-fit:\s*cover[^}]*object-position:\s*center/);
  assert.match(css, /@media\s*\(max-width:\s*600px\)\s*\{[\s\S]*?\.preface-intro__promo-slot\s*\{[^}]*flex-basis:\s*min\(62\.4vw,\s*248px\)/);
  assert.match(css, /\.preface-intro__topic-grid\s*\{[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/);
  assert.match(css, /\.preface-intro__topic-media\s*\{[^}]*aspect-ratio:\s*4\s*\/\s*3/);
  assert.match(css, /\.preface-intro__topic\s*\{[^}]*border-radius:\s*10px/);
  assert.match(css, /\.preface-intro__topic-label\s*\{[^}]*font-size:\s*0\.9rem/);
  const taraGalleryCss = readFileSync('artifacts/debi-sakti/src/phase-one/phase-one.css', 'utf8');
  assert.match(taraGalleryCss, /\.tara-gallery-image\s*\{[^}]*aspect-ratio:\s*4\/3/);
  assert.match(taraGalleryCss, /\.tara-gallery-item\s*\{[^}]*border-radius:\s*10px/);
});

test('Panchang destination accepts a city and date and discloses the IMD coverage limits', () => {
  const html = renderToStaticMarkup(
    createElement(Router, { ssrPath: '/panchang' }, createElement(PanchangPage)),
  );
  const app = readFileSync('artifacts/debi-sakti/src/App.tsx', 'utf8');

  assert.match(app, /if\(path==='\/panchang'\) return <PanchangPage\/>;/);
  assert.match(html, /id="panchang-city"[^>]*value="Kolkata"/);
  assert.match(html, /id="panchang-date"[^>]*type="date"/);
  assert.match(html, /Panchang readings for this city and date are not connected/);
  assert.match(html, /Special for Today/);
  assert.match(html, /Do &amp; don’t guidance/);
  assert.match(html, /Horoscope/);
  assert.match(html, /Auspicious mantra/);
  for (const timing of ['Auspicious timings', 'Abhijit Muhurat', 'Shubh Muhurat', 'Gulik Kaal', 'Rahu Kaal', 'Yamghant Kaal']) {
    assert.ok(html.includes(timing));
  }
  for (const celestial of ['Sunrise', 'Sunset', 'Moonrise', 'Moonset']) {
    assert.ok(html.includes(celestial));
  }
  assert.match(html, /four metropolitan cities/);
  assert.match(html, /does not calculate or fetch readings/);
  assert.match(html, new RegExp(`href="${IMD_RASHTRIYA_PANCHANG_URL.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`));
  assert.match(html, /target="_blank" rel="noopener noreferrer"/);

  const pujasIndex = html.indexOf('data-testid="panchang-special-pujas"');
  const tithiIndex = html.indexOf('data-testid="panchang-upcoming-tithi"');
  const sourceIndex = html.indexOf('id="panchang-source-title"');
  assert.ok(pujasIndex >= 0 && tithiIndex > pujasIndex);
  assert.ok(sourceIndex > tithiIndex);
  const demoPujas = html.slice(pujasIndex, tithiIndex);
  assert.equal((demoPujas.match(/data-testid="card-panchang-demo-puja-/g) ?? []).length, 3);
  assert.equal((demoPujas.match(/DEMO ARTWORK PLACEHOLDER/g) ?? []).length, 3);
  assert.match(demoPujas, /SAMPLE DATE—NOT REAL/);
  assert.match(demoPujas, /aria-expanded="false"/);
  assert.match(demoPujas, /Details not configured\. No booking is available\./);

  const demoTithis = html.slice(tithiIndex, sourceIndex);
  assert.match(demoTithis, /Verified upcoming observances are unavailable until an approved data source is connected/);
  assert.match(demoTithis, /NO VERIFIED DATA · No sample dates are shown/);
  assert.match(demoTithis, /aria-label="Filter upcoming observances"/);
  for (const category of ['All', 'Holidays', 'Ekadashi', 'Amavasya']) {
    assert.match(demoTithis, new RegExp(`data-testid="button-panchang-tithi-filter-${category.toLowerCase()}"`));
  }
  assert.equal((demoTithis.match(/data-testid="card-panchang-tithi-/g) ?? []).length, 0);
  assert.match(demoTithis, /aria-pressed="true"/);
  assert.match(demoTithis, /No verified upcoming observances are available because no approved data source is connected/);
  assert.doesNotMatch(demoTithis, /Sample date|Sample holiday|Sample Ekadashi|Sample Amavasya/);

  const panchangCss = readFileSync('artifacts/debi-sakti/src/components/panchang-page.css', 'utf8');
  assert.match(panchangCss, /\.panchang-tithi-filters\s*\{[^}]*overflow-x:\s*auto/);
  assert.match(panchangCss, /@media\s*\(max-width:\s*760px\)\s*\{[\s\S]*?\.panchang-puja-card\s*\{[^}]*grid-template-columns:\s*1fr/);
});

test('Preface shows all supplied lower promotional artworks in their assigned slots', () => {
  const html = renderPreface();
  const topicsIndex = html.indexOf('aria-label="Topics"');
  const lowerPromotionsIndex = html.indexOf('aria-label="Additional promotions"');
  assert.ok(topicsIndex >= 0 && lowerPromotionsIndex > topicsIndex);

  const lowerPromotions = html.slice(lowerPromotionsIndex);
  assert.match(lowerPromotions, /aria-label="New promotional artwork slots"/);
  assert.equal((lowerPromotions.match(/data-testid="lower-promotion-slot-/g) ?? []).length, 3);
  assert.equal((lowerPromotions.match(/class="preface-intro__lower-promo-image"/g) ?? []).length, 3);
  assert.match(lowerPromotions, /src="\/visuals\/preface-shani-dosh-nivaran-puja-user\.jpg"/);
  assert.match(lowerPromotions, /alt="User-supplied promotional artwork reading “Shani Dosh Nivaran Puja”\."/);
  assert.match(lowerPromotions, /src="\/visuals\/preface-manglik-dosh-nivaran-puja-user\.jpg"/);
  assert.match(lowerPromotions, /alt="User-supplied promotional artwork reading “Manglik Dosh Nivaran Puja”\."/);
  assert.match(lowerPromotions, /src="\/visuals\/preface-rahu-ketu-dosh-nivaran-puja-user\.jpg"/);
  assert.match(lowerPromotions, /alt="User-supplied promotional artwork reading “Rahu Ketu Dosh Nivaran Puja”\."/);
  assert.match(lowerPromotions, /data-testid="lower-promotion-slot-2"[^>]*aria-label="User-supplied promotional artwork: Manglik Dosh Nivaran Puja"/);
  assert.match(lowerPromotions, /data-testid="lower-promotion-slot-3"[^>]*aria-label="User-supplied promotional artwork: Rahu Ketu Dosh Nivaran Puja"/);
  for (const slot of ['lower-promotion-slot-1', 'lower-promotion-slot-2', 'lower-promotion-slot-3']) {
    assert.ok(lowerPromotions.includes(`data-testid="${slot}"`));
  }

  const css = readFileSync('artifacts/debi-sakti/src/components/preface-intro-page.css', 'utf8');
  assert.match(css, /\.preface-intro__promo-slot\s*\{[^}]*aspect-ratio:\s*8\s*\/\s*5/);
  assert.match(css, /\.preface-intro__promo-track\s*\{[^}]*align-items:\s*flex-start/);
  assert.match(css, /\.preface-intro__lower-promo-image\s*\{[^}]*object-fit:\s*contain/);
  assert.match(css, /\.preface-intro__promo-track\s*\{[^}]*overflow-x:\s*auto/);
});

test('Preface portrait row has three matching clickable single-segment design slots', () => {
  const html = renderPreface();
  const existingRow = html.indexOf('aria-label="Additional promotions"');
  const portraitRow = html.indexOf('aria-label="Portrait promotional designs"');
  assert.ok(existingRow >= 0 && portraitRow > existingRow);

  const portraitContent = html.slice(portraitRow);
  assert.match(portraitContent, /aria-label="Three portrait promotional design slots"/);
  assert.equal((portraitContent.match(/data-testid="portrait-promotion-slot-/g) ?? []).length, 3);
  assert.equal((portraitContent.match(/class="preface-intro__portrait-promo-slot"/g) ?? []).length, 3);
  assert.equal((portraitContent.match(/aria-haspopup="dialog"/g) ?? []).length, 3);
  assert.equal((portraitContent.match(/aria-label="Open promotional design:/g) ?? []).length, 3);
  assert.equal((portraitContent.match(/aria-label="Open portrait promotional design slot /g) ?? []).length, 0);
  assert.equal((portraitContent.match(/class="preface-intro__portrait-promo-image"/g) ?? []).length, 3);
  assert.equal((portraitContent.match(/Complete design to be supplied/g) ?? []).length, 0);
  assert.match(portraitContent, /src="\/visuals\/preface-das-mahavidya-puja-user\.webp"/);
  assert.match(portraitContent, /src="\/visuals\/preface-neel-saraswati-puja-user\.webp"/);
  assert.match(portraitContent, /src="\/visuals\/preface-bagalamukhi-rectified-promotion-user\.webp"/);
  assert.match(portraitContent, /alt="User-supplied Das Mahavidya Puja, Hawan &amp; Yagya artwork with embedded title, shown in full\."/);
  assert.match(portraitContent, /alt="User-supplied Neel Saraswati Puja, Hawan &amp; Yagya artwork with embedded title, shown in full\."/);
  assert.match(portraitContent, /alt="User-supplied Maa Bagalamukhi Shatru Daman Puja artwork with embedded title, shown in full\."/);
  assert.doesNotMatch(portraitContent, /preface-bagalamukhi-shatru-daman-puja-user\.jpg|portrait-promo-copy|portrait-promo-artwork/);
  assert.match(portraitContent, /<dialog[^>]*aria-labelledby="preface-portrait-design-dialog-title"/);
  assert.match(portraitContent, /Promotional design/);
  assert.match(portraitContent, /Further details for this design are not configured yet\./);
  assert.match(portraitContent, /aria-label="Close promotional design notice"/);

  const css = readFileSync('artifacts/debi-sakti/src/components/preface-intro-page.css', 'utf8');
  assert.match(css, /\.preface-intro__portrait-promo-track\s*\{[^}]*overflow-x:\s*auto/);
  assert.match(css, /\.preface-intro__portrait-promo-slot\s*\{[^}]*flex:\s*0 0 66\.6667%[^}]*place-items:\s*center[^}]*aspect-ratio:\s*3 \/ 5[^}]*background:\s*#f8f3e9[^}]*cursor:\s*pointer/);
  assert.match(css, /\.preface-intro__portrait-promo-image\s*\{[^}]*object-fit:\s*contain/);
  assert.doesNotMatch(css, /preface-intro__portrait-promo-slot--middle|portrait-promo-artwork|portrait-promo-copy/);
  assert.match(css, /@media \(max-width: 600px\) \{[\s\S]*?\.preface-intro__portrait-promo-slot\s*\{[^}]*flex:\s*0 0 75vw[^}]*height:\s*calc\(92\.5926vw - 33\.3333px\)[^}]*aspect-ratio:\s*auto/);
  assert.match(css, /@media\s*\(max-width:\s*600px\)\s*\{[\s\S]*?\.preface-intro__portrait-promotions,[\s\S]*?\{[^}]*width:\s*min\(calc\(100% - 32px\),\s*980px\)/);
});

test('the three portrait buttons display the assigned exact uploaded full-frame artworks in order', () => {
  const assets = [
    {
      publicPath: 'artifacts/debi-sakti/public/visuals/preface-das-mahavidya-puja-user.webp',
      uploadPath: 'attached_assets/0_14066_1793971205639.webp',
      filename: '/visuals/preface-das-mahavidya-puja-user.webp',
      page: '/preface: bottom portrait promotional button 1 only',
    },
    {
      publicPath: 'artifacts/debi-sakti/public/visuals/preface-neel-saraswati-puja-user.webp',
      uploadPath: 'attached_assets/0_14071_1793974454688.webp',
      filename: '/visuals/preface-neel-saraswati-puja-user.webp',
      page: '/preface: bottom portrait promotional button 2 only',
    },
    {
      publicPath: 'artifacts/debi-sakti/public/visuals/preface-bagalamukhi-rectified-promotion-user.webp',
      uploadPath: 'attached_assets/0_14067_1793971212596.webp',
      filename: '/visuals/preface-bagalamukhi-rectified-promotion-user.webp',
      page: '/preface: bottom portrait promotional button 3 only',
    },
  ];
  const manifest = readFileSync('artifacts/debi-sakti/src/asset-provenance.ts', 'utf8');
  for (const asset of assets) {
    assert.deepEqual(readFileSync(asset.publicPath), readFileSync(asset.uploadPath));
    assert.match(manifest, new RegExp(`filename: '${asset.filename.replaceAll('/', '\\/')}'`));
    assert.match(manifest, new RegExp(`permittedPages: \\['${asset.page.replaceAll('/', '\\/')}'\\]`));
  }
  assert.match(manifest, /pixels: \{ width: 905, height: 1017 \}/);
});

test('the previously supplied portrait artwork remains unchanged in the project', () => {
  const asset = readFileSync('artifacts/debi-sakti/public/visuals/preface-bagalamukhi-shatru-daman-puja-user.jpg');
  const uploaded = readFileSync('attached_assets/Meta_AI_890970473_932496073130090_5521939460409796120_n_20261_1793960568832.webp');
  assert.deepEqual(asset, uploaded);
  assert.doesNotMatch(renderPreface(), /preface-bagalamukhi-shatru-daman-puja-user\.jpg/);
  const manifest = readFileSync('artifacts/debi-sakti/src/asset-provenance.ts', 'utf8');
  assert.match(manifest, /filename: '\/visuals\/preface-bagalamukhi-shatru-daman-puja-user\.jpg'/);
  assert.match(manifest, /permittedPages: \['\/preface: middle portrait promotional tile only'\]/);
  assert.match(manifest, /pixels: \{ width: 1200, height: 2000 \}/);
});

test('the portrait promotion below the welcome banner is the exact user upload', () => {
  const asset = readFileSync(`artifacts/debi-sakti/public${PREFACE_BANNER_PROMOTION_IMAGE_SRC}`);
  const uploaded = readFileSync('attached_assets/IMG-20261105-WA0007_1793879533332.jpg');
  assert.deepEqual(asset, uploaded);
  const manifest = readFileSync('artifacts/debi-sakti/src/asset-provenance.ts', 'utf8');
  assert.match(manifest, /filename: '\/visuals\/preface-ganga-promotion-user\.jpg'/);
  assert.match(manifest, /pixels: \{ width: 1280, height: 1600 \}/);
  assert.match(manifest, /\/preface: separate promotional artwork directly below the welcome banner/);
  assert.match(manifest, /\/puja-seva: promotional artwork directly below the Puja \/ Arpan banner/);
});
