import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { AcharyaSpecialisationChoices, PhaseOnePage, phaseOnePaths } from './PhaseOnePage';
import { acharyaListingPaths, acharyaSpecialisations, acharyaSpecialisationPath, activeAcharyaSpecialisations, debtas, meta, peethaCategories, temples } from './content';
import { approvedAcharyaRecords, navItems, entities, phaseOneDirectory, searchIndex, getApprovedAcharyasForSpecialisation } from '../data';
import type { AcharyaProviderRecord } from '../data';
import { ServicePreview } from '../components/ServicePreview';
import { LivePreview } from '../components/LivePreview';
import { FestivalCalendar } from '../components/FestivalCalendar';
import { kaliPujaEvent } from '../event-calendar';
import {
  bhavatariniLocationDirections,
  kaliLocationDirections,
  LocationDirectionsContent,
  taraLocationDirections,
  tarapeethTempleLocationDirections,
} from './LocationDirectionsContent';
import { editorialRecords } from './editorial';

const renderPage = (path: string) => renderToStaticMarkup(
  createElement(Router, { ssrPath: path }, createElement(PhaseOnePage, { path })),
);
const plain = (html: string) => html.replaceAll('&#x27;', "'").replaceAll('&amp;', '&');

test('all Phase One routes render content and have a title and description', () => {
  assert.equal(new Set(phaseOnePaths).size, phaseOnePaths.length);
  for (const path of phaseOnePaths) {
    const html = renderPage(path);
    if (path === '/temples/tarapith') {
      assert.doesNotMatch(html, /<h1(?:\s|>)/, path);
    } else {
      assert.match(html, /<h1(?:\s|>)/, path);
    }
    assert.ok(meta[path]?.title && meta[path]?.desc, `Missing metadata: ${path}`);
    assert.ok(html.length > 500, path);
  }
});

test('Kriya & Acharya shows only its five approved specialisations on canonical and legacy routes', () => {
  assert.equal(phaseOneDirectory.length, 5);
  for (const section of phaseOneDirectory) {
    assert.ok(phaseOnePaths.includes(section.href));
    assert.ok(navItems.some(([, href]) => href === section.href));
  }
  assert.ok(navItems.some(([label, href]) => label === 'Kriya & Acharya' && href === '/practice-practitioner'));
  assert.ok(!navItems.some(([label]) => label === 'Practice & Practitioner'));
  const canonical = plain(renderPage('/practice-practitioner'));
  const legacyAlias = plain(renderPage('/practitioners'));
  assert.equal(canonical, legacyAlias);
  assert.match(canonical, /<h1>Kriya & Acharya<\/h1>/);
  assert.equal((canonical.match(/data-testid="acharya-specialisation"/g) ?? []).length, 1);
  assert.equal((canonical.match(/data-testid="acharya-specialisation-link"/g) ?? []).length, 4);
  assert.equal(meta['/practice-practitioner'].title, 'Kriya & Acharya — DEBI SAKTI');
  for (const legacyLabel of ['Pujari', 'Pandit', 'Sebayat', 'Panda', 'Practitioners', 'Yoga Guru', 'Tantrik', 'Astrologer']) {
    assert.ok(!canonical.includes(legacyLabel), `Retired label still appears: ${legacyLabel}`);
  }
  assert.deepEqual(entities.practitioners, []);
  for (const retiredProfile of ['Sample Pujari', 'Sample Sebayet', 'Sample Devi Upasak']) {
    assert.ok(!searchIndex.some(item => item.name === retiredProfile || item.href.includes(retiredProfile.toLowerCase().replaceAll(' ', '-'))));
    assert.ok(!canonical.includes(retiredProfile));
  }
  assert.match(canonical, /Tantra Kriya/);
  assert.match(canonical, /non-consensual/);
});

test('Acharya provides exactly five informational specialisations and keeps Yoga planned', () => {
  const expected = [
    { name: 'Vedacharya', description: 'Specialists in Vedic traditions and practices.' },
    { name: 'Vaishnavacharya', description: 'Specialists in Vaishnava traditions and practices.' },
    { name: 'Tantracharya', description: 'Specialists in Tantra traditions and practices.' },
    { name: 'Jyotishacharya', description: 'Specialists in Jyotish and traditional astrological practices.' },
    { name: 'Yogacharya', description: 'Specialists in Yoga traditions and practices.' },
  ];
  assert.deepEqual(acharyaSpecialisations.map(({ name, description }) => ({ name, description })), expected);
  assert.equal(acharyaSpecialisations.filter(specialisation => specialisation.planned).map(specialisation => specialisation.name).join(','), 'Yogacharya');

  const choicesHtml = plain(renderToStaticMarkup(
    createElement(Router, { ssrPath: '/practice-practitioner' }, createElement(AcharyaSpecialisationChoices)),
  ));
  assert.equal((choicesHtml.match(/data-testid="acharya-specialisation"/g) ?? []).length, 1);
  assert.equal((choicesHtml.match(/data-testid="acharya-specialisation-link"/g) ?? []).length, 4);
  for (const { name, description } of expected) {
    assert.ok(choicesHtml.includes(name));
    assert.ok(choicesHtml.includes(description));
  }
  assert.match(choicesHtml, /Yogacharya is planned for a later stage/);
  assert.match(choicesHtml, /Planned · not live · not bookable/);
  for (const specialisation of activeAcharyaSpecialisations) {
    assert.match(choicesHtml, new RegExp(`href="${acharyaSpecialisationPath(specialisation.name)}"`));
    assert.doesNotMatch(choicesHtml, new RegExp(`View approved ${specialisation.name} Acharyas`));
  }
  assert.doesNotMatch(choicesHtml, /href="[^"]*yogacharya/);
  assert.doesNotMatch(choicesHtml, /REQUEST|SCHEDULE|Sample profile/);
});

