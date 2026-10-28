import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { AcharyaSpecialisationChoices, PhaseOnePage, phaseOnePaths } from './PhaseOnePage';
import { acharyaListingPaths, acharyaSpecialisations, acharyaSpecialisationPath, activeAcharyaSpecialisations, debtas, meta, peethaCategories, temples } from './content';
import { approvedAcharyaRecords, navItems, entities, phaseOneDirectory, searchIndex, getApprovedAcharyasForSpecialisation } from '../data';
import type { AcharyaProviderRecord } from '../data';
import { ServicePreview } from '../components/ServicePreview';
import { LivePreview } from '../components/LivePreview';
import { FestivalCalendar } from '../components/FestivalCalendar';
import { kaliPujaEvent } from '../event-calendar';

const renderPage = (path: string) => renderToStaticMarkup(
  createElement(Router, { ssrPath: path }, createElement(PhaseOnePage, { path })),
);
const plain = (html: string) => html.replaceAll('&#x27;', "'").replaceAll('&amp;', '&');

test('all Phase One routes render content and have a title and description', () => {
  assert.equal(new Set(phaseOnePaths).size, phaseOnePaths.length);
  for (const path of phaseOnePaths) {
    const html = renderPage(path);
    assert.match(html, /<h1>/, path);
    assert.ok(meta[path]?.title && meta[path]?.desc, `Missing metadata: ${path}`);
    assert.ok(html.length > 500, path);
  }
});

test('Kriya & Acharya shows only its five approved specialisations on canonical and legacy routes', () => {
  assert.equal(phaseOneDirectory.length, 5);
  for (const section of phaseOneDirectory) {
    assert.ok(phaseOnePaths.includes(section.href));
    assert.ok(navItems.some(([, href]) => href === section.href));
  }
  assert.ok(navItems.some(([label, href]) => label === 'Kriya & Acharya' && href === '/practice-practitioner'));
  assert.ok(!navItems.some(([label]) => label === 'Practice & Practitioner'));
  const canonical = plain(renderPage('/practice-practitioner'));
  const legacyAlias = plain(renderPage('/practitioners'));
  assert.equal(canonical, legacyAlias);
  assert.match(canonical, /<h1>Kriya & Acharya<\/h1>/);
  assert.equal((canonical.match(/data-testid="acharya-specialisation"/g) ?? []).length, 1);
  assert.equal((canonical.match(/data-testid="acharya-specialisation-link"/g) ?? []).length, 4);
  assert.equal(meta['/practice-practitioner'].title, 'Kriya & Acharya — DEBI SAKTI');
  for (const legacyLabel of ['Pujari', 'Pandit', 'Sebayat', 'Panda', 'Practitioners', 'Yoga Guru', 'Tantrik', 'Astrologer']) {
    assert.ok(!canonical.includes(legacyLabel), `Retired label still appears: ${legacyLabel}`);
  }
  assert.deepEqual(entities.practitioners, []);
  for (const retiredProfile of ['Sample Pujari', 'Sample Sebayet', 'Sample Devi Upasak']) {
    assert.ok(!searchIndex.some(item => item.name === retiredProfile || item.href.includes(retiredProfile.toLowerCase().replaceAll(' ', '-'))));
    assert.ok(!canonical.includes(retiredProfile));
  }
  assert.match(canonical, /Tantra Kriya/);
  assert.match(canonical, /non-consensual/);
});

