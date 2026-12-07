import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { launchMenuItems } from './launch-menu';
import { directory, launchDiscoverDirectory } from './data';

test('initial launch hides only Discover and Participate footer destinations while retaining routes and Temple access', () => {
  const appSource = readFileSync('artifacts/debi-sakti/src/App.tsx', 'utf8');
  const footer = appSource.slice(appSource.indexOf('function Footer()'), appSource.indexOf('function Home()'));
  const hiddenFooterDestinations = [
    '/pancha-debta',
    '/debi-peethas',
    '/sacred-temples',
    '/devis',
    '/gallery',
    '/practice-practitioner',
    '/daan-viksha-sahayata',
    '/puja-seva',
    '/events',
    '/shop',
  ];

  for (const href of hiddenFooterDestinations) {
    assert.doesNotMatch(footer, new RegExp(`href="${href.replaceAll('/', '\\/')}"`), `${href} should not appear in the initial-launch footer`);
  }

  assert.deepEqual(
    launchMenuItems.find(({ label }) => label === 'Temple'),
    { label: 'Temple', href: '/sacred-temples', key: 'temple' },
  );
  assert.ok(directory.some(({ name, href }) => name === 'Pancha Debta' && href === '/pancha-debta'));
  assert.ok(directory.some(({ name, href }) => name === 'Debi Peethas' && href === '/debi-peethas'));
  assert.ok(directory.some(({ name, href }) => name === 'Sacred Temples' && href === '/sacred-temples'));
  const templeRoutes = readFileSync('artifacts/debi-sakti/src/phase-one/PhaseOnePage.tsx', 'utf8');
  assert.match(templeRoutes, /if \(p === '\/sacred-temples'\) return <Temples showBanner \/>/);
});

test('launch Discover hides deferred areas while preserving the shared directory and routes', () => {
  assert.deepEqual(
    launchDiscoverDirectory.map(({ name, href }) => [name, href]),
    [
      ['Kalighat', '/sacred-sites/kalighat'],
      ['Significant Temples', '/significant-temples'],
    ],
  );

  for (const [name, href] of [
    ['Pancha Debta', '/pancha-debta'],
    ['Debi Peethas', '/debi-peethas'],
    ['Sacred Temples', '/sacred-temples'],
    ['Kriya & Acharya', '/practice-practitioner'],
    ['Daan / Viksha / Sahayata', '/daan-viksha-sahayata'],
  ]) {
    assert.ok(directory.some(item => item.name === name && item.href === href), `${name} remains in the shared directory`);
  }
  assert.ok(directory.some(item => item.name === 'Tarakeswar Temple' && item.href === '/temples/tarakeswar'));
  assert.ok(directory.some(item => item.name === 'Stories of Shakti' && item.href === '/gallery'));
  assert.ok(directory.some(item => item.type === 'Service' && item.href === '/puja-seva/devi-puja'));
  assert.ok(directory.some(item => item.name === 'DEBI SAKTI KALI PUJA 2026'));

  const appSource = readFileSync('artifacts/debi-sakti/src/App.tsx', 'utf8');
  const directoryDescriptor = appSource.slice(appSource.indexOf("const descriptors:"), appSource.indexOf('function PageIntro'));
  assert.ok(directoryDescriptor.includes("'/discover':{title:'Discover',intro:'Explore launch destinations and related information.',items:launchDiscoverDirectory}"));
  assert.match(appSource, /'\/discover'/, 'the /discover route remains registered');

  const searchPage = appSource.slice(appSource.indexOf('function SearchPage()'), appSource.indexOf('function GalleryPage()'));
  assert.match(searchPage, /No results yet/);
  assert.doesNotMatch(searchPage, /href="\/discover"/);
});
