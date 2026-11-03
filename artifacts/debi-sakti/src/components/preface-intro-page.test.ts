import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import test from 'node:test';
import PrefaceIntroPage, { PREFACE_BANNER_SRC, PREFACE_SUBTITLE } from './PrefaceIntroPage';

test('the new preface renders the supplied banner intact above the exact subtitle without a carousel', () => {
  const html = renderToStaticMarkup(createElement(PrefaceIntroPage));
  const bannerIndex = html.indexOf(`<img src="${PREFACE_BANNER_SRC}"`);
  const subtitleIndex = html.indexOf(PREFACE_SUBTITLE);

  assert.ok(bannerIndex >= 0);
  assert.ok(subtitleIndex > bannerIndex);
  assert.match(html, /width="2096" height="1184"/);
  assert.doesNotMatch(html, /occasion-banner|kolkata-durga|kali-puja-2026/);
  assert.equal(html.includes(PREFACE_SUBTITLE), true);

  const css = readFileSync('artifacts/debi-sakti/src/components/preface-intro-page.css', 'utf8');
  assert.match(css, /width:\s*100%/);
  assert.match(css, /height:\s*auto/);
  assert.match(css, /object-fit:\s*contain/);
  assert.match(css, /safe-area-inset-bottom/);
});

test('the original Home experience remains the initial route and the Preface is opened separately', () => {
  const app = readFileSync('artifacts/debi-sakti/src/App.tsx', 'utf8');
  assert.match(app, /if\(path==='\/'\|\|path==='\/home'\) return <Home\/>;/);
  assert.match(app, /if\(path==='\/preface'\) return <PrefaceIntroPage\/>;/);
  assert.match(app, /function Home\(\) \{\s*return <DevotionalHome language=\{useLanguage\(\)\}\/>;\s*\}/);
  assert.match(app, /'\/preface','\/home'/);
  const navigation = readFileSync('artifacts/debi-sakti/src/components/BottomNavigation.tsx', 'utf8');
  assert.match(navigation, /id: 'home', label: 'Home', href: '\/preface'/);
});
