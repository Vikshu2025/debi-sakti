import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import {
  addCalendarMonthsClamped,
  getMinimumPujaDate,
  getMaximumPujaDate,
  getProvisionalSpecialDayPrice,
  isSpecialPujaDate,
  isWithinPujaBookingWindow,
  specialPujaCalendarConfig,
} from '../components/puja-date-rules';
import {
  buildPujaDraftAcceptanceFields,
  getMissingPujaDraftAcceptanceFields,
  isDraftExpiryReminderDue,
  PUJA_DRAFT_PRIVACY_NOTICE_VERSION,
  restorePujaDraftAcceptanceFields,
} from '../components/puja-draft-types';
import { resolvePujaReviewEditorDestination } from '../components/puja-review-edit-navigation';
import { assetManifest } from '../asset-provenance';
import { MahavidyaPage } from './MahavidyaPage';
import { mahavidyas, mahavidyaPaths, mahavidyaMeta, kaliKnowYourDeityPath, taraKnowYourDeityPath } from './mahavidya-content';
import { PhaseOnePage, phaseOnePaths } from './PhaseOnePage';
import { devis, deviTiles, navItems, directory, searchIndex } from '../data';
import { taraOwnerSource } from './tara-source-content';
import {
  kaliHistoryMythology,
  kaliIntroduction,
  kaliLocationDescription,
  kaliOtherInformationHeading,
  kaliOtherInformationParagraphs,
  kaliSpiritualSignificance,
} from './KaliPages';

const render = (path: string, mahavidya = false) => renderToStaticMarkup(
  createElement(Router, { ssrPath: path }, createElement(mahavidya ? MahavidyaPage : PhaseOnePage, { path })),
);

const approved = [
  ['Kali', 'Time and transformation; she cuts through ego and illusion.'],
  ['Tara', 'Guidance and protection; she offers refuge to the distressed.'],
  ['Tripura Sundari (Shodashi)', 'Supreme beauty and consciousness; she reveals the ultimate truth.'],
  ['Bhuvaneshwari', 'The vast cosmos; she symbolizes boundless space and universal potential.'],
  ['Tripura Bhairavi', 'Fierce purification; she burns impurities and fuels intense sadhana.'],
  ['Chinnamasta', 'Self-sacrifice and awakening; she destroys ignorance and reveals enlightenment.'],
  ['Dhumavati', 'Emptiness and the void; she teaches detachment and transcendence.'],
  ['Bagalamukhi', 'Stillness and control; she silences negativity and neutralizes adversaries.'],
  ['Matangi', 'Expression and wisdom; she governs speech, music, and creative power.'],
  ['Kamala', 'Abundance and grace; she grants both spiritual and material prosperity.'],
];

test('Puja date rules mark Tuesdays and Saturdays and clamp the three-calendar-month limit', () => {
  assert.deepEqual(specialPujaCalendarConfig.weeklySpecialWeekdays, [2, 6]);
  assert.deepEqual(specialPujaCalendarConfig.additionalSpecialDates, []);
  assert.equal(isSpecialPujaDate('2026-11-10'), true);
  assert.equal(isSpecialPujaDate('2026-11-14'), true);
  assert.equal(isSpecialPujaDate('2026-11-11'), false);
  assert.equal(isSpecialPujaDate('2026-02-30'), false);
  assert.equal(getMinimumPujaDate(new Date(2026, 0, 31, 12)), '2026-01-31');
  assert.equal(getMaximumPujaDate(new Date(2026, 0, 31, 12)), '2026-04-30');
  assert.equal(addCalendarMonthsClamped(new Date(2026, 0, 31, 12), 3).getDate(), 30);
  assert.equal(isWithinPujaBookingWindow('2026-04-30', '2026-01-31', '2026-04-30'), true);
  assert.equal(isWithinPujaBookingWindow('2026-05-01', '2026-01-31', '2026-04-30'), false);
  assert.equal(isWithinPujaBookingWindow('2026-01-30', '2026-01-31', '2026-04-30'), false);
  assert.equal(getProvisionalSpecialDayPrice(550), 825);
  assert.equal(getProvisionalSpecialDayPrice(750), 1125);
  assert.equal(getProvisionalSpecialDayPrice(1100), 1650);
  assert.equal(getProvisionalSpecialDayPrice(1450), 2175);
  assert.equal(getProvisionalSpecialDayPrice(501), 752);
});

