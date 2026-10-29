import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { MahavidyaPage } from './MahavidyaPage';
import { mahavidyas, mahavidyaPaths, mahavidyaMeta, taraKnowYourDeityPath } from './mahavidya-content';
import { PhaseOnePage, phaseOnePaths } from './PhaseOnePage';
import { devis, deviTiles, navItems, directory, searchIndex } from '../data';
import { taraOwnerSource } from './tara-source-content';

const render = (path: string, mahavidya = false) => renderToStaticMarkup(
  createElement(Router, { ssrPath: path }, createElement(mahavidya ? MahavidyaPage : PhaseOnePage, { path })),
);

const approved = [
  ['Kali', 'Time and transformation; she cuts through ego and illusion.'],
  ['Tara', 'Guidance and protection; she offers refuge to the distressed.'],
  ['Tripura Sundari (Shodashi)', 'Supreme beauty and consciousness; she reveals the ultimate truth.'],
  ['Bhuvaneshwari', 'The vast cosmos; she symbolizes boundless space and universal potential.'],
  ['Tripura Bhairavi', 'Fierce purification; she burns impurities and fuels intense sadhana.'],
  ['Chinnamasta', 'Self-sacrifice and awakening; she destroys ignorance and reveals enlightenment.'],
  ['Dhumavati', 'Emptiness and the void; she teaches detachment and transcendence.'],
  ['Bagalamukhi', 'Stillness and control; she silences negativity and neutralizes adversaries.'],
  ['Matangi', 'Expression and wisdom; she governs speech, music, and creative power.'],
  ['Kamala', 'Abundance and grace; she grants both spiritual and material prosperity.'],
];

