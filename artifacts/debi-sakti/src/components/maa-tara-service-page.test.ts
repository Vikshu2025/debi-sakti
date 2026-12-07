import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { MaaTaraServicePage, maaTaraServicePath } from './MaaTaraServicePage';
import { PromotionSlot } from './PromotionSlot';
import { PromotionDetailsPage, SecondPromotionDetailsPage, kaliPujaPromotionPath, secondPromotionPath } from './PromotionDetailsPage';
import { assetManifest } from '../asset-provenance';
import { serviceCatalog } from '../service-catalog';
import { MahavidyaPage } from '../phase-one/MahavidyaPage';
import { taraKnowYourDeityPath } from '../phase-one/mahavidya-content';

const render = () => renderToStaticMarkup(
  createElement(Router, { ssrPath: maaTaraServicePath }, createElement(MaaTaraServicePage)),
);

test('Maa Tara booking page uses the shared four-deity booking flow and its approved profile image', () => {
  const html = render();
  const image = assetManifest.find(asset => asset.filename === '/visuals/maa-tara-devotional-user.jpg');
  assert.ok(image);
  assert.match(html, /data-testid="deity-booking-page-tara"/);
  assert.match(html, /<h1 id="deity-booking-tara-title">Book Your Puja<\/h1>/);
  assert.ok(html.includes(`href="${taraKnowYourDeityPath}"`));
  assert.match(html, /class="tara-service-hero__image"/);
  assert.ok(html.includes(`src="${image.filename}"`));
  assert.ok(html.includes(`alt="${image.alt}"`));
  assert.match(html, /<figcaption>Maa Tara<\/figcaption>/);
  assert.ok(html.includes(`width="${image.pixels.width}" height="${image.pixels.height}"`));
  assert.match(image.permittedPages.join(' '), /\/puja-seva\/tara/);
  assert.match(html, /Select Puja Date/);
  assert.match(html, /Single/);
  assert.match(html, /Delivery to You|Delivered to you/);
  assert.doesNotMatch(html, /class="promotion-strip"/);
  assert.doesNotMatch(html, />Advertisement<\/span>|>Sponsored<\/span>/);
  const pageStyles = readFileSync('artifacts/debi-sakti/src/components/maa-tara-service-page.css', 'utf8');
  assert.match(pageStyles, /\.tara-service-hero__image\.tara-profile-image img,\.tara-service-hero__image\.bhavatarini-service-profile-image img\{width:auto;height:auto;max-width:min\(100%,300px\);max-height:min\(440px,52vh\);object-fit:contain\}/);
  assert.match(pageStyles, /@media\(max-width:700px\)\{\.tara-service-hero__image\.tara-profile-image img\{max-height:min\(340px,48vh\)\}\.tara-service-hero__image\.bhavatarini-service-profile-image img\{max-height:min\(440px,52vh\)\}\}/);
});

test('Maa Tara uses the same selectable packages and server-backed draft flow', () => {
  const html = render();
  assert.match(html, /Couple/);
  assert.match(html, /Family/);
  assert.match(html, /Big Family/);
  assert.match(html, /Sankalp \/ purpose/);
  assert.match(html, /Items Delivery\/ Use Details/);
  assert.doesNotMatch(html, /Options are not configured\.|Choose Arpan · unavailable|Choose Seva · unavailable/);
});

test('the shared booking editor and review are available to guests without an entry sign-in gate', () => {
  const html = render();
  const source = readFileSync('artifacts/debi-sakti/src/components/DeityPujaBookingPage.tsx', 'utf8');
  assert.match(html, /data-testid="deity-booking-page-tara"/);
  assert.doesNotMatch(html, /data-testid="service-account-gate"/);
  assert.match(html, /Review booking details/);
  assert.match(source, /You may browse and review without an account/);
  assert.match(source, /Sign in is required only to save this draft or submit a booking/);
  assert.match(source, /phone-only activation is not supported/i);
});

test('Maa Tara booking page uses the shared journey without a top advertisement strip', () => {
  assert.ok(serviceCatalog.every(item => !('deity' in item && item.deity === 'Maa Tara')));
  assert.match(render(), /data-testid="deity-booking-page-tara"/);
  assert.doesNotMatch(render(), /class="promotion-strip"/);
});

test('empty promotion slot is neutral, and never presented as an advertisement or service choice', () => {
  const html = renderToStaticMarkup(createElement(PromotionSlot));
  assert.match(html, /aria-label="Promotional items"/);
  assert.match(html, /No promotion configured/);
  assert.match(html, /promotion-strip__track/);
  assert.match(html, /role="listitem"/);
  assert.doesNotMatch(html, />Advertisement<\/span>|>Sponsored<\/span>/);
  assert.doesNotMatch(html, /href=|service option|<button/);
});

test('Tara Know Your Deity links to its existing shared Book Your Puja route', () => {
  const bookingPage = renderToStaticMarkup(createElement(
    Router,
    { ssrPath: '/dash-mahavidya/tara' },
    createElement(MahavidyaPage, { path: '/dash-mahavidya/tara' }),
  ));
  assert.match(bookingPage, /data-testid="deity-booking-page-tara"/);
  assert.match(bookingPage, /Book Your Puja/);
  assert.doesNotMatch(bookingPage, /data-tara-section="identity"/);
  assert.doesNotMatch(bookingPage, /class="promotion-strip"/);
  assert.match(bookingPage, /src="\/visuals\/maa-tara-devotional-user\.jpg"/);

  const knowYourDeityPage = renderToStaticMarkup(createElement(
    Router,
    { ssrPath: taraKnowYourDeityPath },
    createElement(MahavidyaPage, { path: taraKnowYourDeityPath }),
  ));
  assert.match(knowYourDeityPage, /data-tara-section="identity"/);
  assert.match(knowYourDeityPage, /<h1 id="tara-opening-title">Maa Tara<\/h1>/);
  assert.match(knowYourDeityPage, /Other Relevant Information/);
  assert.match(
    knowYourDeityPage,
    /href="\/dash-mahavidya\/tara"[^>]*>Book Your Service<\/a>/,
  );
  assert.doesNotMatch(knowYourDeityPage, /href="\/puja-seva">Book Your Service/);
  assert.doesNotMatch(knowYourDeityPage, /tara-service-page/);
});

