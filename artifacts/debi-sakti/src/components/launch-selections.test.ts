import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { readFileSync } from 'node:fs';
import { launchMenuItems, launchSelectionRoutes, moreDeityItems } from '../launch-menu';
import { DeitySelectionPage, MoreDeitiesPage } from './LaunchSelections';
import { assetManifest } from '../asset-provenance';

const render = (path: string, page: React.ReactNode) =>
  renderToStaticMarkup(createElement(Router, { ssrPath: path }, page));

test('Deity launch selection reuses existing deity tile records and destinations', () => {
  const html = render('/deity-selection', createElement(DeitySelectionPage));
  const bannerPosition = html.indexOf('class="deity-selection-banner"');
  const choicesPosition = html.indexOf('class="launch-selection__grid"');
  const moreHtml = render('/more', createElement(MoreDeitiesPage));
  assert.equal((html.match(/class="card launch-selection__card"/g) ?? []).length, 4);
  assert.ok(bannerPosition >= 0 && choicesPosition > bannerPosition);
  assert.match(html, /src="\/visuals\/deity-selection-banner-user\.jpg"/);
  assert.doesNotMatch(moreHtml, /deity-selection-banner/);
  assert.deepEqual(moreDeityItems.map(({ name }) => name), ['Kali', 'Tara', 'Bhavatarini', 'Adya Maa']);
  for (const deity of moreDeityItems.slice(0, 3)) {
    assert.ok(html.includes(`href="${deity.pageA}"`), `missing Page A for ${deity.name}`);
    assert.ok(html.includes(`href="${deity.pageB}"`), `missing Page B for ${deity.name}`);
    assert.ok(html.includes(`<h2>${deity.name}</h2>`), `missing deity choice ${deity.name}`);
  }
  const adya = moreDeityItems[3];
  assert.ok(html.includes(`<h2>${adya.name}</h2>`));
  assert.ok(html.includes(`href="${adya.information}"`));
  assert.ok(html.includes(adya.unavailableNote));
  assert.deepEqual(launchSelectionRoutes, ['/deity-selection', '/more']);
});

test('Deity banner uses the unchanged uploaded image and its original dimensions', () => {
  const html = render('/deity-selection', createElement(DeitySelectionPage));
  const asset = assetManifest.find(item => item.filename === '/visuals/deity-selection-banner-user.jpg');

  assert.ok(asset);
  assert.match(html, /alt="User-supplied Deity banner artwork\."/);
  assert.match(html, /width="2096" height="1184"/);
  assert.deepEqual(
    readFileSync('artifacts/debi-sakti/public/visuals/deity-selection-banner-user.jpg'),
    readFileSync('attached_assets/0_13782_1793635504124.webp'),
  );
  assert.deepEqual(asset.pixels, { width: 2096, height: 1184 });
  assert.deepEqual(asset.permittedPages, ['/deity-selection: top header banner only']);
});

test('More menu preserves the four requested deity order and links to existing Page A/Page B routes', () => {
  const html = render('/more', createElement(MoreDeitiesPage));
  assert.deepEqual(moreDeityItems.map((item) => item.name), ['Kali', 'Tara', 'Bhavatarini', 'Adya Maa']);
  for (const item of moreDeityItems.slice(0, 3)) {
    assert.ok(html.includes(`href="${item.pageA}"`), `missing Page A for ${item.name}`);
    assert.ok(html.includes(`href="${item.pageB}"`), `missing Page B for ${item.name}`);
  }
  const adya = moreDeityItems[3];
  assert.ok(html.includes(`href="${adya.information}"`));
  assert.ok(html.includes(adya.unavailableNote));
  assert.equal((html.match(/<h2>/g) ?? []).length, 4);
  const app = readFileSync('artifacts/debi-sakti/src/App.tsx', 'utf8');
  assert.match(app, /if\(path==='\/deity-selection'\) return <DeitySelectionPage\/>/);
  assert.match(app, /if\(path==='\/more'\) return <MoreDeitiesPage\/>/);
  assert.match(app, /\.\.\.launchSelectionRoutes/);
  const mobileMenu = app.slice(app.indexOf('id="mobile-navigation"'), app.indexOf('</nav>', app.indexOf('id="mobile-navigation"')));
  assert.ok(mobileMenu.includes('launchMenuItems.map'));
  assert.ok(!mobileMenu.includes('navItems.map'));
});

test('the hamburger contains exactly the revised ten items in their approved order', () => {
  assert.deepEqual(launchMenuItems.map(({ label }) => label), [
    'Deity', 'Temple', 'Puja/ Arpan', 'Kriya/ Remedy', 'Sacred Sites',
    'Events', 'Gallery', 'Seva/Dan', 'Community', 'More',
  ]);
  assert.equal(launchMenuItems[9].disabled, true);
  assert.equal(launchMenuItems[9].href, undefined);
  assert.equal(launchMenuItems.find(({ label }) => label === 'Kriya/ Remedy')?.href, '/remedy');
  assert.equal(launchMenuItems.find(({ label }) => label === 'Seva/Dan')?.href, '/seva-dan');
  const app = readFileSync('artifacts/debi-sakti/src/App.tsx', 'utf8');
  const mobileMenu = app.slice(app.indexOf('id="mobile-navigation"'), app.indexOf('</nav>', app.indexOf('id="mobile-navigation"')));
  assert.match(mobileMenu, /=> disabled\s*\?\s*<button/);
  assert.ok(mobileMenu.includes('type="button" disabled aria-disabled="true"'));
  assert.match(app, /if\(path==='\/seva-dan'\) return <SevaDanPage\/>/);
  assert.match(app, /'\/remedy','\/seva-dan'/);
});