test('specialisation listings show only matching registered and approved records', () => {
  assert.deepEqual(approvedAcharyaRecords, []);
  for (const specialisation of activeAcharyaSpecialisations) {
    const path = acharyaSpecialisationPath(specialisation.name);
    assert.ok(acharyaListingPaths.includes(path));
    assert.ok(phaseOnePaths.includes(path));
    assert.ok(meta[path]);
    const html = plain(renderPage(path));
    assert.match(html, new RegExp(`<h1>${specialisation.name}</h1>`));
    assert.doesNotMatch(html, new RegExp(`${specialisation.name} Acharyas`));
    assert.match(html, /No verified Acharyas are currently listed in this category/);
    assert.match(html, /no connected provider registration or verification records/i);
    assert.doesNotMatch(html, /Sample Pujari|Sample Sebayet|Sample Devi Upasak/);
  }

  const record = (
    name: string,
    specialisation: AcharyaProviderRecord['specialisation'],
    registrationStatus: AcharyaProviderRecord['registrationStatus'],
    verificationStatus: AcharyaProviderRecord['verificationStatus'],
  ): AcharyaProviderRecord => ({
    name,
    subtitle: 'test fixture only',
    href: `/practitioners/test-${name.toLowerCase().replaceAll(' ', '-')}`,
    type: 'Kriya & Acharya',
    specialisation,
    registrationStatus,
    verificationStatus,
  });
  const testOnlyRecords = [
    record('TEST registered approved Vedacharya', 'Vedacharya', 'registered', 'approved'),
    record('TEST pending registration', 'Vedacharya', 'pending', 'approved'),
    record('TEST pending verification', 'Vedacharya', 'registered', 'pending'),
    record('TEST different specialization', 'Vaishnavacharya', 'registered', 'approved'),
    record('TEST planned Yogacharya', 'Yogacharya', 'registered', 'approved'),
  ];
  assert.deepEqual(
    getApprovedAcharyasForSpecialisation('Vedacharya', testOnlyRecords).map(item => item.name),
    ['TEST registered approved Vedacharya'],
  );
  assert.deepEqual(getApprovedAcharyasForSpecialisation('Yogacharya', testOnlyRecords), []);
});

test('deities link to correct temples; unselected temples are not invented', () => {
  assert.equal(debtas.length, 5);
  assert.match(renderPage('/pancha-debta/shiva'), /href="\/temples\/tarakeswar"/);
  assert.match(renderPage('/pancha-debta/vishnu'), /href="\/temples\/puri-jagannath"/);
  assert.match(renderPage('/pancha-debta/debi-shakti'), /href="\/debi-peethas"/);
  for (const name of ['ganesha', 'surya']) assert.match(renderPage(`/pancha-debta/${name}`), /Temple to be confirmed/);
});

test('main Sacred Temples landing starts its listings directly after the banner', () => {
  const landing = plain(renderPage('/sacred-temples'));
  const bannerIndex = landing.indexOf('class="sacred-temples-banner"');
  const firstCardIndex = landing.indexOf('data-testid="card-temple-kalighat-temple"');
  assert.notEqual(bannerIndex, -1);
  assert.notEqual(firstCardIndex, -1);
  assert.ok(firstCardIndex > bannerIndex);
  assert.match(landing, /class="p1-grid banner-directory-grid"/);
  assert.equal((landing.match(/class="card banner-directory-tile"/g) ?? []).length, 4);
  for (const slug of ['tarakeswar', 'puri-jagannath', 'nabagraha']) {
    assert.doesNotMatch(landing, new RegExp(`data-testid="card-temple-${slug}"`));
  }
  assert.doesNotMatch(landing, /class="notice editorial-collection"/);
  assert.doesNotMatch(landing, /Editorial review needed|Existing project listings are not independently verified institutional or historical records|Individual pages distinguish temple association, location, history, significance, gallery and other-information states/);

  const kalighatCardStart = landing.indexOf('data-testid="card-temple-kalighat-temple"');
  const dakshineshwarCardStart = landing.indexOf('data-testid="card-temple-dakshineshwar"', kalighatCardStart);
  assert.notEqual(kalighatCardStart, -1);
  assert.ok(dakshineshwarCardStart > kalighatCardStart);
  const kalighatCard = landing.slice(kalighatCardStart, dakshineshwarCardStart);
  assert.match(kalighatCard, /<h2><a[^>]+>Kalighat Temple<\/a><\/h2>/);
  assert.match(kalighatCard, />Open\s*<svg/);
  assert.doesNotMatch(kalighatCard, /details-location-kalighat-temple|Location and directions|কালীঘাট হলো|পিনকোড|22\.52034|openstreetmap|google\.com\/maps/);
  const landingTarapithStart = landing.indexOf('data-testid="card-temple-tarapith"');
  assert.notEqual(landingTarapithStart, -1);
  const landingTarapithEnd = landing.indexOf('</article>', landingTarapithStart);
  assert.ok(landingTarapithEnd > landingTarapithStart);
  const landingTarapithCard = landing.slice(landingTarapithStart, landingTarapithEnd);
  assert.match(landingTarapithCard, /<h2><a[^>]+href="\/temples\/tarapith"[^>]*>Tarapeeth Temple<\/a><\/h2>/);
  assert.match(landingTarapithCard, /aria-label="Explore Tarapeeth Temple"/);
  assert.equal((landingTarapithCard.match(/class="btn-quiet temple-card-open"/g) ?? []).length, 1);
  assert.match(landingTarapithCard, /href="\/temples\/tarapith"[^>]*>Open\s*<svg/);
  assert.doesNotMatch(landingTarapithCard, /Location and directions|details-location-tarapith|View location|tara\/know-your-deity|Exact temple pin not verified|maps\/search/);
  const landingDakshineshwarStart = landing.indexOf('data-testid="card-temple-dakshineshwar"');
  assert.notEqual(landingDakshineshwarStart, -1);
  const nextLandingCardStart = landing.indexOf('data-testid="card-temple-', landingDakshineshwarStart + 1);
  assert.ok(nextLandingCardStart > landingDakshineshwarStart);
  const landingDakshineshwarCard = landing.slice(landingDakshineshwarStart, nextLandingCardStart);
  assert.match(landingDakshineshwarCard, /<h2><a[^>]+>Dakshineswar Kali Temple<\/a><\/h2>/);
  assert.match(landingDakshineshwarCard, />Open\s*<svg/);
  assert.doesNotMatch(landingDakshineshwarCard, /details-location-dakshineshwar|Location and directions|দক্ষিণেশ্বর কালী মন্দির|22\.6550|openstreetmap|google\.com\/maps/);

  const separateTempleList = plain(renderPage('/temples'));
  for (const slug of ['tarakeswar', 'puri-jagannath', 'nabagraha']) {
    assert.match(separateTempleList, new RegExp(`data-testid="card-temple-${slug}"`));
  }
  assert.match(separateTempleList, /class="notice editorial-collection"/);
  assert.match(separateTempleList, /Existing project listings are not independently verified institutional or historical records/);
  assert.match(separateTempleList, /data-testid="details-location-kalighat-temple"/);
  assert.match(separateTempleList, /data-testid="details-location-dakshineshwar"/);
  assert.match(separateTempleList, /data-testid="details-location-tarapith"/);
  assert.match(separateTempleList, /href="\/dash-mahavidya\/tara\/know-your-deity#tara-location"[^>]*>View location/);
  assert.match(meta['/sacred-temples'].desc, /Tarapeeth/);
  assert.doesNotMatch(meta['/sacred-temples'].desc, /Tarapith/);
  assert.match(meta['/temples'].desc, /Tarapeeth/);
  assert.doesNotMatch(meta['/temples'].desc, /Tarapith/);
  assert.equal(meta['/temples/tarapith'].title, 'Tarapeeth Temple — DEBI SAKTI');
  assert.match(meta['/temples/tarapith'].desc, /Tarapeeth Temple/);
  assert.doesNotMatch(meta['/temples/tarapith'].desc, /Tarapith/);
  const tarapithDetail = plain(renderPage('/temples/tarapith'));
  assert.match(tarapithDetail, /Tarapeeth, Birbhum, West Bengal, near the Dwarka River, coordinates approximately 24\.11° N, 87\.80° E, nearest city\/railway hub Rampurhat\./);
  assert.match(tarapithDetail, /aria-label="Tarapeeth map preview"/);
  assert.match(tarapithDetail, /href="https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=Tarapeeth%2C\+Birbhum%2C\+West\+Bengal"/);
  assert.match(tarapithDetail, /Search Tarapeeth on a map \(place-name search; opens in a new tab\)/);
  assert.doesNotMatch(tarapithDetail, /Tarapith, Birbhum|Search Tarapith|aria-label="Tarapith map preview"/);
  const kalighatDetail = plain(renderPage('/temples/kalighat-temple'));
  const kalighatOtherStart = kalighatDetail.indexOf('data-editorial-field="other"');
  assert.notEqual(kalighatOtherStart, -1);
  const kalighatOtherPanel = kalighatDetail.slice(kalighatOtherStart);
  assert.doesNotMatch(kalighatOtherPanel, /Editorial review needed|Existing project content needs editorial review\. Content\/source verification pending\./);
  assert.match(kalighatDetail, /aria-label="Location and directions"/);
});

