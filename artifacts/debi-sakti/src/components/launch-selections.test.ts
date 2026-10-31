import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { readFileSync } from 'node:fs';
import { deviTiles } from '../data';
import { launchSelectionRoutes, moreDeityItems } from '../launch-menu';
import { DeitySelectionPage, MoreDeitiesPage } from './LaunchSelections';

const render = (path: string, page: React.ReactNode) =>
  renderToStaticMarkup(createElement(Router, { ssrPath: path }, page));

test('Deity launch selection reuses existing deity tile records and destinations', () => {
  const html = render('/deity-selection', createElement(DeitySelectionPage));
  assert.equal((html.match(/class="card launch-selection__card"/g) ?? []).length, deviTiles.length);
  for (const deity of deviTiles) {
    assert.ok(html.includes(`href="${deity.href}"`), `missing existing destination for ${deity.name}`);
    assert.ok(html.includes(`<h2>${deity.name}</h2>`), `missing existing deity record ${deity.name}`);
  }
  assert.deepEqual(launchSelectionRoutes, ['/deity-selection', '/more']);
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
});
