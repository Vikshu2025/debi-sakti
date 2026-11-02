import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import InformationPage from '../InformationPage';
import { checkedExternalUrl } from './CommunityHub';
import { assetManifest } from '../../asset-provenance';

test('Community page opens with the exact supplied banner and retains the prototype notice', () => {
  const html = renderToStaticMarkup(createElement(InformationPage, { path: '/community' }));
  const bannerPosition = html.indexOf('class="community-hub__banner"');
  const contentPosition = html.indexOf('aria-label="Community sections"');
  const asset = assetManifest.find(item => item.filename === '/visuals/community-banner-user.jpg');

  assert.ok(bannerPosition >= 0 && contentPosition > bannerPosition);
  assert.match(html, /id="community-hub-title" class="community-hub__banner-heading">Community<\/h1>/);
  assert.match(html, /src="\/visuals\/community-banner-user\.jpg"/);
  assert.match(html, /alt="User-supplied Community banner artwork\."/);
  assert.match(html, /Interactive prototype/);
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
  assert.match(html, /Changes stay in this browser session and reset on refresh or navigation/);
  assert.match(html, /Illustrative sample/);
  assert.match(html, /Demo moderator tools/);
  assert.match(html, /Not authorized/);
  assert.match(html, /does not connect accounts or verify ownership/);
  assert.match(html, /No private messaging, fundraising, commerce or account integrations/);
  const source = readFileSync('artifacts/debi-sakti/src/components/community-hub/CommunityHub.tsx', 'utf8');
  assert.doesNotMatch(source, /localStorage|fetch\(/);
});

test('community hub exposes the profile, discussion, discovery, and my-communities controls', () => {
  const html = renderToStaticMarkup(createElement(InformationPage, { path: '/community' }));

  for (const label of ['Instagram', 'YouTube', 'Facebook', 'Community feed', 'Discover circles', 'My communities', 'Photo', 'Link', 'Create post', 'Report in demo', 'Block / hide author in demo']) {
    assert.ok(html.includes(label), `missing community control: ${label}`);
  }
  assert.match(html, /aria-label="Add to your post"/);
  assert.match(html, /aria-pressed="true"/);
  const source = readFileSync('artifacts/debi-sakti/src/components/community-hub/CommunityHub.tsx', 'utf8');
  assert.match(source, /onClick=\{\(\) => openDiscussion\(group\)\}>Open sample discussions/);
  assert.match(source, /aria-label="Filter communities by category"/);
});

test('external profile URLs must use HTTPS and match the selected social platform', () => {
  assert.equal(checkedExternalUrl('https://instagram.com/devotee', 'Instagram'), 'https://instagram.com/devotee');
  assert.equal(checkedExternalUrl('https://youtube.com/@devotee', 'YouTube'), 'https://youtube.com/@devotee');
  assert.equal(checkedExternalUrl('http://facebook.com/devotee', 'Facebook'), null);
  assert.equal(checkedExternalUrl('https://instagram.com/devotee', 'Facebook'), null);
  assert.equal(checkedExternalUrl('https://user:pass@facebook.com/devotee', 'Facebook'), null);
});
