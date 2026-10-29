import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { MaaTaraServicePage, maaTaraServicePath } from './MaaTaraServicePage';
import { PromotionSlot } from './PromotionSlot';
import { assetManifest } from '../asset-provenance';
import { serviceCatalog } from '../service-catalog';

const render = () => renderToStaticMarkup(
  createElement(Router, { ssrPath: maaTaraServicePath }, createElement(MaaTaraServicePage)),
);

test('Maa Tara Page A is separate from Page B and uses the approved image with existing caveats', () => {
  const html = render();
  const image = assetManifest.find(asset => asset.filename === '/visuals/maa-tara-devotional-user.webp');
  assert.ok(image);
  assert.match(html, /<h1 id="tara-service-title">Maa Tara<\/h1>/);
  assert.match(html, /Know Your Deity/);
  assert.match(html, /href="\/dash-mahavidya\/tara"/);
  assert.ok(html.includes(`src="${image.filename}"`));
  assert.ok(html.includes(`alt="${image.alt}"`));
  assert.ok(html.includes(image.attribution));
  assert.match(html, /Photographer and broader publication rights remain unknown\/pending/);
  assert.match(image.permittedPages.join(' '), /\/puja-seva\/tara/);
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
  assert.match(html, /aria-label="Advertisement"/);
  assert.match(html, />Advertisement<\/span>/);
  assert.match(html, /No promotion configured/);
  assert.doesNotMatch(html, /href=|service option|<button/);
});
