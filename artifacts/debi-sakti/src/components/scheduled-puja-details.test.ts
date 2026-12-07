import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  bagalamukhiPujaArtwork,
  scheduledPujaDetails,
  scheduledPujaDetailsPaths,
} from './scheduled-puja-details.ts';
import { assetManifest } from '../asset-provenance.ts';
import { getCountdownUntil } from './das-mahavidya-countdown.ts';

const read = (path: string) => readFileSync(`artifacts/debi-sakti/${path}`, 'utf8');

test('scheduled pre-book pages use the requested dates and lead to their matching booking routes', () => {
  assert.deepEqual(
    Object.fromEntries(Object.entries(scheduledPujaDetails).map(([slug, page]) => [
      slug,
      { pagePath: page.pagePath, bookingPath: page.bookingPath, dateLabel: page.dateLabel },
    ])),
    {
      'vishnu-sahasranam': {
        pagePath: '/puja-seva/vishnu-sahasranam',
        bookingPath: '/puja-seva/vishnu-sahasranam/book',
        dateLabel: '17th January 2027',
      },
      'neel-saraswati': {
        pagePath: '/puja-seva/neel-saraswati',
        bookingPath: '/puja-seva/neel-saraswati/book',
        dateLabel: '16th January 2027',
      },
      bagalamukhi: {
        pagePath: '/puja-seva/bagalamukhi',
        bookingPath: '/puja-seva/bagalamukhi/book',
        dateLabel: '16th January 2027',
      },
    },
  );

  for (const page of Object.values(scheduledPujaDetails)) {
    assert.deepEqual(getCountdownUntil(page.countdownTarget, Date.parse(page.countdownTarget)), {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    });
  }
});

test('Bagalamukhi uses the same full-frame supplied artwork on both journey pages', () => {
  const artwork = scheduledPujaDetails.bagalamukhi.artwork;
  const detailsPage = read('src/components/ScheduledPujaDetailsPage.tsx');
  const artworkStyles = read('src/components/das-mahavidya-puja-details.css');
  const bookingPages = read('src/components/ScheduledPujaBookingPages.tsx');

  assert.equal(artwork.src, '/visuals/maa-bagalamukhi-puja-hero-user.png');
  assert.equal(artwork.src, bagalamukhiPujaArtwork.src);
  assert.equal(artwork.width, 1920);
  assert.equal(artwork.height, 1200);
  assert.equal(artwork.cropPosition, null);
  assert.match(detailsPage, /className="das-mahavidya-detail__designs"/);
  assert.doesNotMatch(detailsPage, /controls-below/);
  assert.doesNotMatch(artworkStyles, /controls-below/);
  assert.match(artworkStyles, /\.das-mahavidya-detail__design-action\s*\{[^}]*position:\s*absolute/s);
  assert.match(artworkStyles, /\.das-mahavidya-detail__design-action--back\s*\{[^}]*left:\s*12px/s);
  assert.match(artworkStyles, /\.das-mahavidya-detail__design-action--share\s*\{[^}]*right:\s*12px/s);
  assert.match(bookingPages, /deitySlug === 'bagalamukhi'\s*\?\s*bagalamukhiPujaArtwork/);
});

