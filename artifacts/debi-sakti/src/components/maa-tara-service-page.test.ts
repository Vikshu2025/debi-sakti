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

test('Maa Tara Page A is separate from Page B and uses the approved image with existing caveats', () => {
  const html = render();
  const image = assetManifest.find(asset => asset.filename === '/visuals/maa-tara-devotional-user.jpg');
  assert.ok(image);
  assert.match(html, /<h1 id="tara-service-title">Maa Tara<\/h1>/);
  assert.match(html, /Know Your Deity/);
  assert.ok(html.includes(`href="${taraKnowYourDeityPath}"`));
  assert.match(html, /class="tara-service-hero__image tara-profile-image"/);
  assert.ok(html.includes(`src="${image.filename}"`));
  assert.ok(html.includes(`alt="${image.alt}"`));
  assert.match(html, /<figcaption>Maa Tara<\/figcaption>/);
  assert.ok(html.includes(`width="${image.pixels.width}" height="${image.pixels.height}"`));
  assert.doesNotMatch(html, /User-supplied devotional photograph identified as Maa Tara; not verified as Tarapith/);
  assert.doesNotMatch(html, /Photographer and broader publication rights remain unknown\/pending; the original upload is preserved unchanged/);
  assert.doesNotMatch(html, /Puja &amp; Seva · service page/);
  assert.match(image.permittedPages.join(' '), /\/puja-seva\/tara/);
  assert.ok(html.indexOf('promotion-strip') < html.indexOf('tara-service-hero'));
  assert.ok(html.includes(`href="${kaliPujaPromotionPath}"`));
  assert.ok(html.includes('src="/visuals/debi-sakti-kali-puja-mahalakshmi-promo-user.jpg"'));
  assert.ok(html.includes(`href="${secondPromotionPath}"`));
  assert.ok(html.includes('src="/visuals/debi-sakti-promo-specimen-2-user.jpg"'));
  assert.match(html, /View details for the user-supplied Maa Bagalamukhi promotion/);
  assert.equal((html.match(/class="promotion-strip__tile promotion-strip__tile--image"/g) ?? []).length, 2);
  const appRoutes = readFileSync('artifacts/debi-sakti/src/App.tsx', 'utf8');
  assert.match(appRoutes, new RegExp(`kaliPujaPromotionPath,secondPromotionPath`));
  assert.match(html, /Bengali wording about Kali Puja and Mahalakshmi/);
  assert.doesNotMatch(html, />Advertisement<\/span>|>Sponsored<\/span>/);
  const pageStyles = readFileSync('artifacts/debi-sakti/src/components/maa-tara-service-page.css', 'utf8');
  assert.match(pageStyles, /\.tara-service-hero__image\.tara-profile-image img,\.tara-service-hero__image\.bhavatarini-service-profile-image img\{width:auto;height:auto;max-width:min\(100%,300px\);max-height:min\(440px,52vh\);object-fit:contain\}/);
  assert.match(pageStyles, /@media\(max-width:700px\)\{\.tara-service-hero__image\.tara-profile-image img\{max-height:min\(340px,48vh\)\}\.tara-service-hero__image\.bhavatarini-service-profile-image img\{max-height:min\(440px,52vh\)\}\}/);
});

test('unconfigured Maa Tara journey is visibly unavailable and cannot submit a transaction', () => {
  const html = render();
  assert.match(html, /Maa Tara packages are not yet configured/);
  assert.match(html, /Availability not configured/);
  assert.match(html, /Participant limits not configured/);
  assert.match(html, /No approved Maa Tara package is available to select/);
  assert.match(html, /Arpan/);
  assert.match(html, /Seva/);
  assert.match(html, /Bill \/ total/);
  assert.match(html, /Catalogue prices are illustrative\/demo only/);
  assert.match(html, /Secure account flow not configured/);
  assert.match(html, /Terms acceptance/);
  assert.match(html, /Terms acceptance is unavailable until approved service terms are configured/);
  assert.match(html, /Booking &amp; payment · unavailable/);
  assert.match(html, /disabled=""/);
  assert.doesNotMatch(html, /<form|CONFIRM DEMO|DSK-\d|₹/i);
});

test('Maa Tara service page does not misrepresent generic catalogue records as Tara packages', () => {
  assert.ok(serviceCatalog.every(item => !('deity' in item && item.deity === 'Maa Tara')));
  assert.match(render(), /Existing catalogue entries are illustrative and are not identified as Maa Tara services/);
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

test('primary Dash Mahavidya Tara entry opens Page A; Page B is secondary and unchanged at its new route', () => {
  const primary = renderToStaticMarkup(createElement(
    Router,
    { ssrPath: '/dash-mahavidya/tara' },
    createElement(MahavidyaPage, { path: '/dash-mahavidya/tara' }),
  ));
  assert.match(primary, /data-testid="maa-tara-service-page"/);
  assert.match(primary, /Booking &amp; payment · unavailable/);
  assert.doesNotMatch(primary, /data-tara-section="identity"/);
  assert.doesNotMatch(primary, /class="promotion-strip"/);
  assert.match(primary, /src="\/visuals\/maa-tara-devotional-user\.jpg"/);

  const pageB = renderToStaticMarkup(createElement(
    Router,
    { ssrPath: taraKnowYourDeityPath },
    createElement(MahavidyaPage, { path: taraKnowYourDeityPath }),
  ));
  assert.match(pageB, /data-tara-section="identity"/);
  assert.match(pageB, /<h1 id="tara-opening-title">Maa Tara<\/h1>/);
  assert.match(pageB, /Other Relevant Information/);
  assert.match(pageB, /href="\/puja-seva"/);
  assert.doesNotMatch(pageB, /tara-service-page/);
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
