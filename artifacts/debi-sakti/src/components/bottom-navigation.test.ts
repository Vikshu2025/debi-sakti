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
    ['Satsang', '/community'],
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

test('navigation stays fixed above safe areas and reserves content space without changing the logo', () => {
  const css = readFileSync('artifacts/debi-sakti/src/components/bottom-navigation.css', 'utf8');
  assert.match(css, /\.app-shell\s*\{\s*padding-bottom:\s*var\(--bottom-nav-total\)/);
  assert.match(css, /\.app-shell\s*\{[^}]*overflow-wrap:\s*anywhere/);
  assert.match(css, /scroll-padding-bottom/);
  for (const side of ['bottom', 'left', 'right']) assert.ok(css.includes(`safe-area-inset-${side}`));
  assert.match(css, /\.bottom-nav\s*\{[^}]*position:\s*fixed/);
  assert.match(css, /\.bottom-nav\s*\{[^}]*inset:\s*auto 0 0/);
  assert.doesNotMatch(css, /\.app-shell--dashboard\s*>\s*\.bottom-nav\s*\{\s*display:\s*none/);
  assert.match(css, /max-width:\s*640px/);
  assert.match(css, /min-height:\s*44px/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /prefers-reduced-motion/);
  const logoStyle = css.match(/\.bottom-nav__logo\s*\{([^}]+)\}/)?.[1] ?? '';
  assert.match(logoStyle, /object-fit:\s*contain/);
  assert.doesNotMatch(logoStyle, /filter:|clip-path:|object-fit:\s*cover|border-radius:/);
  const app = readFileSync('artifacts/debi-sakti/src/App.tsx', 'utf8');
  assert.ok(app.indexOf('<BottomNavigation') < app.indexOf('<GlobalFooter'));
});

test('compact non-landing top panel contains the monogram, AI Sevak where allowed, Profile menu, and hamburger', () => {
  const app = readFileSync('artifacts/debi-sakti/src/App.tsx', 'utf8');
  const headerCss = readFileSync('artifacts/debi-sakti/src/index.css', 'utf8');
  const bottomCss = readFileSync('artifacts/debi-sakti/src/components/bottom-navigation.css', 'utf8');

  assert.match(app, /isLandingPage\s*=\s*currentPath\s*===\s*'\/'\s*\|\|\s*currentPath\s*===\s*'\/home'/);
  assert.match(app, /className=\{`app-shell\$\{isLandingPage\s*\?\s*''\s*:\s*' app-shell--compact'\}\$\{isCommunityPage\s*\?\s*' app-shell--community'\s*:\s*''\}\$\{isDashboardPage\s*\?\s*' app-shell--dashboard'\s*:\s*''\}\$\{hasSatsangHeader\s*\?\s*' app-shell--satsang-header'\s*:\s*''\}`\}/);
  assert.match(app, /<div className="nav-rail">[\s\S]*<nav className="navlinks"[\s\S]*<div className="nav-actions">[\s\S]*<nav className="identity-controls"/);
  assert.match(app, /data-testid="link-home-logo"[\s\S]*?<nav className="identity-controls"[\s\S]*?!isLandingPage && !isCommunityPage && !isDashboardPage && <Link className="nav-ai-sevak" href="\/ai-sevak"[\s\S]*?<ProfileControl[\s\S]*?data-testid="button-mobile-menu"/);
  assert.doesNotMatch(app, /mobile-nav__supplemental|supplementalMenuItems/);
  assert.match(app, /!isLandingPage && !isCommunityPage && \([\s\S]*data-testid="supplemental-link-ai-sevak"/);
  assert.match(headerCss, /\.app-shell--compact \.header\s*\{[^}]*position:\s*fixed/);
  assert.match(headerCss, /\.app-shell--compact \.navlinks,[\s\S]*?\.app-shell--compact \.nav-actions\s*\{[^}]*display:\s*none!important/);
  assert.match(headerCss, /\.app-shell--compact \.nav-rail\s*\{[^}]*justify-content:flex-end/);
  assert.match(headerCss, /\.app-shell--compact \.header \.navrow \.brand-img\s*\{[^}]*width:40px;[^}]*height:28px/);
  assert.match(headerCss, /\.app-shell--compact \.profile-control\s*\{[^}]*min-height:44px/);
  assert.match(headerCss, /\.app-shell--compact \.mobile-toggle\s*\{[^}]*display:grid/);
  assert.match(headerCss, /\.app-shell--compact \.mobile-nav\s*\{[^}]*display:grid/);
  assert.match(headerCss, /\.app-shell--compact \.header \.navrow \.brand-img\s*\{[^}]*object-fit:\s*cover[^}]*object-position:\s*center top/);
  assert.match(bottomCss, /\.app-shell--compact \.bottom-nav__link\s*\{[^}]*min-height:\s*44px/);
  assert.match(bottomCss, /\.app-shell--compact \.bottom-nav__logo\s*\{[^}]*object-fit:\s*cover[^}]*object-position:\s*center top/);
  assert.match(headerCss, /html:has\(\.app-shell--compact\)\s*\{[^}]*--bottom-nav-bar-h:\s*3\.25rem/);
});
