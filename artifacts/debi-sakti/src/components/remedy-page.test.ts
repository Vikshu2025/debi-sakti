import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { RemedyPage } from './RemedyPage';
import { SevaDanPage } from './SevaDanPage';
import { assetManifest } from '../asset-provenance';

test('Remedy page contains exactly the three approved selectable topics and no details', () => {
  const html = renderToStaticMarkup(createElement(RemedyPage));
  const topics = [...html.matchAll(/class="card remedy-topic"[^>]*>([^<]+)<\/button>/g)].map((match) => match[1]);

  assert.deepEqual(topics, ['Vedic', 'Tantrik', 'Jyotish']);
  assert.equal((html.match(/<button\b/g) ?? []).length, 3);
  assert.match(html, /aria-pressed="false"/);
  assert.doesNotMatch(html, /details|subsection|booking|service/i);
});

test('Kriya / Remedy banner is first, uses the supplied asset, and preserves its full frame', () => {
  const html = renderToStaticMarkup(createElement(RemedyPage));
  const asset = assetManifest.find(item => item.filename === '/visuals/kriya-remedy-banner-user.jpg');
  const overlay = assetManifest.find(item => item.filename === '/visuals/kriya-remedy-banner-title-panel-theme-overlay.webp');
  const bannerPosition = html.indexOf('class="remedy-banner"');
  const topicsPosition = html.indexOf('aria-label="Remedy topics"');

  assert.ok(bannerPosition >= 0 && topicsPosition > bannerPosition);
  assert.match(html, /src="\/visuals\/kriya-remedy-banner-user\.jpg"/);
  assert.match(html, /src="\/visuals\/kriya-remedy-banner-title-panel-theme-overlay\.webp"/);
  assert.match(html, /alt="User-supplied Kriya \/ Remedy banner artwork\."/);
  assert.match(html, /width="2096" height="1184"/);
  assert.ok(asset);
  assert.ok(overlay);
  assert.deepEqual(asset.pixels, { width: 2096, height: 1184 });
  assert.deepEqual(overlay.pixels, asset.pixels);
  assert.deepEqual(
    readFileSync('artifacts/debi-sakti/public/visuals/kriya-remedy-banner-user.jpg'),
    readFileSync('attached_assets/Meta_AI_885667795_3206122342912593_7831561619514908275_n_2026_1793641273361.webp'),
  );
});

test('Seva/Dan stays separate from Remedy topics and has no transaction actions', () => {
  const html = renderToStaticMarkup(createElement(SevaDanPage));

  assert.match(html, /<h1 class="seva-dan-banner__heading">Seva\/Dan<\/h1>/);
  assert.match(html, /src="\/visuals\/seva-dan-banner-user\.jpg"/);
  assert.match(html, /src="\/visuals\/seva-dan-banner-title-panel-theme-overlay\.webp"/);
  assert.ok(html.indexOf('seva-dan-banner') < html.indexOf('lang="bn"'));
  assert.doesNotMatch(html, />Vedic<|>Tantrik<|>Jyotish<|booking|payment|donation/i);
});

test('Seva/Dan banner preserves the original upload without stretching or cropping', () => {
  const html = renderToStaticMarkup(createElement(SevaDanPage));
  const asset = assetManifest.find(item => item.filename === '/visuals/seva-dan-banner-user.jpg');
  const overlay = assetManifest.find(item => item.filename === '/visuals/seva-dan-banner-title-panel-theme-overlay.webp');

  assert.ok(asset);
  assert.ok(overlay);
  assert.match(html, /alt="User-supplied Seva\/Dan banner artwork\."/);
  assert.match(html, /width="2048" height="1152"/);
  assert.deepEqual(
    readFileSync('artifacts/debi-sakti/public/visuals/seva-dan-banner-user.jpg'),
    readFileSync('attached_assets/0_13763_1793634135648.jpg'),
  );
  assert.deepEqual(asset.pixels, { width: 2048, height: 1152 });
  assert.deepEqual(overlay.pixels, asset.pixels);
});

test('Seva/Dan introduction preserves the three owner-supplied Bengali paragraphs verbatim', () => {
  const html = renderToStaticMarkup(createElement(SevaDanPage));
  const paragraphs = [...html.matchAll(/<p>(.*?)<\/p>/gs)].map((match) =>
    match[1].replaceAll('&#x27;', "'").replaceAll('&quot;', '"'),
  );

  assert.deepEqual(paragraphs, [
    "আধ্যাত্মিক যাত্রায় 'সেবা' এবং 'দান' কেবল কিছু নিয়ম পালনের আচার নয়, বরং এগুলো অন্তরের পবিত্রতা অর্জনের এবং পরমাত্মার সঙ্গে সংযোগ স্থাপনের মূল চাবিকাঠি। আমাদের এই ডিজিটাল প্ল্যাটফর্মের মাধ্যমে দেশ-বিদেশের যে প্রান্ত থেকেই আপনি পূজা, হোম, যজ্ঞ বা বৈদিক-তান্ত্রিক অনুুষ্ঠান সম্পন্ন করুন না কেন, মনে রাখবেন—দান ও সেবা ছাড়া কোনো আধ্যাত্মিক সিদ্ধি বা পূর্ণ ফললাভ সম্ভব নয়।",
    '"দান শুধু দেওয়া নয়, বরং সঠিক পন্থায় এবং বিশুদ্ধ চিত্তে অর্পণ করার নামই প্রকৃত দান।"',
    '​তাই, কেবল অনুদান প্রদান করাই যথেষ্ট নয়; দানের সঠিক অর্থ, তার নিয়ম এবং আধ্যাত্মিক তাৎপর্য জানা প্রতিটি সাধক ও ভক্তের জন্য অত্যন্ত জরুরি। এই প্ল্যাটফর্মটি একটি পবিত্র সেবামূলক প্রতিষ্ঠান হিসেবে আপনাদের সেই সঠিক পথ প্রদর্শন করতে এবং আপনাদের পুণ্য অর্জনে পরম সহায়ক হতে বদ্ধপরিকর। আসুন, সঠিক পন্থায় সেবা ও দানে ব্রতী হয়ে আমাদের জীবনকে ধন্য করি।',
  ]);
});
