import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { editorialRecords, fieldNames, effectiveSourceState, usableCitations, deviDetailPaths } from './editorial';
import { EditorialFields, SourceStatus } from './EditorialFields';
import { resolveInformationalRoute } from './informational-routes';
import { DeviInformationPage } from './DeviInformationPage';
import { PhaseOnePage, phaseOnePaths } from './PhaseOnePage';
import { MahavidyaPage } from './MahavidyaPage';
import { kaliKnowYourDeityPath, mahavidyaPaths, taraKnowYourDeityPath } from './mahavidya-content';
import { ShareAndDevotion } from './ShareAndDevotion';
import { navItems, deviTiles, devis, directory, searchIndex } from '../data';
import { assetManifest } from '../asset-provenance';
import { bhavatariniKnowYourDeityPath, bhavatariniServicePath } from './bhavatarini-paths';
import { selectedTempleSlugs } from './temple-sources';
import { traditionClaims, traditionContext } from './tradition-sources';
import { adyaMaaInformationPath, adyaMaaServicePath, legacyAdyaMaaInformationPath } from '../launch-menu';
const researchedPaths = new Set(selectedTempleSlugs.map(slug => `/temples/${slug}`));
const expectedCitations = (path: string) =>
  researchedPaths.has(path) ? 4 : traditionClaims.filter(claim => claim.path === path && claim.field !== 'context').length;

function render(path: string) {
  const route = resolveInformationalRoute(path);
  assert.ok(route, `Missing informational route ${path}`);
  const component = route.kind === 'phase-one' ? PhaseOnePage : route.kind === 'mahavidya' ? MahavidyaPage : DeviInformationPage;
  return renderToStaticMarkup(createElement(Router, { ssrPath: path }, createElement(component, { path: route.path })));
}

test('every known informational route resolves to its actual renderer with one main title', () => {
  for (const path of [...phaseOnePaths, ...mahavidyaPaths, ...deviDetailPaths, '/sacred-sites/kalighat']) {
    const html = render(path);
    assert.equal((html.match(/<h1\b/g) ?? []).length, 1, path);
    assert.ok(html.length > 500);
  }
  assert.equal(resolveInformationalRoute('/dash-mahavidya/not-a-form'), null);
  assert.equal(resolveInformationalRoute('/devis/not-a-devi'), null);
  assert.equal(resolveInformationalRoute('/temples/unknown'), null);
  assert.equal(resolveInformationalRoute('/temples/adyapeath/')?.path, '/temples/adyapeath');
  assert.equal(resolveInformationalRoute(legacyAdyaMaaInformationPath)?.path, adyaMaaInformationPath);
});

