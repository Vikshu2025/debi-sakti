import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Router } from 'wouter';
import CommunityExperience from './CommunityExperience';
import CommunitySectionNavigation from './CommunitySectionNavigation';
import { checkedExternalUrl, filterCommunityGroups, type CommunityGroup } from './CommunityHub';

function renderCommunity(path = '/community', platformUserId: string | null = null) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return renderToStaticMarkup(createElement(
    Router,
    { ssrPath: path },
    createElement(
      QueryClientProvider,
      { client: queryClient },
      createElement(CommunityExperience, { path, platformUserId }),
    ),
  ));
}

test('Community home is the persistent feed and does not render the old session demo', () => {
  const html = renderToStaticMarkup(createElement(
    Router,
    { ssrPath: '/community' },
    createElement(CommunitySectionNavigation),
  ));
  const experienceSource = readFileSync('artifacts/debi-sakti/src/components/community-hub/CommunityExperience.tsx', 'utf8');
  assert.match(experienceSource, /"\/community": "feed"/);
  assert.match(experienceSource, /<CommunityPersistentFeed signedIn=\{signedIn\} visualOnlyPreview=\{visualOnlyPreview\} \/>/);
  assert.match(html, /aria-label="Satsang sections"/);
  assert.doesNotMatch(html, /community-hub__banner|Some sections remain prototypes|Illustrative sample|Demo moderator tools/);
  assert.doesNotMatch(experienceSource, /Illustrative sample|Demo moderator tools|Open community feed/);
});

test('Satsang uses the Clerk session internally but does not expose provider subjects as public IDs', () => {
  const platformUserId = 'user_shared_platform_test';
  const community = renderCommunity('/community/profile', platformUserId);
  assert.doesNotMatch(community, /user_shared_platform_test/);
  const routeSource = readFileSync('artifacts/debi-sakti/src/components/InformationPage.tsx', 'utf8');
  assert.match(routeSource, /path === '\/community\/profile' return <UnifiedProfilePage \/>/);
  const source = readFileSync('artifacts/debi-sakti/src/components/community-hub/CommunityHub.tsx', 'utf8');
  assert.match(source, /ownerId: sessionUserId/);
  assert.match(source, /userId: sessionUserId/);
  assert.match(source, /requesterId: sessionUserId/);
  assert.match(source, /memberIds: Array\.from\(new Set/);
});

test('legacy session-only Community source is no longer mounted by the public route', () => {
  const html = renderCommunity('/community/social-connect');
  assert.doesNotMatch(html, /Some sections remain prototypes|Illustrative sample|Demo moderator tools/);
  const routeSource = readFileSync('artifacts/debi-sakti/src/components/InformationPage.tsx', 'utf8');
  assert.match(routeSource, /<CommunityExperience[\s\S]*?path=\{path\}[\s\S]*?platformUserId=\{platformUserId\}[\s\S]*?visualOnlyPreview=\{import\.meta\.env\.DEV && path === '\/community'\}/);
  assert.doesNotMatch(routeSource, /import CommunityHub from/);
});

test('Satsang navigation exposes three primary destinations and keeps profile in the global menu', () => {
  const html = renderToStaticMarkup(createElement(
    Router,
    { ssrPath: '/community' },
    createElement(CommunitySectionNavigation),
  ));
  assert.match(html, /aria-label="Satsang sections"/);
  for (const href of ['/community', '/community/discover', '/community/communities']) {
    assert.ok(html.includes(`href="${href}"`), `missing destination ${href}`);
  }
  const profileMenu = readFileSync('artifacts/debi-sakti/src/components/InformationPage.tsx', 'utf8');
  assert.match(profileMenu, /href: '\/profile',\s*label: 'My Profile'/);
  assert.doesNotMatch(profileMenu, /label: 'Satsang Profile'/);
  assert.doesNotMatch(html, /href="\/community\/profile"|>Profile</);
  assert.match(html, />Home</);
  assert.match(html, />Discover</);
  assert.match(html, /Discover/);
  assert.match(html, /Satsangs/);
  assert.doesNotMatch(html, /Social Connect/);
  assert.doesNotMatch(html, /href="\/community\/notifications"/);
  const profileHtml = renderCommunity('/community/profile');
  assert.match(profileHtml, /href="\/community\/social-connect"/);
  assert.match(profileHtml, /Social Connect · preview only, not saved/);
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
