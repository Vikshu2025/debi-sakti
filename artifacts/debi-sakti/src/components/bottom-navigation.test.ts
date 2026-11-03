import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import BottomNavigation, { bottomNavigationItems, getBottomNavigationCurrent, isBottomNavigationActive } from './BottomNavigation';
import { resolveInformationalRoute } from '../phase-one/informational-routes';
import { assetManifest } from '../asset-provenance';
import { informationPagePaths } from './InformationPage';
import { launchMenuItems } from '../launch-menu';

const render = (path: string) => renderToStaticMarkup(
  createElement(Router, { ssrPath: path }, createElement(BottomNavigation)),
);

test('exactly five primary links retain the requested order and existing destinations', () => {
  assert.deepEqual(bottomNavigationItems.map(({ label, href }) => [label, href]), [
    ['Deity', '/deity-selection'],
    ['Temple', '/sacred-temples'],
    ['Home', '/preface'],
    ['Puja', '/puja-seva'],
    ['Community', '/community'],
  ]);
   assert.equal(bottomNavigationItems[0].href, launchMenuItems.find(item => item.label === 'Deity')?.href);
  for (const item of bottomNavigationItems) {
    const appSource = readFileSync('artifacts/debi-sakti/src/App.tsx', 'utf8');
    if (item.href !== '/') assert.ok(resolveInformationalRoute(item.href) ||
      appSource.includes(`'${item.href}'`) || informationPagePaths.some(path => path === item.href), item.href);
  }
   const html = render('/');
  assert.equal((html.match(/<a /g) ?? []).length, 5);
  assert.match(html, /<nav[^>]+aria-label="Quick navigation"/);
  assert.equal((html.match(/aria-current="page"/g) ?? []).length, 1);
});

test('Home uses the existing intact master asset and native text supplies its accessible name', () => {
  const html = render('/');
  const home = html.match(/<a[^>]*data-testid="bottom-nav-home"[^>]*>[\s\S]*?<\/a>/)?.[0];
  assert.ok(home);
  assert.match(home, /href="\/preface"/);
  assert.match(home, /src="\/brand\/debi-sakti-approved-master.jpg"/);
  assert.match(home, /alt=""/);
  assert.match(home, />Home<\/span>/);
  assert.equal((html.match(/<img /g) ?? []).length, 1);
  const asset = assetManifest.find(asset => asset.filename === '/brand/debi-sakti-approved-master.jpg');
  assert.equal(asset?.verification, 'owner-approved-identity');
});

test('exact and descendant states are distinct and never mark Home on other routes', () => {
  for (const item of bottomNavigationItems) {
    assert.equal(getBottomNavigationCurrent(item.href, item.href), 'page');
    assert.equal(getBottomNavigationCurrent(`${item.href}?view=all#heading`, item.href), 'page');
    if (item.href !== '/') {
      assert.equal(getBottomNavigationCurrent(`${item.href}/child`, item.href), 'location');
      assert.equal(isBottomNavigationActive(`${item.href}x`, item.href), false);
    }
  }
  for (const path of ['/dash-mahavidya/tara', '/debi-peethas/vimala', '/temples/adyapeath', '/events', '/account', '/admin']) {
    assert.equal(isBottomNavigationActive(path, '/'), false);
  }
  assert.equal(getBottomNavigationCurrent('/', '/preface'), 'page');
  assert.equal(getBottomNavigationCurrent('/preface', '/preface'), 'page');
  assert.equal(getBottomNavigationCurrent('/debi-peethas/', '/debi-peethas'), 'page');
  assert.equal(getBottomNavigationCurrent('/temples/adyapeath', '/sacred-temples'), 'location');
  assert.equal(getBottomNavigationCurrent('/puja-seva/devi-puja', '/puja-seva'), 'location');
  assert.equal(getBottomNavigationCurrent('/dash-mahavidya/tara', '/deity-selection'), 'location');
  assert.equal(getBottomNavigationCurrent('/devis/bhavatarini', '/deity-selection'), 'location');
  assert.equal(getBottomNavigationCurrent('/templesx/adyapeath', '/sacred-temples'), undefined);
});

test('rendered details identify exactly their containing section; unrelated pages do not invent selection', () => {
  for (const [path, id] of [
    ['/dash-mahavidya/tara', 'debis'],
    ['/debi-peethas/vimala', 'temple'],
    ['/temples/adyapeath', 'temple'],
    ['/puja-seva/devi-puja', 'puja'],
  ]) {
    const html = render(path);
    assert.equal((html.match(/aria-current=/g) ?? []).length, 1, path);
    assert.match(html, new RegExp(`aria-current="location"[^>]*data-testid="bottom-nav-${id}"`));
  }
  assert.doesNotMatch(render('/events'), /aria-current=/);
});

test('scoped styling reserves content space, accommodates safe areas and keeps the logo uncropped', () => {
  const css = readFileSync('artifacts/debi-sakti/src/components/bottom-navigation.css', 'utf8');
  assert.match(css, /\.app-shell\s*\{\s*padding-bottom:\s*var\(--bottom-nav-total\)/);
  assert.match(css, /\.app-shell\s*\{[^}]*overflow-wrap:\s*anywhere/);
  assert.match(css, /scroll-padding-bottom/);
  for (const side of ['bottom', 'left', 'right']) assert.ok(css.includes(`safe-area-inset-${side}`));
  assert.match(css, /position:\s*fixed/);
  assert.match(css, /max-width:\s*640px/);
  assert.match(css, /min-height:\s*44px/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /prefers-reduced-motion/);
  const logoStyle = css.match(/\.bottom-nav__logo\s*\{([^}]+)\}/)?.[1] ?? '';
  assert.match(logoStyle, /object-fit:\s*contain/);
  assert.doesNotMatch(logoStyle, /filter:|clip-path:|object-fit:\s*cover|border-radius:/);
});