test('Acharya provides exactly five informational specialisations and keeps Yoga planned', () => {
  const expected = [
    { name: 'Vedacharya', description: 'Specialists in Vedic traditions and practices.' },
    { name: 'Vaishnavacharya', description: 'Specialists in Vaishnava traditions and practices.' },
    { name: 'Tantracharya', description: 'Specialists in Tantra traditions and practices.' },
    { name: 'Jyotishacharya', description: 'Specialists in Jyotish and traditional astrological practices.' },
    { name: 'Yogacharya', description: 'Specialists in Yoga traditions and practices.' },
  ];
  assert.deepEqual(acharyaSpecialisations.map(({ name, description }) => ({ name, description })), expected);
  assert.equal(acharyaSpecialisations.filter(specialisation => specialisation.planned).map(specialisation => specialisation.name).join(','), 'Yogacharya');

  const choicesHtml = plain(renderToStaticMarkup(
    createElement(Router, { ssrPath: '/practice-practitioner' }, createElement(AcharyaSpecialisationChoices)),
  ));
  assert.equal((choicesHtml.match(/data-testid="acharya-specialisation"/g) ?? []).length, 1);
  assert.equal((choicesHtml.match(/data-testid="acharya-specialisation-link"/g) ?? []).length, 4);
  for (const { name, description } of expected) {
    assert.ok(choicesHtml.includes(name));
    assert.ok(choicesHtml.includes(description));
  }
  assert.match(choicesHtml, /Yogacharya is planned for a later stage/);
  assert.match(choicesHtml, /Planned · not live · not bookable/);
  for (const specialisation of activeAcharyaSpecialisations) {
    assert.match(choicesHtml, new RegExp(`href="${acharyaSpecialisationPath(specialisation.name)}"`));
    assert.doesNotMatch(choicesHtml, new RegExp(`View approved ${specialisation.name} Acharyas`));
  }
  assert.doesNotMatch(choicesHtml, /href="[^"]*yogacharya/);
  assert.doesNotMatch(choicesHtml, /REQUEST|SCHEDULE|Sample profile/);
});

test('specialisation listings show only matching registered and approved records', () => {
  assert.deepEqual(approvedAcharyaRecords, []);
  for (const specialisation of activeAcharyaSpecialisations) {
    const path = acharyaSpecialisationPath(specialisation.name);
    assert.ok(acharyaListingPaths.includes(path));
    assert.ok(phaseOnePaths.includes(path));
    assert.ok(meta[path]);
    const html = plain(renderPage(path));
    assert.match(html, new RegExp(`<h1>${specialisation.name}</h1>`));
    assert.doesNotMatch(html, new RegExp(`${specialisation.name} Acharyas`));
    assert.match(html, /No verified Acharyas are currently listed in this category/);
    assert.match(html, /no connected provider registration or verification records/i);
    assert.doesNotMatch(html, /Sample Pujari|Sample Sebayet|Sample Devi Upasak/);
  }

  const record = (
    name: string,
    specialisation: AcharyaProviderRecord['specialisation'],
    registrationStatus: AcharyaProviderRecord['registrationStatus'],
    verificationStatus: AcharyaProviderRecord['verificationStatus'],
  ): AcharyaProviderRecord => ({
    name,
    subtitle: 'test fixture only',
    href: `/practitioners/test-${name.toLowerCase().replaceAll(' ', '-')}`,
    type: 'Kriya & Acharya',
    specialisation,
    registrationStatus,
    verificationStatus,
  });
  const testOnlyRecords = [
    record('TEST registered approved Vedacharya', 'Vedacharya', 'registered', 'approved'),
    record('TEST pending registration', 'Vedacharya', 'pending', 'approved'),
    record('TEST pending verification', 'Vedacharya', 'registered', 'pending'),
    record('TEST different specialization', 'Vaishnavacharya', 'registered', 'approved'),
    record('TEST planned Yogacharya', 'Yogacharya', 'registered', 'approved'),
  ];
  assert.deepEqual(
    getApprovedAcharyasForSpecialisation('Vedacharya', testOnlyRecords).map(item => item.name),
    ['TEST registered approved Vedacharya'],
  );
  assert.deepEqual(getApprovedAcharyasForSpecialisation('Yogacharya', testOnlyRecords), []);
});