test('all place pages have reusable fields and their configured location maps', () => {
  for (const path of [...temples.map(t => `/temples/${t.slug}`), '/debi-peethas/kamakhya', '/debi-peethas/vimala']) {
    const html = renderPage(path);
    for (const field of ['Location', 'History', 'Significance', 'Gallery', 'Other information']) {
      assert.ok(html.includes(field), `${path}: ${field}`);
    }
    if (path === '/temples/kalighat-temple' || path === '/temples/dakshineshwar') {
      assert.doesNotMatch(html, /Sources and attribution/);
    } else {
      assert.ok(html.includes('Sources and attribution'), `${path}: Sources`);
    }
    assert.match(html, /google\.com\/maps\/search\/\?api=1/);
    if (path === '/temples/tarapith') {
      assert.match(html, /Exact temple pin not verified; map preview pending location verification\./);
      assert.doesNotMatch(html, /google\.com\/maps\/dir\/\?api=1/);
    } else if (path === '/temples/kalighat-temple') {
      assert.match(html, /Kalighat Kali Temple at coordinates 22\.52034° N, 88\.34342° E\./);
      assert.doesNotMatch(html, /google\.com\/maps\/dir\/\?api=1/);
    } else if (path === '/temples/dakshineshwar') {
      const normalizedHtml = plain(html);
      assert.ok(normalizedHtml.includes(bhavatariniLocationDirections.text), 'detail page reuses the exact Bhavatarini location text');
      const locationStart = normalizedHtml.indexOf('data-editorial-field="location"');
      const historyStart = normalizedHtml.indexOf('data-editorial-field="history"', locationStart);
      assert.ok(locationStart >= 0 && historyStart > locationStart, 'Dakshineswar location field remains before History');
      const locationPanel = normalizedHtml.slice(normalizedHtml.lastIndexOf('<section', locationStart), historyStart);
      assert.match(locationPanel, /aria-label="Dakshineswar map and directions"/);
      assert.doesNotMatch(locationPanel, /<h2>Location and directions<\/h2>/);
      assert.doesNotMatch(locationPanel, /Location and directions/);
      assert.doesNotMatch(locationPanel, /class="editorial-source"|Source-backed description — citation checked|The cited source directly supports this attributed wording|Dakshineswar Kali Temple and Debottar Estate|source checked 2026-10-21 · claim DAK-L|The temple office lists Dakshineswar, Kolkata, West Bengal 700035\. This is the Dakshineswar Kali Temple record, not Adyapeath\./);
      assert.match(locationPanel, /<h3 class="location-directions-content__heading">Location<\/h3>/);
      assert.ok(locationPanel.includes(bhavatariniLocationDirections.text), 'approved location text and map presentation remain');
      assert.equal(editorialRecords['/temples/dakshineshwar'].fields.location.text, 'The temple office lists Dakshineswar, Kolkata, West Bengal 700035. This is the Dakshineswar Kali Temple record, not Adyapeath.');
      assert.equal(editorialRecords['/temples/dakshineshwar'].fields.location.citations?.[0]?.claimId, 'DAK-L', 'underlying source metadata remains unchanged');
      assert.match(normalizedHtml, /openstreetmap\.org\/export\/embed\.html\?bbox=88\.3528%2C22\.6500%2C88\.3628%2C22\.6600&layer=mapnik&marker=22\.6550%2C88\.3578/);
      assert.match(normalizedHtml, /href="https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=22\.6550%2C88\.3578"/);
      assert.match(normalizedHtml, /Tap to open map · 22\.6550° N, 88\.3578° E/);
      assert.match(normalizedHtml, /Dakshineswar Temple at coordinates 22\.6550° N, 88\.3578° E\./);
      assert.match(normalizedHtml, /href="https:\/\/www\.google\.com\/maps\/dir\/\?api=1&destination=22\.6550%2C88\.3578"/);
      assert.match(normalizedHtml, /not Adyapeath/);
      assert.doesNotMatch(normalizedHtml, /No coordinates are held here/);
    } else {
      assert.match(html, /google\.com\/maps\/dir\/\?api=1/);
      assert.match(html, /No coordinates/);
    }
    assert.match(html, /verification/);
  }
  assert.match(temples.find(temple => temple.slug === 'kalighat-temple')?.note ?? '', /Distinct from The Hindu Mission/);
});