test('promotion strip supports multiple horizontally arranged, correctly labelled tiles', () => {
  const html = renderToStaticMarkup(createElement(PromotionSlot, {
    promotions: [
      { label: 'Advertisement', title: 'Approved ad one', description: 'Owner-configured item.' },
      { label: 'Sponsored', title: 'Approved ad two', description: 'Another owner-configured item.' },
    ],
  }));
  assert.equal((html.match(/class="promotion-strip__tile"/g) ?? []).length, 2);
  assert.match(html, />Advertisement<\/span>/);
  assert.match(html, />Sponsored<\/span>/);
  assert.match(html, /Approved ad one/);
  assert.match(html, /Approved ad two/);
});

test('user-supplied specimen artwork is clickable without an unverified paid-ad label', () => {
  const html = renderToStaticMarkup(createElement(
    Router,
    { ssrPath: '/dash-mahavidya/tara' },
    createElement(PromotionSlot, {
      promotions: [{
        title: 'View details for the user-supplied promotional artwork',
        description: '',
        href: kaliPujaPromotionPath,
        image: {
          src: '/visuals/debi-sakti-kali-puja-mahalakshmi-promo-user.jpg',
          alt: 'User-supplied DEBI SAKTI promotional artwork.',
          width: 1600,
          height: 900,
        },
      }],
    }),
  ));
  assert.match(html, new RegExp(`href="${kaliPujaPromotionPath}"`));
  assert.match(html, /<img[^>]+width="1600"[^>]+height="900"/);
  assert.match(html, /alt="User-supplied DEBI SAKTI promotional artwork\."/);
  assert.doesNotMatch(html, />Advertisement<\/span>|>Sponsored<\/span>/);
});

test('promotion detail destination stays neutral and booking-disabled until configured', () => {
  const html = renderToStaticMarkup(createElement(
    Router,
    { ssrPath: kaliPujaPromotionPath },
    createElement(PromotionDetailsPage),
  ));
  const app = readFileSync('artifacts/debi-sakti/src/App.tsx', 'utf8');
  assert.match(app, new RegExp(`if\\(path===kaliPujaPromotionPath\\) return <PromotionDetailsPage\\/>`));
  assert.match(app, new RegExp(`kaliPujaPromotionPath,secondPromotionPath,'/events'`));
  assert.match(html, /Promotion details/);
  assert.match(html, /Details not yet configured/);
  assert.match(html, /not a verified or approved Maa Tara service/);
  assert.match(html, /No associated service details, dates, prices, availability, or booking are configured/);
  assert.match(html, new RegExp(`src="${assetManifest.find(asset => asset.filename.includes('kali-puja-mahalakshmi-promo-user'))!.filename}"`));
  assert.match(html, /Photographer|creator and broader publication rights unknown\/pending/);
  assert.match(html, /<button[^>]*disabled="">Booking unavailable<\/button>/);
  assert.match(html, /Return to Maa Tara Page A/);
  assert.doesNotMatch(html, /Know Your Deity|\/dash-mahavidya\/tara\/know-your-deity/);
});

test('second promotion has a separate neutral destination and booking remains disabled', () => {
  const html = renderToStaticMarkup(createElement(
    Router,
    { ssrPath: secondPromotionPath },
    createElement(SecondPromotionDetailsPage),
  ));
  const app = readFileSync('artifacts/debi-sakti/src/App.tsx', 'utf8');
  assert.match(app, new RegExp(`if\\(path===secondPromotionPath\\) return <SecondPromotionDetailsPage\\/>`));
  assert.match(html, /Details not yet configured/);
  assert.match(html, /separate promotion specimen in the Maa Tara Page A strip/);
  assert.match(html, /<h1>Maa Bagalamukhi promotion<\/h1>/);
  assert.match(html, /does not confirm an approved or active service/);
  assert.match(html, /No associated service details, dates, prices, availability, or booking are configured/);
  assert.match(html, /src="\/visuals\/debi-sakti-promo-specimen-2-user\.jpg"/);
  assert.match(html, /<button[^>]*disabled="">Booking unavailable<\/button>/);
  assert.match(html, /Return to Maa Tara Page A/);
  assert.doesNotMatch(html, /Advertisement|Sponsored|Know Your Deity/);
});

test('promotion strip is the first page element, horizontally scrollable, and 13% of viewport height', () => {
  const html = render();
  const styles = readFileSync('artifacts/debi-sakti/src/components/promotion-slot.css', 'utf8');
  assert.ok(html.indexOf('promotion-strip') < html.indexOf('tara-service-hero'));
  assert.match(styles, /height:13vh;height:13dvh/);
  assert.match(styles, /overflow-x:auto/);
  assert.match(styles, /scroll-snap-type:x mandatory/);
  assert.doesNotMatch(styles, /promotion-strip\{[^}]*min-height:\s*[1-9]/);
});
