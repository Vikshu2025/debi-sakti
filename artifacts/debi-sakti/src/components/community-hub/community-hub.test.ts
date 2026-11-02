import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import InformationPage from '../InformationPage';
import { checkedExternalUrl } from './CommunityHub';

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