test('Tarapeeth detail skips only its Hero intro and starts with the existing page sections', () => {
  const tarapeeth = plain(renderPage('/temples/tarapith'));
  assert.doesNotMatch(tarapeeth, /page-hero|DEBI SAKTI · Explore|Tarapeeth Temple<\/h1>|Prototype content\. Histories and significance are pending editorial and source verification\./);
  const association = tarapeeth.indexOf('data-editorial-field="association"');
  const location = tarapeeth.indexOf('aria-label="Location and directions"');
  assert.ok(association >= 0 && location > association, 'the existing associated-deity section remains first after the omitted Hero');
  assert.match(tarapeeth, /aria-label="Explore Maa Tara"/);
  assert.match(tarapeeth, /src="\/visuals\/maa-tara-devotional-user\.jpg"/);
  for (const section of ['Location and directions', 'History', 'Significance', 'Gallery', 'Other information']) {
    assert.ok(tarapeeth.includes(section), `Tarapeeth page retains ${section}`);
  }

  const otherTemple = plain(renderPage('/temples/dakshineshwar'));
  assert.match(otherTemple, /page-hero/);
  assert.match(otherTemple, /<h1>Dakshineswar Kali Temple<\/h1>/);
});

test('Temple association panels use the exact Deity profile images without presenting them as temple photographs', () => {
  const styles = readFileSync('artifacts/debi-sakti/src/phase-one/phase-one.css', 'utf8');
  const expected = [
    { route: '/temples/kalighat-temple', deity: 'Maa Kali', image: '/visuals/kali-profile-user.jpg' },
    { route: '/temples/tarapith', deity: 'Maa Tara', image: '/visuals/maa-tara-devotional-user.jpg' },
    { route: '/temples/dakshineshwar', deity: 'Maa Bhavatarini', image: '/visuals/bhavatarini-profile-user.jpg' },
    { route: '/temples/adyapeath', deity: 'Maa Aadya', image: '/visuals/maa-adya-profile-user.jpg' },
  ];
  for (const item of expected) {
    const html = plain(renderPage(item.route));
    const associationStart = html.indexOf('data-editorial-field="association"');
    const locationStart = html.indexOf('data-editorial-field="location"');
    assert.notEqual(associationStart, -1, `${item.route} has an association panel`);
    assert.ok(locationStart > associationStart, `${item.route} association is before Location and directions`);
    const associationPanel = html.slice(associationStart, locationStart);
    assert.ok(associationPanel.includes(`src="${item.image}"`), `${item.route} reuses ${item.image}`);
    assert.match(associationPanel, /Deity portrait · not a temple photograph/);
    if (item.route === '/temples/kalighat-temple') {
      assert.doesNotMatch(associationPanel, /<h2>Associated temples \/ deity<\/h2>/);
      assert.doesNotMatch(associationPanel, /class="editorial-source"/);
      assert.doesNotMatch(associationPanel, /<p>Provided in the project brief; not independently verified\.<\/p>/);
      assert.doesNotMatch(associationPanel, /<p>Maa Kali<\/p>/);
      assert.match(associationPanel, /aria-label="Explore Maa Kali"/);
      assert.match(associationPanel, />Explore Maa Kali<\/a>/);
      assert.doesNotMatch(associationPanel, />Maa Kali<\/strong>/);
    } else if (item.route === '/temples/tarapith') {
      assert.doesNotMatch(associationPanel, /<h2>Associated temples \/ deity<\/h2>/);
      assert.doesNotMatch(associationPanel, /class="editorial-source"/);
      assert.doesNotMatch(associationPanel, /<p>Provided in the project brief; not independently verified\.<\/p>/);
      assert.doesNotMatch(associationPanel, /<p>Maa Tara<\/p>/);
      assert.match(associationPanel, /aria-label="Explore Maa Tara"/);
      assert.match(associationPanel, />Explore Maa Tara<\/a>/);
      assert.match(associationPanel, />Maa Tara<\/strong>/, 'the portrait caption is preserved');
    } else if (item.route === '/temples/adyapeath') {
      assert.match(associationPanel, /<h2>Associated temples \/ deity<\/h2>/);
      assert.doesNotMatch(associationPanel, /class="editorial-source"|Source-backed description — citation checked|cited source directly supports|Main Temple — Architecture and Symbolism|source checked 2026-10-21 · claim ADY-A|The Sangha’s temple account describes worship of Kali/);
      assert.match(associationPanel, /aria-label="Explore Adya Maa"/);
      assert.match(associationPanel, />Explore Adya Maa<\/a>/);
      assert.match(associationPanel, />Maa Aadya<\/strong>/, 'the portrait is identified as Maa Aadya');
    } else if (item.route === '/temples/dakshineshwar') {
      assert.doesNotMatch(associationPanel, /<h2>Associated temples \/ deity<\/h2>/);
      assert.doesNotMatch(associationPanel, /class="editorial-source"|Source-backed description — citation checked|cited source directly supports|Dakshineswar Kali Temple and Debottar Estate|source checked 2026-10-21 · claim DAK-A|The temple estate identifies the goddess worshipped here as Bhavatarini Kali\./);
      assert.match(associationPanel, />Maa Bhavatarini<\/strong>/, 'the portrait remains identified as Maa Bhavatarini');
    } else {
      assert.ok(associationPanel.includes(`>${item.deity}</strong>`), `${item.route} names ${item.deity}`);
    }
  }
  assert.match(styles, /\.temple-associated-deity-portrait img\{[^}]*object-fit:contain/);
  assert.match(styles, /\.temple-associated-deity-portrait img\{[^}]*max-width:min\(100%,300px\)/);
});