test('Dash Mahavidya has exactly the supplied ten names and introductions in order', () => {
  assert.deepEqual(mahavidyas.map(m => [m.name, m.description]), approved);
  const html = render('/dash-mahavidya', true);
  const exactBengaliIntroduction = 'পরমব্রহ্মের দুর্লভ তত্ত্ব যে সকল মহামন্ত্রের মধ্যে সমাহিত, যা তাঁর চৈতন্যময়ী কুলকুণ্ডলিনী স্বরূপের শব্দময়ী মূর্তি, সেই মন্ত্রসকলই মহাবিদ্যা। মহাবিদ্যা বা দশমহাবিদ্যা সনাতন ধর্মে দেবী অর্থাৎ দিব্য জননী নিরাকার আদ্যাশক্তি পার্বতীর সাকার দশটি বিশেষ রূপের সমষ্টিগত নাম। এই দশটি রূপ হল দেবী পার্বতীর দশটি স্বরূপ। দেবীত্বের এই ক্রমবিকাশে একদিকে যেমন রয়েছেন ভয়ংকরী দেবীমূর্তি, তেমনই অন্য প্রান্তে রয়েছেন অপরূপা সুন্দরী দেবীপ্রতিমা। মুণ্ডমালা তন্ত্র অনুসারে দশমহাবিদ্যা হলেন কালী, তারা, ষোড়শী, ভুবনেশ্বরী, ভৈরবী, ছিন্নমস্তা, ধূমাবতী, বগলামুখী, মাতঙ্গী ও কমলা।';
  assert.ok(html.includes(exactBengaliIntroduction));
  assert.match(html, /<p lang="bn">পরমব্রহ্মের দুর্লভ তত্ত্ব/);
  assert.equal((html.match(/data-testid="card-mahavidya-/g) || []).length, 10);
  assert.doesNotMatch(html, /aria-label="Content source status"|aria-label="Research context and limits"/);
  assert.match(html, /<h2>Debi Kali<\/h2>/);
  assert.match(html, /<h2>Maa Tara<\/h2>/);
  assert.ok(html.indexOf('data-testid="card-mahavidya-kali"') < html.indexOf('data-testid="card-mahavidya-tara"'));
  let last = -1;
  for (const m of mahavidyas) {
    const index = html.indexOf(`data-testid="card-mahavidya-${m.slug}"`);
    assert.ok(index > last);
    last = index;
    assert.ok(html.includes(m.description));
    assert.ok(html.includes(`href="/dash-mahavidya/${m.slug}"`));
  }
});

test('all ten detail routes keep their appropriate informational structure without invented content', () => {
  assert.equal(new Set(mahavidyaPaths).size, 12);
  for (const m of mahavidyas) {
    const path = `/dash-mahavidya/${m.slug}`;
    assert.ok(mahavidyaPaths.includes(path) && mahavidyaMeta[path]?.desc);
    const html = render(path, true);
    if (m.slug === 'tara') {
      assert.match(html, /data-testid="maa-tara-service-page"/);
      assert.match(html, /Know Your Deity/);
      assert.ok(html.includes(`href="${taraKnowYourDeityPath}"`));
      assert.doesNotMatch(html, /data-tara-section="identity"/);
      assert.match(html, /src="\/visuals\/maa-tara-devotional-user\.jpg"/);
      assert.match(html, /width="1086" height="1448"/);
       assert.match(html, /<figcaption>Maa Tara<\/figcaption>/);
       assert.doesNotMatch(html, /User-supplied devotional photograph identified as Maa Tara; not verified as Tarapith/);
       assert.doesNotMatch(html, /Photographer and broader publication rights remain unknown\/pending/);
    } else {
      assert.ok(html.includes(m.description));
      assert.match(html, /href="\/dash-mahavidya"/);
      assert.ok(html.includes(`<h1>${m.name}</h1>`));
      for (const field of ['Associated temples', 'Location', 'History', 'Significance', 'Gallery', 'Other information', 'Sources']) assert.ok(html.includes(field), `${path}: ${field}`);
      assert.match(html, /Content\/source verification pending/);
      assert.doesNotMatch(html, /google\.com\/maps/);
      assert.doesNotMatch(html, /<img/);
    }
    assert.ok(searchIndex.some(item => item.href === path));
  }

  const pageB = render(taraKnowYourDeityPath, true);
  assert.ok(mahavidyaMeta[taraKnowYourDeityPath]?.desc);
  assert.deepEqual(
    [...pageB.matchAll(/data-tara-section="([^"]+)"/g)].map(([, section]) => section),
    ['identity', 'temple-history', 'spiritual-significance', 'gallery', 'location', 'other-information'],
  );
  for (const heading of ['History / Mythology', 'Spiritual Significance', 'Gallery', 'Location', 'Other Relevant Information']) {
    assert.ok(pageB.includes(heading), `Page B: ${heading}`);
  }
  const identitySection = pageB
    .split('data-tara-section="identity"')[1]
    .split('data-tara-section="temple-history"')[0];
  assert.match(identitySection, /<h1 id="tara-opening-title">Maa Tara<\/h1>/);
  assert.doesNotMatch(identitySection, /Deity Identity|DEBI SAKTI ·|<figcaption|User-supplied devotional photograph identified as Maa Tara; not verified as Tarapith|Photographer and broader publication rights remain unknown\/pending|specific shrine is unverified/);
  assert.doesNotMatch(pageB, /User-supplied devotional photograph identified as Maa Tara; not verified as Tarapith|Photographer and broader publication rights remain unknown\/pending|specific shrine is unverified/);
  assert.doesNotMatch(pageB, /Location and Visitor Information/);
  assert.match(pageB, /class="tara-map-placeholder"/);
  assert.match(pageB, /Exact temple pin not verified; map preview pending location verification\./);
  assert.match(pageB, /Map preview/);
  assert.match(pageB, /Search Tarapith on a map \(place-name search; opens in a new tab\)/);
  const otherInformationSection = pageB
    .split('data-tara-section="other-information"')[1]
    .split('</section>')[0];
  assert.ok(otherInformationSection.includes('<h3 lang="bn">মা তারার বীজ মন্ত্র</h3>'));
  assert.ok(otherInformationSection.includes(`<blockquote class="tara-mantra" lang="bn">${taraOwnerSource.bijaMantra}</blockquote>`));
  assert.ok(otherInformationSection.includes('<h3 lang="bn">মা তারার ধ্যান মন্ত্র</h3>'));
  assert.ok(otherInformationSection.includes(`<pre class="tara-mantra tara-dhyana" lang="bn">${taraOwnerSource.dhyanaMantra}</pre>`));
  for (const form of taraOwnerSource.eightForms) {
    assert.ok(!otherInformationSection.includes(form), `Retired form list item remains: ${form}`);
  }
  const spiritualSection = pageB
    .split('data-tara-section="spiritual-significance"')[1]
    .split('data-tara-section="gallery"')[0];
  const decodedSpiritualSection = spiritualSection.replaceAll('&quot;', '"');
  const suppliedSignificance = 'বাংলায় দেবী তারা বা মা তারা হিন্দু ধর্ম, বিশেষ করে তান্ত্রিক সাধনা এবং শাক্তধর্মে এক অত্যন্ত গুরুত্বপূর্ণ ও প্রভাবশালী শক্তিপীঠের দেবী। হিন্দু ধর্মে দশমহাবিদ্যার দ্বিতীয় রূপ হলেন দেবী তারা। কালীর মতোই তিনি উগ্রা, প্রক্ষোভহীন এবং মহাশক্তির প্রতীক। তান্ত্রিক সাধনায় তাঁকে জ্ঞানের দেবী বলা হয়, যিনি ভক্তদের সংসারের অন্ধকার ও মায়া থেকে মুক্ত করেন। "তারিণী" অর্থ যিনি উদ্ধার করেন; সেই অনুসারে তিনি বিপদ ও সংসার সাগর থেকে উদ্ধারকর্ত্রী। দেবী তাঁর ভক্তদের যেকোনো উগ্র বা ভীষণ বিপদ থেকে রক্ষা করেন, তাই তাঁর আরেক নাম উগ্রতারা।';
  assert.ok(decodedSpiritualSection.includes(`<p lang="bn">${suppliedSignificance}</p>`));
  assert.doesNotMatch(decodedSpiritualSection, /Content not yet provided/);
  const gallerySection = pageB
    .split('data-tara-section="gallery"')[1]
    .split('data-tara-section="location"')[0];
  assert.equal((gallerySection.match(/class="tara-gallery-item"/g) ?? []).length, 8);
  assert.equal((gallerySection.match(/<img\b/g) ?? []).length, 8);
  assert.equal((gallerySection.match(/loading="eager"/g) ?? []).length, 8);
  for (const title of [
    'Temple exterior / entrance',
    'Maa Tara / deity',
    'Temple sanctum',
    'Puja and offerings',
    'Temple premises / courtyard',
    'Religious ceremony',
    'Pilgrims / devotees',
    'Temple surroundings',
  ]) assert.ok(gallerySection.includes(title), `Missing gallery tile: ${title}`);
  assert.match(gallerySection, /Temporary gallery visuals for layout review only/);
  assert.match(gallerySection, /none of these images are verified photographs of Tarapith/);
  assert.match(pageB, /google\.com\/maps/);
  assert.match(pageB, /src="\/visuals\/maa-tara-devotional-user\.jpg"/);
});

test('Debis order is exact and main-menu and tile share the canonical Dash Mahavidya route', () => {
  assert.deepEqual(devis, ['Durga', 'Dash Mahavidya', 'Neel Saraswati', 'Adya Maa', 'Annapurna', 'Ganga', 'Lakshmi', 'Saraswati', 'Jagaddhatri', 'Manasha']);
  assert.deepEqual(deviTiles.map(tile => tile.name), devis);
  const tile = deviTiles.find(tile => tile.name === 'Dash Mahavidya')!;
  assert.equal(tile.href, '/dash-mahavidya');
  assert.ok(navItems.some(([name, href]) => name === tile.name && href === tile.href));
  for (const name of ['Durga', 'Annapurna', 'Lakshmi', 'Saraswati', 'Jagaddhatri']) {
    assert.equal(deviTiles.find(item => item.name === name)?.href, directory.find(item => item.name === name)?.href);
  }
  for (const name of ['Kali', 'Tara', 'Chandi', 'Parvati', 'Lalita']) assert.ok(directory.some(item => item.name === name && item.href.startsWith('/devis/')));
});

test('Adyapeath is linked in Sacred Temples with supplied facts and separate institutional identity', () => {
  assert.ok(phaseOnePaths.includes('/temples/adyapeath'));
  assert.match(render('/sacred-temples'), /href="\/temples\/adyapeath"/);
  const html = render('/temples/adyapeath');
  for (const fact of ['Adyapeath', 'Adya Maa', 'a divine form of Maa Kali', 'Dakshineswar, Kolkata, West Bengal', 'not the same institution']) assert.ok(html.includes(fact));
  for (const field of ['History', 'Significance', 'Gallery', 'Other information']) assert.ok(html.includes(field));
  assert.match(html, /maps\/dir\/\?api=1/);
  assert.match(html, /No coordinates/);
  assert.doesNotMatch(html, /<img/);
});

test('Significant Temples follows Sacred Temples and is curated without an invented selection', () => {
  const index = navItems.findIndex(([, href]) => href === '/sacred-temples');
  assert.deepEqual(navItems[index + 1], ['Significant Temples', '/significant-temples']);
  const html = render('/significant-temples');
  assert.match(html, /Content being curated/);
  assert.match(html, /Temple-page structure ready/);
  assert.match(html, /href="\/sacred-temples"/);
  assert.doesNotMatch(html, /href="\/temples\//);
});