test('Dash Mahavidya has exactly the supplied ten names and introductions in order', () => {
  assert.deepEqual(mahavidyas.map(m => [m.name, m.description]), approved);
  const html = render('/dash-mahavidya', true);
  const exactBengaliIntroduction = 'পরমব্রহ্মের দুর্লভ তত্ত্ব যে সকল মহামন্ত্রের মধ্যে সমাহিত, যা তাঁর চৈতন্যময়ী কুলকুণ্ডলিনী স্বরূপের শব্দময়ী মূর্তি, সেই মন্ত্রসকলই মহাবিদ্যা। মহাবিদ্যা বা দশমহাবিদ্যা সনাতন ধর্মে দেবী অর্থাৎ দিব্য জননী নিরাকার আদ্যাশক্তি পার্বতীর সাকার দশটি বিশেষ রূপের সমষ্টিগত নাম। এই দশটি রূপ হল দেবী পার্বতীর দশটি স্বরূপ। দেবীত্বের এই ক্রমবিকাশে একদিকে যেমন রয়েছেন ভয়ংকরী দেবীমূর্তি, তেমনই অন্য প্রান্তে রয়েছেন অপরূপা সুন্দরী দেবীপ্রতিমা। মুণ্ডমালা তন্ত্র অনুসারে দশমহাবিদ্যা হলেন কালী, তারা, ষোড়শী, ভুবনেশ্বরী, ভৈরবী, ছিন্নমস্তা, ধূমাবতী, বগলামুখী, মাতঙ্গী ও কমলা।';
  assert.ok(html.includes(exactBengaliIntroduction));
  assert.match(html, /<p lang="bn">পরমব্রহ্মের দুর্লভ তত্ত্ব/);
  assert.equal((html.match(/data-testid="card-mahavidya-/g) || []).length, 10);
  assert.doesNotMatch(html, /aria-label="Content source status"|aria-label="Research context and limits"/);
  assert.match(html, /<h2>Kali<\/h2>/);
  assert.doesNotMatch(html, /Debi Kali/);
  assert.match(html, /<h2>Maa Tara<\/h2>/);
  assert.ok(html.indexOf('data-testid="card-mahavidya-kali"') < html.indexOf('data-testid="card-mahavidya-tara"'));
  let last = -1;
  for (const m of mahavidyas) {
    const index = html.indexOf(`data-testid="card-mahavidya-${m.slug}"`);
    assert.ok(index > last);
    last = index;
    assert.ok(html.includes(m.description));
    assert.ok(html.includes(`href="/dash-mahavidya/${m.slug}"`));
  }
});

test('all ten detail routes keep their appropriate informational structure without invented content', () => {
  assert.equal(new Set(mahavidyaPaths).size, 13);
  for (const m of mahavidyas) {
    const path = `/dash-mahavidya/${m.slug}`;
    assert.ok(mahavidyaPaths.includes(path) && mahavidyaMeta[path]?.desc);
    const html = render(path, true);
    if (m.slug === 'kali') {
      assert.match(html, /data-testid="deity-booking-page-kali"/);
      assert.match(html, /<h1 id="deity-booking-kali-title">Book Your Puja<\/h1>/);
      assert.doesNotMatch(html, /DEBI SAKTI · PUJA &amp; KRIYA/);
      assert.doesNotMatch(html, /<h2>Kali<\/h2>/);
      assert.match(html, /<figcaption class="deity-booking-page__kali-caption">Maa Kali of Kalighat<\/figcaption>/);
      assert.ok(html.includes('For many devotees, sincere prayer serves as a divine shield—granting protection from negative forces and bringing swift relief from fear and enemy-related obstacles. Through devotion, seekers receive blessings of courage, strength, and inner power to overcome adversity, ultimately paving the way for lasting overall growth and prosperity in every aspect of life.'));
      assert.doesNotMatch(html, /The participant group options and prices above are configured\.|General demo catalogue entries are not assigned to this deity\./);
      assert.match(html, /data-puja-category="regular"/);
      assert.match(html, /data-puja-category="special"/);
      assert.match(html, /aria-pressed="true"/);
      assert.match(html, /aria-pressed="false"/);
      assert.match(html, />Regular Puja<\/button>/);
       assert.match(html, />Special Day Puja<\/button>/);
      assert.doesNotMatch(html, /Special Puja/);
      assert.doesNotMatch(html, /Select a participant option below\. Specific puja services and secure booking are not configured\./);
      assert.doesNotMatch(html, /deity-booking-special-event|DEBI SAKTI KALI PUJA 2026|Open event page/);
      assert.doesNotMatch(html, />Know Your Deity<\/a>/);
      assert.doesNotMatch(html, /class="tara-service-related"|>Know Your Deity: Kali<\/a>/);
      const regularOptions = [
        ['single', 'Single', '1 Person', '₹550/-', 1],
        ['two-persons', 'Couple', '2 Persons', '₹750/-', 2],
        ['family', 'Family', '3–4 Persons', '₹1,100/-', 4],
        ['large-family', 'Big Family', '5–6 Persons', '₹1,450/-', 6],
      ];
      for (const [id, label, peopleCount, price, capacity] of regularOptions) {
        assert.match(html, new RegExp(`data-testid="regular-puja-option-${id}"[^>]*data-devotee-capacity="${capacity}"`));
        assert.ok(html.includes(label), `Missing package name: ${label}`);
        assert.ok(html.includes(peopleCount), `Missing participant count: ${peopleCount}`);
        assert.ok(html.includes(price), `Missing participant option price: ${price}`);
      }
      assert.match(html, /data-testid="puja-date-trigger"/);
      assert.match(html, /aria-haspopup="dialog"/);
      assert.doesNotMatch(html, /data-testid="puja-date-calendar"|data-testid="puja-calendar-day-/);
      assert.doesNotMatch(html, /Date selection only; service availability and booking are not confirmed\./);
      assert.ok(
        html.indexOf('regular-puja-date-field') < html.indexOf('regular-puja-option-single'),
        'Date selector should appear before package options',
      );
      assert.doesNotMatch(html, /class="regular-puja-devotees"/);
      const bookingComponent = readFileSync('artifacts/debi-sakti/src/components/DeityPujaBookingPage.tsx', 'utf8');
      assert.match(bookingComponent, /pujaCategoryLabel = pujaCategory === 'Special' \? 'Special Day Puja' : 'Regular Puja'/);
      assert.match(bookingComponent, /handlePujaDateSelect = \(value: string\) => \{[\s\S]*?setSelectedPujaDate\(value\);[\s\S]*?if \(!isSpecialPujaDate\(value\)\) \{[\s\S]*?setPujaCategory\('Regular'\);[\s\S]*?setReviewStage\(false\);/);
      assert.match(bookingComponent, /specialDatePricingPreviewActive = selectedDateIsSpecial && selectedDateIsWithinWindow/);
      assert.match(bookingComponent, /specialDayGateActive = specialDatePricingPreviewActive && pujaCategory === 'Regular'/);
      assert.match(bookingComponent, /isReviewStage = reviewStage/);
      assert.match(bookingComponent, /!\s*isReviewStage && \(\s*<>[\s\S]*?tara-service-optional-grid/);
      assert.match(bookingComponent, /\{isReviewStage \?/);
      assert.doesNotMatch(bookingComponent, /pujaCategory === 'Regular' \|\| isReviewStage/);
      assert.match(bookingComponent, /open-review/);
      assert.match(bookingComponent, /review-back-to-edit/);
      const requestReviewStart = bookingComponent.indexOf('aria-labelledby={`${prefix}-review-request`}');
       const participantReviewStart = bookingComponent.indexOf('aria-labelledby={`${prefix}-review-participants`}');
       const sankalpReviewStart = bookingComponent.indexOf('aria-labelledby={`${prefix}-review-sankalp`}');
       const itemisedTotalStart = bookingComponent.indexOf('data-testid={`${prefix}-itemised-total`}');
       const reviewReadinessStart = bookingComponent.indexOf('<section className="booking-review__readiness"', itemisedTotalStart);
        const bookingReviewStyles = readFileSync('artifacts/debi-sakti/src/components/deity-puja-booking-page.css', 'utf8');
       assert.ok(requestReviewStart >= 0 && participantReviewStart > requestReviewStart);
       assert.ok(sankalpReviewStart > participantReviewStart && itemisedTotalStart > sankalpReviewStart);
       const requestReview = bookingComponent.slice(requestReviewStart, participantReviewStart);
       const itemisedTotal = bookingComponent.slice(itemisedTotalStart, reviewReadinessStart);
      assert.doesNotMatch(requestReview, /displayPriceForOption\(selectedPujaOption\)/);
       assert.match(itemisedTotal, /serverQuote\.package\.amount/);
       assert.match(itemisedTotal, /serverQuote\.arpanItems\.map/);
       assert.match(itemisedTotal, /serverQuote\.arpanSubtotal/);
       assert.match(itemisedTotal, /serverQuote\.sevaItems\.map/);
       assert.match(itemisedTotal, /serverQuote\.sevaSubtotal/);
       assert.match(itemisedTotal, /serverQuote\.grandTotal/);
        assert.match(itemisedTotal, /serverQuote\.package\.peopleCount/);
        assert.match(itemisedTotal, /quoteItemQuantityDescription\(item\)/);
        assert.match(itemisedTotal, /formatInr\(item\.amount\)/);
        assert.match(bookingComponent, /style: 'currency',[\s\S]*currency: 'INR',[\s\S]*minimumFractionDigits: 2,[\s\S]*maximumFractionDigits: 2/);
        assert.match(bookingComponent, /item\.quantity\} × \$\{formatInr\(item\.unitPrice\)\} each/);
       assert.match(itemisedTotal, /No separate fee or adjustment is included in this quote/);
       assert.doesNotMatch(itemisedTotal, /selectedPujaPrice|selectedArpanItems|selectedDanSevaItems|arpanSubtotal \+|danSevaSubtotal/);
       assert.doesNotMatch(bookingComponent, /aria-labelledby=\{`\$\{prefix\}-review-participation`\}|aria-labelledby=\{`\$\{prefix\}-review-arpan`\}|aria-labelledby=\{`\$\{prefix\}-review-seva`\}/);
       assert.match(bookingReviewStyles, /\.booking-review__card--total\{grid-column:1\/-1\}/);
       assert.match(bookingReviewStyles, /\.booking-review__itemised-groups\{[^}]*grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
       assert.match(bookingReviewStyles, /@media\(max-width:760px\)\{\.booking-review__itemised-groups\{grid-template-columns:minmax\(0,1fr\)\}\}/);
       assert.match(bookingReviewStyles, /\.booking-review__itemised-group \.booking-review__line-amount\{[^}]*text-align:right/);
       assert.match(bookingReviewStyles, /\.booking-review__itemised-group \.booking-review__line-amount small\{[^}]*white-space:nowrap/);
      assert.match(bookingComponent, /disabled=\{specialDayGateActive && category === 'Regular'\}/);
      assert.match(bookingComponent, /disabled=\{specialDateRequired \|\| specialDayGateActive\}/);
      assert.match(bookingComponent, /Booking controls are paused\. Change to an ordinary date, or press Special Day Puja to continue\./);
      assert.match(bookingComponent, /A marked Tuesday or Saturday requires explicitly selecting Special Day Puja, or choosing an ordinary date\./);
      assert.match(bookingComponent, /pujaCategory === 'Regular' && specialDatePricingPreviewActive/);
      assert.match(bookingComponent, /Your selected date falls on a Special Day/);
      assert.match(bookingComponent, /You have chosen a special day puja\. Press the Special Day Puja button to proceed\./);
      assert.match(bookingComponent, /data-testid="special-day-category-instruction"/);
      assert.match(bookingComponent, /active Regular Puja price/);
      assert.match(bookingComponent, /cataloguePriceFor\(offering\.price\)/);
      assert.match(bookingComponent, /specialPrice: getProvisionalSpecialDayPrice\(offering\.price\)/);
      assert.doesNotMatch(bookingComponent, /Fixed-price Arpan and Dan\/Seva items remain at their listed prices/);
      assert.doesNotMatch(bookingComponent, /'Special Puja'|"Special Puja"/);
      assert.match(bookingComponent, /<DialogContent className="puja-date-dialog">[\s\S]*?data-testid="puja-date-calendar"/);
      assert.match(bookingComponent, /data-testid="puja-date-compare"[\s\S]*?Compare/);
      assert.match(bookingComponent, /This comparison does not change your date, category, or selections/);
      assert.match(bookingComponent, /Pranami Arpan to Pujariji · minimum/);
       assert.doesNotMatch(bookingComponent, /PromotionSlot|promotion-strip|promotions\??:/);
       assert.match(bookingComponent, /className="tara-service-hero__image"/);
      assert.match(bookingReviewStyles, /\.booking-review__subtotal--segment/);
      assert.match(bookingReviewStyles, /\.booking-review__grand-total\{[^}]*background:#791540/);
      assert.match(bookingReviewStyles, /\.booking-review__grand-total strong\{[^}]*font-size:1\.3rem/);
      for (const offering of [
        'Debi Sakti Basic Arpan Basket',
        'Red Garland',
        'Mustard Oil',
        'Black Sesame Seeds, Black Urad & Mustard Oil',
        'Coconut',
        'Fruit Basket',
        'Sweet Prasad',
        'Bhog',
        'Bastra (Shari)',
        'Jeeva Seva',
        'Prasad Seva',
        'Dan/Viksha',
      ]) assert.ok(bookingComponent.includes(offering), `Rate comparison is missing ${offering}`);
      const selectionStart = bookingComponent.indexOf('id={`${prefix}-selection`}');
      const selectionEnd = bookingComponent.indexOf('id={`${prefix}-devotee-title`}', selectionStart);
      assert.doesNotMatch(bookingComponent.slice(selectionStart, selectionEnd), /regular-puja-devotees/);
      const packageBenefitsPosition = bookingComponent.indexOf('className="puja-option-dialog__benefits"');
      const devoteeTablePosition = bookingComponent.indexOf('className="regular-puja-devotees"');
      const offeringFooterPosition = bookingComponent.indexOf('className="puja-option-dialog__footer"');
      assert.ok(packageBenefitsPosition < devoteeTablePosition && devoteeTablePosition < offeringFooterPosition);
      assert.doesNotMatch(html, /Step 1 · Service selection|Choose a regular puja or service/);
       assert.match(html, /aria-label="Regular Puja participation options"/);
       assert.doesNotMatch(html, /class="promotion-strip|promotion-strip__tile|\/promotions\/kali-puja-mahalakshmi|\/promotions\/specimen-two/);
        assert.equal((html.match(/<img\b/g) ?? []).length, 1);
       assert.match(html, /src="\/visuals\/kali-profile-user\.jpg"/);
       assert.match(html, /alt="User-supplied Kali devotional image with an orange head covering, gold crown and ornaments, and red, white, yellow and pink flower garlands\."/);
       assert.match(html, /width="1086" height="1448"/);
       const editSteps = [
          'regular-puja-options',
         'Sankalp / purpose',
         'Items Delivery/ Use Details',
       ];
       for (const step of editSteps) assert.ok(html.includes(step), `Missing common booking step: ${step}`);
       for (const reviewStep of [
         'Review and booking status',
         'Request details',
         'Participant details',
         'Itemised Total',
         'Booking status',
         'Payment status',
         'Save Draft',
         'Sign in to save',
       ]) assert.ok(bookingComponent.includes(reviewStep), `Missing review or saved-draft step: ${reviewStep}`);
       assert.doesNotMatch(bookingComponent, /Submit booking request/);
      assert.doesNotMatch(html, /Step 4 · Location|Choose location and participation mode|No service-specific location or participation mode has been approved or configured\./);
        assert.doesNotMatch(html, /Date selection is available; service-specific availability and booking are not configured/);
      assert.doesNotMatch(html, /Package not configured|No approved package is available to select|Other service-specific choices, including Bidhi where applicable, are not configured/);
      assert.equal((html.match(/class="tara-service-panel" aria-labelledby="deity-booking-kali-devotee-title"/g) ?? []).length, 1);
      assert.match(html, /<h2 id="deity-booking-kali-devotee-title">Sankalp \/ purpose<\/h2>[\s\S]*<label class="tara-service-fields__wide"><span class="sr-only">Sankalp or wish<\/span><textarea rows="4" placeholder="Write your Sankalp or wish here…"/);
       assert.match(html, /<textarea rows="4" placeholder="Write your Sankalp or wish here…" aria-describedby="deity-booking-kali-sankalp-note" data-testid="deity-booking-kali-sankalp"><\/textarea><span id="deity-booking-kali-sankalp-note" class="tara-service-field-note">Not saved unless you choose Save Draft\. Saved Sankalp stays with your account draft under the privacy notice\.<\/span>/);
      assert.doesNotMatch(html, /<p id="deity-booking-kali-sankalp-note"/);
      assert.equal((html.match(/data-testid="deity-booking-kali-sankalp"/g) ?? []).length, 1);
        assert.match(bookingComponent, /sankalpText\.trim\(\) \|\| 'No Sankalp entered'/);
      assert.doesNotMatch(html, /Selected option price|The displayed price is for the selected participant option only/);
        assert.match(bookingComponent, /data-testid=\{`\$\{prefix\}-request-declaration`\}/);
        assert.match(bookingComponent, /data-testid=\{`\$\{prefix\}-draft-status`\}/);
        assert.match(bookingComponent, /data-testid="puja-save-draft"/);
        assert.match(bookingComponent, /Draft only · not submitted or confirmed/);
        assert.match(bookingComponent, /Not Paid · Payment Not Started/);
        assert.doesNotMatch(bookingComponent, /data-testid=\{\`\$\{prefix\}-submit-request\`\}/);
       assert.doesNotMatch(html, /data-testid="deity-booking-kali-pay"|>Pay<\/button>/);
       assert.doesNotMatch(html, /Approved service-specific terms are not configured/);
       assert.doesNotMatch(html, /A Living Kali Puja Experience from Kalighat|The Hindu Mission, 32B Harish Chatterjee Street|Virtual participation worldwide|Participant countries|Post-event archive|Sponsorship|Voluntary Contribution/);
      assert.doesNotMatch(html, /<form\b/);
      for (const match of html.matchAll(/<(?:input|select|textarea|button)\b[^>]*>/g)) {
        const control = match[0];
         if (control.includes('data-puja-category')) continue;
         if (control.includes('data-testid="regular-puja-option-')) continue;
          if (control.includes('data-testid="puja-date-trigger"')) continue;
          if (control.includes('data-testid="deity-booking-kali-open-review"')) continue;
         if (control.includes('data-testid="deity-booking-kali-sankalp"')) continue;
          if (control.includes('name="deity-booking-kali-arpan-destination"')) continue;
          if (control.includes('data-testid="deity-booking-kali-request-declaration"')) continue;
        assert.match(control, /\sdisabled(?:=""|\s|>)/, `Booking control must stay disabled: ${control}`);
      }
       const bookingCss = readFileSync('artifacts/debi-sakti/src/components/deity-puja-booking-page.css', 'utf8');
       assert.match(bookingCss, /#main-content:has\(\.deity-booking-page\).*height:auto;.*overflow:visible/);
       assert.doesNotMatch(bookingCss, /#main-content:has\(\.deity-booking-page\)[^}]*overflow-y:auto/);
       assert.doesNotMatch(html, /class="promotion-strip"/);
      assert.doesNotMatch(html, /data-kali-section=/);
    } else if (m.slug === 'tara') {
      assert.match(html, /data-testid="deity-booking-page-tara"/);
      assert.match(html, /Know Your Deity/);
      assert.ok(html.includes(`href="${taraKnowYourDeityPath}"`));
      assert.doesNotMatch(html, /data-tara-section="identity"/);
      assert.match(html, /src="\/visuals\/maa-tara-devotional-user\.jpg"/);
       assert.doesNotMatch(html, /class="promotion-strip"/);
      assert.match(html, /width="1086" height="1448"/);
       assert.match(html, /<figcaption>Maa Tara<\/figcaption>/);
       assert.doesNotMatch(html, /User-supplied devotional photograph identified as Maa Tara; not verified as Tarapith/);
       assert.doesNotMatch(html, /Photographer and broader publication rights remain unknown\/pending/);
    } else {
      assert.ok(html.includes(m.description));
      assert.match(html, /href="\/dash-mahavidya"/);
      assert.ok(html.includes(`<h1>${m.name}</h1>`));
      for (const field of ['Associated temples', 'Location', 'History', 'Significance', 'Gallery', 'Other information', 'Sources']) assert.ok(html.includes(field), `${path}: ${field}`);
      assert.match(html, /Content\/source verification pending/);
      assert.doesNotMatch(html, /google\.com\/maps/);
      assert.doesNotMatch(html, /<img/);
    }
    assert.ok(searchIndex.some(item => item.href === path));
  }

  const kaliPageB = render(kaliKnowYourDeityPath, true);
  const kaliIntro = "তান্ত্রিক হিন্দুধর্মের পরিমণ্ডলে আদি মহাশক্তির দশটি বিশেষ রূপ 'দশমহাবিদ্যা' নামে পরিচিত, যা সাধককে পরম জ্ঞান ও আধ্যাত্মিক মুক্তির ভিন্ন ভিন্ন পথ প্রদর্শন করে। এই দশ মহাবিদার মধ্যে প্রথম ও প্রধান হলেন স্বয়ং দেবী কালী। প্রখ্যাত তান্ত্রিক শ্লোক অনুযায়ী—“কালিকা সর্ববিদ্যানাং প্রথমা পরিকীর্তিতা” অর্থাৎ, সমস্ত ঐশ্বরিক বিদ্যার মধ্যে কালিকা হলেন আদি ও প্রধান।\nকালী' শব্দটি এসেছে 'কাল' বা সময় থেকে। তন্ত্র মতে, মহাবিশ্বের সূচনা হয়েছে সময়ের স্পন্দনের সাথে। আলো ও সৃষ্টির উদ্ভবের আগে যে পরম আদিম অন্ধকার ও শূন্যতা বিদ্যমান ছিল, দেবী কালী হলেন তারই মূর্ত প্রতীক।\nনির্বাণ তন্ত্রসহ বিভিন্ন প্রধান তন্ত্রগ্রন্থে দেবীকে পরম ব্রহ্ম বা সর্বোচ্চ সত্য বলা হয়েছে। বাকি নয়জন মহাবিদ্যাকে দেবী কালীরই বিভিন্ন রূপ বা মহাজাগতিক প্রকাশ হিসেবে গণ্য করা হয়।";
  assert.equal(kaliIntroduction, kaliIntro);
  assert.match(kaliPageB, /<h1 id="kali-opening-title">Kali<\/h1>/);
  assert.match(kaliPageB, /<h2>First Mahavidya<\/h2>/);
  assert.match(kaliPageB, /<p lang="bn" style="white-space:pre-line">/);
  assert.ok(kaliPageB.includes('তান্ত্রিক হিন্দুধর্মের পরিমণ্ডলে'));
  assert.ok(kaliPageB.includes('বাকি নয়জন মহাবিদ্যাকে দেবী কালীরই বিভিন্ন রূপ বা মহাজাগতিক প্রকাশ হিসেবে গণ্য করা হয়।'));
  assert.deepEqual(
    [...kaliPageB.matchAll(/data-kali-section="([^"]+)"/g)].map(([, section]) => section),
    ['identity', 'history-mythology', 'spiritual-significance', 'gallery', 'location', 'other-information'],
  );
  const suppliedKaliHistory = `​প্রাক-বৈদিক ও আদিবাসী সংস্কৃতি থেকে শুরু করে পৌরাণিক কাল পর্যন্ত দেবীর রূপের বিবর্তন লক্ষ্য করা যায়।
​প্রাক-বৈদিক মূল: বৈদিক সাহিত্যে (যেমন অথর্ববেদ-এ) 'কালী' নামটি অগ্নির সপ্ত জিহ্বার একটি হিসেবে উল্লিখিত হলেও, স্বতন্ত্র দেবী হিসেবে তাঁর প্রকাশ ঘটে পরবর্তীতে। গবেষকদের মতে, দক্ষিণ এশিয়ার প্রাক-আর্য ও আদিবাসী সংস্কৃতির মধ্যেই এই দেবীর আদি রূপের ধারণা নিহিত ছিল।
​পৌরাণিক গ্রন্থে আত্মপ্রকাশ: পঞ্চম থেকে ষষ্ঠ শতাব্দীর বিখ্যাত গ্রন্থ দেবী মাহাত্ম্যম্ (শ্রীশ্রীচণ্ডী)-এ দেবীর উগ্র রূপ সুপ্রতিষ্ঠিত হয়।
মহাকালী রূপ : অসুর মধু ও কৈটভ বধের সময় বিষ্ণুর যোগনিদ্রা ভঙ্গ করতে মহাকালী রূপের প্রকাশ ঘটে।
কালিকা রূপ: চণ্ড ও মুণ্ড নামক দুই অসুর সেনাপতিকে বধ করতে দেবী কৌশিকীর (দুর্গা) ললাট বা ভ্রুকুটি থেকে এক উগ্র দেবীর জন্ম হয়, যিনি চামুণ্ডা বা কালিকা নামে পরিচিত। পরবর্তীতে তিনি রক্তবীজ নামক অসুরের রক্ত মাটিতে পড়ার আগেই তা পান করে তাকে ধ্বংস করেন।
 পরবর্তীতে কালিকা পুরাণ, মহানির্বাণ তন্ত্র এবং বিভিন্ন শাক্ত দর্শন গ্রন্থে দেবীর পূজা পদ্ধতি ও তাত্ত্বিক রূপ বিস্তারিতভাবে ব্যাখ্যা করা হয়েছে।
ঐতিহাসিক ও ভাষাবিদদের মতে, 'কলকাতা' নামটির উৎপত্তি মূলত 'কালীক্ষেত্র' বা 'কালীঘাট' শব্দ থেকেই হয়েছে।`;
  const suppliedKaliSignificance = `মহাবিদ্যা হিসেবে কালী হলেন জ্ঞান শক্তির প্রতীক। তিনি ভক্তকে কেবল সাময়িক পার্থিব সুখ দেন না, বরং তাঁর জ্ঞানের খড়্গ দিয়ে মানুষের সমস্ত দুঃখের মূল কারণ—'অহংকার' ও 'ভয়' কেটে ফেলেন। কালীর সাধনা করলে মানুষ মৃত্যুর ভয়কে জয় করতে পারে, সুখ-দুঃখের দ্বৈততা থেকে মুক্ত হয় এবং জন্ম-মৃত্যুর চক্র থেকে মুক্তি বা মোক্ষ লাভ করে।
দেবী কালিকা (যিনি কালী, মহাকালী বা দক্ষিণ কালিকা নামেও পরিচিত) হলেন হিন্দুধর্মের অন্যতম প্রধান এবং অত্যন্ত শক্তিশালী এক দেবী। তিনি সময়, পরিবর্তন, সৃষ্টি এবং অহংকার ও অজ্ঞানতার সংহারকারী রূপের প্রতীক।
শাক্ত ঐতিহ্য অনুযায়ী, তিনি কেবল সংহারকর্ত্রী নন; তিনি হলেন মহাজাগতিক শক্তির উৎস (আদ্যাশক্তি) এবং পরম করুণাময়ী জননী। তিনি তাঁর ভক্তদের সব রকমের ভয় ও নেতিবাচকতা থেকে মুক্ত করে মোক্ষ বা মুক্তি প্রদান করেন।`;
  assert.equal(kaliHistoryMythology, suppliedKaliHistory);
  assert.equal(kaliSpiritualSignificance, suppliedKaliSignificance);
  const kaliHistorySection = kaliPageB
    .split('data-kali-section="history-mythology"')[1]
    .split('data-kali-section="spiritual-significance"')[0];
  const kaliSignificanceSection = kaliPageB
    .split('data-kali-section="spiritual-significance"')[1]
    .split('data-kali-section="gallery"')[0];
  const decodedKaliHistorySection = kaliHistorySection.replaceAll('&quot;', '"').replaceAll('&#x27;', "'").replaceAll('&#39;', "'");
  const decodedKaliSignificanceSection = kaliSignificanceSection.replaceAll('&quot;', '"').replaceAll('&#x27;', "'").replaceAll('&#39;', "'");
  assert.ok(decodedKaliHistorySection.includes(suppliedKaliHistory));
  assert.ok(decodedKaliSignificanceSection.includes(suppliedKaliSignificance));
  const suppliedKaliLocation = `কালীঘাট হলো ভারতের পশ্চিমবঙ্গ রাজ্যের দক্ষিণ কলকাতার একটি অন্যতম ঐতিহাসিক এবং ঘনবসতিপূর্ণ এলাকা। এটি বিশ্ববিখ্যাত কালীঘাট কালী মন্দিরের জন্য পরিচিত। এই মন্দির আদি গঙ্গার (হুগলি নদীর আদি প্রবাহ) তীরে অবস্থিত।
পিনকোড: কালীঘাট এলাকার প্রধান পিনকোড হলো ৭০০০২৬ (পার্শ্ববর্তী এলাকাভেদে ৭০০০২৫ এবং ৭০০০২৯-ও প্রযোজ্য)।`;
  assert.equal(kaliLocationDescription, suppliedKaliLocation);
  const kaliLocationSection = kaliPageB
    .split('data-kali-section="location"')[1]
    .split('data-kali-section="other-information"')[0]
    .replaceAll('&amp;', '&');
  assert.ok(kaliLocationSection.includes(suppliedKaliLocation));
  assert.match(kaliLocationSection, /Kalighat Kali Temple at coordinates 22\.52034° N, 88\.34342° E\./);
  assert.match(kaliLocationSection, /openstreetmap\.org\/export\/embed\.html\?bbox=88\.33842%2C22\.51534%2C88\.34842%2C22\.52534&layer=mapnik&marker=22\.52034%2C88\.34342/);
  assert.match(kaliLocationSection, /href="https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=22\.52034%2C88\.34342"/);
  assert.match(kaliLocationSection, /aria-label="Open Kalighat Kali Temple in Google Maps at 22\.52034° N, 88\.34342° E \(opens in a new tab\)"/);
  const suppliedKaliOtherInformationHeading = 'দশমহাবিদ্যায় কালীর গূঢ় আধ্যাত্মিক প্রতীক :';
  const suppliedKaliOtherInformationParagraphs = [
    'পৌরাণিক কাহিনীতে কালীকে যুদ্ধের ময়দানের উগ্র দেবী হিসেবে দেখানো হলেও, দশমহাবিদ্যা ঐতিহ্যে তাঁর রূপের পেছনে অত্যন্ত গভীর ও সূক্ষ্ম তান্ত্রিক তত্ত্ব লুকিয়ে রয়েছে:',
    'ঘন কৃষ্ণবর্ণ গায়ের রং: এটি অনন্ত মহাজাগতিক শূন্যতার প্রতীক, যা মহাপ্রলয়ের সময় সমগ্র সৃষ্টিকে নিজের মধ্যে গুটিয়ে নেয়। যেভাবে সমস্ত রং কালো রঙের মধ্যে মিশে যায়, ঠিক তেমনই জগতের সমস্ত নাম ও রূপ দেবী কালীর মধ্যে বিলীন হয়ে যায়।',
    'দিগম্বরী রূপ (বস্ত্রহীন): এর অর্থ হল দেবী মায়ার আবরণ মুক্ত। তিনি কোনো সামাজিক সংস্কার, জাগতিক কন্ডিশনিং বা কৃত্রিমতার ঊর্ধ্বে—তিনিই পরম ও নগ্ন সত্য।',
    'বাহান্নটি নরমুণ্ডের মালা: এই মুণ্ডগুলো আসলে সংস্কৃত বর্ণমালার (মাতৃকা) প্রতীক। এটি বোঝায় যে তিনি শব্দ, কম্পন এবং সমস্ত বিদ্যার মূল উৎস, এবং তিনিই মানুষের মিথ্যা অহংকার ও পরিচিতির সংহারক।',
    'শিবের বুকে চণ্ডী: ভগবান শিব হলেন নিষ্ক্রিয়, পরম চেতনা (Consciousness) এবং দেবী কালী হলেন গতিশীল, সক্রিয় আদি শক্তি (Energy)। শিবের স্থির দেহের ওপর কালীর নৃত্য দেখায় যে, শক্তির স্পর্শ ছাড়া চেতনা নিজে নিষ্ক্রিয় বা জড়বৎ থাকে।',
  ];
  assert.equal(kaliOtherInformationHeading, suppliedKaliOtherInformationHeading);
  assert.deepEqual(kaliOtherInformationParagraphs, suppliedKaliOtherInformationParagraphs);
  const kaliOtherInformationSection = kaliPageB
    .split('data-kali-section="other-information"')[1]
    .split('</section>')[0];
  assert.ok(kaliOtherInformationSection.includes(`<h3 lang="bn">${suppliedKaliOtherInformationHeading}</h3>`));
  for (const paragraph of suppliedKaliOtherInformationParagraphs) {
    assert.ok(kaliOtherInformationSection.includes(`<p lang="bn">${paragraph}</p>`));
  }
  assert.equal((kaliOtherInformationSection.match(/<p lang="bn"/g) ?? []).length, 5);
  assert.doesNotMatch(kaliOtherInformationSection, /Content not yet provided/);
  assert.equal((kaliPageB.match(/Content not yet provided\./g) ?? []).length, 1);
   assert.doesNotMatch(kaliPageB, /Mahavidya Owner-provided Devotional Introduction/);
   assert.equal((kaliPageB.match(/<img\b/g) ?? []).length, 1);
   assert.match(kaliPageB, /src="\/visuals\/kali-profile-user\.jpg"/);
   assert.match(kaliPageB, /alt="User-supplied Kali devotional image with an orange head covering, gold crown and ornaments, and red, white, yellow and pink flower garlands\."/);
   assert.match(kaliPageB, /width="1086" height="1448"/);
   assert.match(kaliPageB, /href="\/dash-mahavidya\/kali"[^>]*>Book Your Service/);
  assert.equal(mahavidyaMeta[kaliKnowYourDeityPath]?.title, 'Kali | Know Your Deity | DEBI SAKTI');

  const pageB = render(taraKnowYourDeityPath, true);
  assert.ok(mahavidyaMeta[taraKnowYourDeityPath]?.desc);
  assert.deepEqual(
    [...pageB.matchAll(/data-tara-section="([^"]+)"/g)].map(([, section]) => section),
    ['identity', 'temple-history', 'spiritual-significance', 'gallery', 'location', 'other-information'],
  );
  for (const heading of ['History / Mythology', 'Spiritual Significance', 'Gallery', 'Location', 'Other Relevant Information']) {
    assert.ok(pageB.includes(heading), `Page B: ${heading}`);
  }
  const identitySection = pageB
    .split('data-tara-section="identity"')[1]
    .split('data-tara-section="temple-history"')[0];
  assert.match(identitySection, /<h1 id="tara-opening-title">Maa Tara<\/h1>/);
  assert.doesNotMatch(identitySection, /Deity Identity|DEBI SAKTI ·|<figcaption|User-supplied devotional photograph identified as Maa Tara; not verified as Tarapith|Photographer and broader publication rights remain unknown\/pending|specific shrine is unverified/);
  assert.doesNotMatch(pageB, /User-supplied devotional photograph identified as Maa Tara; not verified as Tarapith|Photographer and broader publication rights remain unknown\/pending|specific shrine is unverified/);
  assert.doesNotMatch(pageB, /Location and Visitor Information/);
  assert.match(pageB, /class="tara-map-placeholder"/);
  assert.match(pageB, /Exact temple pin not verified; map preview pending location verification\./);
  assert.match(pageB, /Map preview/);
  assert.match(pageB, /Search Tarapith on a map \(place-name search; opens in a new tab\)/);
  const otherInformationSection = pageB
    .split('data-tara-section="other-information"')[1]
    .split('</section>')[0];
  assert.ok(otherInformationSection.includes('<h3 lang="bn">মা তারার বীজ মন্ত্র</h3>'));
  assert.ok(otherInformationSection.includes(`<blockquote class="tara-mantra" lang="bn">${taraOwnerSource.bijaMantra}</blockquote>`));
  assert.ok(otherInformationSection.includes('<h3 lang="bn">মা তারার ধ্যান মন্ত্র</h3>'));
  assert.ok(otherInformationSection.includes(`<pre class="tara-mantra tara-dhyana" lang="bn">${taraOwnerSource.dhyanaMantra}</pre>`));
  for (const form of taraOwnerSource.eightForms) {
    assert.ok(!otherInformationSection.includes(form), `Retired form list item remains: ${form}`);
  }
  const spiritualSection = pageB
    .split('data-tara-section="spiritual-significance"')[1]
    .split('data-tara-section="gallery"')[0];
  const decodedSpiritualSection = spiritualSection.replaceAll('&quot;', '"');
  const suppliedSignificance = 'বাংলায় দেবী তারা বা মা তারা হিন্দু ধর্ম, বিশেষ করে তান্ত্রিক সাধনা এবং শাক্তধর্মে এক অত্যন্ত গুরুত্বপূর্ণ ও প্রভাবশালী শক্তিপীঠের দেবী। হিন্দু ধর্মে দশমহাবিদ্যার দ্বিতীয় রূপ হলেন দেবী তারা। কালীর মতোই তিনি উগ্রা, প্রক্ষোভহীন এবং মহাশক্তির প্রতীক। তান্ত্রিক সাধনায় তাঁকে জ্ঞানের দেবী বলা হয়, যিনি ভক্তদের সংসারের অন্ধকার ও মায়া থেকে মুক্ত করেন। "তারিণী" অর্থ যিনি উদ্ধার করেন; সেই অনুসারে তিনি বিপদ ও সংসার সাগর থেকে উদ্ধারকর্ত্রী। দেবী তাঁর ভক্তদের যেকোনো উগ্র বা ভীষণ বিপদ থেকে রক্ষা করেন, তাই তাঁর আরেক নাম উগ্রতারা।';
  assert.ok(decodedSpiritualSection.includes(`<p lang="bn">${suppliedSignificance}</p>`));
  assert.doesNotMatch(decodedSpiritualSection, /Content not yet provided/);
  const gallerySection = pageB
    .split('data-tara-section="gallery"')[1]
    .split('data-tara-section="location"')[0];
  assert.equal((gallerySection.match(/class="tara-gallery-item"/g) ?? []).length, 8);
  assert.equal((gallerySection.match(/<img\b/g) ?? []).length, 8);
  assert.equal((gallerySection.match(/loading="eager"/g) ?? []).length, 8);
  for (const title of [
    'Temple exterior / entrance',
    'Maa Tara / deity',
    'Temple sanctum',
    'Puja and offerings',
    'Temple premises / courtyard',
    'Religious ceremony',
    'Pilgrims / devotees',
    'Temple surroundings',
  ]) assert.ok(gallerySection.includes(title), `Missing gallery tile: ${title}`);
  assert.match(gallerySection, /Temporary gallery visuals for layout review only/);
  assert.match(gallerySection, /none of these images are verified photographs of Tarapith/);
  assert.match(pageB, /google\.com\/maps/);
  assert.match(pageB, /src="\/visuals\/maa-tara-devotional-user\.jpg"/);
});

test('Kali Puja 2026 event retains its separate route, event sections, and return path to regular puja services', () => {
  const appSource = readFileSync('artifacts/debi-sakti/src/App.tsx', 'utf8');
  assert.match(appSource, /if\(path===eventPath\) return <EventPage\/>/);
  assert.match(appSource, /href="\/dash-mahavidya\/kali">REGULAR MAA KALI PUJA SERVICES/);
  for (const section of ['schedule', 'participate', 'viksha', 'sponsorship', 'live', 'prayer']) {
    assert.match(appSource, new RegExp(`id="${section}"`));
  }
  assert.match(appSource, /if\(path===`\$\{eventPath\}\/live`\) return <LivePreview\/>/);
  assert.match(appSource, /'\/events\/debi-sakti-kali-puja-2026'/);
});

test('Debis order is exact and main-menu and tile share the canonical Dash Mahavidya route', () => {
  assert.deepEqual(devis, ['Durga', 'Dash Mahavidya', 'Maa Bhavatarini', 'Neel Saraswati', 'Adya Maa', 'Annapurna', 'Ganga', 'Lakshmi', 'Saraswati', 'Jagaddhatri', 'Manasha']);
  assert.deepEqual(deviTiles.map(tile => tile.name), devis);
  const tile = deviTiles.find(tile => tile.name === 'Dash Mahavidya')!;
  assert.equal(tile.href, '/dash-mahavidya');
  assert.ok(navItems.some(([name, href]) => name === tile.name && href === tile.href));
  const bhavatarini = deviTiles.find(item => item.name === 'Maa Bhavatarini')!;
  assert.equal(bhavatarini.href, '/devis/bhavatarini');
  assert.ok(directory.some(item => item.name === 'Maa Bhavatarini' && item.href === bhavatarini.href));
  assert.ok(searchIndex.some(item => item.name === 'Maa Bhavatarini' && item.href === bhavatarini.href));
  for (const name of ['Durga', 'Annapurna', 'Lakshmi', 'Saraswati', 'Jagaddhatri']) {
    assert.equal(deviTiles.find(item => item.name === name)?.href, directory.find(item => item.name === name)?.href);
  }
  for (const name of ['Kali', 'Tara', 'Chandi', 'Parvati', 'Lalita']) assert.ok(directory.some(item => item.name === name && item.href.startsWith('/devis/')));
});

test('Adyapeath is linked in Sacred Temples with supplied facts and separate institutional identity', () => {
  assert.ok(phaseOnePaths.includes('/temples/adyapeath'));
  assert.match(render('/sacred-temples'), /href="\/temples\/adyapeath"/);
  const html = render('/temples/adyapeath');
  for (const fact of ['Adyapeath', 'Adya Maa', 'a divine form of Maa Kali', 'Dakshineswar, Kolkata, West Bengal', 'not the same institution']) assert.ok(html.includes(fact));
  for (const field of ['History', 'Significance', 'Gallery', 'Other information']) assert.ok(html.includes(field));
  assert.match(html, /maps\/dir\/\?api=1/);
  assert.match(html, /No coordinates/);
  assert.doesNotMatch(html, /<img/);
});

test('Temple banner appears only on the Temple button destination, above existing temple entries', () => {
  const sacredTemples = render('/sacred-temples');
  const legacyTempleDirectory = render('/temples');
  const bannerPosition = sacredTemples.indexOf('class="sacred-temples-banner"');
  const listingPosition = sacredTemples.indexOf('class="p1-grid"');

  assert.ok(bannerPosition >= 0 && listingPosition > bannerPosition);
  assert.match(sacredTemples, /src="\/visuals\/sacred-temples-banner-user\.jpg"/);
  assert.match(sacredTemples, /src="\/visuals\/sacred-temples-banner-title-panel-theme-overlay\.webp"/);
  assert.doesNotMatch(legacyTempleDirectory, /sacred-temples-banner/);
  assert.match(legacyTempleDirectory, /<div class="page-hero">/);
});

test('Temple banner uses the byte-identical upload and preserves its natural dimensions', () => {
  const html = render('/sacred-temples');
  const asset = assetManifest.find(item => item.filename === '/visuals/sacred-temples-banner-user.jpg');
  const overlay = assetManifest.find(item => item.filename === '/visuals/sacred-temples-banner-title-panel-theme-overlay.webp');

  assert.ok(asset);
  assert.ok(overlay);
  assert.match(html, /alt="User-supplied Temple banner artwork\."/);
  assert.match(html, /src="\/visuals\/sacred-temples-banner-title-panel-theme-overlay\.webp" alt="" aria-hidden="true"/);
  assert.match(html, /width="2096" height="1184"/);
  assert.deepEqual(
    readFileSync('artifacts/debi-sakti/public/visuals/sacred-temples-banner-user.jpg'),
    readFileSync('attached_assets/Meta_AI_886262056_2258280141767733_5282109962546325453_n_2026_1793637431433.webp'),
  );
  assert.deepEqual(asset.pixels, { width: 2096, height: 1184 });
  assert.deepEqual(overlay.pixels, asset.pixels);
  assert.deepEqual(overlay.permittedPages, ['/sacred-temples: title-panel color overlay only']);
});

test('Kalighat Temple page uses the supplied full-frame banner only on its detail route', () => {
  const html = render('/temples/kalighat-temple');
  const otherTemple = render('/temples/tarakeswar');
  const templeDirectory = render('/temples');
  const banner = assetManifest.find(item => item.filename === '/visuals/kalighat-temple-page-banner-user.webp');
  const bannerPosition = html.indexOf('class="kalighat-temple-page-banner"');
  const pageTitlePosition = html.indexOf('<h1 class="sr-only">Kalighat Temple</h1>');
  const styles = readFileSync('artifacts/debi-sakti/src/phase-one/phase-one.css', 'utf8');

  assert.ok(banner);
  assert.ok(bannerPosition >= 0 && pageTitlePosition > bannerPosition);
  assert.match(html, /src="\/visuals\/kalighat-temple-page-banner-user\.webp"/);
  assert.match(html, /alt="User-supplied illustrative banner labeled “Kalighat Kali Temple”; actual site depiction is unverified\."/);
  assert.match(html, /width="2096" height="1184"/);
  assert.doesNotMatch(otherTemple, /kalighat-temple-page-banner-user/);
  assert.doesNotMatch(templeDirectory, /kalighat-temple-page-banner-user/);
  assert.deepEqual(
    readFileSync('artifacts/debi-sakti/public/visuals/kalighat-temple-page-banner-user.webp'),
    readFileSync('attached_assets/0_13877_1793736133141.webp'),
  );
  assert.deepEqual(banner.pixels, { width: 2096, height: 1184 });
  assert.deepEqual(banner.permittedPages, ['/temples/kalighat-temple: page banner only']);
  assert.match(styles, /\.kalighat-temple-page-banner img\{[^}]*object-fit:contain/);
});

test('Kalighat Temple page hides the banner-adjacent hero copy and retains its association tile', () => {
  const kalighat = render('/temples/kalighat-temple');
  const tarakeswar = render('/temples/tarakeswar');

  assert.match(kalighat, /aria-label="Associated temples \/ deity"/);
  assert.match(tarakeswar, /Associated temples \/ deity/);
  assert.match(kalighat, /<h1 class="sr-only">Kalighat Temple<\/h1>/);
  assert.doesNotMatch(kalighat, /DEBI SAKTI · Explore/);
  assert.doesNotMatch(kalighat, /<h1>Kalighat Temple<\/h1>/);
  assert.doesNotMatch(kalighat, /Temple · Kalighat, Kolkata, West Bengal/);
  assert.doesNotMatch(kalighat, /Prototype content\. Histories and significance are pending editorial and source verification\./);
  for (const field of ['Location', 'History', 'Significance', 'Gallery', 'Other information', 'Sources and attribution']) {
    assert.ok(kalighat.includes(field), `Kalighat page lost the ${field} section`);
  }
  assert.match(kalighat, /src="\/visuals\/kalighat-temple-page-banner-user\.webp"/);
});

test('Significant Temples follows Sacred Temples and is curated without an invented selection', () => {
  const index = navItems.findIndex(([, href]) => href === '/sacred-temples');
  assert.deepEqual(navItems[index + 1], ['Significant Temples', '/significant-temples']);
  const html = render('/significant-temples');
  assert.match(html, /Content being curated/);
  assert.match(html, /Temple-page structure ready/);
  assert.match(html, /href="\/sacred-temples"/);
  assert.doesNotMatch(html, /href="\/temples\//);
});

test('common Book Your Puja Arpan step shows the package-specific basket offer and saved paid quantities', () => {
  const component = readFileSync('artifacts/debi-sakti/src/components/DeityPujaBookingPage.tsx', 'utf8');
  const styles = readFileSync('artifacts/debi-sakti/src/components/deity-puja-booking-page.css', 'utf8');
  const basicArpanMarkup = component.match(/<section className="puja-arpan-offering" aria-label="Basic Arpan Basket offering">([\s\S]*?)<\/section>/)?.[1];
  const pranamiMarkup = component.match(/<section className="puja-arpan-offering" aria-label="Pranami Arpan contribution">([\s\S]*?)<\/section>/)?.[1];
  assert.ok(basicArpanMarkup, 'Basic Arpan Basket section remains available');
  assert.ok(pranamiMarkup, 'Pranami Arpan section remains available');
  assert.match(basicArpanMarkup, /<img[\s\S]*?src="\/visuals\/debi-sakti-basic-arpan-basket-user\.jpg"[\s\S]*?alt="User-supplied DEBI SAKTI Basic Arpan Basket artwork with embedded title"[\s\S]*?data-testid="puja-arpan-basic-image"/);
  assert.match(styles, /\.puja-arpan-offering__image--artwork\{[^}]*aspect-ratio:16\/7[^}]*object-fit:contain/);
  assert.doesNotMatch(basicArpanMarkup, /<h2[^>]*>Debi Sakti Basic Arpan Basket<\/h2>/);
  assert.doesNotMatch(basicArpanMarkup, /Artwork slot/);
  assert.match(basicArpanMarkup, /Stated worth Rs\.275\/-/);
  assert.match(basicArpanMarkup, /Single and Couple packages do not include a complimentary basket/);
  assert.match(basicArpanMarkup, /data-testid="puja-arpan-basic-quantity"/);
  assert.doesNotMatch(basicArpanMarkup, /type="checkbox"/);
  assert.match(pranamiMarkup, /<img[\s\S]*?src="\/visuals\/pranami-arpan-pujariji-user\.jpg"[\s\S]*?data-testid="puja-arpan-pranami-image"/);
  assert.doesNotMatch(pranamiMarkup, /<h2[^>]*>Pranami Arpan to Pujariji<\/h2>/);
   assert.match(pranamiMarkup, /Min\. \{formatRupees\(pranamiMinimum\)\}/);
  assert.match(styles, /\.puja-arpan-offering__image--artwork\{[^}]*aspect-ratio:16\/7;[^}]*object-fit:contain/);
  assert.match(styles, /\.puja-arpan-offering__image\{[^}]*aspect-ratio:16\/7/);
  assert.match(component, /src="\/visuals\/arpan-red-garland-user\.jpg"[\s\S]*?alt="User-supplied Red Garland artwork with embedded title"[\s\S]*?data-testid="puja-arpan-red-garland-image"/);
  assert.match(component, /src="\/visuals\/arpan-mustard-oil-user\.jpg"[\s\S]*?alt="User-supplied Mustard Oil Arpan artwork with embedded title"[\s\S]*?data-testid="puja-arpan-mustard-oil-image"/);
  assert.match(component, /src="\/visuals\/arpan-black-sesame-urad-oil-user\.jpg"[\s\S]*?alt="User-supplied Black Sesame Seeds, Black Urad and Mustard Oil Arpan artwork with embedded title"[\s\S]*?data-testid="puja-arpan-black-sesame-urad-oil-image"/);
  assert.match(component, /src="\/visuals\/arpan-coconut-user\.jpg"[\s\S]*?alt="User-supplied Arpan Coconut artwork with embedded title"[\s\S]*?data-testid="puja-arpan-coconut-image"/);
  assert.match(component, /src="\/visuals\/arpan-fruit-basket-user\.jpg"[\s\S]*?alt="User-supplied Arpan Fruits artwork with embedded title"[\s\S]*?data-testid="puja-arpan-fruit-basket-image"/);
  assert.match(component, /src="\/visuals\/arpan-sweet-prasad-user\.jpg"[\s\S]*?alt="User-supplied Arpan Sweets artwork with embedded title"[\s\S]*?data-testid="puja-arpan-sweet-prasad-image"/);
  assert.match(component, /src="\/visuals\/arpan-bhog-user\.jpg"[\s\S]*?alt="User-supplied Arpan Bhog artwork with embedded title"[\s\S]*?data-testid="puja-arpan-bhog-image"/);
  assert.match(component, /src="\/visuals\/arpan-bastra-shari-user\.jpg"[\s\S]*?alt="User-supplied Arpan Bastra artwork with embedded title"[\s\S]*?data-testid="puja-arpan-bastra-shari-image"/);
  assert.match(component, /const hasArtworkTitle = \[[\s\S]*?'red-garland',[\s\S]*?'mustard-oil',[\s\S]*?'black-sesame-urad-oil',[\s\S]*?'coconut',[\s\S]*?'fruit-basket',[\s\S]*?'sweet-prasad',[\s\S]*?'bhog',[\s\S]*?'bastra-shari',[\s\S]*?\]\.includes\(offering\.id\)/);
  assert.match(component, /\{!hasArtworkTitle && \([\s\S]*?<h2 id=\{titleId\}>/);
  assert.match(component, /id: 'sweet-prasad', name: 'Sweet Prasad', price: 250/);
  assert.match(component, /id: 'bhog', name: 'Bhog', price: 350/);
  assert.match(component, /id: 'bastra-shari', name: 'Bastra \(Shari\)', price: 950/);
  assert.match(component, /id: 'jeeva-seva', name: 'Jeeva Seva', price: 250/);
  assert.match(component, /id: 'prasad-seva', name: 'Prasad Seva', price: 950/);

  for (const text of [
    'Add Arpan to your Puja',
    'DEBI SAKTI Basic Arpan Basket',
    'DEBI SAKTI Basic Arpan Basket · complimentary with Family/Big Family; paid otherwise',
    'basicArpanQuantity',
    'additionalArpanQuantities',
    'Stated worth Rs.275/-',
    'Single and Couple packages do not include a complimentary basket.',
    'a) flowers mostly red hibiscus, marigold &amp; Bilva Patra.',
    'b) Incense &amp; Diya',
    'c) Red dye and Vermilion (Alta &amp; Sindoor)',
    'd) Prasad',
    'Pranami Arpan to Pujariji',
    'This contribution helps Pujariji to earn his livelihood',
    'Min. {formatRupees(pranamiMinimum)}',
    'Delivered to you',
    'Offer at Temple',
    'Distressed People',
    'Red Garland',
    'Mustard Oil',
    'Black Sesame Seeds, Black Urad & Mustard Oil',
    'Coconut',
    'Fruit Basket',
    'Contains five number of fruits including Coconut',
    'Sweet Prasad',
    'Bhog',
    'Bastra (Shari)',
    'price: 150',
    'price: 250',
    'price: 350',
    'price: 950',
    'Items Delivery/ Use Details',
    'Grand Total',
    'Preference only. No recipient details or delivery fee are collected in this draft.',
    'Choose Your Dan/Seva',
    'Jeeva Seva',
    'Prasad Seva',
    'Dan/ Viksha',
    'cataloguePriceFor(fixedDanSevaOfferings[0].price)',
    'cataloguePriceFor(fixedDanSevaOfferings[1].price)',
    'Enter contribution amount',
    'Save a draft to your account.',
    'Save Draft',
    'confirm puja or date availability, issue a booking reference, or take payment.',
    'I confirm these details are correct.',
    'I have read and consent to the Saved Puja Drafts Privacy Notice above.',
    'Arpan subtotal',
    'Seva subtotal',
    'No Arpan selected',
    'No Seva selected',
    'Continue opens the Dan/Seva selection step only; no booking or payment is submitted.',
    'DEBI SAKTI Basic Arpan Basket · complimentary with Family/Big Family; paid otherwise',
  ]) assert.ok(component.includes(text), `Missing approved Arpan content: ${text}`);
  assert.doesNotMatch(component, /Submit booking request/);

  assert.match(component, /const \[basicArpanQuantity, setBasicArpanQuantity\] = useState\(0\)/);
  assert.match(component, /useState<Partial<Record<AdditionalFixedArpanOfferingId, number>>>\(\{\}\)/);
  assert.match(component, /additionalFixedArpanOfferings[\s\S]*\.filter\(offering => \(additionalArpanQuantities\[offering\.id\] \?\? 0\) > 0\)/);
  assert.match(component, /quantity: basicArpanQuantity \+ basicArpanComplimentaryQuantity/);
  assert.match(component, /complimentaryQuantity: basicArpanComplimentaryQuantity/);
  assert.match(component, /basicArpanQuantity \* basicArpanExtraPriceFor/);
  assert.match(component, /basicArpanQuantity,/);
  assert.match(component, /additionalArpanQuantities: Object\.fromEntries/);
  const itemisedReviewStart = component.indexOf('data-testid={`${prefix}-itemised-total`}');
  const reviewReadinessStart = component.indexOf('<section className="booking-review__readiness"', itemisedReviewStart);
  const itemisedReview = component.slice(itemisedReviewStart, reviewReadinessStart);
  assert.ok(itemisedReviewStart >= 0 && reviewReadinessStart > itemisedReviewStart, 'Review has one consolidated itemised total');
  assert.match(itemisedReview, /serverQuote\.package\.amount/);
  assert.match(itemisedReview, /serverQuote\.arpanItems\.map/);
  assert.match(itemisedReview, /serverQuote\.arpanSubtotal/);
  assert.match(itemisedReview, /serverQuote\.sevaItems\.map/);
  assert.match(itemisedReview, /serverQuote\.sevaSubtotal/);
  assert.match(itemisedReview, /serverQuote\.grandTotal/);
  assert.doesNotMatch(itemisedReview, /selectedPujaPrice|selectedArpanItems|selectedDanSevaItems/);
  assert.match(component, /Amount-based contribution; a product quantity does not apply/);
  assert.match(component, /enteredPranamiAmount !== null && pranamiAmountValid[\s\S]*name: 'Pranami Arpan to Pujariji'/);
  assert.match(component, /const arpanSubtotal = selectedArpanItems\.reduce/);
  assert.match(component, /const arpanTotal = selectedPujaPrice[\s\S]*\+ arpanSubtotal/);
  assert.match(component, /const handleSaveDraft = async \(\)(?:: Promise<string \| null>)? => \{/);
  assert.match(component, /fetch\(savedDraftId[\s\S]*method: savedDraftId \? 'PATCH' : 'POST'/);
   assert.match(component, /if \(!parseCalendarDate\(selectedPujaDate\)\)/);
   assert.match(component, /!isWithinPujaBookingWindow\(selectedPujaDate, minimumPujaDate, maximumPujaDate\)/);
    assert.match(component, /if \(pujaCategory === 'Special' && specialDateRequired\)/);
   assert.match(component, /getProvisionalSpecialDayPrice\(regularPrice\)/);
  assert.match(component, /Complete each participant’s name and relationship/);
  assert.match(component, /Select a Common Gotra, or choose “Don’t Know” if it is unknown/);
  assert.match(component, /Used for every participant in the priest’s Sankalp unless an individual override is selected/);
  assert.match(component, /gotraOverride: person\.gotraOverride \|\| null/);
  assert.match(component, /gotraOverrideOther: person\.gotraOverrideOther/);
  assert.match(component, /restorePujaGotraState\([\s\S]*?data\.commonGotra/);
  assert.match(component, /setRequestDeclarationAccepted/);
  assert.doesNotMatch(component, /paymentNoticeVisible|setPaymentNoticeVisible|data-testid=\{\`\$\{prefix\}-pay\`\}/);
  assert.doesNotMatch(component, /11\. Pranami Arpan to Pujariji|additionalPranamiAmount|additional-pranami/);
  assert.match(component, /function SummaryOfferingList/);
  assert.match(component, /item\.artworkSrc \?/);
  assert.match(component, /artwork has not been supplied/);
  assert.match(component, /<SummaryOfferingList items=\{selectedArpanItems\}/);
  assert.match(component, /<SummaryOfferingList items=\{selectedDanSevaItems\}/);
  assert.match(component, /src="\/visuals\/jeeva-seva-user\.jpg"[\s\S]*?alt="User-supplied Jeeva Seva artwork with embedded title"[\s\S]*?data-testid="puja-seva-jeeva-image"/);
  assert.doesNotMatch(component, /<h2 id="puja-seva-jeeva-title">1\. Jeeva Seva<\/h2>/);
  assert.match(component, /aria-label="Select Jeeva Seva"[\s\S]*?data-testid="puja-seva-jeeva-toggle"/);
   assert.match(component, /aria-label="Prasad Seva offering"[\s\S]*?src="\/visuals\/prasad-seva-user\.jpg"[\s\S]*?alt="User-supplied Anna Seva artwork with embedded title, shown in the Prasad Seva slot"[\s\S]*?data-testid="puja-seva-prasad-image"[\s\S]*?formatRupees\(cataloguePriceFor\(fixedDanSevaOfferings\[1\]\.price\)\)[\s\S]*?aria-label="Select Prasad Seva"/);
  assert.doesNotMatch(component, /<h2 id="puja-seva-prasad-title">2\. Prasad Seva<\/h2>/);
  assert.match(component, /src="\/visuals\/dan-viksha-user\.jpg"[\s\S]*?alt="User-supplied Dan\/Viksha artwork with embedded title"[\s\S]*?data-testid="puja-seva-dan-image"[\s\S]*?<h2 id="puja-seva-dan-title">3\. Dan\/ Viksha<\/h2>[\s\S]*?data-testid="puja-seva-dan-amount"/);
  assert.match(component, /isSelected \? ' is-selected' : ''/);
  assert.match(component, /type="radio"[\s\S]*name=\{\`\$\{prefix\}-arpan-destination\`\}[\s\S]*selectArpanFulfilment/);
  assert.doesNotMatch(component, /Selected option price|The displayed price is for the selected participant option only/);
  assert.doesNotMatch(component, /regular-puja-checkout|pay-unavailable|booking-unavailable/);
  assert.match(component, /label: 'Couple', peopleCount: '2 Persons'/);
  assert.match(component, /label: 'Big Family', peopleCount: '5–6 Persons'/);
  assert.doesNotMatch(component, /Offer at Temple and Distressed People|arpan-fulfilment/);
  assert.match(component, /setDialogStep\('seva'\)[\s\S]*puja-arpan-continue-seva/);
  assert.match(component, /setDialogStep\('arpan'\)[\s\S]*puja-seva-back/);
  assert.match(component, /<legend>Arpan<\/legend>[\s\S]*selectedArpanItems\.length > 0[\s\S]*<SummaryOfferingList items=\{selectedArpanItems\}/);
  assert.match(component, /<legend>Seva<\/legend>[\s\S]*selectedDanSevaItems\.length > 0[\s\S]*<SummaryOfferingList items=\{selectedDanSevaItems\}/);
  assert.doesNotMatch(component, /Options are not configured\.|Choose Arpan · unavailable|Choose Seva · unavailable/);
  assert.doesNotMatch(component, /Selected puja package/);
   assert.match(component, /<legend>Participation<\/legend>[\s\S]*selectedPujaOption\.label[\s\S]*displayPriceForOption\(selectedPujaOption\)/);
  assert.match(component, /const \[completedPujaOptionId, setCompletedPujaOptionId\] = useState<PujaDetailsOptionId \| null>\(null\)/);
  assert.match(component, /setCompletedPujaOptionId\(detailsDialogOptionId\)/);
  assert.match(component, /completedPujaOptionId === selectedPujaOptionId/);
  assert.match(component, /data-testid="regular-puja-participant-summary"/);
  assert.match(component, /entry\.name\.trim\(\) \|\| '—'[\s\S]*?relationshipFor\(entry\)\.trim\(\) \|\| '—'[\s\S]*?effectiveGotraFor\(entry\) \|\| '—'/);
  assert.doesNotMatch(component, /The participant group options and prices above are configured\./);
  assert.ok(
    component.indexOf('data-testid="regular-puja-participant-summary"')
      > component.indexOf('data-testid={`regular-puja-option-${option.id}`}'),
    'Participant details should appear below the package buttons',
  );
  assert.match(component, /regular-puja-summary__grand-total--booking[\s\S]*Grand Total[\s\S]*formattedFinalTotal/);
  assert.doesNotMatch(component, /No approved package is available to select|Package not configured|Other service-specific choices, including Bidhi where applicable, are not configured/);
  assert.ok(
    component.indexOf('regular-puja-summary__grand-total--booking')
      > component.indexOf('<legend>Seva</legend>'),
    'Grand Total should follow the Seva summary section',
  );
   assert.equal((component.match(/<h3 id=\{`\$\{prefix\}-selected-summary-title`\}>Items Delivery\/ Use Details<\/h3>/g) ?? []).length, 1);
   assert.doesNotMatch(component, /Puja and Arpan summary|Arpan destination/);
  assert.ok(
      component.indexOf('>Items Delivery/ Use Details</h3>') > component.indexOf('<span>Grand Total</span>')
        && component.indexOf('>Items Delivery/ Use Details</h3>') < component.indexOf('Step 3 · Purpose'),
     'Items Delivery/ Use Details should appear between Grand Total and Step 3',
  );
  assert.doesNotMatch(
    component,
    /\{selectedPujaOption && \([\s\S]{0,500}Items Delivery\/ Use Details/,
    'Items Delivery/ Use Details should not depend on package selection',
  );
  assert.match(component, /const \[jeevaSevaSelected, setJeevaSevaSelected\] = useState\(false\)/);
  assert.match(component, /const \[prasadSevaSelected, setPrasadSevaSelected\] = useState\(false\)/);
  assert.match(component, /type="number"[\s\S]*min="0"[\s\S]*step="0\.01"[\s\S]*setDanVikshaAmount/);
  assert.match(component, /const finalTotal = arpanTotal \+ danSevaSubtotal/);
   assert.match(component, /disabled=\{specialDayGateActive \|\| !danVikshaAmountValid\}[\s\S]*setDetailsDialogOptionId\(null\)/);
  assert.doesNotMatch(component, /setPaymentNoticeVisible|Payment is not configured/);
  assert.match(component, /data-testid="puja-arpan-basic-quantity"/);
  assert.match(component, /data-testid=\{`puja-arpan-quantity-\$\{offering\.id\}`\}/);
  assert.match(component, /data-testid=\{`puja-arpan-quantity-\$\{offering\.id\}`\}/);
  assert.match(component, /setAdditionalArpanQuantities\(current => \(\{/);
   assert.match(component, /type="number"[\s\S]*min=\{pranamiMinimum\}[\s\S]*value=\{pranamiAmount\}[\s\S]*setPranamiAmount/);
  assert.match(component, /aria-invalid=\{!pranamiAmountValid\}[\s\S]*onInvalid/);
  assert.doesNotMatch(component, /Leave blank if you do not wish to add this offering|Optional amount|puja-arpan-offering__optional|Punariji/);
  assert.match(component, /enteredPranamiAmount !== null && pranamiAmountValid[\s\S]*amount: enteredPranamiAmount/);
  assert.match(component, /const arpanTotal = selectedPujaPrice[\s\S]*arpanSubtotal/);
  assert.match(component, /getBoundingClientRect\(\)[\s\S]*setArpanDialogBounds/);
  assert.match(component, /Selection only · no payment has been made\./);
  assert.match(styles, /\.puja-option-dialog--flow\{[^}]*max-height:min\(88dvh,660px\)[^}]*grid-template-rows:auto minmax\(0,1fr\) auto[^}]*overflow:hidden/);
  assert.match(styles, /\.puja-arpan-page__scroll\{[^}]*min-height:0[^}]*overflow-y:auto/);
  assert.match(styles, /\.puja-arpan-page__segment\{display:grid;gap:11px\}/);
  assert.match(styles, /\.puja-arpan-offering--selectable\.is-selected/);
  assert.match(styles, /\.regular-puja-summary__grand-total/);
  assert.match(styles, /\.puja-arpan-page__total\{[^}]*background:#791540/);
  assert.match(styles, /\.puja-arpan-page__total\{[^}]*padding:6px 20px/);
  assert.match(styles, /\.puja-arpan-page__total--seva \.puja-arpan-page__total-amount/);
  assert.match(styles, /\.regular-puja-option__people-count/);
});

test('saved puja draft actions resume the correct deity booking editor and preserve the draft id', () => {
  const savedDraftsPage = readFileSync('artifacts/debi-sakti/src/components/SavedPujaDraftsPage.tsx', 'utf8');
  const bookingPage = readFileSync('artifacts/debi-sakti/src/components/DeityPujaBookingPage.tsx', 'utf8');
  assert.match(savedDraftsPage, /const BOOKING_ROUTE_BY_DEITY: Record<PujaDeitySlug, string>/);
  assert.match(savedDraftsPage, /kali: ["']\/dash-mahavidya\/kali["']/);
  assert.match(savedDraftsPage, /tara: ["']\/dash-mahavidya\/tara["']/);
  assert.match(savedDraftsPage, /bhavatarini: ["']\/devis\/bhavatarini["']/);
  assert.match(savedDraftsPage, /adya: ["']\/devis\/adya\/service["']/);
  assert.match(savedDraftsPage, /href=\{`\$\{BOOKING_ROUTE_BY_DEITY\[draft\.data\.deitySlug\]\}\?draftId=\$\{encodeURIComponent\(draft\.id\)\}`\}/);
  assert.match(savedDraftsPage, /href=\{KALI_BOOKING_ROUTE\}/);
  assert.match(bookingPage, /new URLSearchParams\(search\)\.get\('draftId'\)/);
  assert.match(bookingPage, /shouldLoadOwnedPujaDraft\(currentUserId, draftId, loadedDraftKey\.current\)/);
  assert.match(bookingPage, /setSavedDraftId\(draft\.id\);[\s\S]*setReviewStage\(true\);/);
  assert.match(bookingPage, /data-testid=\{\`\$\{prefix\}-review-back-to-edit\`\}[\s\S]*Edit this draft/);
  assert.match(bookingPage, /onClick=\{\(\) => \{\s*setReviewStage\(false\);/);
  assert.match(bookingPage, /method: savedDraftId \? 'PATCH' : 'POST'/);
  assert.doesNotMatch(bookingPage, /if \(!draftId \|\| draftOwnerUserId\.current === currentUserId\) return/);
  assert.match(bookingPage, /setSelectedParticipantCount\(data\.participants\.length\)/);
  assert.match(bookingPage, /participants: participantSummaryRows\.map/);
  assert.doesNotMatch(bookingPage, /deliveryAddress|Delivery Destination Details/);
});

test('resumed puja review edit actions target each matching editor section or popup step', () => {
  const bookingPage = readFileSync('artifacts/debi-sakti/src/components/DeityPujaBookingPage.tsx', 'utf8');
  for (const segment of ['booking-details', 'participation', 'participants', 'delivery', 'sankalp', 'arpan', 'seva']) {
    assert.ok(
      bookingPage.includes(`navigateFromReviewToEditor('${segment}')`),
      `Review tile should navigate to the ${segment} editor`,
    );
  }
  assert.match(bookingPage, /const selectedOption = regularPujaOptions\.find\(option => option\.id === destination\.packageId\);[\s\S]*setDetailsDialogOptionId\(selectedOption\.id\);[\s\S]*setDialogStep\(destination\.step\);/);
  const navigationHandler = bookingPage
    .slice(bookingPage.indexOf('const navigateFromReviewToEditor'), bookingPage.indexOf('const buildDraftData'));
  assert.doesNotMatch(navigationHandler, /setBasicArpanQuantity|setAdditionalArpanQuantities|setJeevaSevaSelected|setPrasadSevaSelected|setDanVikshaAmount|setDevoteeDetails/);
  assert.deepEqual(
    resolvePujaReviewEditorDestination('booking-details', 'kali', 'family'),
    { kind: 'section', sectionId: 'kali-selection' },
  );
  assert.deepEqual(
    resolvePujaReviewEditorDestination('participation', 'kali', 'family'),
    { kind: 'section', sectionId: 'kali-selection' },
  );
  assert.deepEqual(
    resolvePujaReviewEditorDestination('participants', 'kali', 'family'),
    { kind: 'dialog', packageId: 'family', step: 'details' },
  );
  assert.deepEqual(
    resolvePujaReviewEditorDestination('delivery', 'kali', 'family'),
    { kind: 'section', sectionId: 'kali-delivery-section' },
  );
  assert.deepEqual(
    resolvePujaReviewEditorDestination('sankalp', 'kali', 'family'),
    { kind: 'section', sectionId: 'kali-sankalp-section' },
  );
  assert.deepEqual(
    resolvePujaReviewEditorDestination('arpan', 'kali', 'family'),
    { kind: 'dialog', packageId: 'family', step: 'arpan' },
  );
  assert.deepEqual(
    resolvePujaReviewEditorDestination('seva', 'kali', 'family'),
    { kind: 'dialog', packageId: 'family', step: 'seva' },
  );
  for (const segment of ['participants', 'arpan', 'seva'] as const) {
    assert.deepEqual(
      resolvePujaReviewEditorDestination(segment, 'kali', null),
      { kind: 'section', sectionId: 'kali-selection' },
    );
  }
});

test('participant-count selector preserves actual Family and Big Family counts', () => {
  const bookingPage = readFileSync('artifacts/debi-sakti/src/components/DeityPujaBookingPage.tsx', 'utf8');
  const accountApi = readFileSync('artifacts/api-server/src/routes/puja-drafts.ts', 'utf8');
  assert.match(bookingPage, /family: 3,/);
  assert.match(bookingPage, /'large-family': 5,/);
  assert.match(bookingPage, /data-testid=\{`\$\{prefix\}-participant-count`\}/);
  assert.match(bookingPage, /setSelectedParticipantCount\(data\.participants\.length\)/);
  assert.match(bookingPage, /devoteeDetails\.slice\(0, selectedParticipantCount\)/);
  assert.match(accountApi, /family: \{ label: "Family", peopleCount: "3–4 Persons", minParticipants: 3, maxParticipants: 4/);
  assert.match(accountApi, /"large-family": \{ label: "Big Family", peopleCount: "5–6 Persons", minParticipants: 5, maxParticipants: 6/);
  assert.match(accountApi, /input\.participants\.length < participantRange\.minParticipants \|\| input\.participants\.length > participantRange\.maxParticipants/);
});

test('saved-draft reminder uses the effective server expiry and appears immediately inside seven days', () => {
  const now = Date.parse('2026-01-01T12:00:00.000Z');
  assert.equal(isDraftExpiryReminderDue(new Date(now + 5 * 24 * 60 * 60 * 1000).toISOString(), now), true);
  assert.equal(isDraftExpiryReminderDue(new Date(now + 7 * 24 * 60 * 60 * 1000).toISOString(), now), true);
  assert.equal(isDraftExpiryReminderDue(new Date(now + 8 * 24 * 60 * 60 * 1000).toISOString(), now), false);

  const server = readFileSync('artifacts/api-server/src/routes/puja-drafts.ts', 'utf8');
  assert.match(server, /LEAST\(\$\{pujaBookingDrafts\.expiresAt\}, \$\{pujaDateExpiryExpression\}\)/);
  assert.match(server, /where\(lte\(effectiveDraftExpiryExpression, new Date\(\)\)\)/);
  assert.equal((server.match(/gt\(effectiveDraftExpiryExpression,/g) ?? []).length, 5);
  assert.match(server, /expiresAt: calculateEffectiveDraftExpiry\(now, input\.pujaDate\)/);
});

test('draft acceptance fields reflect the current checkboxes and restore only recorded values', () => {
  const cases = [
    [false, false],
    [true, false],
    [false, true],
    [true, true],
  ] as const;
  for (const [declaration, privacy] of cases) {
    assert.deepEqual(buildPujaDraftAcceptanceFields(declaration, privacy), {
      requestDeclarationAccepted: declaration,
      privacyNoticeAccepted: privacy,
    });
  }
  assert.deepEqual(getMissingPujaDraftAcceptanceFields(false, false), [
    'requestDeclarationAccepted',
    'privacyNoticeAccepted',
  ]);
  assert.deepEqual(getMissingPujaDraftAcceptanceFields(true, false), ['privacyNoticeAccepted']);
  assert.deepEqual(getMissingPujaDraftAcceptanceFields(false, true), ['requestDeclarationAccepted']);
  assert.deepEqual(getMissingPujaDraftAcceptanceFields(true, true), []);
  assert.deepEqual(restorePujaDraftAcceptanceFields({
    requestDeclarationAccepted: true,
    privacyNoticeAccepted: true,
    privacyNoticeVersion: PUJA_DRAFT_PRIVACY_NOTICE_VERSION,
  }), {
    requestDeclarationAccepted: true,
    privacyNoticeAccepted: true,
  });
  assert.deepEqual(restorePujaDraftAcceptanceFields({
    requestDeclarationAccepted: false,
    privacyNoticeAccepted: true,
    privacyNoticeVersion: PUJA_DRAFT_PRIVACY_NOTICE_VERSION,
  }), {
    requestDeclarationAccepted: false,
    privacyNoticeAccepted: true,
  });
  assert.deepEqual(restorePujaDraftAcceptanceFields({
    requestDeclarationAccepted: true,
    privacyNoticeAccepted: true,
    privacyNoticeVersion: 'older-version',
  }), {
    requestDeclarationAccepted: true,
    privacyNoticeAccepted: false,
  });
  assert.deepEqual(restorePujaDraftAcceptanceFields({}), {
    requestDeclarationAccepted: false,
    privacyNoticeAccepted: false,
  });

  const bookingPage = readFileSync('artifacts/debi-sakti/src/components/DeityPujaBookingPage.tsx', 'utf8');
  const builder = bookingPage.slice(
    bookingPage.indexOf('const buildDraftData'),
    bookingPage.indexOf('const handleRequestReview'),
  );
  assert.match(builder, /buildPujaDraftAcceptanceFields\(requestDeclarationAccepted, privacyNoticeAccepted\)/);
  assert.doesNotMatch(builder, /privacyNoticeAccepted:\s*true|requestDeclarationAccepted:\s*true/);
  assert.match(bookingPage, /getMissingPujaDraftAcceptanceFields\(\s*requestDeclarationAccepted,\s*privacyNoticeAccepted/);
  assert.match(bookingPage, /reviewValidationIssues\.length > 0/);
  assert.match(bookingPage, /restorePujaDraftAcceptanceFields\(data\)/);
});