test('Kalighat Temple places the supplied Location block and map inside Location and directions', () => {
  const html = plain(renderPage('/temples/kalighat-temple'));
  const associationStart = html.indexOf('data-editorial-field="association"');
  const locationStart = html.indexOf('data-editorial-field="location"');
  const locationEnd = html.indexOf('data-editorial-field="history"', locationStart);
  assert.ok(associationStart >= 0 && locationStart > associationStart && locationEnd > locationStart);
  const associationPanel = html.slice(associationStart, locationStart);
  const locationPanel = html.slice(locationStart, locationEnd);

  assert.ok(associationPanel.includes('src="/visuals/kali-profile-user.jpg"'));
  assert.ok(!associationPanel.includes(kaliLocationDirections.text));
  assert.match(locationPanel, /<h2>Location and directions<\/h2>/);
  assert.match(locationPanel, /<h3 class="location-directions-content__heading">Location<\/h3>/);
  assert.ok(locationPanel.includes(kaliLocationDirections.text), 'the supplied Bengali text is inside the location panel verbatim');
  assert.match(locationPanel, /openstreetmap\.org\/export\/embed\.html\?bbox=88\.33842%2C22\.51534%2C88\.34842%2C22\.52534&layer=mapnik&marker=22\.52034%2C88\.34342/);
  assert.match(locationPanel, /href="https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=22\.52034%2C88\.34342" target="_blank" rel="noopener noreferrer"/);
  assert.match(locationPanel, />Kalighat Kali Temple<\/span>/);
  assert.match(locationPanel, />Tap to open map · 22\.52034° N, 88\.34342° E<\/span>/);
  assert.match(locationPanel, /Kalighat Kali Temple at coordinates 22\.52034° N, 88\.34342° E\./);
  assert.doesNotMatch(locationPanel, /maps\/dir\/\?api=1/);
});

test('Kalighat Temple renders the supplied Bengali History text verbatim in its own panel', () => {
  const exactText = `পঞ্চদশ শতাব্দীর বাংলা সাহিত্য (যেমন মনসামঙ্গল) এবং আইন-ই-আকবরী গ্রন্থেও এই তীর্থক্ষেত্রের উল্লেখ পাওয়া যায়। আদি কালে এটি ছিল আদি গঙ্গার তীরে একটি ছোট কুঁড়েঘর। পরবর্তীতে কলকাতার বিখ্যাত সাবর্ণ রায়চৌধুরী পরিবারের সন্তোষ রায়চৌধুরীর উদ্যোগে ১৭৯৮ সালে বর্তমান আটচালা শৈলীর পাকা মন্দিরটির নির্মাণ কাজ শুরু হয় এবং ১৮০৯ সালে তা সম্পন্ন হয়।
অনন্য কষ্টিপাথরের মূর্তি:
সচরাচর মা কালীর যে মৃন্ময়ী মূর্তি দেখা যায়, কালীঘাটের মূর্তিটি তার থেকে সম্পূর্ণ আলাদা। ব্রহ্মানন্দ গিরি ও আত্মারাম গিরি নামের দুজন সন্ন্যাসী কষ্টিপাথর খোদাই করে এই অভিনব মূর্তি তৈরি করেছিলেন। মায়ের মূর্তিতে রয়েছে তিনটি বিশাল চোখ, চারটি সোনার হাত এবং একটি দীর্ঘ স্বর্ণজিহ্বা।`;
  assert.equal(editorialRecords['/temples/kalighat-temple'].fields.history.text, exactText);
  assert.equal(editorialRecords['/temples/kalighat-temple'].fields.history.state, 'user-supplied');

  const html = plain(renderPage('/temples/kalighat-temple'));
  const historyStart = html.indexOf('data-editorial-field="history"');
  const historyEnd = html.indexOf('data-editorial-field="significance"', historyStart);
  assert.ok(historyStart >= 0 && historyEnd > historyStart);
  const historyPanel = html.slice(historyStart, historyEnd);
  const [opening, heading, closing] = exactText.split('\n');
  assert.match(historyPanel, /<h2>History<\/h2>/);
  assert.ok(historyPanel.includes(`<p>${opening}</p>`));
  assert.ok(historyPanel.includes(`<h3>${heading}</h3>`));
  assert.ok(historyPanel.includes(`<p>${closing}</p>`));
  assert.doesNotMatch(historyPanel, /No sourced history is available|Content\/source verification pending\.<\/p>/);
  assert.doesNotMatch(historyPanel, /User-supplied|Provided in the project brief; not independently verified\./);
  const galleryStart = html.indexOf('data-editorial-field="gallery"');
  const otherStart = html.indexOf('data-editorial-field="other"', galleryStart);
  assert.match(html.slice(galleryStart, otherStart), /Not yet available/);
  assert.doesNotMatch(plain(renderPage('/temples/dakshineshwar')), /পঞ্চদশ শতাব্দীর বাংলা সাহিত্য/);
});

