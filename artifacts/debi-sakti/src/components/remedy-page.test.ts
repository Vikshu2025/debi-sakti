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
  assert.ok(html.indexOf('seva-dan-banner') < html.indexOf('seva-dan-introduction'));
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

test('Seva/Dan introduction uses the supplied Bengali information artwork instead of the text block', () => {
  const html = renderToStaticMarkup(createElement(SevaDanPage));
  const source = readFileSync('artifacts/debi-sakti/public/visuals/seva-dan-introduction-user.jpg');
  const asset = assetManifest.find((record) => record.filename === '/visuals/seva-dan-introduction-user.jpg');
  const introductionPosition = html.indexOf('class="seva-dan-introduction"');
  const offeringsPosition = html.indexOf('aria-label="Seva and Dan offerings"');

  assert.ok(introductionPosition >= 0 && offeringsPosition > introductionPosition);
  assert.match(html, /src="\/visuals\/seva-dan-introduction-user\.jpg"[\s\S]*?alt="User-supplied Bengali Seva and Dan information tile\."/);
  assert.doesNotMatch(html, /আধ্যাত্মিক যাত্রায়|দান শুধু দেওয়া নয়|তাই, কেবল অনুদান/);
  assert.ok(asset);
  assert.equal(asset.creator, null);
  assert.equal(asset.verification, 'pending');
  assert.deepEqual(asset.pixels, { width: 1024, height: 1280 });
  assert.deepEqual(asset.permittedPages, ['/seva-dan: introduction tile directly below the banner']);
  assert.deepEqual(source, readFileSync('attached_assets/IMG-20261123-WA0011_1795427097747.jpg'));
});

test('Seva/Dan page keeps the three supplied offering tiles below the replacement introduction tile', () => {
  const html = renderToStaticMarkup(createElement(SevaDanPage));
  const introEnd = html.indexOf('</section>', html.indexOf('class="seva-dan-introduction"'));
  const tilesStart = html.indexOf('aria-label="Seva and Dan offerings"');
  const firstTile = html.indexOf('data-testid="seva-dan-jeeva-tile"');
  const secondTile = html.indexOf('data-testid="seva-dan-anna-tile"');
  const thirdTile = html.indexOf('data-testid="seva-dan-viksha-tile"');

  assert.ok(introEnd >= 0 && tilesStart > introEnd);
  assert.ok(firstTile < secondTile && secondTile < thirdTile);
  assert.match(html, /src="\/visuals\/seva-jeeva-tile-user\.jpg"[\s\S]*?alt="User-supplied Jeeva Seva artwork showing Rs\. 150 and an embedded Add graphic\."/);
  assert.match(html, /src="\/visuals\/seva-anna-tile-user\.jpg"[\s\S]*?alt="User-supplied Anna Seva artwork showing Rs\. 250 and an embedded Add graphic\."/);
  assert.match(html, /src="\/visuals\/seva-dan-viksha-tile-user\.jpg"[\s\S]*?alt="User-supplied Dan\/Viksha artwork with an amount entry graphic and embedded Add graphic\."/);
  assert.equal((html.match(/<img\b/g) ?? []).length, 6);
  assert.doesNotMatch(html, /<button\b|<a\b/);

  const records = [
    ['seva-jeeva-tile-user.jpg', 'IMG-20261123-WA0008_1795423959443.jpg'],
    ['seva-anna-tile-user.jpg', 'IMG-20261123-WA0007_1795423968203.jpg'],
    ['seva-dan-viksha-tile-user.jpg', 'IMG-20261123-WA0009_1795423976246.jpg'],
  ] as const;

  for (const [filename, upload] of records) {
    const path = `/visuals/${filename}`;
    const asset = assetManifest.find((record) => record.filename === path);
    assert.ok(asset, `${path} should have provenance metadata`);
    assert.deepEqual(asset.pixels, { width: 1280, height: 726 });
    assert.ok(asset.permittedPages.includes('/seva-dan: offering tile below the Bengali introduction'));
    assert.deepEqual(
      readFileSync(`artifacts/debi-sakti/public${path}`),
      readFileSync(`attached_assets/${upload}`),
    );
  }
});