test('deities link to correct temples; unselected temples are not invented', () => {
  assert.equal(debtas.length, 5);
  assert.match(renderPage('/pancha-debta/shiva'), /href="\/temples\/tarakeswar"/);
  assert.match(renderPage('/pancha-debta/vishnu'), /href="\/temples\/puri-jagannath"/);
  assert.match(renderPage('/pancha-debta/debi-shakti'), /href="\/debi-peethas"/);
  for (const name of ['ganesha', 'surya']) assert.match(renderPage(`/pancha-debta/${name}`), /Temple to be confirmed/);
});

test('all place pages have reusable fields and named-location maps, without coordinates', () => {
  for (const path of [...temples.map(t => `/temples/${t.slug}`), '/debi-peethas/kamakhya', '/debi-peethas/vimala']) {
    const html = renderPage(path);
    for (const field of ['Location', 'History', 'Significance', 'Gallery', 'Other information', 'Sources']) {
      assert.ok(html.includes(field), `${path}: ${field}`);
    }
    assert.match(html, /google\.com\/maps\/search\/\?api=1/);
    assert.match(html, /google\.com\/maps\/dir\/\?api=1/);
    assert.match(html, /No coordinates/);
    assert.match(html, /verification/);
  }
  assert.match(renderPage('/temples/kalighat-temple'), /Distinct from The Hindu Mission/);
});

test('Peetha counts remain tradition dependent and examples unclassified', () => {
  assert.equal(peethaCategories.length, 3);
  const html = renderPage('/debi-peethas/maha-shakti-peethas');
  assert.match(html, /4 or 18/);
  assert.match(html, /not universal or independently verified here/);
  assert.match(html, /named text, edition, list and regional tradition/);
  assert.match(html, /Classification pending/);
});

test('contributions have no payment form or activated recipient link', () => {
  const html = renderPage('/daan-viksha-sahayata');
  assert.match(html, /XVERSEIX/);
  assert.match(html, /Vikshu Foundation/);
  assert.match(html, /Eligibility has not been confirmed/);
  assert.doesNotMatch(html, /<form|type="number"|href="https?:/);
});

test('symbolic gestures are private previews with name opt-in unchecked', () => {
  const html = plain(renderPage('/debi-peethas/kamakhya'));
  for (const label of ['Pranam', 'Pray', 'Dhup', 'Deep', 'Pushpa']) assert.ok(html.includes(label));
  assert.match(html, /not a physical ritual/);
  assert.match(html, /nothing is posted, saved or sent/);
  assert.doesNotMatch(html, /type="checkbox"[^>]*checked/);
  for (const requirement of ['Authentication', 'Server-side storage', 'Privacy', 'Moderation', 'Rate limits', 'anti-spam']) assert.ok(html.includes(requirement));
});

test('service and live previews cannot submit requests or claim an active stream', () => {
  const service = renderToStaticMarkup(createElement(Router, { ssrPath: '/puja-seva/devi-puja' }, createElement(ServicePreview, { slug: 'devi-puja' })));
  assert.match(service, /disabled/);
  assert.match(service, /Kriya &amp; Acharya · service preview/);
  assert.match(service, /EXPLORE KRIYA &amp; ACHARYA/);
  assert.match(service, /No booking reference, payment or confirmation is generated/);
  assert.doesNotMatch(service, /<form/);
  const live = renderToStaticMarkup(createElement(Router, { ssrPath: `${kaliPujaEvent.href}/live` }, createElement(LivePreview)));
  assert.match(live, /NOT LIVE/);
  assert.doesNotMatch(live, /<form/);
});

test('calendar renders approved date, Panjika context and month navigation', () => {
  const html = renderToStaticMarkup(createElement(Router, { ssrPath: '/events' }, createElement(FestivalCalendar)));
  assert.match(html, /8 November 2026/);
  assert.match(html, /Asia\/Kolkata/);
  assert.match(html, /Panjika source, tradition/);
  assert.match(html, /Previous month/);
  assert.match(html, /Next month/);
  assert.match(html, /November 2026/);
});
