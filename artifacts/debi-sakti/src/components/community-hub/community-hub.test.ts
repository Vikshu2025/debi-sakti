import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import InformationPage from '../InformationPage';
import { checkedExternalUrl } from './CommunityHub';
import { assetManifest } from '../../asset-provenance';

test('Community hub opens with the exact supplied banner and prototype notice', () => {
  const html = renderToStaticMarkup(createElement(InformationPage, { path: '/community' }));
  const bannerPosition = html.indexOf('class="community-hub__banner"');
  const navigationPosition = html.indexOf('aria-label="Community sections"');
  const landingPosition = html.indexOf('community-hub__landing');
  const asset = assetManifest.find(item => item.filename === '/visuals/community-banner-user.jpg');

  assert.ok(bannerPosition >= 0 && navigationPosition > bannerPosition && landingPosition > navigationPosition);
  assert.match(html, /id="community-hub-title" class="community-hub__banner-heading">Community<\/h1>/);
  assert.match(html, /src="\/visuals\/community-banner-user\.jpg"/);
  assert.match(html, /alt="User-supplied Community banner artwork\."/);
  assert.match(html, /Interactive prototype/);
  assert.match(html, /Find your place to connect/);
  assert.match(html, /Discover Communities/);
  assert.match(html, /My Communities/);
  assert.match(html, /Community Feed/);
  assert.ok(asset);
  assert.deepEqual(asset.pixels, { width: 2096, height: 1184 });
  assert.deepEqual(
    readFileSync('artifacts/debi-sakti/public/visuals/community-banner-user.jpg'),
    readFileSync('attached_assets/Meta_AI_884787119_1968868017851896_1565435917281395603_n_20261_1793642806690.jpg'),
  );
});

test('community hub visibly marks all seeded content and actions as illustrative/session-only', () => {
  const html = renderToStaticMarkup(createElement(InformationPage, { path: '/community' }));

  assert.match(html, /Interactive prototype/);
  const source = readFileSync('artifacts/debi-sakti/src/components/community-hub/CommunityHub.tsx', 'utf8');
  assert.match(source, /Changes stay in this browser session and reset on refresh or navigation/);
  assert.match(source, /Illustrative sample/);
  assert.match(source, /Demo moderator tools/);
  assert.match(source, /Not authorized/);
  assert.match(source, /does not connect accounts or verify ownership/);
  assert.match(source, /No private messaging, fundraising, commerce or account integrations/);
  assert.doesNotMatch(source, /localStorage|fetch\(/);
});

test('community hub has section navigation, community-open, and return-to-hub paths', () => {
  const html = renderToStaticMarkup(createElement(InformationPage, { path: '/community' }));
  assert.match(html, /aria-label="Community sections"/);
  assert.match(html, /Discover Communities/);
  assert.match(html, /My Communities/);
  assert.match(html, /Community Feed/);

  const source = readFileSync('artifacts/debi-sakti/src/components/community-hub/CommunityHub.tsx', 'utf8');
  assert.match(source, /onClick=\{\(\) => openDiscussion\(group\)\}>Open sample discussions/);
  assert.match(source, /const returnToHub = \(\) =>/);
  assert.match(source, /onClick=\{returnToHub\}>← Community hub/);
  assert.match(source, /onClick=\{\(\) => setTab\('discover'\)\}/);
  assert.match(source, /onClick=\{\(\) => setTab\('mine'\)\}/);
  assert.match(source, /setTab\('feed'\)/);
  for (const label of ['Instagram', 'YouTube', 'Facebook', 'Photo', 'Link', 'Create post', 'Report in demo', 'Block / hide author in demo']) {
    assert.ok(source.includes(label), `missing existing community control: ${label}`);
  }
  assert.match(source, /aria-label="Filter communities by category"/);
});

test('external profile URLs must use HTTPS and match the selected social platform', () => {
  assert.equal(checkedExternalUrl('https://instagram.com/devotee', 'Instagram'), 'https://instagram.com/devotee');
  assert.equal(checkedExternalUrl('https://youtube.com/@devotee', 'YouTube'), 'https://youtube.com/@devotee');
  assert.equal(checkedExternalUrl('http://facebook.com/devotee', 'Facebook'), null);
  assert.equal(checkedExternalUrl('https://instagram.com/devotee', 'Facebook'), null);
  assert.equal(checkedExternalUrl('https://user:pass@facebook.com/devotee', 'Facebook'), null);
});