test('Kalighat Temple renders the supplied Bengali Significance text verbatim in its own panel', () => {
  const exactText = `হিন্দু পৌরাণিক কাহিনী অনুসারে, কালীঘাট দেবীর ৫১টি মহাশক্তিপীঠের অন্যতম। কিংবদন্তি রয়েছে, দক্ষযজ্ঞে দেবী সতীর দেহত্যাগের পর মহাদেব তাঁর মৃতদেহ কাঁধে নিয়ে প্রলয় নৃত্য শুরু করেন। মহাবিশ্বকে ধ্বংসের হাত থেকে বাঁচাতে ভগবান বিষ্ণু তাঁর সুদর্শন চক্র দিয়ে সতীর দেহ খণ্ড-বিখণ্ড করেন। এর মধ্যে দেবী সতীর ডান পায়ের চারটি আঙুল এই স্থানে পতিত হয়েছিল।
মন্দির প্রাঙ্গণেই রয়েছে একটি পবিত্র পুকুর, যা 'কুণ্ডুপুকুর' নামে পরিচিত। লোকবিশ্বাস অনুসারে, এই পুকুর থেকেই সতীর পায়ের সেই অলৌকিক অঙ্গুলিখণ্ডটি উদ্ধার করা হয়েছিল। এই পুকুরের জল অত্যন্ত পবিত্র মনে করা হয় এবং স্নানযাত্রার মতো বিশেষ তিথিতে ভক্তরা এখানে ডুব দেন।
গূঢ় প্রতীকী অর্থ: দেবীর চার হাতের একটিতে রয়েছে খড়্গ বা খাঁড়া—যা পরম জ্ঞানকে নির্দেশ করে। অন্য একটি হাতে রয়েছে কাটা অসুরের মাথা—যা মানুষের ভেতরের 'অহংকার' ও 'মোহ' বিনাশের প্রতীক। তন্ত্র মতে, অহংকার দূর হলেই মানুষ আধ্যাত্মিক মুক্তি বা মোক্ষ লাভ করতে পারে।`;
  assert.equal(editorialRecords['/temples/kalighat-temple'].fields.significance.text, exactText);

  const html = plain(renderPage('/temples/kalighat-temple'));
  const historyStart = html.indexOf('data-editorial-field="history"');
  const significanceStart = html.indexOf('data-editorial-field="significance"');
  const galleryStart = html.indexOf('data-editorial-field="gallery"');
  assert.ok(historyStart >= 0 && significanceStart > historyStart && galleryStart > significanceStart);
  const significancePanel = html.slice(significanceStart, galleryStart);
  const [firstParagraph, secondParagraph, finalParagraph] = exactText.split('\n');
  assert.match(significancePanel, /<h2>Significance<\/h2>/);
  assert.ok(significancePanel.includes(`<p>${firstParagraph}</p>`));
  assert.ok(significancePanel.includes(`<p>${secondParagraph}</p>`));
  assert.ok(significancePanel.includes(`<p>${finalParagraph}</p>`));
  assert.ok(significancePanel.indexOf(`<p>${firstParagraph}</p>`) < significancePanel.indexOf(`<p>${secondParagraph}</p>`));
  assert.ok(significancePanel.indexOf(`<p>${secondParagraph}</p>`) < significancePanel.indexOf(`<p>${finalParagraph}</p>`));
  assert.equal(editorialRecords['/temples/kalighat-temple'].fields.significance.state, 'user-supplied');
  assert.doesNotMatch(significancePanel, /User-supplied|Provided in the project brief; not independently verified\./);
  assert.doesNotMatch(significancePanel, /No sourced account of significance is available/);
  const dakshineshwar = plain(renderPage('/temples/dakshineshwar'));
  assert.doesNotMatch(dakshineshwar, /হিন্দু পৌরাণিক কাহিনী অনুসারে, কালীঘাট দেবীর/);
  assert.match(dakshineshwar, /User-supplied|Editorial review needed|Not yet available/);
});

