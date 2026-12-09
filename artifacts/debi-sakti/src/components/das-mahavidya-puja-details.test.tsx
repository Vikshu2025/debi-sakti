import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import {
  DasMahavidyaPujaDetailsPage,
  dasMahavidyaBookingPath,
  dasMahavidyaDesignImage,
  dasMahavidyaDesigns,
  dasMahavidyaSecondDesignImage,
  dasMahavidyaPujaPath,
} from './DasMahavidyaPujaDetailsPage';
import { PujaPromotionTiles, pujaPromotionTiles } from './PujaPromotionTiles';
import { assetManifest } from '../asset-provenance';

const projectRoot = 'artifacts/debi-sakti';

test('Das Mahavidya Puja tile opens the dedicated detail route and preserves the other listing tiles', () => {
  const listing = renderToStaticMarkup(
    createElement(Router, {
      ssrPath: '/puja-seva',
      children: createElement(PujaPromotionTiles),
    }),
  );
  const appSource = readFileSync(`${projectRoot}/src/App.tsx`, 'utf8');
  const tileSource = readFileSync(`${projectRoot}/src/components/PujaPromotionTiles.tsx`, 'utf8');

  assert.equal(dasMahavidyaPujaPath, '/puja-seva/das-mahavidya');
  assert.equal(dasMahavidyaBookingPath, '/puja-seva/das-mahavidya/book');
  assert.match(listing, /href="\/puja-seva\/das-mahavidya"/);
  assert.match(listing, /aria-label="Open Das Mahavidya Puja details"/);
  assert.equal((listing.match(/<figure /g) || []).length, 4);
  assert.equal((listing.match(/class="puja-promotion-tiles__link"/g) || []).length, 4);
  assert.match(appSource, /if\(path===dasMahavidyaPujaPath\) return <DasMahavidyaPujaDetailsPage\/>;/);
  assert.match(tileSource, /detailPath:\s*'\/puja-seva\/das-mahavidya'/);
  assert.deepEqual(
    pujaPromotionTiles.slice(1).map(tile => tile.src),
    [
      '/visuals/puja-shri-narayan-sahasranam-abhishek-yagya-user.jpg',
      '/visuals/puja-neel-saraswati-hawan-user.jpg',
      '/visuals/puja-bagalamukhi-shatru-daman-user.jpg',
    ],
  );
});

