import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const projectRoot = 'artifacts/debi-sakti';
const read = (path: string) => readFileSync(`${projectRoot}/${path}`, 'utf8');

test('the shared Puja component composes the final three Das Mahavidya tiles in order', () => {
  const sharedTiles = read('src/components/PujaSharedInformationTiles.tsx');
  const detailsPage = read('src/components/DasMahavidyaPujaDetailsPage.tsx');
  const deityBookingPage = read('src/components/DeityPujaBookingPage.tsx');

  const howItWorks = sharedTiles.indexOf('<DasMahavidyaHowItWorksCard />');
  const rishikesh = sharedTiles.indexOf('data-testid="bottom-expandable-content"');
  const faq = sharedTiles.indexOf('<DasMahavidyaFaq />');

  assert.ok(howItWorks >= 0);
  assert.ok(rishikesh > howItWorks);
  assert.ok(faq > rishikesh);
  assert.match(sharedTiles, /Rishikesh, Devbhoomi and the Yoga Capital of the World/);
  assert.match(sharedTiles, /aria-expanded=\{rishikeshExpanded\}/);
  assert.match(sharedTiles, /\{rishikeshExpanded \? 'Less' : 'More'\}/);
  assert.match(sharedTiles, /data-testid="puja-shared-content-tiles"/);
  assert.match(detailsPage, /<PujaSharedInformationTiles \/>/);
  assert.match(sharedTiles, /includeRishikeshTile = true/);
  assert.match(sharedTiles, /\{includeRishikeshTile && \(\s*<section/);
  assert.match(deityBookingPage, /<PujaSharedInformationTiles includeRishikeshTile=\{false\} \/>/);
  assert.ok(detailsPage.indexOf('data-testid="middle-expandable-content"') < detailsPage.indexOf('<PujaSharedInformationTiles />'));
  assert.ok(detailsPage.indexOf('<PujaSharedInformationTiles />') < detailsPage.indexOf('data-testid="link-book-das-mahavidya"'));
});

test('shared tiles are enabled on the four deity Puja pages without rendering Rishikesh', () => {
  const wrappers = [
    'src/components/MaaTaraServicePage.tsx',
    'src/phase-one/KaliPages.tsx',
    'src/phase-one/BhavatariniPages.tsx',
    'src/phase-one/AdyaMaaServicePage.tsx',
  ];
  for (const path of wrappers) {
    assert.match(read(path), /showSharedInformationTiles/);
  }

  const bookingPage = read('src/components/DeityPujaBookingPage.tsx');
  const dasBookingPage = read('src/components/DasMahavidyaBookingPage.tsx');
  assert.match(bookingPage, /showSharedInformationTiles && !isReviewStage && <PujaSharedInformationTiles includeRishikeshTile=\{false\} \/>/);
  assert.match(dasBookingPage, /useTileStyle/);
  const scheduledPages = read('src/components/ScheduledPujaBookingPages.tsx');
  assert.match(scheduledPages, /useTileStyle/);
  assert.doesNotMatch(scheduledPages, /showSharedInformationTiles/);
});

test('the shared content includes all approved FAQ prompts and uses the existing tile stylesheet', () => {
  const sharedTiles = read('src/components/PujaSharedInformationTiles.tsx');
  const faq = read('src/components/DasMahavidyaFaq.tsx');
  const howItWorks = read('src/components/DasMahavidyaHowItWorksCard.tsx');

  assert.match(sharedTiles, /import '\.\/das-mahavidya-puja-details\.css'/);
  assert.match(faq, /Will I receive a recording of the Puja\?/);
  assert.match(faq, /What should I do if I don't know my Gotra\?/);
  assert.match(faq, /What should I do on the day of the Puja\?/);
  assert.match(faq, /What does DEBI SAKTI offer besides Puja Booking\?/);
  assert.match(faq, /Is online Puja equally powerful as in-person Puja\?/);
  assert.match(faq, /What will be done in this Puja\?/);
  assert.match(howItWorks, /1\. Choose Your Puja/);
  assert.match(howItWorks, /2\. Offer Dakshina and Sankalp/);
  assert.match(howItWorks, /3\. Receive Blessings & Puja Video/);
});

test('the four deity booking pages receive the scoped reference-tile styling', () => {
  const bookingPage = read('src/components/DeityPujaBookingPage.tsx');
  const styles = read('src/components/deity-puja-booking-page.css');
  const referenceStyles = read('src/components/das-mahavidya-how-it-works.css');

  assert.match(bookingPage, /showSharedInformationTiles \|\| useTileStyle \? ' deity-booking-page--tile-style' : ''/);
  assert.match(styles, /--booking-tile-background:\s*#f9e8ef/);
  assert.match(styles, /--booking-tile-border:\s*#8d174c/);
  assert.match(styles, /--booking-tile-gold:\s*#c4a45b/);
  assert.match(styles, /--booking-tile-inset:\s*#fffaf6/);
  assert.match(styles, /deity-booking-page--tile-style \.tara-service-panel/);
  assert.match(styles, /deity-booking-page--tile-style \.regular-puja-option/);
  assert.match(styles, /deity-booking-page--tile-style \.booking-review__card/);
  assert.match(styles, /font-family: Georgia, 'Times New Roman', serif/);
  assert.match(referenceStyles, /background: #f9e8ef/);
  assert.match(referenceStyles, /border: 4px solid #8d174c/);
  assert.match(referenceStyles, /font-family: Georgia, 'Times New Roman', serif/);
});

test('the three additional Pujas have distinct fixed-schedule routes using the shared booking flow', () => {
  const app = read('src/App.tsx');
  const scheduledPages = read('src/components/ScheduledPujaBookingPages.tsx');
  for (const [slug, name] of [
    ['vishnu-sahasranam', 'Vishnu Sahasranam'],
    ['neel-saraswati', 'Neel Saraswati'],
    ['bagalamukhi', 'Maa Bagalamukhi'],
  ]) {
    assert.ok(scheduledPages.includes(`'${slug}'`));
    assert.ok(scheduledPages.includes(`'${name}'`));
    assert.ok(scheduledPages.includes(`'/puja-seva/${slug}/book'`));
  }
  assert.match(scheduledPages, /<DeityPujaBookingPage/);
  assert.match(scheduledPages, /bookingMode="platform-scheduled"/);
  assert.match(scheduledPages, /:\s*deitySlug === 'neel-saraswati'\s*\?\s*\{[\s\S]*?src: '\/visuals\/neel-saraswati-booking-hero-user\.jpg'/);
  assert.match(scheduledPages, /src: '\/visuals\/neel-saraswati-booking-hero-user\.jpg'/);
  assert.match(scheduledPages, /deitySlug === 'bagalamukhi'\s*\?\s*bagalamukhiPujaArtwork/);
  assert.match(scheduledPages, /useTileStyle/);
  assert.match(app, /scheduledPujaBookingPaths/);
});

test('scheduled Puja pages keep the final review action unboxed and remove its explanatory sentence', () => {
  const bookingPage = read('src/components/DeityPujaBookingPage.tsx');
  const styles = read('src/components/deity-puja-booking-page.css');
  const tilesIndex = bookingPage.indexOf('{showSharedInformationTiles && !isReviewStage && <PujaSharedInformationTiles');
  const finalActionIndex = bookingPage.lastIndexOf('Review booking details');

  assert.ok(tilesIndex >= 0);
  assert.ok(finalActionIndex > tilesIndex);
  assert.match(bookingPage, /className=\{useTileStyle \? 'puja-review-stage__final-action' : 'puja-review-stage__prompt'\}/);
  assert.match(bookingPage, /\{!useTileStyle && \(\s*<p>Review your selected participants, Arpan, Dan\/Seva, Sankalp, delivery choice and total before proceeding\.<\/p>/);
  assert.match(styles, /\.puja-review-stage__final-action\{display:grid;justify-items:start;margin:14px 0 0\}/);
  assert.doesNotMatch(styles, /\.puja-review-stage__final-action\{[^}]*?(?:border|background|padding)/);
  assert.equal((bookingPage.match(/Review booking details/g) ?? []).length, 2);
  assert.equal((bookingPage.match(/data-testid=\{`\$\{prefix\}-open-review`\}/g) ?? []).length, 2);
});

test('fixed-schedule Puja pages retain server schedule validation without rendering the schedule information tile', () => {
  const bookingPage = read('src/components/DeityPujaBookingPage.tsx');
  const scheduledPages = read('src/components/ScheduledPujaBookingPages.tsx');
  const dasPage = read('src/components/DasMahavidyaBookingPage.tsx');

  assert.doesNotMatch(bookingPage, /Official \{deityName\} schedule/);
  assert.doesNotMatch(bookingPage, /DEBI SAKTI sets one fixed schedule for this Puja/);
  assert.match(bookingPage, /const scheduleQuery = useGetPujaSchedule\(scheduleSlug/);
  assert.match(bookingPage, /const scheduleDetailsPublished = Boolean/);
  assert.match(bookingPage, /const scheduledBookingReady = Boolean/);
  assert.match(scheduledPages, /bookingMode="platform-scheduled"/);
  assert.match(dasPage, /bookingMode="platform-scheduled"/);
});
