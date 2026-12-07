import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { assetManifest } from '../asset-provenance';
import { PujaArpanBanner, pujaArpanBannerPath } from './PujaArpanBanner';
import { PujaPromotionTiles, pujaPromotionTiles } from './PujaPromotionTiles';
import { ArpanPromotionTiles, arpanPromotionTiles } from './ArpanPromotionTiles';

const projectRoot = 'artifacts/debi-sakti';
const uploadedBanner = 'attached_assets/0_13806_1793677455595.jpg';

test('Puja/Arpan page shows the selected offering tiles directly below the banner', () => {
  const appSource = readFileSync(`${projectRoot}/src/App.tsx`, 'utf8');
  const bannerPosition = appSource.indexOf('{isPujaKriya ? <PujaArpanBanner activeOffering');
  const bannerWithControlsPosition = appSource.indexOf('<PujaArpanBanner activeOffering={activeOffering} onSelect={setActiveOffering}', bannerPosition);
  const pujaTilesPosition = appSource.indexOf("{isPujaKriya&&activeOffering==='Puja'&&<PujaPromotionTiles />}", bannerPosition);
  const arpanTilesPosition = appSource.indexOf("{isPujaKriya&&activeOffering==='Arpan'&&<ArpanPromotionTiles />}", bannerPosition);
  const pageIntroPosition = appSource.indexOf('<PageIntro title={content.title} intro={content.intro}', bannerPosition);

  assert.ok(bannerPosition >= 0);
  assert.ok(bannerWithControlsPosition >= 0);
  assert.ok(pujaTilesPosition > bannerWithControlsPosition);
  assert.ok(arpanTilesPosition > bannerWithControlsPosition);
  assert.ok(pageIntroPosition > bannerPosition);
  assert.match(appSource, /\{isPujaKriya\s*\?\s*<PujaArpanBanner activeOffering=\{activeOffering\} onSelect=\{setActiveOffering\} \/> \s*:\s*<PageIntro/);
  assert.match(appSource, /const isPujaKriya=path==='\/puja-seva';/);
  assert.match(appSource, /activeOffering==='Puja'&&<PujaPromotionTiles\s*\/>/);
  assert.match(appSource, /activeOffering==='Arpan'&&<ArpanPromotionTiles\s*\/>/);
  assert.match(appSource, /!isPujaKriya&&<section className="section"><div className="wrap content-layout">/);
  assert.doesNotMatch(appSource, /PujaOfferingSwitcher|puja-offering-switcher|height:\s*300px/);
  assert.doesNotMatch(appSource, /PREFACE_BANNER_PROMOTION_IMAGE_(?:SRC|ALT)|Puja and Arpan choices|puja-arpan-page-promotion/);
  assert.doesNotMatch(appSource, /activeOffering==='Arpan'&&<div id="arpan"/);
  assert.deepEqual(pujaPromotionTiles.map(tile => tile.src), [
    '/visuals/puja-das-mahavidya-hawan-user.jpg',
    '/visuals/puja-shri-narayan-sahasranam-abhishek-yagya-user.jpg',
    '/visuals/puja-neel-saraswati-hawan-user.jpg',
    '/visuals/puja-bagalamukhi-shatru-daman-user.jpg',
  ]);

  const tilesHtml = renderToStaticMarkup(
    createElement(Router, {
      ssrPath: '/puja-seva',
      children: createElement(PujaPromotionTiles),
    }),
  );
  assert.equal((tilesHtml.match(/<figure /g) || []).length, 4);
  assert.equal((tilesHtml.match(/class="puja-promotion-tiles__link"/g) || []).length, 4);
  assert.deepEqual(pujaPromotionTiles.map(tile => tile.detailPath), [
    '/puja-seva/das-mahavidya',
    '/puja-seva/vishnu-sahasranam/book',
    '/puja-seva/neel-saraswati/book',
    '/puja-seva/bagalamukhi/book',
  ]);
  for (const tile of pujaPromotionTiles) {
    assert.ok(tilesHtml.indexOf(tile.src) >= 0);
    assert.ok(tilesHtml.includes(`alt="${tile.alt.replaceAll('&', '&amp;')}"`));
    assert.ok(assetManifest.some(asset => asset.filename === tile.src && asset.permittedPages.some(page => page.startsWith('/puja-seva:'))));
  }
  const uploads = [
    [pujaPromotionTiles[0], 'attached_assets/IMG-20261122-WA0003_1795349958416.jpg'],
    [pujaPromotionTiles[1], 'attached_assets/IMG-20261124-WA0006_1795519362900.jpg'],
    [pujaPromotionTiles[2], 'attached_assets/IMG-20261122-WA0004_1795349969565.jpg'],
    [pujaPromotionTiles[3], 'attached_assets/IMG-20261122-WA0002_1795349981858.jpg'],
  ] as const;
  for (const [tile, source] of uploads) {
    assert.deepEqual(
      readFileSync(`${projectRoot}/public${tile.src}`),
      readFileSync(source),
      `${tile.src} preserves the uploaded artwork bytes`,
    );
  }
  const styles = readFileSync(`${projectRoot}/src/components/puja-promotion-tiles.css`, 'utf8');
  assert.match(styles, /aspect-ratio:\s*4 \/ 5/);
  assert.match(styles, /object-fit:\s*contain/);
});

test('Arpan selection shows all nine supplied tiles in order without changing their artwork', () => {
  const appSource = readFileSync(`${projectRoot}/src/App.tsx`, 'utf8');
  const html = renderToStaticMarkup(createElement(ArpanPromotionTiles));
  const styles = readFileSync(`${projectRoot}/src/components/arpan-promotion-tiles.css`, 'utf8');
  const expected = [
    ['/visuals/arpan-basic-basket-tile-user.jpg', 'attached_assets/IMG-20261122-WA0005_1795358773569.jpg', 'first'],
    ['/visuals/arpan-red-garland-tile-user.jpg', 'attached_assets/IMG-20261122-WA0007_1795358783403.jpg', 'second'],
    ['/visuals/arpan-mustard-oil-tile-user.jpg', 'attached_assets/IMG-20261122-WA0008_1795358792943.jpg', 'third'],
    ['/visuals/arpan-black-sesame-urad-mustard-tile-user.jpg', 'attached_assets/IMG-20261123-WA0010_1795425408870.jpg', 'fourth'],
    ['/visuals/arpan-coconut-tile-user.jpg', 'attached_assets/IMG-20261123-WA0003_1795419908520.jpg', 'fifth'],
    ['/visuals/arpan-fruits-tile-user.jpg', 'attached_assets/IMG-20261123-WA0004_1795419920488.jpg', 'sixth'],
    ['/visuals/arpan-sweets-tile-user.jpg', 'attached_assets/IMG-20261123-WA0005_1795419933783.jpg', 'seventh'],
    ['/visuals/arpan-bhog-tile-user.jpg', 'attached_assets/IMG-20261123-WA0006_1795419948749.jpg', 'eighth'],
    ['/visuals/arpan-bastro-tile-user.jpg', 'attached_assets/IMG-20261123-WA0002_1795419960417.jpg', 'ninth'],
  ] as const;

  assert.match(appSource, /activeOffering==='Arpan'&&<ArpanPromotionTiles\s*\/>/);
  assert.equal((html.match(/<figure /g) || []).length, 9);
  assert.deepEqual(arpanPromotionTiles.map(tile => tile.src), expected.map(([src]) => src));
  for (const [tile, [src, upload, position]] of arpanPromotionTiles.map((tile, index) => [tile, expected[index]] as const)) {
    const record = assetManifest.find(asset => asset.filename === src);
    assert.ok(html.includes(src));
    assert.ok(html.includes(`alt="${tile.alt}"`));
    assert.ok(record);
    assert.equal(record.verification, 'pending');
    assert.equal(record.creator, null);
    assert.deepEqual(record.pixels, { width: 1280, height: 726 });
    assert.match(record.permission, /embedded Add graphic is part of the image, not an interactive control/);
    assert.deepEqual(record.permittedPages, [
      `/puja-seva: ${position} Arpan tile directly below the banner when Arpan is selected`,
    ]);
    assert.deepEqual(
      readFileSync(`${projectRoot}/public${src}`),
      readFileSync(upload),
      `${src} preserves the supplied image bytes`,
    );
  }
  assert.match(styles, /width:\s*100%/);
  assert.match(styles, /height:\s*auto/);
  assert.doesNotMatch(styles, /object-fit:\s*cover/);
  assert.doesNotMatch(html, /<button /);
});

test('Puja and Arpan controls render accessibly inside the existing banner panel', () => {
  const pujaHtml = renderToStaticMarkup(createElement(PujaArpanBanner, {
    activeOffering: 'Puja',
    onSelect: () => undefined,
  }));
  const arpanHtml = renderToStaticMarkup(createElement(PujaArpanBanner, {
    activeOffering: 'Arpan',
    onSelect: () => undefined,
  }));
  const styles = readFileSync(`${projectRoot}/src/components/puja-arpan-banner.css`, 'utf8');

  assert.equal((pujaHtml.match(/<button /g) || []).length, 2);
  assert.match(pujaHtml, /aria-pressed="true">Puja<\/button>/);
  assert.match(pujaHtml, /aria-pressed="false">Arpan<\/button>/);
  assert.match(arpanHtml, /aria-pressed="false">Puja<\/button>/);
  assert.match(arpanHtml, /aria-pressed="true">Arpan<\/button>/);
  assert.match(pujaHtml, /class="puja-arpan-banner__controls"/);
  const controlsRule = styles.match(/\.puja-arpan-banner__controls\s*\{([^}]+)\}/s)?.[1] ?? '';
  assert.match(controlsRule, /position:\s*absolute/);
  assert.match(controlsRule, /left:\s*50%/);
  assert.match(controlsRule, /top:\s*92%/);
  assert.match(controlsRule, /transform:\s*translate\(-50%,\s*-50%\)/);
  assert.doesNotMatch(controlsRule, /(?:^|\n)\s*(?:background(?:-[\w-]+)?|border(?:-[\w-]+)?|box-shadow)\s*:/i);
  assert.match(styles, /puja-arpan-banner__button\s*\{[^}]*background:\s*transparent/s);
  assert.match(styles, /puja-arpan-banner__button\s*\{[^}]*align-items:\s*center/s);
  assert.match(styles, /puja-arpan-banner__button\s*\{[^}]*justify-content:\s*center/s);
  assert.match(styles, /min-height:\s*44px/);
  const bannerSource = readFileSync(`${projectRoot}/src/components/PujaArpanBanner.tsx`, 'utf8');
  assert.match(bannerSource, /onClick=\{\(\) => onSelect\(offering\)\}/);
});

