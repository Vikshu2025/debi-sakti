import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calendarCells, daysUntilEvent, kaliPujaEvent, kolkataDate } from './event-calendar.ts';
import { directory, galleryItems, searchIndex } from './data.ts';

test('approved event facts are exact and include no invented start time', () => {
  assert.equal(kaliPujaEvent.date, '2026-11-08');
  assert.equal(kaliPujaEvent.title, 'DEBI SAKTI KALI PUJA 2026');
  assert.equal(kaliPujaEvent.subtitle, 'A Living Kali Puja Experience from Kalighat, Kolkata');
  assert.equal(kaliPujaEvent.supportLine, 'Connecting Devotees Across the World');
  assert.match(kaliPujaEvent.venue, /The Hindu Mission, 32B Harish Chatterjee Street/);
  assert.match(kaliPujaEvent.venue, /adjacent to Kalighat Temple/);
  assert.match(kaliPujaEvent.panjika, /awaiting editorial verification/);
});

test('countdown uses Kolkata calendar day and handles upcoming, today and past', () => {
  assert.equal(daysUntilEvent(new Date('2026-10-20T10:00:00Z')), 19);
  assert.equal(kolkataDate(new Date('2026-11-07T18:29:59Z')), '2026-11-07');
  assert.equal(daysUntilEvent(new Date('2026-11-07T18:29:59Z')), 1);
  assert.equal(kolkataDate(new Date('2026-11-07T18:30:00Z')), '2026-11-08');
  assert.equal(daysUntilEvent(new Date('2026-11-07T18:30:00Z')), 0);
  assert.equal(daysUntilEvent(new Date('2026-11-08T18:30:00Z')), -1);
});

test('calendar creates complete weeks and handles leap years and year boundaries', () => {
  const november = calendarCells(2026, 10);
  assert.equal(november[0], 1);
  assert.equal(november[7], 8);
  assert.equal(november.filter(day => day !== null).length, 30);
  assert.equal(november.length % 7, 0);
  assert.equal(calendarCells(2028, 1).filter(day => day !== null).length, 29);
  assert.equal(calendarCells(2027, 0).filter(day => day !== null).length, 31);
});

test('past Kali Puja listings and event-page programme/contribution copy are clearly archived', () => {
  const href = '/events/debi-sakti-kali-puja-2026';
  for (const [surface, items] of [
    ['Events', directory],
    ['Gallery', galleryItems],
    ['Search', searchIndex],
  ] as const) {
    const event = items.find(item => item.href === href);
    assert.ok(event, `${surface} retains the event history`);
    assert.match(event.tag ?? '', /Event archive · past event/);
  }

  const appSource = readFileSync('artifacts/debi-sakti/src/App.tsx', 'utf8');
  const eventPage = appSource.slice(appSource.indexOf('function EventPage()'), appSource.indexOf('function LivePage()'));
  assert.match(eventPage, /Event archive · date passed/);
  assert.match(eventPage, /historical\/informational only, not current operational commitments/);
  assert.match(eventPage, /Historical sample schedule · not current/);
  assert.match(eventPage, /Archived contribution information/);
  assert.match(eventPage, /ARCHIVED PUJA VIKSHA EXAMPLES/);
});
