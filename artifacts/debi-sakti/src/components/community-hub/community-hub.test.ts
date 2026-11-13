import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import InformationPage from '../InformationPage';
import { PlatformUserIdContext } from '../clerk-ui-context';
import { checkedExternalUrl, filterCommunityGroups, type CommunityGroup } from './CommunityHub';
import { assetManifest } from '../../asset-provenance';

test('Community hub keeps its supplied banner and clearly separates persistent from prototype areas', () => {
  const html = renderToStaticMarkup(createElement(InformationPage, { path: '/community' }));
  const bannerPosition = html.indexOf('class="community-hub__banner"');
  const navigationPosition = html.indexOf('aria-label="Community sections"');
  const landingPosition = html.indexOf('community-hub__landing');
  const asset = assetManifest.find(item => item.filename === '/visuals/community-banner-user.jpg');

  assert.ok(bannerPosition >= 0 && navigationPosition > bannerPosition && landingPosition > navigationPosition);
  assert.match(html, /id="community-hub-title" class="community-hub__banner-heading">Community<\/h1>/);
  assert.match(html, /src="\/visuals\/community-banner-user\.jpg"/);
  assert.match(html, /src="\/visuals\/community-banner-title-panel-theme-overlay\.webp"/);
  assert.match(html, /alt="User-supplied Community banner artwork\."/);
  assert.match(html, /Some sections remain prototypes/);
  assert.match(html, /approved-community directory, account profile and Community Feed use persistent server records/);
  assert.match(html, /Approved communities/);
  assert.match(html, /Server-backed/);
  assert.match(html, /Find your place to connect/);
  assert.match(html, /Discover Communities/);
  assert.match(html, /My Communities/);
  assert.match(html, /Community Feed/);
  assert.match(html, /My Profile/);
  assert.ok(asset);
  assert.deepEqual(asset.pixels, { width: 2096, height: 1184 });
  assert.deepEqual(
    readFileSync('artifacts/debi-sakti/public/visuals/community-banner-user.jpg'),
    readFileSync('attached_assets/Meta_AI_884787119_1968868017851896_1565435917281395603_n_20261_1793642806690.jpg'),
  );
});

