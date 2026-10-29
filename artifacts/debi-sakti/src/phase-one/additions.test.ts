import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { MahavidyaPage } from './MahavidyaPage';
import { mahavidyas, mahavidyaPaths, mahavidyaMeta, taraKnowYourDeityPath } from './mahavidya-content';
import { PhaseOnePage, phaseOnePaths } from './PhaseOnePage';
import { devis, deviTiles, navItems, directory, searchIndex } from '../data';

const render = (path: string, mahavidya = false) => renderToStaticMarkup(
  createElement(Router, { ssrPath: path }, createElement(mahavidya ? MahavidyaPage : PhaseOnePage, { path })),
);

const approved = [
  ['Kali', 'Time and transformation; she cuts through ego and illusion.'],
  ['Tara', 'Guidance and protection; she offers refuge to the distressed.'],
  ['Tripura Sundari (Shodashi)', 'Supreme beauty and consciousness; she reveals the ultimate truth.'],
  ['Bhuvaneshwari', 'The vast cosmos; she symbolizes boundless space and universal potential.'],
  ['Tripura Bhairavi', 'Fierce purification; she burns impurities and fuels intense sadhana.'],
  ['Chinnamasta', 'Self-sacrifice and awakening; she destroys ignorance and reveals enlightenment.'],
  ['Dhumavati', 'Emptiness and the void; she teaches detachment and transcendence.'],
  ['Bagalamukhi', 'Stillness and control; she silences negativity and neutralizes adversaries.'],
  ['Matangi', 'Expression and wisdom; she governs speech, music, and creative power.'],
  ['Kamala', 'Abundance and grace; she grants both spiritual and material prosperity.'],
];

test('Dash Mahavidya has exactly the supplied ten names and introductions in order', () => {
  assert.deepEqual(mahavidyas.map(m => [m.name, m.description]), approved);
  const html = render('/dash-mahavidya', true);
  assert.equal((html.match(/data-testid="card-mahavidya-/g) || []).length, 10);
  let last = -1;
  for (const m of mahavidyas) {
    const index = html.indexOf(`data-testid="card-mahavidya-${m.slug}"`);
    assert.ok(index > last);
    last = index;
    assert.ok(html.includes(m.description));
    assert.ok(html.includes(`href="/dash-mahavidya/${m.slug}"`));
  }
});

test('all ten detail routes keep their appropriate informational structure without invented content', () => {
  assert.equal(new Set(mahavidyaPaths).size, 12);
  for (const m of mahavidyas) {
    const path = `/dash-mahavidya/${m.slug}`;
    assert.ok(mahavidyaPaths.includes(path) && mahavidyaMeta[path]?.desc);
    const html = render(path, true);
    if (m.slug === 'tara') {
      assert.match(html, /data-testid="maa-tara-service-page"/);
      assert.match(html, /Know Your Deity/);
      assert.ok(html.includes(`href="${taraKnowYourDeityPath}"`));
      assert.doesNotMatch(html, /data-tara-section="identity"/);
      assert.match(html, /src="\/visuals\/maa-tara-devotional-user\.jpg"/);
      assert.match(html, /width="1086" height="1448"/);
      assert.match(html, /photographer and broader publication rights remain unknown\/pending/i);
    } else {
      assert.ok(html.includes(m.description));
      assert.match(html, /href="\/dash-mahavidya"/);
      assert.ok(html.includes(`<h1>${m.name}</h1>`));
      for (const field of ['Associated temples', 'Location', 'History', 'Significance', 'Gallery', 'Other information', 'Sources']) assert.ok(html.includes(field), `${path}: ${field}`);
      assert.match(html, /Content\/source verification pending/);
      assert.doesNotMatch(html, /google\.com\/maps/);
      assert.doesNotMatch(html, /<img/);
    }
    assert.ok(searchIndex.some(item => item.href === path));
  }

  const pageB = render(taraKnowYourDeityPath, true);
  assert.ok(mahavidyaMeta[taraKnowYourDeityPath]?.desc);
  assert.deepEqual(
    [...pageB.matchAll(/data-tara-section="([^"]+)"/g)].map(([, section]) => section),
    ['identity', 'temple-history', 'spiritual-significance', 'gallery', 'location', 'other-information'],
  );
  for (const heading of ['Deity Identity', 'History / Mythology', 'Spiritual Significance', 'Gallery', 'Location and Visitor Information', 'Other Relevant Information']) {
    assert.ok(pageB.includes(heading), `Page B: ${heading}`);
  }
  assert.match(pageB, /google\.com\/maps/);
  assert.match(pageB, /src="\/visuals\/maa-tara-devotional-user\.jpg"/);
});

test('Debis order is exact and main-menu and tile share the canonical Dash Mahavidya route', () => {
  assert.deepEqual(devis, ['Durga', 'Dash Mahavidya', 'Neel Saraswati', 'Adya Maa', 'Annapurna', 'Ganga', 'Lakshmi', 'Saraswati', 'Jagaddhatri', 'Manasha']);
  assert.deepEqual(deviTiles.map(tile => tile.name), devis);
  const tile = deviTiles.find(tile => tile.name === 'Dash Mahavidya')!;
  assert.equal(tile.href, '/dash-mahavidya');
  assert.ok(navItems.some(([name, href]) => name === tile.name && href === tile.href));
  for (const name of ['Durga', 'Annapurna', 'Lakshmi', 'Saraswati', 'Jagaddhatri']) {
    assert.equal(deviTiles.find(item => item.name === name)?.href, directory.find(item => item.name === name)?.href);
  }
  for (const name of ['Kali', 'Tara', 'Chandi', 'Parvati', 'Lalita']) assert.ok(directory.some(item => item.name === name && item.href.startsWith('/devis/')));
});

test('Adyapeath is linked in Sacred Temples with supplied facts and separate institutional identity', () => {
  assert.ok(phaseOnePaths.includes('/temples/adyapeath'));
  assert.match(render('/sacred-temples'), /href="\/temples\/adyapeath"/);
  const html = render('/temples/adyapeath');
  for (const fact of ['Adyapeath', 'Adya Maa', 'a divine form of Maa Kali', 'Dakshineswar, Kolkata, West Bengal', 'not the same institution']) assert.ok(html.includes(fact));
  for (const field of ['History', 'Significance', 'Gallery', 'Other information']) assert.ok(html.includes(field));
  assert.match(html, /maps\/dir\/\?api=1/);
  assert.match(html, /No coordinates/);
  assert.doesNotMatch(html, /<img/);
});

test('Significant Temples follows Sacred Temples and is curated without an invented selection', () => {
  const index = navItems.findIndex(([, href]) => href === '/sacred-temples');
  assert.deepEqual(navItems[index + 1], ['Significant Temples', '/significant-temples']);
  const html = render('/significant-temples');
  assert.match(html, /Content being curated/);
  assert.match(html, /Temple-page structure ready/);
  assert.match(html, /href="\/sacred-temples"/);
  assert.doesNotMatch(html, /href="\/temples\//);
});