test('Kalighat Temple Other information contains only the supplied Bengali paragraphs', () => {
  const firstParagraph = `কলকাতা' নামের উৎস: ঐতিহাসিক ও ভাষাবিদদের মতে, 'কলকাতা' নামটির উৎপত্তি মূলত এই 'কালীক্ষেত্র' বা 'কালীঘাট' শব্দ থেকেই হয়েছে, যা পরবর্তীতে ইংরেজদের উচ্চারণে 'কলিকাতা' এবং পরে 'কলকাতা' রূপ নেয়।`;
  const secondParagraph = `কালীঘাট পটচিত্রের জন্ম: ধর্মীয় গণ্ডি ছাড়িয়ে কালীঘাট বাংলার শিল্প সংস্কৃতিতেও এক বিশাল অবদান রেখেছে। ঊনবিংশ শতাব্দীতে এই মন্দিরের আশেপাশের পটূয়ারা 'কালীঘাট পটচিত্র' (Kalighat Painting) নামক এক স্বতন্ত্র চিত্রশৈলীর জন্ম দেন। প্রথমে দেবদেবীর ছবি আঁকা হলেও, পরবর্তীতে এর মাধ্যমে তৎকালীন ঔপনিবেশিক সমাজের বাবু সংস্কৃতি ও সামাজিক অসঙ্গতিকে ব্যঙ্গ করা হতো, যা ভারতের প্রথম সারির সমাজ-রাজনৈতিক পপ-আর্ট হিসেবে গণ্য হয়।`;
  const exactText = `${firstParagraph}\n${secondParagraph}`;
  assert.equal(editorialRecords['/temples/kalighat-temple'].fields.other.text, exactText);
  assert.equal(editorialRecords['/temples/kalighat-temple'].fields.other.state, 'review-needed');
  assert.match(temples.find(temple => temple.slug === 'kalighat-temple')?.note ?? '', /Distinct from The Hindu Mission/);

  const html = plain(renderPage('/temples/kalighat-temple'));
  const otherStart = html.indexOf('data-editorial-field="other"');
  const significanceStart = html.indexOf('data-editorial-field="significance"');
  assert.ok(otherStart > significanceStart);
  const otherPanel = html.slice(otherStart);
  assert.match(otherPanel, /<h2>Other information<\/h2>/);
  assert.ok(otherPanel.indexOf(`<p>${firstParagraph}</p>`) >= 0);
  assert.ok(otherPanel.indexOf(`<p>${secondParagraph}</p>`) > otherPanel.indexOf(`<p>${firstParagraph}</p>`));
  assert.doesNotMatch(otherPanel, /Distinct from The Hindu Mission|Editorial review needed|Existing project content needs editorial review\. Content\/source verification pending\./);
  assert.ok(!html.slice(significanceStart, otherStart).includes(firstParagraph));
  assert.doesNotMatch(plain(renderPage('/temples/dakshineshwar')), /কলকাতা' নামের উৎস/);
});

test('Kalighat and Dakshineshwar omit only their Sources and attribution tiles', () => {
  const kalighatHtml = plain(renderPage('/temples/kalighat-temple'));
  const dakshineshwarHtml = plain(renderPage('/temples/dakshineshwar'));
  const tarapithHtml = plain(renderPage('/temples/tarapith'));

  assert.doesNotMatch(kalighatHtml, /class="p1-panel editorial-sources"/);
  assert.doesNotMatch(kalighatHtml, /Sources and attribution|Names, descriptions or associations labelled user-supplied|No independently verified external citations have been recorded for this entry|These labels describe the current content, not a completed editorial approval workflow/);
  assert.match(kalighatHtml, /data-editorial-field="other"/);
  assert.match(kalighatHtml, /কালীঘাট পটচিত্রের জন্ম/);

  assert.doesNotMatch(dakshineshwarHtml, /class="p1-panel editorial-sources"|Sources and attribution|Names, descriptions or associations labelled user-supplied|No independently verified external citations have been recorded for this entry|These labels describe the current content, not a completed editorial approval workflow/);
  assert.match(dakshineshwarHtml, /data-editorial-field="location"/);
  assert.match(dakshineshwarHtml, /bhavatarini-profile-user\.jpg/);
  assert.match(tarapithHtml, /class="p1-panel editorial-sources"/, 'other Temple pages retain their attribution panel');
  assert.match(tarapithHtml, /Sources and attribution/);
});

test('Temple tiles keep location details inside accessible sections and reuse deity-page map content', () => {
  const html = plain(renderPage('/temples'));
  const styles = readFileSync('artifacts/debi-sakti/src/phase-one/phase-one.css', 'utf8');
  const tile = (slug: string) => {
    const start = html.indexOf(`data-testid="card-temple-${slug}"`);
    assert.notEqual(start, -1, `Missing temple tile: ${slug}`);
    const end = html.indexOf('</article>', start);
    assert.notEqual(end, -1, `Unclosed temple tile: ${slug}`);
    return html.slice(start, end);
  };
  const expectedLocations = [
    {
      slug: 'kalighat-temple',
      title: 'Kalighat Temple',
      text: `কালীঘাট হলো ভারতের পশ্চিমবঙ্গ রাজ্যের দক্ষিণ কলকাতার একটি অন্যতম ঐতিহাসিক এবং ঘনবসতিপূর্ণ এলাকা। এটি বিশ্ববিখ্যাত কালীঘাট কালী মন্দিরের জন্য পরিচিত। এই মন্দির আদি গঙ্গার (হুগলি নদীর আদি প্রবাহ) তীরে অবস্থিত।
পিনকোড: কালীঘাট এলাকার প্রধান পিনকোড হলো ৭০০০২৬ (পার্শ্ববর্তী এলাকাভেদে ৭০০০২৫ এবং ৭০০০২৯-ও প্রযোজ্য)।`,
    },
    {
      slug: 'tarapith',
      title: 'Tarapeeth Temple',
      text: 'Tarapeeth, Birbhum, West Bengal, near the Dwarka River, coordinates approximately 24.11° N, 87.80° E, nearest city/railway hub Rampurhat.',
    },
  ];

  for (const expected of expectedLocations) {
    const markup = tile(expected.slug);
    assert.match(markup, /<h2><a\b/, expected.slug);
    assert.ok(markup.includes(expected.title), expected.slug);
    assert.match(markup, /<summary>Location and directions<\/summary>/, expected.slug);
    const detailsStart = markup.indexOf('<details');
    const detailsEnd = markup.indexOf('</details>', detailsStart);
    const details = markup.slice(detailsStart, detailsEnd);
    assert.ok(details.includes(expected.text), `${expected.slug} location text changed`);
    assert.equal(markup.slice(0, detailsStart).includes(expected.text), false, `${expected.slug} location text must not appear on the tile face`);
  }
  const kalighat = tile('kalighat-temple');
  assert.match(kalighat, /openstreetmap\.org\/export\/embed\.html\?bbox=88\.33842%2C22\.51534%2C88\.34842%2C22\.52534&layer=mapnik&marker=22\.52034%2C88\.34342/);
  assert.match(kalighat, /href="https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=22\.52034%2C88\.34342"/);
  assert.match(kalighat, /href="https:\/\/www\.google\.com\/maps\/dir\/\?api=1&destination=22\.52034%2C88\.34342"/);
  assert.match(kalighat, /Kalighat Kali Temple at coordinates 22\.52034° N, 88\.34342° E\./);

  const tarapith = tile('tarapith');
  assert.match(tarapith, /Exact temple pin not verified; map preview pending location verification\./);
  assert.match(tarapith, /Tarapeeth map preview/);
  assert.match(tarapith, /Search Tarapeeth on a map \(place-name search; opens in a new tab\)/);
  assert.match(tarapith, /href="https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=Tarapeeth%2C\+Birbhum%2C\+West\+Bengal"/);
  assert.doesNotMatch(tarapith, /openstreetmap\.org\/export\/embed|maps\/dir\/\?api=1/);
  assert.match(tarapith, /href="\/dash-mahavidya\/tara\/know-your-deity#tara-location"/);

  assert.match(styles, /\.temple-card-location-details summary\s*\{[^}]*cursor:pointer/);
  assert.match(styles, /\.temple-card-location-details summary:focus-visible/);
  assert.match(styles, /#main-content:has\(\.temple-directory\)\s*\{[^}]*overflow-y:\s*auto/);
});

test('shared deity location blocks preserve map/search behavior and safe directions', () => {
  const renderLocation = (location: typeof kaliLocationDirections) => plain(renderToStaticMarkup(
    createElement(LocationDirectionsContent, { location }),
  ));
  const kalighat = renderLocation(kaliLocationDirections);
  assert.ok(kalighat.includes(kaliLocationDirections.text));
  assert.match(kalighat, /openstreetmap\.org\/export\/embed\.html/);
  assert.match(kalighat, /Google Maps/);
  assert.doesNotMatch(kalighat, /maps\/dir\/\?api=1/, 'deity-page map behavior remains unchanged');
  assert.match(kalighat, /Kalighat Kali Temple at coordinates 22\.52034° N, 88\.34342° E\./);
  const kalighatTile = plain(renderToStaticMarkup(createElement(LocationDirectionsContent, { location: kaliLocationDirections, showDirections: true })));
  assert.match(kalighatTile, /maps\/dir\/\?api=1&destination=22\.52034%2C88\.34342/);

  const tarapith = renderLocation(taraLocationDirections);
  assert.ok(tarapith.includes(taraLocationDirections.text));
  assert.match(tarapith, /Exact temple pin not verified; map preview pending location verification\./);
  assert.match(tarapith, /Search Tarapith on a map \(place-name search; opens in a new tab\)/);
  assert.doesNotMatch(tarapith, /openstreetmap\.org\/export\/embed|maps\/dir\/\?api=1/);

  const templeTarapeeth = renderLocation(tarapeethTempleLocationDirections);
  assert.match(templeTarapeeth, /Tarapeeth map preview/);
  assert.match(templeTarapeeth, /Search Tarapeeth on a map \(place-name search; opens in a new tab\)/);
  assert.match(templeTarapeeth, /href="https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=Tarapeeth%2C\+Birbhum%2C\+West\+Bengal"/);
  assert.doesNotMatch(templeTarapeeth, /Tarapith/);

  const dakshineshwar = renderLocation(bhavatariniLocationDirections);
  assert.ok(dakshineshwar.includes(bhavatariniLocationDirections.text));
  assert.match(dakshineshwar, /openstreetmap\.org\/export\/embed\.html/);
  assert.doesNotMatch(dakshineshwar, /maps\/dir\/\?api=1/, 'deity-page map behavior remains unchanged');
  assert.match(dakshineshwar, /Dakshineswar Temple at coordinates 22\.6550° N, 88\.3578° E\./);
  const dakshineshwarTile = plain(renderToStaticMarkup(createElement(LocationDirectionsContent, { location: bhavatariniLocationDirections, showDirections: true })));
  assert.match(dakshineshwarTile, /maps\/dir\/\?api=1&destination=22\.6550%2C88\.3578/);
});

test('Peetha counts remain tradition dependent and examples unclassified', () => {
  assert.equal(peethaCategories.length, 3);
  const html = renderPage('/debi-peethas/maha-shakti-peethas');
  assert.match(html, /4 or 18/);
  assert.match(html, /not universal or independently verified here/);
  assert.match(html, /named text, edition, list and regional tradition/);
  assert.match(html, /Classification pending/);
});

test('contributions have no payment form or activated recipient link', () => {
  const html = renderPage('/daan-viksha-sahayata');
  assert.match(html, /XVERSEIX/);
  assert.match(html, /Vikshu Foundation/);
  assert.match(html, /Eligibility has not been confirmed/);
  assert.doesNotMatch(html, /<form|type="number"|href="https?:/);
});

test('symbolic gestures are private previews with name opt-in unchecked', () => {
  const html = plain(renderPage('/debi-peethas/kamakhya'));
  for (const label of ['Pranam', 'Pray', 'Dhup', 'Deep', 'Pushpa']) assert.ok(html.includes(label));
  assert.match(html, /not a physical ritual/);
  assert.match(html, /nothing is posted, saved or sent/);
  assert.doesNotMatch(html, /type="checkbox"[^>]*checked/);
  for (const requirement of ['Authentication', 'Server-side storage', 'Privacy', 'Moderation', 'Rate limits', 'anti-spam']) assert.ok(html.includes(requirement));
});

test('service and live previews cannot submit requests or claim an active stream', () => {
  const service = renderToStaticMarkup(createElement(Router, { ssrPath: '/puja-seva/devi-puja' }, createElement(ServicePreview, { slug: 'devi-puja' })));
  assert.match(service, /disabled/);
  assert.match(service, /Puja &amp; Kriya · service preview/);
  assert.match(service, /EXPLORE KRIYA &amp; ACHARYA/);
  assert.match(service, /No booking reference, payment or confirmation is generated/);
  assert.doesNotMatch(service, /<form/);
  const live = renderToStaticMarkup(createElement(Router, { ssrPath: `${kaliPujaEvent.href}/live` }, createElement(LivePreview)));
  assert.match(live, /NOT LIVE/);
  assert.doesNotMatch(live, /<form/);
});

test('calendar renders approved date, Panjika context and month navigation', () => {
  const html = renderToStaticMarkup(createElement(Router, { ssrPath: '/events' }, createElement(FestivalCalendar)));
  assert.match(html, /8 November 2026/);
  assert.match(html, /Asia\/Kolkata/);
  assert.match(html, /Panjika source, tradition/);
  assert.match(html, /Previous month/);
  assert.match(html, /Next month/);
  assert.match(html, /November 2026/);
});