test('Book Puja opens the shared booking journey with Das Mahavidya artwork and identity', () => {
  const bookingPath = '/puja-seva/das-mahavidya/book';
  const appSource = readFileSync(`${projectRoot}/src/App.tsx`, 'utf8');
  const bookingSource = readFileSync(`${projectRoot}/src/components/DasMahavidyaBookingPage.tsx`, 'utf8');
  const bookingPageSource = readFileSync(`${projectRoot}/src/components/DeityPujaBookingPage.tsx`, 'utf8');
  const metadataSource = readFileSync(`${projectRoot}/src/components/PageMetadata.tsx`, 'utf8');
  const bookingArtwork = assetManifest.find(
    asset => asset.filename === '/visuals/puja-das-mahavidya-design-user.jpg',
  );

  assert.ok(bookingArtwork);
  assert.equal(bookingPath, dasMahavidyaBookingPath);
  assert.match(appSource, /if\(path===dasMahavidyaBookingPath\) return <DasMahavidyaBookingPage\/>;/);
  assert.match(appSource, /maaTaraServicePath,dasMahavidyaBookingPath,\.\.\.Object\.values\(scheduledPujaBookingPaths\),'\/puja-seva\/:slug'/);
  assert.match(bookingSource, /<DeityPujaBookingPage/);
  assert.match(bookingSource, /deityName="Das Mahavidya"/);
  assert.match(bookingSource, /deitySlug="das-mahavidya"/);
  assert.match(bookingSource, /bookingMode="platform-scheduled"/);
  assert.ok(bookingSource.includes(`const dasMahavidyaImage = '${bookingArtwork.filename}'`));
  assert.doesNotMatch(bookingSource, /informationHref=/);
  assert.match(bookingSource, /relatedHref="\/puja-seva"/);
  assert.match(bookingPageSource, /\{informationHref && <Link href=\{informationHref\}>Know Your Deity:/);
  assert.match(bookingPageSource, /bookingMode\?: 'date-selectable' \| 'platform-scheduled'/);
  assert.match(bookingPageSource, /!platformScheduled && \(\s*<div className="deity-booking-category-actions"/);
  assert.doesNotMatch(bookingPageSource, /data-testid=\{`\$\{prefix\}-official-schedule`\}/);
  assert.match(bookingPageSource, /Pending publication/);
  assert.match(bookingPageSource, /Rate pending/);
  assert.match(bookingPageSource, /category: pujaCategory/);
  assert.doesNotMatch(bookingPageSource, /DasMahavidyaHowItWorksCard/);
  assert.match(metadataSource, /Book Das Mahavidya Puja — DEBI SAKTI/);
  assert.ok(bookingArtwork.permittedPages.includes(`${bookingPath}: profile artwork`));
});

test('Das Mahavidya detail page keeps carousel designs and moves the third vertical blank area after How it works', () => {
  const html = renderToStaticMarkup(
    createElement(Router, {
      ssrPath: dasMahavidyaPujaPath,
      children: createElement(DasMahavidyaPujaDetailsPage),
    }),
  );

  assert.equal(dasMahavidyaDesigns.length, 4);
  assert.equal(dasMahavidyaDesigns[0].kind, 'image');
  if (dasMahavidyaDesigns[0].kind === 'image') {
    assert.equal(dasMahavidyaDesigns[0].src, dasMahavidyaDesignImage);
  }
  assert.equal(dasMahavidyaDesigns[1].kind, 'image');
  if (dasMahavidyaDesigns[1].kind === 'image') {
    assert.equal(dasMahavidyaDesigns[1].src, dasMahavidyaSecondDesignImage);
  }
  assert.equal(dasMahavidyaDesigns[2].kind, 'blank');
  if (dasMahavidyaDesigns[2].kind === 'blank') {
    assert.equal(dasMahavidyaDesigns[2].number, '3');
  }
  assert.equal(dasMahavidyaDesigns[3].kind, 'blank');
  assert.deepEqual(
    dasMahavidyaDesigns.filter(design => design.kind === 'blank').map(design => design.number),
    ['3', '4'],
  );
  assert.equal((html.match(/data-testid="das-mahavidya-design-\d"/g) || []).length, 4);
  assert.match(html, /data-testid="das-mahavidya-design-1"[\s\S]*?src="\/visuals\/puja-das-mahavidya-hawan-yagya-wide-user\.jpg"/);
  assert.match(html, /data-testid="das-mahavidya-design-2"[\s\S]*?src="\/visuals\/puja-das-mahavidya-ten-goddesses-wide-user\.jpg"/);
  assert.match(html, /width="1599" height="999"/);
  for (const number of ['3', '4']) {
    assert.match(html, new RegExp(`aria-label="Blank design ${number}"`));
    assert.match(html, new RegExp(`>${number}<\\/span>`));
  }
  const carouselStart = html.indexOf('data-testid="design-viewport"');
  const carouselEnd = html.indexOf('data-testid="static-tile-copy"');
  assert.ok(carouselStart >= 0 && carouselEnd > carouselStart);
  assert.match(html.slice(carouselStart, carouselEnd), /Blank design 3/);
  assert.doesNotMatch(html.slice(carouselStart, carouselEnd), /How it works\?|Choose Your Puja|Offer Dakshina and Sankalp|Receive Blessings &amp; Puja Video/);
  assert.match(html, /aria-label="Das Mahavidya Puja design carousel"/);
  assert.match(html, /data-testid="link-back-to-puja"/);
  assert.match(html, /aria-label="Back to Puja"/);
  assert.match(html, /data-testid="button-share-puja"/);
  assert.match(html, /aria-label="Share this Puja page"/);
  assert.doesNotMatch(html, /Previous design|Next design|design-position/);
  assert.match(html, /data-testid="middle-expandable-content"/);
  assert.match(html, /data-testid="bottom-expandable-content"/);
  assert.match(html, /The four major reasons to perform Das Mahavidya Puja and Yagya are holistic protection, material prosperity \(Bhoga\), spiritual liberation \(Moksha\), and inner transformation\./);
  assert.match(html, /<strong>Holistic Protection:<\/strong> Invoking all ten goddesses creates a complete shield against negativity, adverse energies, and major life obstacles\./);
  assert.match(html, /<strong>Material Prosperity \(Bhoga\):<\/strong> The fire ritual helps attract financial stability, career growth, and success while clearing personal stagnation\./);
  assert.match(html, /<strong>Spiritual Liberation \(Moksha\):<\/strong> Worshiping these cosmic wisdom forms removes spiritual ignorance and guides the seeker toward higher consciousness\./);
  assert.match(html, /<strong>Inner Transformation:<\/strong> The practice helps devotees master difficult emotions by turning fear into courage and anger into focused strength\./);
  assert.match(html, /aria-expanded="false"/);
  assert.match(html, /aria-controls="das-mahavidya-reasons-copy"/);
  assert.match(html, /data-testid="button-toggle-reasons">More<\/button>/);
  assert.match(html, /id="das-mahavidya-reasons-copy"/);
  assert.doesNotMatch(html, /das-mahavidya-detail__text-area--middle is-expanded/);
  assert.match(html, /Devbhoomi Rishikesh/);
  assert.match(html, /15th January 2027/);
  assert.doesNotMatch(html, /Selective date in the month of Agrahayan/);
  assert.match(html, /role="timer"[^>]*aria-label="Time remaining until 15 January 2027 in Asia\/Kolkata"/);
  for (const unit of ['Days', 'Hours', 'Minutes', 'Seconds']) {
    assert.ok(html.includes(`>${unit}</span>`));
  }
  assert.doesNotMatch(html, /For more information, please enter inside/);
  assert.match(
    html,
    /class="das-mahavidya-detail__viewport"[\s\S]*?<\/section><section[^>]*data-testid="static-tile-copy"/,
  );
  assert.doesNotMatch(html, />Back to Puja</);
  assert.match(html, /data-testid="bottom-expandable-content">[\s\S]*?data-testid="rishikesh-copy"[\s\S]*?<\/section>/);
  const howItWorksIndex = html.indexOf('data-testid="das-mahavidya-how-it-works"');
  const bottomContentIndex = html.indexOf('data-testid="bottom-expandable-content"');
  const futureContentIndex = html.indexOf('data-testid="future-content-tile"');
  const bookPujaIndex = html.indexOf('data-testid="link-book-das-mahavidya"');
  assert.ok(bottomContentIndex > howItWorksIndex);
  assert.ok(futureContentIndex > bottomContentIndex);
  assert.ok(futureContentIndex < bookPujaIndex);
  assert.match(html, /data-testid="rishikesh-copy"[\s\S]*?<strong>Rishikesh, Devbhoomi and the Yoga Capital of the World<\/strong>/);
  assert.match(html, /<button class="das-mahavidya-detail__more" type="button" aria-expanded="false" aria-controls="das-mahavidya-rishikesh-copy" data-testid="button-toggle-rishikesh">More<\/button>/);
  assert.match(html, /data-testid="future-content-tile"/);
  assert.match(html, /FAQ \/ Ask AI Sevak/);
  assert.match(html, /data-testid="checkbox-faq-ai-consent"/);
  const faqQuestions = [
    'Will I receive a recording of the Puja?',
    "What should I do if I don't know my Gotra?",
    'What should I do on the day of the Puja?',
    'What does DEBI SAKTI offer besides Puja Booking?',
    'Is online Puja equally powerful as in-person Puja?',
    'What will be done in this Puja?',
  ];
  const faqIndex = html.indexOf('FAQ / Ask AI Sevak');
  const faqMarkup = html.slice(faqIndex, html.indexOf('data-testid="link-book-das-mahavidya"'));
  for (const question of faqQuestions) {
    const escapedQuestion = question.replace(/'/g, '&#x27;');
    assert.ok(faqMarkup.includes(escapedQuestion));
    assert.ok(faqMarkup.includes(`aria-label="Select question: ${escapedQuestion}"`));
  }
  assert.match(faqMarkup, /Questions are sent to the configured AI provider/);
  assert.doesNotMatch(faqMarkup, /data-testid="faq-answer"/);
  assert.match(
    readFileSync(`${projectRoot}/src/components/DasMahavidyaFaq.tsx`, 'utf8'),
    /askAiSevak\(\s*\{ message: question, language: 'en', research: false, history: \[\] \}/,
  );
  const suppliedRishikeshContent = readFileSync(
    'attached_assets/Pasted-Rishikesh-Devbhoomi-and-the-Yoga-Capital-of-the-World-L_1795850438018.txt',
    'utf8',
  ).trim().split(/\r?\n/);
  const escapeHtml = (value: string) => value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/'/g, '&#x27;');
  const rishikeshCopyStart = html.indexOf('data-testid="rishikesh-copy"');
  const rishikeshCopyEnd = html.indexOf('</div>', rishikeshCopyStart);
  const rishikeshCopyHtml = html.slice(rishikeshCopyStart, rishikeshCopyEnd);
  assert.equal((rishikeshCopyHtml.match(/<p>/g) || []).length, suppliedRishikeshContent.length);
  for (const paragraph of suppliedRishikeshContent) {
    assert.ok(rishikeshCopyHtml.includes(escapeHtml(paragraph)), `Expected supplied Rishikesh content: ${paragraph}`);
  }
  assert.match(html, /How it works\?/);
  assert.match(html, /1\. Choose Your Puja/);
  assert.match(html, /Select the puja you wish to perform and seek divine blessings\. Every Puja consists of Vedic Name chant, Mantras, Aarti, Bhog as applicable\./);
  assert.match(html, /2\. Offer Dakshina and Sankalp/);
  assert.match(html, /Offer Dakshina, Bhog\/Seva, and share your sankalp with name and gotra\./);
  assert.match(html, /3\. Receive Blessings &amp; Puja Video/);
  assert.match(html, /Pujariji performs the sacred puja in your name and gotra, and shares a video of the ceremony as a divine blessing\./);
  for (const [image, step] of [
    ['/visuals/das-mahavidya-how-it-works-step-1-user.jpg', 'step 1'],
    ['/visuals/das-mahavidya-how-it-works-step-2-user.jpg', 'step 2'],
    ['/visuals/das-mahavidya-how-it-works-step-3-user.jpg', 'step 3'],
  ]) {
    const record = assetManifest.find(asset => asset.filename === image);
    assert.ok(record);
    assert.equal(record.assetType, 'unknown');
    assert.equal(record.verification, 'pending');
    assert.ok(record.permittedPages.includes(`/puja-seva/das-mahavidya: fourth content card below the design, ${step} image only`));
    assert.ok(html.includes(`src="${image}"`));
  }
  assert.match(html, /data-testid="link-book-das-mahavidya"/);
  assert.match(html, /href="\/puja-seva\/das-mahavidya\/book"/);
  assert.match(html, /Book Puja/);
  assert.match(html, /Book Puja<\/span><svg/);
  assert.doesNotMatch(html, /PARTICIPATE/);
  assert.ok(html.indexOf('data-testid="link-book-das-mahavidya"') > html.indexOf('data-testid="bottom-expandable-content"'));

  const styles = readFileSync(`${projectRoot}/src/components/das-mahavidya-puja-details.css`, 'utf8');
  const mobileStyles = styles.slice(
    styles.indexOf('@media (max-width: 480px)'),
    styles.indexOf('@media (prefers-reduced-motion: reduce)'),
  );
  const howItWorksStyles = readFileSync(`${projectRoot}/src/components/das-mahavidya-how-it-works.css`, 'utf8');
  const sharedStyles = readFileSync(`${projectRoot}/src/index.css`, 'utf8');
  const pageSource = readFileSync(`${projectRoot}/src/components/DasMahavidyaPujaDetailsPage.tsx`, 'utf8');
  const appSource = readFileSync(`${projectRoot}/src/App.tsx`, 'utf8');
  assert.match(pageSource, /navigator\.share/);
  assert.match(pageSource, /navigator\.clipboard\.writeText/);
  assert.match(pageSource, /backgroundImage:\s*`url\("\$\{design\.src\}"\)`/);
  assert.match(styles, /aspect-ratio:\s*8 \/ 5/);
  assert.match(styles, /object-fit:\s*contain/);
  assert.doesNotMatch(styles, /puja-das-mahavidya-design-user\.jpg/);
  assert.doesNotMatch(styles, /how-it-works|__steps|moved-design/);
  assert.match(pageSource, /PujaSharedInformationTiles/);
  assert.match(howItWorksStyles, /\.das-mahavidya-how-it-works\s*\{[^}]*background:\s*#f9e8ef;[^}]*font-family:\s*Georgia[^}]*font-style:\s*italic/s);
  assert.match(howItWorksStyles, /@media \(max-width: 480px\)/);
  assert.match(styles, /\.das-mahavidya-detail__slide--artwork::before\s*\{[^}]*filter:\s*blur/s);
  assert.match(styles, /overflow-x:\s*auto/);
  assert.match(styles, /scroll-snap-type:\s*x mandatory/);
  assert.match(styles, /\.das-mahavidya-detail__text-area\s*\{[^}]*min-height:[^}]*height:\s*auto/s);
  assert.match(styles, /\.das-mahavidya-detail__reasons-copy\s*\{[^}]*max-height:\s*4\.5rem;[^}]*overflow:\s*hidden/s);
  assert.match(styles, /\.das-mahavidya-detail__reasons-intro\s*\{[^}]*font-weight:\s*var\(--weight-regular\)/s);
  assert.match(styles, /\.das-mahavidya-detail__fixed-copy\s*\{[^}]*font-family:\s*Georgia[^}]*font-style:\s*italic/s);
  assert.match(styles, /\.das-mahavidya-detail__reasons-copy\s*\{[^}]*font-family:\s*Georgia[^}]*font-style:\s*italic;[^}]*font-size:\s*var\(--type-secondary\);[^}]*line-height:\s*var\(--leading-body\)/s);
  assert.match(styles, /\.das-mahavidya-detail__reasons-copy p\s*\{\s*margin:\s*5px 0 0/s);
  assert.match(styles, /\.das-mahavidya-detail__more\s*\{[^}]*align-self:\s*flex-end;[^}]*margin-top:\s*auto/s);
  assert.match(styles, /\.das-mahavidya-detail__more\s*\{[^}]*font-family:\s*Georgia[^}]*font-style:\s*italic;[^}]*font-size:\s*var\(--type-secondary\);[^}]*line-height:\s*var\(--leading-body\)/s);
  assert.match(mobileStyles, /\.das-mahavidya-detail__reasons-copy\s*\{[^}]*font-size:\s*var\(--type-caption\);[^}]*line-height:\s*var\(--leading-body\)/s);
  assert.match(styles, /\.das-mahavidya-detail__text-area--middle\s*\{[^}]*padding:[^;]*8px/s);
  assert.doesNotMatch(styles, /\.app-shell--das-mahavidya\s*>\s*\.bottom-nav\s*\{\s*display:\s*none/s);
  assert.match(html, /class="btn das-mahavidya-detail__participate"/);
  assert.match(styles, /\.das-mahavidya-detail__participate\s*\{[^}]*position:\s*fixed;[^}]*left:\s*0;[^}]*right:\s*0;[^}]*bottom:\s*calc\(var\(--bottom-nav-total[^}]*width:\s*min\(calc\(100% - 16px\),\s*620px\)/s);
  assert.match(styles, /\.btn\.das-mahavidya-detail__participate\s*\{\s*border:\s*2px solid #c4a45b/s);
  assert.match(styles, /\.das-mahavidya-detail__participate\.btn:hover\s*\{[^}]*transform:\s*none/s);
  assert.match(sharedStyles, /\.btn\s*\{[^}]*border-radius:\s*999px;[^}]*padding:\s*12px 21px/s);
  assert.match(appSource, /isDasMahavidyaPage \? ' app-shell--das-mahavidya' : ''/);
  assert.match(styles, /\.das-mahavidya-detail__designs\s*\{[^}]*position:\s*relative/s);
  assert.match(styles, /\.das-mahavidya-detail__design-action--back\s*\{[^}]*left:\s*12px/s);
  assert.match(styles, /\.das-mahavidya-detail__design-action--share\s*\{[^}]*right:\s*12px/s);
  assert.match(styles, /\.das-mahavidya-detail__text-area--middle\.is-expanded \.das-mahavidya-detail__reasons-copy\s*\{[^}]*max-height:\s*none/s);
  assert.match(styles, /\.das-mahavidya-detail__rishikesh-copy\s*\{[^}]*font-family:\s*Georgia[^}]*font-style:\s*italic;[^}]*font-size:\s*var\(--type-secondary\);[^}]*line-height:\s*var\(--leading-body\)/s);
  assert.match(styles, /\.das-mahavidya-detail__rishikesh-copy\s*\{[^}]*max-height:\s*4\.5rem;[^}]*overflow:\s*hidden/s);
  assert.match(styles, /\.das-mahavidya-detail__rishikesh-copy strong\s*\{\s*font-weight:\s*var\(--weight-bold\)/s);
  assert.match(styles, /\.das-mahavidya-detail__text-area--bottom\.is-expanded \.das-mahavidya-detail__rishikesh-copy\s*\{[^}]*max-height:\s*none/s);
  assert.match(styles, /\.das-mahavidya-detail__text-area--future\s*\{\s*min-height:\s*0;[^}]*padding:\s*16px/s);
  assert.match(styles, /\.das-mahavidya-faq__questions li\s*\{[^}]*justify-content:\s*space-between/s);
  assert.match(styles, /\.das-mahavidya-faq__questions button,[\s\S]*?min-height:\s*36px/s);
  assert.match(mobileStyles, /\.das-mahavidya-faq\s*\{[^}]*font-size:\s*var\(--type-caption\);[^}]*line-height:\s*var\(--leading-body\)/s);
  assert.match(mobileStyles, /\.das-mahavidya-detail__rishikesh-copy\s*\{[^}]*font-size:\s*var\(--type-caption\);[^}]*line-height:\s*var\(--leading-body\)/s);
  assert.match(pageSource, /setReasonsExpanded\(expanded => !expanded\)/);
  const record = assetManifest.find(asset => asset.filename === pujaPromotionTiles[0].src);
  const designRecord = assetManifest.find(asset => asset.filename === dasMahavidyaDesignImage);
  const secondDesignRecord = assetManifest.find(asset => asset.filename === dasMahavidyaSecondDesignImage);
  assert.ok(designRecord);
  assert.ok(secondDesignRecord);
  assert.deepEqual(designRecord.pixels, { width: 1599, height: 999 });
  assert.deepEqual(secondDesignRecord.pixels, { width: 1599, height: 999 });
  assert.ok(designRecord.permittedPages.includes(
    '/puja-seva/das-mahavidya: first design in the carousel',
  ));
  assert.ok(secondDesignRecord.permittedPages.includes(
    '/puja-seva/das-mahavidya: second design in the carousel',
  ));
  assert.deepEqual(
    readFileSync(`${projectRoot}/public${designRecord.filename}`),
    readFileSync('attached_assets/IMG-20261127-WA0000_1795768782637.jpg'),
  );
  assert.deepEqual(
    readFileSync(`${projectRoot}/public${secondDesignRecord.filename}`),
    readFileSync('attached_assets/IMG-20261127-WA0002_1795768905125.jpg'),
  );
  assert.ok(record);
  assert.ok(record.permittedPages.includes('/puja-seva: first promotional tile below the Puja / Arpan banner'));
});
