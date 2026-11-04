import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { traditionClaims, traditionSources, traditionContext, traditionFields } from './tradition-sources';
import { editorialRecords, usableCitations } from './editorial';
import { mahavidyas } from './mahavidya-content';
import { MahavidyaPage } from './MahavidyaPage';
import { kaliKnowYourDeityPath, taraKnowYourDeityPath } from './mahavidya-content';
import { PhaseOnePage } from './PhaseOnePage';
import { peethaCategories } from './content';
import { navItems, deviTiles } from '../data';

const render = (path: string) => renderToStaticMarkup(createElement(Router,{ssrPath:path},
  createElement(path.startsWith('/dash-mahavidya') ? MahavidyaPage : PhaseOnePage,{path})));

test('all researched claims have retrieved source metadata, evidence and uniquely scoped citations', () => {
  assert.equal(traditionSources.length,12);
  assert.equal(traditionClaims.length,27);
  assert.equal(new Set(traditionClaims.map(claim=>claim.id)).size,27);
  assert.equal(traditionClaims.filter(claim=>claim.field!=='context').length,21);
  assert.equal(traditionClaims.filter(claim=>claim.kind==='traditional-belief').length,7);
  for(const claim of traditionClaims){
    const source=traditionSources.find(source=>source.id===claim.sourceId);
    assert.ok(source);
    assert.ok(source.scope&&source.limitations&&claim.locator&&claim.evidence.length);
    assert.ok(source.reviewedAt);
    assert.equal(new URL(source.url).protocol,'https:');
    if(claim.field!=='context'){
      const field=editorialRecords[claim.path].fields[claim.field];
      assert.equal(field.text,claim.text);
      assert.equal(field.claimType,claim.kind);
      assert.equal(field.citations?.[0].claimId,claim.id);
      assert.equal(field.citations?.[0].url,source.url);
    }
  }
  assert.deepEqual(traditionFields('/unrelated'),{});
});