test('Community uses the Clerk session internally but does not expose provider subjects as public IDs', () => {
  const platformUserId = 'user_shared_platform_test';
  const profile = renderToStaticMarkup(createElement(
    Router,
    { ssrPath: '/profile' },
    createElement(
      PlatformUserIdContext.Provider,
      { value: platformUserId },
      createElement(InformationPage, { path: '/profile' }),
    ),
  ));

  assert.doesNotMatch(profile, /user_shared_platform_test/);
  assert.doesNotMatch(profile, /DEBI SAKTI User ID/);
  assert.match(profile, /DEBI SAKTI ID: Not available yet/);
  const routeSource = readFileSync('artifacts/debi-sakti/src/components/InformationPage.tsx', 'utf8');
  assert.match(routeSource, /<CommunityHub key=\{platformUserId \?\? 'guest-preview'\} platformUserId=\{platformUserId\} \/>/);
  const source = readFileSync('artifacts/debi-sakti/src/components/community-hub/CommunityHub.tsx', 'utf8');
  assert.match(source, /ownerId: sessionUserId/);
  assert.match(source, /userId: sessionUserId/);
  assert.match(source, /requesterId: sessionUserId/);
  assert.match(source, /memberIds: Array\.from\(new Set/);
});

test('community hub visibly distinguishes session-only examples from persistent Community features', () => {
  const html = renderToStaticMarkup(createElement(InformationPage, { path: '/community' }));

  assert.match(html, /Some sections remain prototypes/);
  assert.match(html, /Older sample discussions, role previews and local photo demos are session-only/);
  const source = readFileSync('artifacts/debi-sakti/src/components/community-hub/CommunityHub.tsx', 'utf8');
  assert.match(source, /Community created in this browser session only\. It is not shared, published, or backed by an account/);
  assert.match(source, /Your post is visible only in this session\. It has not been uploaded or shared/);
  assert.match(source, /Illustrative sample/);
  assert.match(source, /Demo moderator tools/);
  assert.match(source, /Not authorized/);
  assert.match(source, /plain external links only\. No account connection, contact syncing, messages, or cross-posting/);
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
  assert.match(source, /onClick=\{\(\) => openCommunity\(group\)\}>Open community/);
  assert.match(source, /onClick=\{openSelectedCommunityFeed\}>/);
  assert.match(source, /const returnToHub = \(\) =>/);
  assert.match(source, /onClick=\{returnToHub\}>← Community hub/);
  assert.match(source, /onClick=\{\(\) => setTab\('discover'\)\}/);
  assert.match(source, /onClick=\{\(\) => setTab\('mine'\)\}/);
  assert.match(source, /setTab\('feed'\)/);
  for (const label of ['Instagram', 'YouTube', 'Facebook', 'Telegram', 'WhatsApp', 'Photo', 'Link', 'Create post', 'Report in demo', 'Block / hide author in demo']) {
    assert.ok(source.includes(label), `missing existing community control: ${label}`);
  }
  assert.match(source, /aria-label="Filter communities by category"/);
});

test('community detail, profile, and moderator controls are clearly session-only previews', () => {
  const source = readFileSync('artifacts/debi-sakti/src/components/community-hub/CommunityHub.tsx', 'utf8');
  for (const label of [
    'Community guidelines',
    'Members',
    'Join community',
    'Leave community',
    'Edit description &amp; guidelines',
    'Reported posts',
    'My Community Profile',
    'Display name',
    'Short bio',
    'Choose photo',
    'Optional external links',
    'Roles and approvals are not authenticated or shared',
    'not real access control',
  ]) {
    assert.ok(source.includes(label), `missing Community segment: ${label}`);
  }
  assert.match(source, /const communityMembers: CommunityMemberPreview\[\] = selectedCommunity/);
  assert.match(source, /const communityReports = selectedCommunity/);
  assert.match(source, /role="img" aria-label=\{profilePhoto/);
  assert.doesNotMatch(source, /fetch\(|localStorage/);
});

test('member names in member lists, posts, and comments open a profile preview with return navigation', () => {
  const source = readFileSync('artifacts/debi-sakti/src/components/community-hub/CommunityHub.tsx', 'utf8');
  const styles = readFileSync('artifacts/debi-sakti/src/components/community-hub/community-hub.css', 'utf8');

  assert.match(source, /'member-profile'/);
  assert.match(source, /const openMemberProfile =/);
  assert.match(source, /onClick=\{\(\) => openMemberProfile\(member\)\}/);
  assert.match(source, /memberForName\(post\.author\)/);
  assert.match(source, /memberForName\(comment\.author\)/);
  assert.match(source, /aria-labelledby="community-member-profile-title"/);
  assert.match(source, /Back to previous view/);
  assert.match(source, /Community role/);
  assert.match(source, /Short bio/);
  assert.match(source, /Optional external links/);
  assert.match(source, /No bio was provided for this illustrative sample member/);
  assert.match(source, /No sample posts are available for this member yet/);
  assert.match(styles, /\.community-hub__member-profile-summary \{ grid-template-columns: 1fr;[^}]*\}/);
  assert.match(styles, /\.community-hub__member-link, \.community-hub__profile-link/);
});

test('community discovery searches topics, filters categories, and excludes unlisted groups', () => {
  const groups: CommunityGroup[] = [
    {
      id: 'public-kali', name: 'Kali reflections', category: 'deity', topics: ['Kali', 'Shakti'],
      description: 'Devotional readings', guidelines: ['Be respectful'], followers: 1, followed: false,
      visibility: 'public', joinApproval: 'approval', ownerId: 'owner-a', ownerName: 'Owner A', moderators: [], joinRequests: [],
    },
    {
      id: 'private-tara', name: 'Tara circle', category: 'deity', topics: ['Tara'],
      description: 'A local topic space', guidelines: ['Be respectful'], followers: 1, followed: false,
      visibility: 'unlisted', joinApproval: 'open', ownerId: 'session-user', ownerName: 'Session profile', moderators: [], joinRequests: [],
    },
  ];

  assert.deepEqual(filterCommunityGroups(groups, {
    view: 'discover', category: 'deity', topic: 'Kali', search: 'Shakti', userId: 'visitor',
  }).map(group => group.id), ['public-kali']);
  assert.deepEqual(filterCommunityGroups(groups, {
    view: 'discover', category: 'all', topic: 'all', search: '', userId: 'visitor',
  }).map(group => group.id), ['public-kali']);
  assert.deepEqual(filterCommunityGroups(groups, {
    view: 'mine', category: 'all', topic: 'all', search: '', userId: 'session-user',
  }).map(group => group.id), ['private-tara']);
});

test('community creation and join-approval controls are present and labeled as previews', () => {
  const source = readFileSync('artifacts/debi-sakti/src/components/community-hub/CommunityHub.tsx', 'utf8');
  for (const label of [
    'Create community',
    'Community name',
    'Description',
    'Topics',
    'Community guidelines',
    'Public in discovery',
    'Unlisted from discovery',
    'Join without approval',
    'Request owner/moderator approval',
    'Approve preview',
    'Decline preview',
    'Make moderator',
    'Remove moderator',
    'Only the local preview owner/moderator sees management controls',
  ]) {
    assert.ok(source.includes(label), `missing directory or membership control: ${label}`);
  }
  assert.match(source, /const handleJoinRequest =/);
  assert.match(source, /const setCommunityModerator =/);
  assert.match(source, /const createCommunity =/);
  assert.match(source, /visibility === 'public'/);
});

test('external profile URLs must use HTTPS and match the selected social platform', () => {
  assert.equal(checkedExternalUrl('https://instagram.com/devotee', 'Instagram'), 'https://instagram.com/devotee');
  assert.equal(checkedExternalUrl('https://youtube.com/@devotee', 'YouTube'), 'https://youtube.com/@devotee');
  assert.equal(checkedExternalUrl('https://t.me/debi_sakti', 'Telegram'), 'https://t.me/debi_sakti');
  assert.equal(checkedExternalUrl('https://wa.me/919123456789', 'WhatsApp'), 'https://wa.me/919123456789');
  assert.equal(checkedExternalUrl('https://whatsapp.com/channel/example', 'WhatsApp'), 'https://whatsapp.com/channel/example');
  assert.equal(checkedExternalUrl('http://facebook.com/devotee', 'Facebook'), null);
  assert.equal(checkedExternalUrl('https://instagram.com/devotee', 'Facebook'), null);
  assert.equal(checkedExternalUrl('https://user:pass@facebook.com/devotee', 'Facebook'), null);
  assert.equal(checkedExternalUrl('http://t.me/debi_sakti', 'Telegram'), null);
  assert.equal(checkedExternalUrl('https://t.me.example.org/debi_sakti', 'Telegram'), null);
  assert.equal(checkedExternalUrl('https://t.me', 'Telegram'), null);
  assert.equal(checkedExternalUrl('https://wa.me', 'WhatsApp'), null);
  assert.equal(checkedExternalUrl('https://whatsapp.example.org/channel/example', 'WhatsApp'), null);
});