test('Puja/Arpan banner preserves the uploaded image bytes and native aspect ratio', () => {
  const html = renderToStaticMarkup(createElement(PujaArpanBanner, {
    activeOffering: 'Puja',
    onSelect: () => undefined,
  }));
  const record = assetManifest.find(asset => asset.filename === pujaArpanBannerPath);

  assert.ok(record);
  assert.match(html, /alt="User-supplied Puja and Arpan banner artwork with an empty title panel\."/);
  assert.doesNotMatch(html, /puja-arpan-banner-title-panel-theme-overlay|Puja \/ Arpan<\/h1>/);
  assert.match(html, /width="2096" height="1184"/);
  assert.equal(pujaArpanBannerPath, '/visuals/puja-arpan-banner-title-removed-user.jpg');
  assert.deepEqual(
    readFileSync(`${projectRoot}/public/visuals/puja-arpan-banner-user.jpg`),
    readFileSync(uploadedBanner),
    'the original user upload remains unchanged',
  );
  assert.notDeepEqual(
    readFileSync(`${projectRoot}/public${pujaArpanBannerPath}`),
    readFileSync(uploadedBanner),
    'the rendered title-cleaned banner is a distinct derivative',
  );
  assert.deepEqual(record.pixels, { width: 2096, height: 1184 });
  assert.deepEqual(record.permittedPages, ['/puja-seva: top header banner with Puja and Arpan controls in the existing title plaque']);
  assert.match(record.source, /localized pixel-level reconstruction/);
  const styles = readFileSync(`${projectRoot}/src/components/puja-arpan-banner.css`, 'utf8');
  assert.match(styles, /object-fit:\s*contain/);
  assert.match(styles, /max-width:\s*100%/);
});