test('Tara page uses supplied copy only, keeps the approved structure and preserves the uploaded devotional image', () => {
  const html = render(taraKnowYourDeityPath);
  const suppliedIdentity = 'দেবী তারা (সংস্কৃত: तारा) হলেন মহাশক্তির একটি বিশিষ্ট রূপ। দেবী তাঁরা দশমহাবিদ্যার দ্বিতীয় মহাবিদ্যা। যিনি তারণ (রক্ষা) করেন, তিনি তারা। বিশ্বের উৎস হিরণ্যগর্ভের শক্তি এবং মহাশূন্যের প্রতীক। তাঁর বাম চরণ শবরূপী শিবের হৃদয়ে স্থাপিত। তাঁরা মায়ের আটটি রূপ হল- ১. উগ্র তারা, ২. মহোগ্রা তারা, ৩. একজটা তারা, ৪. বজ্র তারা, ৫. নীলসরস্বতী তারা, ৬. নিত্যা তারা, ৭. তারিণী তারা, ৮. কামেশ্বরী তারা।';
  const identitySection = html.split('data-tara-section="identity"')[1].split('data-tara-section="temple-history"')[0];
  const location = editorialRecords[taraKnowYourDeityPath].fields.location;
  const significance = editorialRecords[taraKnowYourDeityPath].fields.significance;
  assert.equal(location.state, 'verified');
  assert.equal(location.citations?.[0].claimId, 'TARA-LOCATION');
  assert.match(location.text, /Dwaraka River/);
  assert.match(location.text, /Rampurhat/);
  assert.equal(significance.state, 'user-supplied');
  assert.match(significance.text, /Guidance and protection/);
  assert.match(mahavidyas.find(form => form.slug === 'tara')!.description, /Guidance and protection/);
  assert.match(html, /মা তারা/);
  assert.match(html, /Maa Tara/);
  assert.ok(identitySection.includes(`<p lang="bn">${suppliedIdentity}</p>`));
  assert.equal(html.split(suppliedIdentity).length - 1, 1);
  assert.match(html, /Guidance and protection; she offers refuge to the distressed\./);
  assert.equal((html.match(/Guidance and protection; she offers refuge to the distressed\./g) ?? []).length, 1);
  assert.match(html, /Search Tarapith on a map \(place-name search/);
  assert.match(html, /উগ্র তারা/);
  assert.match(html, /কামেশ্বরী তারা/);
  assert.match(html, /ওঁ হ্রীং স্ত্রীং হুঁ ফট/);
  assert.match(html, /প্রত্যালীঢ়পদাং ঘোরাং/);
  assert.match(html, /পিঙ্গোগ্রৈকজটাং ধ্যায়েমৌলাবক্ষোভ্যভূষিতাম্/);
  assert.match(html, /src="\/visuals\/maa-tara-devotional-user\.jpg"/);
  assert.match(html, /alt="Maa Tara devotional image with an ornate crown, white flower garlands, red hibiscus and yellow flowers\."/);
  assert.doesNotMatch(html, /User-supplied devotional photograph identified as Maa Tara; not verified as Tarapith|specific shrine is unverified|Photographer and broader publication rights remain unknown\/pending/i);
  assert.match(html, /Temporary gallery visuals for layout review only/);
  assert.match(html, /Tarapith, Birbhum, West Bengal, near the Dwarka River, coordinates approximately 24\.11° N, 87\.80° E, nearest city\/railway hub Rampurhat\./);
  assert.doesNotMatch(html, /Sources and attribution|research|pending topics|From Bauddha|status as a Śākta pīṭha/i);
  assert.doesNotMatch(html, /Sati third-eye|Sage Vashistha|Jibita Kund healing|animal sacrifice/);
  assert.match(html, /<img/);
  assert.deepEqual(
    [...html.matchAll(/data-tara-section="([^"]+)"/g)].map(([, section]) => section),
    ['identity', 'temple-history', 'spiritual-significance', 'gallery', 'location', 'other-information'],
  );
  const historySection = html.split('data-tara-section="temple-history"')[1].split('data-tara-section="spiritual-significance"')[0];
  assert.match(historySection, /<h2 id="tara-temple-history-heading">History \/ Mythology<\/h2>/);
  const decodedHistorySection = historySection.replaceAll('&quot;', '"');
  for (const passage of [
    'কিংবদন্তি অনুসারে:\nশিবের স্ত্রী সতী তার পিতা দক্ষের "শিবহীন" যজ্ঞ সম্পাদনার ঘটনায় অপমানিত বোধ করে। স্বামীনিন্দা সহ্য করতে না পেরে তিনি যজ্ঞস্থলেই আত্মাহুতি দেন। এই ঘটনায় শিব ক্রুদ্ধ হয়ে সতীর দেহ কাঁধে নিয়ে প্রলয়নৃত্য শুরু করেন। তখন বিষ্ণু শিবের ক্রোধ শান্ত করতে সুদর্শন চক্র দ্বারা সতীর দেহ খণ্ডবিখণ্ড করে দেন। সতীর দেহ একান্নটি খণ্ডে ছিন্ন হয়ে পৃথিবীর নানা স্থানে পতিত হয়। এইসকল স্থান "শক্তিপীঠ" হিসেবে পরিগনিত হয় । সতীর তৃতীয় নয়ন বা নয়নতারা তারাপুর গ্রামে পড়ে এবং প্রস্তরীভূত হয়ে যায় এবং তারাপীঠ নামে প্রসিদ্ধি লাভ করে।',
    'অপর একটি কিংবদন্তি অনুসারে:\nসমুদ্র মন্থনের সময় উত্থিত হলাহল বিষ পান করার পর বিষের জ্বালায় শিবের কণ্ঠ জ্বলতে শুরু করে। এই সময় তারাদেবী শিবকে আপন স্তন্য পান করিয়ে তার জ্বালা নিবারণ করেন। স্থানীয় কিংবদন্তি অনুসারে, বশিষ্ঠ তারাপীঠ নামে প্রসিদ্ধ এই তীর্থে দেবী সতীর পূজা শুরু করেন। পীঠস্থানগুলির মধ্যে তারাপীঠ একটি "সিদ্ধপীঠ", অর্থাৎ এখানে সাধনা করলে সাধক জ্ঞান, আনন্দ ও সিদ্ধি বা অলৌকিক ক্ষমতা প্রাপ্ত হন।',
    'লোকমুখে প্রচারিত অপর একটি কিংবদন্তি অনুসারে : বশিষ্ঠ এখানে তারাদেবীর তপস্যা করেছিলেন। কিন্তু তিনি অসফল হন। তখন তিনি তিব্বতে গিয়ে বিষ্ণুর অবতার বুদ্ধের সঙ্গে সাক্ষাৎ করেন। বুদ্ধ তাকে বামমার্গে পঞ্চমকার সহ তারাদেবীর পূজা করতে বলেন।  বুদ্ধের উপদেশক্রমে বশিষ্ঠ তারাপীঠে এসে ৩ লক্ষ বার তারা মন্ত্র জপ করেন। তারাদেবী প্রীত হয়ে বশিষ্ঠকে দর্শন দেন।',
  ]) {
    assert.ok(decodedHistorySection.includes(`<p lang="bn"`), 'History / Mythology passages must be marked as Bengali');
    assert.ok(decodedHistorySection.includes(passage), 'History / Mythology must retain the supplied Bengali wording verbatim');
  }
  assert.equal((historySection.match(/<p lang="bn"/g) ?? []).length, 3);
  assert.doesNotMatch(html, /data-editorial-field=/);
  assert.match(html, /href="\/puja-seva"/);
  assert.equal(traditionContext(taraKnowYourDeityPath).length, 3);
});

test('ten approved introductions stay verbatim, provided and explicitly non-exhaustive', () => {
  const landing=render('/dash-mahavidya');
  assert.match(landing,/introductory devotional summaries/);
  assert.match(landing,/not exhaustive doctrinal definitions or guarantees/);
  for(const form of mahavidyas){
    const path=`/dash-mahavidya/${form.slug}`;
    const pagePath=form.slug === 'tara' ? taraKnowYourDeityPath : path;
    const record=editorialRecords[pagePath];
    assert.equal(record.fields.significance.text,form.description);
    if (form.slug === 'tara') {
      assert.equal(record.fields.significance.state,'user-supplied');
      assert.equal(record.fields.significance.text,form.description);
    } else {
      assert.equal(record.fields.significance.state,'user-supplied');
    }
    assert.equal(usableCitations(record.fields.significance).length,0);
    assert.equal(record.fields.association.state,'unavailable');
    assert.equal(record.fields.location.state,form.slug === 'tara' ? 'verified' : 'unavailable');
    assert.equal(record.fields.gallery.state,'unavailable');
    const html=render(pagePath);
    if (form.slug === 'kali') {
      assert.match(html,/data-testid="deity-booking-page-kali"/);
      assert.match(html,/No approved Kali-specific puja, package, price or availability is configured/);
      assert.doesNotMatch(html,/claim KALI-|Sources and attribution|data-editorial-field=/);
      const pageB=render(kaliKnowYourDeityPath);
      assert.match(pageB,/<h1 id="kali-opening-title">Kali<\/h1>/);
      assert.match(pageB,/<h2>First Mahavidya<\/h2>/);
      assert.match(pageB,/lang="bn" style="white-space:pre-line"/);
      assert.doesNotMatch(pageB,/Mahavidya Owner-provided Devotional Introduction/);
    } else if (form.slug === 'tara') {
      assert.match(html,/Guidance and protection; she offers refuge to the distressed\./);
      assert.doesNotMatch(html,/Sources and attribution|introductory devotional summary|not an exhaustive doctrine/);
      assert.match(html,/Temporary gallery visuals for layout review only/);
    } else {
      assert.match(html,/introductory devotional summaries/);
      assert.match(html,/not exhaustive doctrinal definitions/);
      assert.match(html,/claim /);
      assert.match(html,/Content\/source verification pending/);
    }
    if (form.slug === 'tara') {
      assert.match(html,/src="\/visuals\/maa-tara-devotional-user\.jpg"/);
    } else if (form.slug === 'kali') {
      assert.match(html,/src="\/visuals\/kali-profile-user\.jpg"/);
    } else {
      assert.doesNotMatch(html,/<img/);
    }
    if (form.slug === 'tara') assert.match(html,/maps\/search/);
    else assert.doesNotMatch(html,/maps\/search|maps\/dir/);
    assert.ok(landing.includes(`href="${path}"`));
  }
});

test('museum history is dated artwork evidence rather than an invented deity or temple origin', () => {
  const historical=traditionClaims.filter(claim=>claim.path.startsWith('/dash-mahavidya/')&&claim.field==='history');
  assert.equal(historical.length,4);
  for(const claim of historical){
    assert.equal(traditionSources.find(source=>source.id===claim.sourceId)?.type,'museum');
    assert.match(claim.text,/not.*(origin|beginning)/);
    assert.ok(/artwork|lithograph/.test(claim.text));
  }
  assert.equal(editorialRecords['/dash-mahavidya/bagalamukhi'].fields.history.state,'unavailable');
  assert.match(editorialRecords['/dash-mahavidya/chinnamasta'].fields.other.text,/never an instruction for self-harm or violence/);
});

test('religious interpretations are visibly attributed, without universal doctrine or promised efficacy', () => {
  for(const claim of traditionClaims.filter(claim=>claim.kind==='traditional-belief')){
    if (claim.path === taraKnowYourDeityPath || claim.path === '/dash-mahavidya/kali') continue;
    const html=render(claim.path);
    assert.match(html,/Traditional belief — source attributed/);
    const publisher = traditionSources.find(source => source.id === claim.sourceId)!.publisher;
    assert.ok(html.includes(publisher), `${claim.id} should display its actual source attribution`);
    assert.match(html,/not proof that the belief or spiritual event is historical fact/);
  }
  const landing=render('/dash-mahavidya');
  assert.doesNotMatch(landing,/not the full book|individual temple associations remain pending/);
  assert.equal(traditionContext('/dash-mahavidya').length,2);
});

test('all Peetha categories disclose textual/regional variation and keep example membership unassigned', () => {
  for(const path of ['/debi-peethas',...peethaCategories.map(category=>`/debi-peethas/${category.slug}`)]){
    const html=render(path);
    assert.match(html,/Classification is source-dependent/);
    assert.match(html,/claim PEETHA-CONTEXT/);
    assert.match(html,/not a universal list/);
    assert.match(html,/without a final category/);
    assert.ok(html.includes('/debi-peethas/kamakhya'));
    assert.ok(html.includes('/debi-peethas/vimala'));
    if(path!=='/debi-peethas') assert.match(html,/A verified list for this category has not been published/);
  }
  assert.match(render('/debi-peethas/maha-shakti-peethas'),/4 or 18 come from the project brief/);
  assert.doesNotMatch(render('/debi-peethas/upa-peethas'),/Secondary or associated peethas/);
});

test('Peetha facts remain source-attributed, with no body-part mapping and no new temple selection', () => {
  for(const slug of ['kamakhya','vimala']){
    const path=`/debi-peethas/${slug}`;
    const html=render(path);
    assert.equal((html.match(/data-source-state="verified"/g)??[]).length,3);
    assert.match(html,/Classification pending|Classification is source-dependent/);
    assert.match(html,/No verified or licensed images are approved for this gallery/);
    assert.doesNotMatch(html,/<img/);
    const record=editorialRecords[path];
    assert.equal(record.fields.other.state,'review-needed');
    assert.equal(record.fields.significance.state,'unavailable');
    assert.equal(record.fields.gallery.state,'unavailable');
    assert.ok(record.fields.association.text.includes('not a')||record.fields.association.text.includes('does not'));
  }
  assert.match(editorialRecords['/debi-peethas/kamakhya'].fields.history.text,/rebuilt in 1565/);
  assert.match(editorialRecords['/debi-peethas/vimala'].fields.history.text,/remain pending/);
});

test('shared Mahavidya destination and existing navigation order are preserved', () => {
  assert.equal(navItems.find(([label])=>label==='Dash Mahavidya')?.[1],'/dash-mahavidya');
  assert.equal(deviTiles.find(tile=>tile.name==='Dash Mahavidya')?.href,'/dash-mahavidya');
  const sacred=navItems.findIndex(([label])=>label==='Sacred Temples');
  assert.equal(navItems[sacred+1][0],'Significant Temples');
});
