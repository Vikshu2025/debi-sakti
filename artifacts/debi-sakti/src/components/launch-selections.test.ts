import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { readFileSync } from 'node:fs';
import {
  adyaMaaInformationPath,
  adyaMaaServicePath,
  launchMenuItems,
  launchSelectionRoutes,
  legacyAdyaMaaInformationPath,
  legacyAdyaMaaServicePath,
  moreDeityItems,
} from '../launch-menu';
import { DeitySelectionPage, MoreDeitiesPage } from './LaunchSelections';
import { assetManifest } from '../asset-provenance';
import { KaliContent, KaliServicePage } from '../phase-one/KaliPages';
import { TaraContent } from '../phase-one/TaraContent';
import { MaaTaraServicePage } from './MaaTaraServicePage';
import { BhavatariniContent, BhavatariniServicePage } from '../phase-one/BhavatariniPages';
import { AdyaMaaServicePage } from '../phase-one/AdyaMaaServicePage';
import { DeviInformationPage } from '../phase-one/DeviInformationPage';

const render = (path: string, page: React.ReactNode) =>
  renderToStaticMarkup(createElement(Router, { ssrPath: path }, page));

test('Deity launch selection reuses existing deity tile records and destinations', () => {
  const html = render('/deity-selection', createElement(DeitySelectionPage));
  const bannerPosition = html.indexOf('class="deity-selection-banner"');
  const choicesPosition = html.indexOf('class="launch-selection__grid launch-selection__grid--deity"');
  const moreHtml = render('/more', createElement(MoreDeitiesPage));
  assert.equal((html.match(/class="card launch-selection__card launch-selection__card--deity"/g) ?? []).length, 4);
  assert.ok(bannerPosition >= 0 && choicesPosition > bannerPosition);
  assert.match(html, /src="\/visuals\/deity-selection-banner-user\.jpg"/);
  assert.match(html, /src="\/visuals\/deity-selection-banner-title-panel-theme-overlay\.webp"/);
  assert.doesNotMatch(moreHtml, /deity-selection-banner/);
  assert.deepEqual(moreDeityItems.map(({ name }) => name), ['Kali', 'Tara', 'Bhavatarini', 'Adya Maa']);
  assert.deepEqual(moreDeityItems.map(({ slug }) => slug), ['kali', 'tara', 'bhavatarini', 'adya']);
  for (const deity of moreDeityItems.slice(0, 3)) {
    assert.ok(html.includes(`href="${deity.pageA}"`), `missing Page A for ${deity.name}`);
    assert.ok(html.includes(`href="${deity.pageB}"`), `missing Page B for ${deity.name}`);
    assert.ok(html.includes(`<h2>${deity.name}</h2>`), `missing deity choice ${deity.name}`);
  }
  const adya = moreDeityItems[3];
  assert.ok(html.includes(`<h2>${adya.name}</h2>`));
  assert.ok(html.includes(`href="${adya.information}"`));
  assert.ok(html.includes(`href="${adyaMaaServicePath}"`));
  assert.match(html, /Book Your Service/);
  assert.match(html, /Know Your Deity/);
  for (const image of [
    '/visuals/kali-profile-user.jpg',
    '/visuals/maa-tara-devotional-user.jpg',
    '/visuals/bhavatarini-profile-user.jpg',
    '/visuals/maa-adya-profile-user.jpg',
  ]) {
    assert.ok(html.includes(`src="${image}"`), `missing existing deity image ${image}`);
  }
  assert.match(html, /src="\/visuals\/maa-adya-profile-user\.jpg" alt="[^"]*" width="1200" height="1600"/);
  assert.deepEqual(launchSelectionRoutes, ['/deity-selection', '/more']);
});

