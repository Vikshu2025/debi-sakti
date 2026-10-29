import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { MaaTaraServicePage, maaTaraServicePath } from './MaaTaraServicePage';
import { PromotionSlot } from './PromotionSlot';
import { assetManifest } from '../asset-provenance';
import { serviceCatalog } from '../service-catalog';
import { MahavidyaPage } from '../phase-one/MahavidyaPage';
import { taraKnowYourDeityPath } from '../phase-one/mahavidya-content';

const render = () => renderToStaticMarkup(
  createElement(Router, { ssrPath: maaTaraServicePath }, createElement(MaaTaraServicePage)),
);

test('Maa Tara Page A is separate from Page B and uses the approved image with existing caveats', () => {
  const html = render();
  const image = assetManifest.find(asset => asset.filename === '/visuals/maa-tara-devotional-user.webp');
  assert.ok(image);
  assert.match(html, /<h1 id="tara-service-title">Maa Tara<\/h1>/);
  assert.match(html, /Know Your Deity/);
  assert.ok(html.includes(`href="${taraKnowYourDeityPath}"`));
  assert.ok(html.includes(`src="${image.filename}"`));
  assert.ok(html.includes(`alt="${image.alt}"`));
  assert.ok(html.includes(image.attribution));
  assert.match(html, /Photographer and broader publication rights remain unknown\/pending/);
  assert.match(image.permittedPages.join(' '), /\/puja-seva\/tara/);
  assert.ok(html.indexOf('promotion-strip') < html.indexOf('tara-service-hero'));
});

test('unconfigured Maa Tara journey is visibly unavailable and cannot submit a transaction', () => {
  const html = render();
  assert.match(html, /Maa Tara packages are not yet configured/);
  assert.match(html, /Availability not configured/);
  assert.match(html, /Participant limits not configured/);
  assert.match(html, /No approved Maa Tara package is available to select/);
  assert.match(html, /Arpan/);
  assert.match(html, /Seva/);
  assert.match(html, /Bill \/ total/);
  assert.match(html, /Catalogue prices are illustrative\/demo only/);
  assert.match(html, /Secure account flow not configured/);
  assert.match(html, /Terms acceptance/);
  assert.match(html, /Terms acceptance is unavailable until approved service terms are configured/);
  assert.match(html, /Booking &amp; payment · unavailable/);
  assert.match(html, /disabled=""/);
  assert.doesNotMatch(html, /<form|CONFIRM DEMO|DSK-\d|₹/i);
});

test('Maa Tara service page does not misrepresent generic catalogue records as Tara packages', () => {
  assert.ok(serviceCatalog.every(item => !('deity' in item && item.deity === 'Maa Tara')));
  assert.match(render(), /Existing catalogue entries are illustrative and are not identified as Maa Tara services/);
});

test('promotion slot is labelled, empty by default, and never presented as a service choice', () => {
  const html = renderToStaticMarkup(createElement(PromotionSlot));
  assert.match(html, /aria-label="Advertisement and sponsored promotions"/);
  assert.match(html, />Advertisement<\/span>/);
  assert.match(html, /No promotion configured/);
  assert.match(html, /promotion-strip__track/);
  assert.match(html, /role="listitem"/);
  assert.doesNotMatch(html, /href=|service option|<button/);
});

test('primary Dash Mahavidya Tara entry opens Page A; Page B is secondary and unchanged at its new route', () => {
  const primary = renderToStaticMarkup(createElement(
    Router,
    { ssrPath: '/dash-mahavidya/tara' },
    createElement(MahavidyaPage, { path: '/dash-mahavidya/tara' }),
  ));
  assert.match(primary, /data-testid="maa-tara-service-page"/);
  assert.match(primary, /Booking &amp; payment · unavailable/);
  assert.doesNotMatch(primary, /data-tara-section="identity"/);

  const pageB = renderToStaticMarkup(createElement(
    Router,
    { ssrPath: taraKnowYourDeityPath },
    createElement(MahavidyaPage, { path: taraKnowYourDeityPath }),
  ));
  assert.match(pageB, /data-tara-section="identity"/);
  assert.match(pageB, /Deity Identity/);
  assert.match(pageB, /Other Relevant Information/);
  assert.match(pageB, /href="\/puja-seva"/);
  assert.doesNotMatch(pageB, /tara-service-page/);
});

test('promotion strip supports multiple horizontally arranged, correctly labelled tiles', () => {
  const html = renderToStaticMarkup(createElement(PromotionSlot, {
    promotions: [
      { label: 'Advertisement', title: 'Approved ad one', description: 'Owner-configured item.' },
      { label: 'Sponsored', title: 'Approved ad two', description: 'Another owner-configured item.' },
    ],
  }));
  assert.equal((html.match(/class="promotion-strip__tile"/g) ?? []).length, 2);
  assert.match(html, />Advertisement<\/span>/);
  assert.match(html, />Sponsored<\/span>/);
  assert.match(html, /Approved ad one/);
  assert.match(html, /Approved ad two/);
});

test('promotion strip is the first page element, horizontally scrollable, and 13% of viewport height', () => {
  const html = render();
  const styles = readFileSync('artifacts/debi-sakti/src/components/promotion-slot.css', 'utf8');
  assert.ok(html.indexOf('promotion-strip') < html.indexOf('tara-service-hero'));
  assert.match(styles, /height:13vh;height:13dvh/);
  assert.match(styles, /overflow-x:auto/);
  assert.match(styles, /scroll-snap-type:x mandatory/);
  assert.doesNotMatch(styles, /promotion-strip\{[^}]*min-height:\s*[1-9]/);
});