test('Vishnu booking hero reuses the information-page artwork in a scoped 8:5 top-cropped frame', () => {
  const artwork = scheduledPujaDetails['vishnu-sahasranam'].artwork;
  const bookingPages = read('src/components/ScheduledPujaBookingPages.tsx');
  const bookingComponent = read('src/components/DeityPujaBookingPage.tsx');
  const bookingStyles = read('src/components/deity-puja-booking-page.css');
  const provenance = assetManifest.find(asset => asset.filename === artwork.src);

  assert.equal(artwork.src, '/visuals/puja-shri-narayan-sahasranam-abhishek-yagya-user.jpg');
  assert.equal(artwork.width, 960);
  assert.equal(artwork.height, 1200);
  assert.equal(artwork.cropPosition, 'center top');
  assert.deepEqual(provenance?.pixels, { width: 960, height: 1200 });
  assert.ok(provenance?.permittedPages.includes(
    '/puja-seva/vishnu-sahasranam/book: top hero artwork, shown in an 8:5 frame with the same top-aligned crop',
  ));
  assert.match(
    bookingPages,
    /deitySlug === 'vishnu-sahasranam'\s*\?\s*scheduledPujaContent\['vishnu-sahasranam'\]\.artwork/,
  );
  assert.match(bookingComponent, /deitySlug === 'vishnu-sahasranam' \? ' tara-service-hero__image--vishnu-sahasranam'/);
  assert.match(bookingComponent, /deitySlug !== 'vishnu-sahasranam' && \(\s*<figcaption/);
  assert.match(
    bookingStyles,
    /\.deity-booking-page--tile-style \.tara-service-hero__image--vishnu-sahasranam\{[^}]*aspect-ratio:8\/5[^}]*overflow:hidden/s,
  );
  assert.match(
    bookingStyles,
    /\.deity-booking-page--tile-style \.tara-service-hero__image--vishnu-sahasranam img\{[^}]*object-fit:cover;object-position:center top/s,
  );
});

test('Puja promotion cards lead to the new information pages and preserve the booking routes', () => {
  const promotions = read('src/components/PujaPromotionTiles.tsx');
  const app = read('src/App.tsx');
  const bookingRoutes = read('src/components/ScheduledPujaBookingPages.tsx');

  assert.match(promotions, /detailPath: scheduledPujaDetailsPaths\['vishnu-sahasranam'\]/);
  assert.match(promotions, /detailPath: scheduledPujaDetailsPaths\['neel-saraswati'\]/);
  assert.match(promotions, /detailPath: scheduledPujaDetailsPaths\.bagalamukhi/);
  for (const [slug, path] of Object.entries(scheduledPujaDetailsPaths)) {
    assert.ok(path.startsWith('/puja-seva/'));
    assert.ok(app.includes(`if(path===scheduledPujaDetailsPaths${slug === 'bagalamukhi' ? '.bagalamukhi' : `['${slug}']`})`));
  }
  assert.match(promotions, /Open Vishnu Sahasranam Puja details/);
  assert.match(promotions, /Open Neel Saraswati Puja details/);
  assert.match(promotions, /Open Maa Bagalamukhi Puja details/);
  assert.match(bookingRoutes, /'\/puja-seva\/vishnu-sahasranam\/book'/);
  assert.match(bookingRoutes, /'\/puja-seva\/neel-saraswati\/book'/);
  assert.match(bookingRoutes, /'\/puja-seva\/bagalamukhi\/book'/);
});

test('the new pages put a blank tile after the date and reuse the remaining Das Mahavidya tiles', () => {
  const page = read('src/components/ScheduledPujaDetailsPage.tsx');
  const shared = read('src/components/PujaSharedInformationTiles.tsx');
  const informationIndex = page.indexOf('<PujaSharedInformationTiles />');
  const bookingIndex = page.indexOf('href={details.bookingPath}');

  assert.match(page, /<strong>Devbhoomi Rishikesh<\/strong>/);
  assert.match(page, /<strong>\{details.dateLabel\}<\/strong>/);
  assert.ok(page.indexOf('data-testid="static-tile-copy"') < page.indexOf('data-testid="blank-reasons-tile"'));
  assert.ok(page.indexOf('data-testid="blank-reasons-tile"') < informationIndex);
  assert.ok(informationIndex < bookingIndex);
  assert.match(shared, /<DasMahavidyaHowItWorksCard \/>/);
  assert.match(shared, /data-testid="bottom-expandable-content"/);
  assert.match(shared, /<DasMahavidyaFaq \/>/);
  assert.match(page, /PujaCountdownTimer/);
  assert.doesNotMatch(page, /Selective date in the month of Agrahayan/);
});