test('Deity choice cards use the existing pale rose brand surface', () => {
  const styles = readFileSync('artifacts/debi-sakti/src/components/launch-selections.css', 'utf8');
  assert.match(styles, /\.card\.launch-selection__card--deity\s*\{[^}]*background:\s*#f4e8ec/i);
});

test('deity Page A and Page B navigation preserves each approved route and action label', () => {
  for (const [path, page] of [
    ['/dash-mahavidya/kali', createElement(KaliServicePage)],
    ['/dash-mahavidya/tara', createElement(MaaTaraServicePage)],
    ['/devis/bhavatarini', createElement(BhavatariniServicePage)],
    [adyaMaaServicePath, createElement(AdyaMaaServicePage)],
  ] as const) {
    const html = render(path, page);
    if (path === '/dash-mahavidya/kali') {
      assert.doesNotMatch(html, /Know Your Deity Kali All Mahavidya/);
    } else {
      assert.match(html, /href="[^"]+"[^>]*>Know Your Deity/);
    }
  }

  for (const [path, page, target] of [
    ['/dash-mahavidya/kali/know-your-deity', createElement(KaliContent), '/dash-mahavidya/kali'],
    ['/dash-mahavidya/tara/know-your-deity', createElement(TaraContent), '/dash-mahavidya/tara'],
    ['/devis/bhavatarini/know-your-deity', createElement(BhavatariniContent), '/devis/bhavatarini'],
  ] as const) {
    const html = render(path, page);
    assert.match(html, new RegExp(`href="${target.replaceAll('/', '\\/')}"[^>]*>Book Your Service`));
  }

  const adyaInformationSource = readFileSync('artifacts/debi-sakti/src/phase-one/DeviInformationPage.tsx', 'utf8');
  assert.match(adyaInformationSource, /href=\{adyaMaaServicePath\}>Book Your Service/);
  const app = readFileSync('artifacts/debi-sakti/src/App.tsx', 'utf8');
  assert.match(app, /if\(path===adyaMaaServicePath\) return <AdyaMaaServicePage\/>/);
});

test('the Maa Adya master image appears on the deity tile and both profile pages', () => {
  const deityTile = render('/deity-selection', createElement(DeitySelectionPage));
  assert.match(deityTile, /src="\/visuals\/maa-adya-profile-user\.jpg" alt="[^"]*" width="1200" height="1600"/);

  const adyaPage = render(adyaMaaServicePath, createElement(AdyaMaaServicePage));
  assert.match(adyaPage, /src="\/visuals\/maa-adya-profile-user\.jpg"/);
  assert.match(adyaPage, /width="1200" height="1600"/);
  assert.match(adyaPage, /<figcaption>Maa Adya<\/figcaption>/);

  const adyaInformation = render(adyaMaaInformationPath, createElement(DeviInformationPage, { path: adyaMaaInformationPath }));
  assert.match(adyaInformation, /src="\/visuals\/maa-adya-profile-user\.jpg"/);
  assert.match(adyaInformation, /width="1200" height="1600"/);
  assert.match(adyaInformation, /<figcaption>Maa Adya<\/figcaption>/);
  assert.match(adyaInformation, /Book Your Service/);
  assert.equal(adyaMaaInformationPath, '/devis/adya');
  assert.equal(adyaMaaServicePath, '/devis/adya/service');
  const app = readFileSync('artifacts/debi-sakti/src/App.tsx', 'utf8');
  assert.match(app, /if \(path === legacyAdyaMaaServicePath\)/);
  assert.match(app, /<Redirect to=\{`\$\{adyaMaaServicePath\}\$\{window\.location\.search\}`\} \/>/);
  assert.match(app, /if \(path === legacyAdyaMaaInformationPath\)/);
  assert.ok(app.includes('legacyAdyaMaaServicePath'));
  assert.ok(app.includes('legacyAdyaMaaInformationPath'));
  assert.equal(legacyAdyaMaaServicePath, '/devis/adya-maa/service');
  assert.equal(legacyAdyaMaaInformationPath, '/devis/adya-maa');
  assert.match(
    readFileSync('artifacts/debi-sakti/src/phase-one/AdyaMaaServicePage.tsx', 'utf8'),
    /deitySlug="adya"/,
  );

  const otherPageImages = [
    [createElement(KaliServicePage), '/visuals/kali-profile-user.jpg'],
    [createElement(MaaTaraServicePage), '/visuals/maa-tara-devotional-user.jpg'],
    [createElement(BhavatariniServicePage), '/visuals/bhavatarini-profile-user.jpg'],
  ] as const;
  for (const [page, expectedImage] of otherPageImages) {
    const html = render('/other-deity-page', page);
    assert.ok(html.includes(`src="${expectedImage}"`), `expected existing image ${expectedImage}`);
    assert.doesNotMatch(html, /maa-adya-profile-user\.jpg/);
  }
});

test('Deity banner uses the unchanged uploaded image and its original dimensions', () => {
  const html = render('/deity-selection', createElement(DeitySelectionPage));
  const asset = assetManifest.find(item => item.filename === '/visuals/deity-selection-banner-user.jpg');
  const overlay = assetManifest.find(item => item.filename === '/visuals/deity-selection-banner-title-panel-theme-overlay.webp');

  assert.ok(asset);
  assert.ok(overlay);
  assert.match(html, /alt="User-supplied Deity banner artwork\."/);
  assert.match(html, /src="\/visuals\/deity-selection-banner-title-panel-theme-overlay\.webp" alt="" aria-hidden="true"/);
  assert.match(html, /width="2096" height="1184"/);
  assert.deepEqual(
    readFileSync('artifacts/debi-sakti/public/visuals/deity-selection-banner-user.jpg'),
    readFileSync('attached_assets/0_13782_1793635504124.webp'),
  );
  assert.deepEqual(asset.pixels, { width: 2096, height: 1184 });
  assert.deepEqual(asset.permittedPages, ['/deity-selection: top header banner only']);
  assert.deepEqual(overlay.pixels, asset.pixels);
  assert.deepEqual(overlay.permittedPages, ['/deity-selection: title-panel color overlay only']);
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
