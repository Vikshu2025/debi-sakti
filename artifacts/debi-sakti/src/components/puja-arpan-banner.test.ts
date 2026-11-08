import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { assetManifest } from '../asset-provenance';
import { PujaArpanBanner, pujaArpanBannerPath } from './PujaArpanBanner';

const projectRoot = 'artifacts/debi-sakti';
const uploadedBanner = 'attached_assets/0_13806_1793677455595.jpg';

test('Puja/Arpan page places the original banner before its choices and only on that destination', () => {
  const appSource = readFileSync(`${projectRoot}/src/App.tsx`, 'utf8');
  const bannerPosition = appSource.indexOf('{isPujaKriya');
  const promotionPosition = appSource.indexOf('className="puja-arpan-page-promotion"', bannerPosition);
  const choicesPosition = appSource.indexOf('aria-label="Puja and Kriya choices"', bannerPosition);
  const pageIntroPosition = appSource.indexOf('<PageIntro title={content.title} intro={content.intro}', bannerPosition);

  assert.ok(bannerPosition >= 0);
  assert.ok(promotionPosition > bannerPosition);
  assert.ok(choicesPosition > promotionPosition);
  assert.ok(pageIntroPosition > bannerPosition);
  assert.match(appSource, /\{isPujaKriya\s*\?\s*<PujaArpanBanner\s*\/>\s*:\s*<PageIntro/);
  assert.match(appSource, /const isPujaKriya=path==='\/puja-seva';/);
  assert.match(appSource, /src=\{PREFACE_BANNER_PROMOTION_IMAGE_SRC\}/);
  assert.match(appSource, /<section className="section" aria-label="Puja and Kriya choices">/);
  const promotion = assetManifest.find(asset => asset.filename === '/visuals/preface-ganga-promotion-user.jpg');
  assert.ok(promotion);
  assert.deepEqual(promotion.pixels, { width: 1280, height: 1600 });
  assert.ok(promotion.permittedPages.includes('/puja-seva: promotional artwork directly below the Puja / Arpan banner'));
  const styles = readFileSync(`${projectRoot}/src/components/puja-arpan-banner.css`, 'utf8');
  assert.match(styles, /\.puja-arpan-page-promotion\s*\{[^}]*width:\s*min\(calc\(100% - 32px\), 432px\)/);
  assert.match(styles, /\.puja-arpan-page-promotion img\s*\{[^}]*aspect-ratio:\s*4 \/ 5;[^}]*object-fit:\s*contain/);
});

test('Puja/Arpan banner preserves the uploaded image bytes and native aspect ratio', () => {
  const html = renderToStaticMarkup(createElement(PujaArpanBanner));
  const record = assetManifest.find(asset => asset.filename === pujaArpanBannerPath);
  const overlay = assetManifest.find(asset => asset.filename === '/visuals/puja-arpan-banner-title-panel-theme-overlay.webp');

  assert.ok(record);
  assert.ok(overlay);
  assert.match(html, /alt="User-supplied Puja \/ Arpan banner artwork\."/);
  assert.match(html, /src="\/visuals\/puja-arpan-banner-title-panel-theme-overlay\.webp" alt="" aria-hidden="true"/);
  assert.match(html, /width="2096" height="1184"/);
  assert.deepEqual(
    readFileSync(`${projectRoot}/public${pujaArpanBannerPath}`),
    readFileSync(uploadedBanner),
  );
  assert.deepEqual(record.pixels, { width: 2096, height: 1184 });
  assert.deepEqual(record.permittedPages, ['/puja-seva: top header banner only']);
  assert.deepEqual(overlay.pixels, record.pixels);
  assert.deepEqual(overlay.permittedPages, ['/puja-seva: title-panel color overlay only']);
  const styles = readFileSync(`${projectRoot}/src/components/puja-arpan-banner.css`, 'utf8');
  assert.match(styles, /object-fit:\s*contain/);
  assert.match(styles, /max-width:\s*100%/);
});
