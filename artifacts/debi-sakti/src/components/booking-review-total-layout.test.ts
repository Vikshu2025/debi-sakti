import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const bookingSource = readFileSync(
  'artifacts/debi-sakti/src/components/DeityPujaBookingPage.tsx',
  'utf8',
);
const bookingStyles = readFileSync(
  'artifacts/debi-sakti/src/components/deity-puja-booking-page.css',
  'utf8',
);

test('Grand Total layout wraps status copy by words and stacks on narrow screens for all five shared booking routes', () => {
  const bookingPages = [
    'artifacts/debi-sakti/src/components/DasMahavidyaBookingPage.tsx',
    'artifacts/debi-sakti/src/components/MaaTaraServicePage.tsx',
    'artifacts/debi-sakti/src/phase-one/BhavatariniPages.tsx',
    'artifacts/debi-sakti/src/phase-one/KaliPages.tsx',
    'artifacts/debi-sakti/src/phase-one/AdyaMaaServicePage.tsx',
  ];

  for (const path of bookingPages) {
    const source = readFileSync(path, 'utf8');
    assert.match(source, /<DeityPujaBookingPage/);
  }

  assert.match(bookingSource, /booking-review__grand-total-label">Grand Total/);
  assert.match(bookingSource, /booking-review__grand-total-value--amount/);
  assert.match(bookingStyles, /\.booking-review__grand-total\{[^}]*width:100%;min-width:0/);
  assert.match(bookingStyles, /\.booking-review__grand-total-label\{[^}]*white-space:nowrap/);
  assert.match(
    bookingStyles,
    /\.booking-review__grand-total-value\{[^}]*min-width:0;max-width:100%[^}]*white-space:normal;overflow-wrap:normal;word-break:normal/,
  );
  assert.match(
    bookingStyles,
    /@media\(max-width:600px\)\{\.booking-review__grand-total\{display:grid;grid-template-columns:minmax\(0,1fr\)/,
  );
});