test('all named detail pages expose six individually labelled source states and attribution', () => {
  for (const [path, record] of Object.entries(editorialRecords)) {
    assert.deepEqual(Object.keys(record.fields), Object.keys(fieldNames), path);
    const html = render(path);
    const isTara = path === taraKnowYourDeityPath;
    const isKali = path === '/dash-mahavidya/kali';
    const isBhavatarini = path === bhavatariniServicePath;
    const isAdya = path === adyaMaaInformationPath;
    assert.equal((html.match(/data-editorial-field="/g) ?? []).length, isTara || isKali || isBhavatarini ? 0 : isAdya ? 5 : 6, path);
    assert.equal((html.match(/data-source-state="/g) ?? []).length, isTara || isKali || isBhavatarini ? 0 : (isAdya ? 5 : 6) + traditionContext(path).length, path);
    if (!isTara && !isKali && !isBhavatarini) assert.match(html, /Sources and attribution/);
    if (isTara) assert.match(html, /Temporary gallery visuals for layout review only/);
    else if (!isKali && !isBhavatarini) assert.match(html, /Content\/source verification pending/);
    assert.equal(
      (html.match(/data-source-state="verified"/g) ?? []).length,
      isTara || isKali || isBhavatarini ? 0 : expectedCitations(path) + traditionContext(path).filter(field => field.state === 'verified').length,
      path,
    );
    if (path === taraKnowYourDeityPath) {
      assert.match(html, /<img[^>]+alt="Maa Tara devotional image with an ornate crown/);
      assert.match(html, /src="\/visuals\/maa-tara-devotional-user\.jpg"/);
      assert.match(html, /class="tara-photo tara-opening__photo tara-profile-image"/);
    } else if (isKali) {
      assert.match(html, /src="\/visuals\/kali-profile-user\.jpg"/);
    } else if (isBhavatarini) {
      assert.match(html, /src="\/visuals\/bhavatarini-profile-user\.jpg"/);
    } else assert.doesNotMatch(html, /<img/, `${path} must not imply an unverified photo`);
  }
  const kaliPageB = render(kaliKnowYourDeityPath);
  assert.match(kaliPageB, /<h1 id="kali-opening-title">Kali<\/h1>/);
  assert.match(kaliPageB, /<h2>First Mahavidya<\/h2>/);
  assert.deepEqual(
    [...kaliPageB.matchAll(/data-kali-section="([^"]+)"/g)].map(([, section]) => section),
    ['identity', 'history-mythology', 'spiritual-significance', 'gallery', 'location', 'other-information'],
  );
});

test('provided copy stays labelled, only explicitly registered history fields are source-checked and image rights remain pending', () => {
  assert.equal(editorialRecords['/temples/adyapeath'].fields.location.state, 'verified');
  assert.match(editorialRecords['/temples/adyapeath'].fields.location.text, /Dakshineswar, Kolkata-700076, West Bengal/);
  assert.equal(editorialRecords['/temples/tarakeswar'].fields.location.state, 'verified');
  assert.equal(editorialRecords['/pancha-debta/shiva'].fields.association.state, 'user-supplied');
  assert.equal(editorialRecords['/pancha-debta/ganesha'].fields.association.state, 'unavailable');
  for (const [path, record] of Object.entries(editorialRecords)) {
    const hasHistory = researchedPaths.has(path) || traditionClaims.some(claim => claim.path === path && claim.field === 'history');
    assert.equal(record.fields.history.state, hasHistory ? 'verified' : 'unavailable', path);
    assert.equal(record.fields.gallery.state, 'unavailable', path);
  }
  const adya = render('/devis/adya');
  assert.doesNotMatch(adya, /data-editorial-field="association"|Associated temples \/ deity|Explore Adyapeath|href="\/temples\/adyapeath"/);
});

test('Adya Know Your Deity restores the Bengali introduction below its portrait', () => {
  const html = render(adyaMaaInformationPath);
  const heroStart = html.indexOf('<div class="page-hero">');
  const heroEnd = html.indexOf('</div></div>', heroStart);
  const hero = html.slice(heroStart, heroEnd)
    .replaceAll('&#x27;', '\'')
    .replaceAll('&amp;', '&');
  assert.ok(hero.includes('src="/visuals/maa-adya-profile-user.jpg"'));
  assert.match(hero, /<figcaption>Maa Adya<\/figcaption>/);
  assert.match(hero, /class="tara-service-hero__image tara-profile-image adya-profile-image"/);
  assert.match(hero, /<h1 class="adya-profile-title-sr-only">Adya Maa<\/h1>/);
  assert.doesNotMatch(hero, /DEBI SAKTI · Devi traditions|Explore this named tradition with field-specific source status\. No universal interpretation or temple association is assumed\./);
  assert.doesNotMatch(hero, /<h1>Adya Maa<\/h1>/);
  const paragraphs = [
    'মা আদ্যাশক্তি মহাকালী, সৃষ্টির আদি শক্তি, জগতের চিরন্তন মহামায়া। সনাতন হিন্দুধর্মে মা আদ্যাশক্তি মহাকালী হলেন সৃষ্টির আদি শক্তি, অনন্ত শক্তি ও পরম চৈতন্যের স্বরূপ। \'আদ্যা\' শব্দের অর্থ আদি বা প্রথম। তিনি সেই পরম শক্তি, যাঁর থেকে সমগ্র বিশ্বব্রহ্মাণ্ডের সৃষ্টি, যাঁর শক্তিতে তার স্থিতি এবং যাঁর মধ্যেই শেষ পর্যন্ত সমস্ত সৃষ্টির বিলয় ঘটে। তিনি কেবল দেবী নন, তিনি স্বয়ং শক্তির আদি উৎস।',
    'মা আদ্যাশক্তি একদিকে যেমন অশুভ বিনাশিনী, অন্যদিকে তেমনই তিনি অসীম স্নেহময়ী বিশ্বজননী। ভক্তের কাছে তিনি আশ্রয়, সাহস, শক্তি ও পরম ভরসার প্রতীক। তাঁর কৃপায় মানুষের অহংকার, অজ্ঞানতা, ভয় ও নেতিবাচকতা দূর হয় বলে ভক্তদের বিশ্বাস।',
    'তিনি ভক্তকে শুধু জাগতিক বিপদ থেকে রক্ষা করেন না, বরং আত্মোপলব্ধি ও আধ্যাত্মিক মুক্তির পথেও পরিচালিত করেন।',
  ];
  let previousPosition = -1;
  for (const paragraph of paragraphs) {
    const position = hero.indexOf(paragraph);
    assert.ok(position > previousPosition, 'the exact Bengali paragraphs appear in order beneath the portrait');
    previousPosition = position;
  }
  assert.doesNotMatch(html, /data-editorial-field="association"|Associated temples \/ deity|Adyapeath|Explore Adyapeath/);
  assert.match(html, /<figcaption>Maa Adya<\/figcaption>/);
  assert.match(readFileSync('artifacts/debi-sakti/src/phase-one/phase-one.css', 'utf8'), /\.adya-profile-image figcaption\{font-size:1rem;font-weight:600\}/);
});

test('verified status requires attributable safe citations, confined to explicitly source-reviewed fields', () => {
  assert.equal(effectiveSourceState({ state: 'verified', text: 'Fixture only' }), 'review-needed');
  assert.equal(usableCitations({ state: 'verified', text: '', citations: [{ title: 'Fixture', url: 'javascript:alert(1)', attribution: 'Fixture only' }] }).length, 0);
  const field = { state: 'verified' as const, text: 'Test fixture only', citations: [{ title: 'Test citation fixture', url: 'https://example.invalid/source-fixture', attribution: 'Test attribution fixture' }] };
  assert.equal(effectiveSourceState(field), 'verified');
  const html = renderToStaticMarkup(createElement(SourceStatus, { field }));
  assert.match(html, /Verified \/ source cited/);
  assert.match(html, /rel="noopener noreferrer"/);
  assert.match(html, /opens in a new tab/);
  for (const [path, record] of Object.entries(editorialRecords)) {
    const count = Object.values(record.fields).flatMap(usableCitations).length;
    assert.equal(count, expectedCitations(path), path);
  }
});

test('source links and every internal detail link have existing destinations; navigation order is untouched', () => {
  const known = new Set(['/', '/devis', '/sacred-sites', '/puja-seva', '/promotions/kali-puja-mahalakshmi', '/promotions/specimen-two', adyaMaaServicePath, ...phaseOnePaths, ...mahavidyaPaths, ...deviDetailPaths]);
  const knownAssets = new Set(assetManifest.map(asset => asset.filename));
  for (const path of Object.keys(editorialRecords)) {
    for (const match of render(path).matchAll(/href="(\/[^"]*)"/g)) {
      assert.ok(known.has(match[1]) || knownAssets.has(match[1]), `${path}: ${match[1]}`);
    }
  }
  assert.equal(navItems.find(([name]) => name === 'Dash Mahavidya')?.[1], deviTiles.find(tile => tile.name === 'Dash Mahavidya')?.href);
  const sacred = navItems.findIndex(([, href]) => href === '/sacred-temples');
  assert.equal(navItems[sacred + 1][1], '/significant-temples');
});

test('Maa Bhavatarini service route uses the shared booking page and keeps its information page separate', () => {
  const dashIndex = devis.indexOf('Dash Mahavidya');
  assert.equal(devis[dashIndex + 1], 'Maa Bhavatarini');
  assert.equal(deviTiles[dashIndex + 1].href, bhavatariniServicePath);
  assert.ok(deviDetailPaths.includes(bhavatariniServicePath));
  assert.ok(deviDetailPaths.includes(bhavatariniKnowYourDeityPath));
  assert.ok(directory.some(item => item.name === 'Maa Bhavatarini' && item.href === bhavatariniServicePath));
  assert.ok(searchIndex.some(item => item.name === 'Maa Bhavatarini' && item.href === bhavatariniServicePath));

  const pageA = render(bhavatariniServicePath);
  assert.match(pageA, /data-testid="deity-booking-page-bhavatarini"/);
  assert.match(pageA, /<h1 id="deity-booking-bhavatarini-title">Book Your Puja<\/h1>/);
  assert.match(pageA, /class="tara-service-hero__image"/);
  assert.doesNotMatch(pageA, /class="promotion-strip"/);
  assert.match(pageA, /Select Puja Date/);
  assert.ok(pageA.includes(`href="${bhavatariniKnowYourDeityPath}"`));
  assert.equal((pageA.match(/<img\b/g) ?? []).length, 1);
  assert.match(pageA, /src="\/visuals\/bhavatarini-profile-user\.jpg"/);
  assert.match(pageA, /alt="User-supplied Maa Bhavatarini image showing a four-armed black-faced goddess/);
  assert.doesNotMatch(pageA, /debi-sakti-kali-puja|debi-sakti-promo-specimen|Maa Tara|Tarapith|Kali-specific/);

  const pageB = render(bhavatariniKnowYourDeityPath);
  assert.match(pageB, /data-testid="bhavatarini-editorial-content"/);
  assert.match(pageB, /<h1 id="bhavatarini-opening-title">Maa Bhavatarini<\/h1>/);
  assert.deepEqual(
    [...pageB.matchAll(/data-bhavatarini-section="([^"]+)"/g)].map(([, section]) => section),
    ['identity', 'history-mythology', 'spiritual-significance', 'gallery', 'location', 'other-information'],
  );
  assert.equal((pageB.match(/Content not yet provided\./g) ?? []).length, 2);
  const introductionParagraphs = [
    "মা ভবতারিণী হলেন দেবী কালীর একটি অত্যন্ত করুণাময়ী এবং জাগ্রত রূপ, যাঁর আরাধনা মূলত পশ্চিমবঙ্গ তথা সমগ্র বাঙালি সনাতন ধর্মে গভীর ভক্তিভরে করা হয়। 'ভবতারিণী' নামের অর্থ হলো—‘যিনি তাঁর সন্তানদের এই মায়াময় ভবসংসারের (জন্ম ও মৃত্যুর চক্র) দুঃখ-কষ্ট থেকে পার করেন বা মুক্তি দেন’।",
    " ভবতারিণীকে 'দক্ষিণা কালী' হিসেবে পূজা করা হয় । মা কালীর অন্যান্য উগ্র রূপের তুলনায় মা ভবতারিণী একটি অত্যন্ত শান্ত, মাতৃত্বপূর্ণ ও বরদায়ী রূপ।",
    'ঊনবিংশ শতাব্দীর মহান সাধক শ্রী রামকৃষ্ণ পরমহংসদেবের সাধনপীঠ হিসেবে এই মন্দির বিশ্বজুড়ে আধ্যাত্মিক পরিচিতি লাভ করে।',
  ];
  const identitySection = pageB.match(/data-bhavatarini-section="identity"[\s\S]*?<\/section>/)?.[0] ?? '';
  const introductionHtml = identitySection.match(/<div class="bhavatarini-introduction">([\s\S]*?)<\/div>/)?.[1] ?? '';
  const renderedIntroduction = [...introductionHtml.matchAll(/<p>([\s\S]*?)<\/p>/g)].map(([, text]) =>
    text.replaceAll('&#x27;', "'").replaceAll('&amp;', '&').replaceAll('&quot;', '"'),
  );
  assert.deepEqual(renderedIntroduction, introductionParagraphs);
  const historicalParagraphs = [
    `১৮৪৭ সালে কলকাতার জানবাজারের বিখ্যাত জমিদার ও দানশীলা নারী রানী রাসমণি এক বিশাল নৌবহর নিয়ে বারাণসী (কাশী) তীর্থযাত্রার প্রস্তুতি নিচ্ছিলেন। যাত্রার ঠিক আগের রাতে মা কালী তাকে স্বপ্নে দেখা দেন এবং বলেন—"কাশী যাওয়ার কোনো প্রয়োজন নেই। গঙ্গার তীরেই আমার মন্দির তৈরি করে সেখানে মূর্তিপূজার ব্যবস্থা করো, আমি এই মূর্তিতেই প্রকট হয়ে তোমার পূজা গ্রহণ করব।" স্বপ্নে আদেশ পেয়ে রানী রাসমণি কাশীযাত্রা বাতিল করেন। তিনি উত্তর কলকাতার গঙ্গার পূর্ব পাড়ে দক্ষিণেশ্বর গ্রামে জমি ক্রয় করেন। ১৮৪৭ সালে মন্দিরের নির্মাণকাজ শুরু হয় এবং ১৮৫৫ সালে প্রায় ৯ লক্ষ টাকা খরচে সম্পন্ন হয়।`,
    `১৮৫৫ সালের ৩১ মে (১২৬২ বঙ্গাব্দের ৮ই জ্যৈষ্ঠ) স্নানযাত্রার পুণ্য তিথিতে মহাসমারোহে মন্দিরের গর্ভগৃহে দেবীমূর্তি প্রতিষ্ঠা করা হয়। দেবী কালীর এই বিশেষ রূপটির নাম দেওয়া হয় 'ভবতারিণী', যার অর্থ—"যিনি তাঁর ভক্তদের এই সংসার-সমুদ্র (ভব) থেকে মুক্তি বা ত্রাণ করেন।" মা ভবতারিণীর মূর্তিটি কষ্টিপাথরের তৈরি। তিনি একটি হাজার-পাপড়ির রুপোর পদ্মের ওপর শায়িত মহাদেবের (শিব) বুকের ওপর দণ্ডায়মান।`,
    `মন্দির প্রতিষ্ঠার পর রানী রাসমণি ও তাঁর জামাতা মথুরবাবু রামকুমার চট্টোপাধ্যায়কে প্রধান পূজারী হিসেবে নিযুক্ত করেন। কিছুদিনের মধ্যেই তাঁর অনুজ গদাধর চট্টোপাধ্যায়—যিনি পরবর্তীকালে শ্রীরামকৃষ্ণ পরমহংসদেব নামে পরিচিত হন—মন্দিরের পূজার কাজ শুরু করেন। দক্ষিণেশ্বর মন্দির প্রাঙ্গণই ছিল শ্রীরামকৃষ্ণের কঠোর আধ্যাত্মিক সাধনা ও মা কালীর প্রত্যক্ষ দর্শনের প্রধান কেন্দ্র। তাঁর উপস্থিতির কারণে দক্ষিণেশ্বর একটি সাধারণ পারিবারিক জমিদারী মন্দির থেকে বিশ্ববিখ্যাত আধ্যাত্মিক তীর্থক্ষেত্রে পরিণত হয়। শ্রীরামকৃষ্ণের সহধর্মিণী ও আধ্যাত্মিক সঙ্গী শ্রীশ্রী মা সারদা দেবীও এখানকার 'নাহাবতখানায়' অবস্থান করে সাধনা করেছিলেন।`,
  ];
  const historySection = pageB.match(/data-bhavatarini-section="history-mythology"[\s\S]*?<\/section>/)?.[0] ?? '';
  const historyHtml = historySection.match(/<div class="bhavatarini-history">([\s\S]*?)<\/div>/)?.[1] ?? '';
  const renderedHistory = [...historyHtml.matchAll(/<p>([\s\S]*?)<\/p>/g)].map(([, text]) =>
    text.replaceAll('&#x27;', "'").replaceAll('&amp;', '&').replaceAll('&quot;', '"'),
  );
  assert.deepEqual(renderedHistory, historicalParagraphs);
  const significanceParagraphs = [
    `সংস্কৃতে 'ভব' শব্দের অর্থ পার্থিব সংসার বা জন্ম-মৃত্যুর চক্র, এবং 'তারিণী' শব্দের অর্থ যিনি পার করে দেন বা নিস্তার দেন। ভক্তরা ভবতারিণী মাকে ভয়ংকর রূপের বিপরীতে, মন্দিরে অত্যন্ত শান্ত এবং স্নেহের এক উজ্জ্বল মহিমায় আরাধনা করেন । বিশ্বাস করা হয় যে, তিনি মানুষের অহংকার, মায়া ও মোহ দূর করে জীবাত্মাকে পরমাত্মার দিকে এগিয়ে নিয়ে যান।`,
    `দক্ষিণাকালী রূপের বৈশিষ্ট্য অনুযায়ী মা ভবতারিণীর ডান পা ভগবান শিবের বুকের ওপর স্থাপিত। দেবীর ডান দিকের দুটি হাত 'অভয়' মুদ্রা (ভয় দূর করার ভঙ্গি) এবং 'বর' মুদ্রায় (আশীর্বাদ ও বর দেওয়ার ভঙ্গি) দীপ্তমান। এটি প্রমাণ করে যে মা তাঁর শরণাগত সন্তানকে সর্বদা রক্ষা করেন।`,
    `শ্রীরামকৃষ্ণ এই বিগ্রহকে কোনো জড় পাথরের মূর্তি মনে করতেন না, বরং এক পরম জীবন্ত ও জাগ্রত সত্তা হিসেবে দেখতেন। তিনি মায়ের সাথে কথা বলতেন, নিজের হাতে অন্ন খাইয়ে দিতেন এবং মায়ের ভাবে বিভোর হয়ে থাকতেন। তাঁর এই ব্যাকুলতা সনাতন ধর্মে মাতৃসাধনার এক নতুন দিগন্ত উন্মোচন করেছিল।`,
    `স্বামী বিবেকানন্দ (পূর্বাশ্রমের নাম নরেন্দ্রনাথ দত্ত) । ১৮৮১ সালে তিনি প্রথম দক্ষিণেশ্বর কালীবাড়িতে শ্রীরামকৃষ্ণ পরমহংসদেবের সাথে পরিচিত হন। স্বামী বিবেকানন্দ পরবর্তীকালে উল্লেখ করেছিলেন যে, দক্ষিণেশ্বরেই তিনি ঈশ্বরকে মানুষেরূপে এবং অনুভূতির স্তরে প্রত্যক্ষ করেছিলেন।`,
  ];
  const significanceSection = pageB.match(/data-bhavatarini-section="spiritual-significance"[\s\S]*?<\/section>/)?.[0] ?? '';
  const significanceHtml = significanceSection.match(/<div class="bhavatarini-significance">([\s\S]*?)<\/div>/)?.[1] ?? '';
  const renderedSignificance = [...significanceHtml.matchAll(/<p>([\s\S]*?)<\/p>/g)].map(([, text]) =>
    text.replaceAll('&#x27;', "'").replaceAll('&amp;', '&').replaceAll('&quot;', '"'),
  );
  assert.deepEqual(renderedSignificance, significanceParagraphs);
  const locationSection = pageB.match(/data-bhavatarini-section="location"[\s\S]*?<\/section>/)?.[0] ?? '';
  assert.match(locationSection, /<p lang="bn" style="white-space:pre-line">দক্ষিণেশ্বর কালী মন্দির কলকাতার উত্তরে হুগলি নদীর পূর্ব তীরে দক্ষিণেশ্বর নামক অঞ্চলে অবস্থিত। \nঠিকানা: দক্ষিণেশ্বর, কামারহাটি, উত্তর ২৪ পরগনা জেলা, কলকাতা - ৭০০০৩৫, পশ্চিমবঙ্গ, ভারত ।<\/p>/);
  assert.match(locationSection, /src="https:\/\/www\.openstreetmap\.org\/export\/embed\.html\?bbox=88\.3528%2C22\.6500%2C88\.3628%2C22\.6600&amp;layer=mapnik&amp;marker=22\.6550%2C88\.3578"/);
  assert.match(locationSection, /href="https:\/\/www\.google\.com\/maps\/search\/\?api=1&amp;query=22\.6550%2C88\.3578"/);
  assert.match(locationSection, /aria-label="Open Dakshineswar Temple in Google Maps at 22\.6550° N, 88\.3578° E \(opens in a new tab\)"/);
  assert.match(locationSection, /Dakshineswar Temple at coordinates 22\.6550° N, 88\.3578° E\./);
  const headingPosition = identitySection.indexOf('Maa Bhavatarini');
  const imagePosition = identitySection.indexOf('/visuals/bhavatarini-profile-user.jpg');
  const introductionPosition = identitySection.indexOf('bhavatarini-introduction');
  assert.ok(headingPosition >= 0 && headingPosition < imagePosition && imagePosition < introductionPosition);
  assert.match(identitySection, /class="tara-photo tara-opening__photo bhavatarini-profile-image"/);
  const bhavatariniStyles = readFileSync('artifacts/debi-sakti/src/phase-one/phase-one.css', 'utf8');
  assert.match(bhavatariniStyles, /\.tara-opening \.bhavatarini-profile-image img\{width:auto;height:auto;max-width:min\(100%,300px\);max-height:min\(440px,52vh\);object-fit:contain\}/);
  assert.match(bhavatariniStyles, /\.tara-opening \.tara-profile-image img\{width:auto;height:auto;max-width:min\(100%,300px\);max-height:min\(440px,52vh\);object-fit:contain\}/);
  assert.match(bhavatariniStyles, /@media\(max-width:760px\)\{\.tara-opening \.tara-profile-image img\{max-height:min\(340px,48vh\)\}\}/);
  const serviceStyles = readFileSync('artifacts/debi-sakti/src/components/maa-tara-service-page.css', 'utf8');
  assert.match(serviceStyles, /\.tara-service-hero__image\.tara-profile-image img,\.tara-service-hero__image\.bhavatarini-service-profile-image img\{width:auto;height:auto;max-width:min\(100%,300px\);max-height:min\(440px,52vh\);object-fit:contain\}/);
  assert.match(serviceStyles, /@media\(max-width:700px\)\{\.tara-service-hero__image\.tara-profile-image img\{max-height:min\(340px,48vh\)\}\.tara-service-hero__image\.bhavatarini-service-profile-image img\{max-height:min\(440px,52vh\)\}\}/);
  assert.equal((pageB.match(/<img\b/g) ?? []).length, 1);
  assert.match(pageB, /src="\/visuals\/bhavatarini-profile-user\.jpg"/);
  assert.match(pageB, /href="\/devis\/bhavatarini"[^>]*>Book Your Service/);
  assert.doesNotMatch(pageB, /Maa Tara|Tarapith|Kali|Dash Mahavidya|Sati|mantra/);
});

test('accessible share controls have contextual names, explicit expansion and a controlled hidden text area', () => {
  const html = renderToStaticMarkup(createElement(ShareAndDevotion, { title: 'Adyapeath' }));
  assert.match(html, /aria-label="Share Adyapeath"/);
  assert.match(html, /aria-expanded="false"/);
  assert.match(html, /aria-controls="[^"]+"/);
  assert.match(html, /<textarea[^>]*hidden=""/);
  assert.match(html, /aria-label="Share text and actual page URL for Adyapeath"/);
  assert.doesNotMatch(html, /type="checkbox"[^>]*checked/);
  const fields = renderToStaticMarkup(createElement(Router, { ssrPath: '/devis/durga' }, createElement(EditorialFields, { record: editorialRecords['/devis/durga'] })));
  assert.equal((fields.match(/<h2>/g) ?? []).length, 7);
  assert.doesNotMatch(fields, /<h3/);
});

test('shared navigation and image accessibility rules are wired without touching registration logic', () => {
  const app = readFileSync('artifacts/debi-sakti/src/App.tsx', 'utf8');
  assert.match(app, /className="skip-link" href="#main-content"/);
  assert.match(app, /<main id="main-content" tabIndex=\{-1\}/);
  assert.match(app, /aria-controls="mobile-navigation"/);
  assert.match(app, /e\.key==='Escape'/);
  assert.match(app, /menuButton\.current\?\.focus\(\)/);
  assert.match(app, /aria-current=\{currentPath===href/);
  assert.match(app, /<img className="card-media"[^>]*alt=/);
  assert.match(app, /if\(path===eventPath\) return <EventPage\/>/);
  assert.match(app, /if\(path===`\$\{eventPath\}\/live`\) return <LivePreview\/>/);
  const css = readFileSync('artifacts/debi-sakti/src/phase-one/editorial.css', 'utf8');
  assert.match(css, /prefers-reduced-motion:reduce/);
  assert.match(css, /minmax\(min\(250px,100%\),1fr\)/);
});
