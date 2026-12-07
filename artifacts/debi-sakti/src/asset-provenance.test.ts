import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { assetManifest, imagePresentation } from './asset-provenance';
import { editorialRecords } from './phase-one/editorial';
import { editorialVerificationMatrix, selectionAndEventMatrix } from './phase-one/editorial-review';
import { directory, entities, galleryItems } from './data';
import { mahavidyas } from './phase-one/mahavidya-content';

const root = 'artifacts/debi-sakti';
function imagesIn(dir: string): string[] {
  return readdirSync(dir, {withFileTypes:true}).flatMap(entry => entry.isDirectory()
    ? imagesIn(join(dir,entry.name)) : /\.(jpe?g|png|webp|gif|svg|avif)$/i.test(entry.name) ? [join(dir,entry.name)] : []);
}
test('manifest inventories every public image and references real local files without external URLs', () => {
  assert.equal(new Set(assetManifest.map(asset => asset.filename)).size,assetManifest.length);
  const publicAssets = assetManifest.filter(asset => !asset.filename.startsWith('/source/'));
  assert.deepEqual(imagesIn(`${root}/public`).map(path => path.replace(`${root}/public`,'')).sort(),publicAssets.map(asset => asset.filename).sort());
  for(const asset of assetManifest){
    if (asset.filename.startsWith('/source/')) {
      assert.ok(existsSync(asset.filename.replace('/source/', 'attached_assets/')));
    } else {
      assert.ok(existsSync(`${root}/public${asset.filename}`));
    }
    assert.ok(asset.permittedPages.length && asset.permission && asset.source && asset.attribution);
    assert.ok(asset.pixels.width > 0 && asset.pixels.height > 0);
    assert.equal(asset.filename.startsWith('/'),true);
    assert.doesNotMatch(asset.filename,/https?:/);
  }
});
test('Neel Saraswati booking hero uses the exact uploaded 8:5 artwork only on its reserved page slot', () => {
  const artwork = assetManifest.find(asset => asset.filename === '/visuals/neel-saraswati-booking-hero-user.jpg')!;
  assert.ok(artwork);
  assert.equal(artwork.assetType, 'illustration');
  assert.equal(artwork.usage, 'illustrative');
  assert.equal(artwork.verification, 'pending');
  assert.equal(artwork.creator, null);
  assert.deepEqual(artwork.pixels, { width: 1280, height: 800 });
  assert.equal(artwork.pixels.width / artwork.pixels.height, 8 / 5);
  assert.deepEqual(artwork.permittedPages, ['/puja-seva/neel-saraswati/book: top hero image only']);
  assert.deepEqual(
    readFileSync(`${root}/public${artwork.filename}`),
    readFileSync('attached_assets/0_16212_1795962708551.jpg'),
  );
  const scheduledPage = readFileSync(`${root}/src/components/ScheduledPujaBookingPages.tsx`, 'utf8');
  assert.match(scheduledPage, /deitySlug === 'neel-saraswati' \? \{/);
  assert.match(scheduledPage, /width: 1280,\s*height: 800/);
});
test('theme-colour overlays are limited to the six approved banner title panels', () => {
  const overlays = assetManifest.filter(asset => asset.filename.endsWith('-title-panel-theme-overlay.webp'));
  assert.equal(overlays.length, 6);
  for (const overlay of overlays) {
    assert.equal(overlay.assetType, 'illustration');
    assert.equal(overlay.usage, 'illustrative');
    assert.equal(overlay.verification, 'pending');
    assert.match(overlay.source, /only dark navy title-panel pixels are recolored to the existing DEBI SAKTI theme burgundy \(#8d174c\)/);
    assert.match(overlay.permission, /Owner explicitly requested recoloring/);
    assert.match(overlay.attribution, /broader publication rights unknown\/pending/);
    assert.match(overlay.filename, /^(\/visuals\/)(deity-selection|sacred-temples|puja-arpan|seva-dan|kriya-remedy|community)-banner-title-panel-theme-overlay\.webp$/);
  }
});
test('cosmic welcome uses the exact user upload directly and keeps its use scoped to the landing hero', () => {
  const artwork = assetManifest.find(asset => asset.filename === '/source/0_13177_1793393733930.png')!;
  assert.ok(artwork);
  assert.equal(artwork.assetType, 'illustration');
  assert.equal(artwork.usage, 'illustrative');
  assert.equal(artwork.verification, 'pending');
  assert.equal(artwork.creator, null);
  assert.match(artwork.source, /Original PNG used directly; no copy, crop, retouch, format conversion, or metadata change/);
  assert.match(artwork.permission, /explicitly requested use as the central DEBI SAKTI landing welcome artwork/);
  assert.deepEqual(artwork.pixels, { width: 1024, height: 1536 });
  assert.deepEqual(artwork.permittedPages, ['/: central devotional welcome artwork only']);
  const original = readFileSync('attached_assets/0_13177_1793393733930.png');
  assert.deepEqual([...original.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  assert.equal(original.readUInt32BE(16), artwork.pixels.width);
  assert.equal(original.readUInt32BE(20), artwork.pixels.height);
  const home = readFileSync(`${root}/src/components/DevotionalHome.tsx`, 'utf8');
  assert.match(home, /import cosmicArtwork from '\.\.\/\.\.\/\.\.\/\.\.\/attached_assets\/0_13177_1793393733930\.png'/);
  assert.match(home, /className="dh-welcome__artwork" data-testid="img-cosmic-welcome-artwork" src=\{cosmicArtwork\}/);
});

test('Home welcome banner preserves the exact uploaded image and scopes its pending provenance', () => {
  const artwork = assetManifest.find(asset => asset.filename === '/visuals/debi-sakti-home-welcome-user.jpg')!;
  assert.ok(artwork);
  assert.equal(artwork.assetType, 'illustration');
  assert.equal(artwork.usage, 'illustrative');
  assert.equal(artwork.verification, 'pending');
  assert.equal(artwork.creator, null);
  assert.deepEqual(artwork.pixels, { width: 2096, height: 1184 });
  assert.deepEqual(artwork.permittedPages, ['/: timeless Home / Introductory Page carousel slide only']);
  assert.match(artwork.permission, /separate timeless Home \/ Introductory Page carousel slide/);
  assert.match(artwork.alt, /From Distance to Divine/);
  assert.deepEqual(
    readFileSync(`${root}/public${artwork.filename}`),
    readFileSync('attached_assets/0_13832_1793696333031.jpg'),
  );
});

test('Basic Arpan Basket uses the replacement upload in its existing 16:7 contain slot', () => {
  const artwork = assetManifest.find(asset => asset.filename === '/visuals/debi-sakti-basic-arpan-basket-user.jpg')!;
  assert.ok(artwork);
  assert.equal(artwork.assetType, 'illustration');
  assert.equal(artwork.verification, 'pending');
  assert.deepEqual(artwork.pixels, { width: 2272, height: 960 });
  assert.equal(artwork.pixels.width * 30, artwork.pixels.height * 71);
  assert.deepEqual(artwork.permittedPages, ['common Deity Page A / Add Arpan to your Puja: Basic Arpan Basket image only']);
  assert.deepEqual(
    readFileSync(`${root}/public${artwork.filename}`),
    readFileSync('attached_assets/Meta_AI_899819489_1012292105250967_6638073630840758998_n_2026_1794133662264.webp'),
  );
});

test('Pranami Arpan uses the exact uploaded artwork in its full 16:7 slot', () => {
  const artwork = assetManifest.find(asset => asset.filename === '/visuals/pranami-arpan-pujariji-user.jpg')!;
  assert.ok(artwork);
  assert.equal(artwork.assetType, 'illustration');
  assert.equal(artwork.verification, 'pending');
  assert.deepEqual(artwork.pixels, { width: 2304, height: 1008 });
  assert.equal(artwork.pixels.width * 7, artwork.pixels.height * 16);
  assert.deepEqual(artwork.permittedPages, ['common Deity Page A / Add Arpan to your Puja: Pranami Arpan image only']);
  assert.deepEqual(
    readFileSync(`${root}/public${artwork.filename}`),
    readFileSync('attached_assets/Meta_AI_896201826_2173616733237991_3904645251259527521_n_2026_1794123400554.webp'),
  );
});

test('Red Garland Arpan uses the exact user artwork in its full 16:7 slot', () => {
  const artwork = assetManifest.find(asset => asset.filename === '/visuals/arpan-red-garland-user.jpg')!;
  assert.ok(artwork);
  assert.equal(artwork.assetType, 'illustration');
  assert.equal(artwork.verification, 'pending');
  assert.deepEqual(artwork.pixels, { width: 2304, height: 1008 });
  assert.equal(artwork.pixels.width * 7, artwork.pixels.height * 16);
  assert.deepEqual(artwork.permittedPages, ['common Deity Page A / Add Arpan to your Puja: Red Garland image only']);
  assert.deepEqual(
    readFileSync(`${root}/public${artwork.filename}`),
    readFileSync('attached_assets/Meta_AI_895544482_2311560543016651_1981655264396815667_n_20261_1794124793634.jpg'),
  );
});

test('Mustard Oil Arpan uses the exact user artwork in its full 16:7 slot', () => {
  const artwork = assetManifest.find(asset => asset.filename === '/visuals/arpan-mustard-oil-user.jpg')!;
  assert.ok(artwork);
  assert.equal(artwork.assetType, 'illustration');
  assert.equal(artwork.verification, 'pending');
  assert.deepEqual(artwork.pixels, { width: 2304, height: 1008 });
  assert.equal(artwork.pixels.width * 7, artwork.pixels.height * 16);
  assert.deepEqual(artwork.permittedPages, ['common Deity Page A / Add Arpan to your Puja: Mustard Oil image only']);
  assert.deepEqual(
    readFileSync(`${root}/public${artwork.filename}`),
    readFileSync('attached_assets/Meta_AI_895257410_1156194063556173_6262377379035844328_n_2026_1794125583569.webp'),
  );
});

test('Black Sesame Seeds, Black Urad & Mustard Oil Arpan uses the exact user artwork in its full 16:7 slot', () => {
  const artwork = assetManifest.find(asset => asset.filename === '/visuals/arpan-black-sesame-urad-oil-user.jpg')!;
  assert.ok(artwork);
  assert.equal(artwork.assetType, 'illustration');
  assert.equal(artwork.verification, 'pending');
  assert.deepEqual(artwork.pixels, { width: 2304, height: 1008 });
  assert.equal(artwork.pixels.width * 7, artwork.pixels.height * 16);
  assert.deepEqual(artwork.permittedPages, [
    'common Deity Page A / Add Arpan to your Puja: Black Sesame Seeds, Black Urad & Mustard Oil image only',
  ]);
  assert.deepEqual(
    readFileSync(`${root}/public${artwork.filename}`),
    readFileSync('attached_assets/Meta_AI_897152027_1685297699871400_4530116322348411034_n_2026_1794126510138.webp'),
  );
});

test('Coconut Arpan uses the exact user artwork in its full 16:7 slot', () => {
  const artwork = assetManifest.find(asset => asset.filename === '/visuals/arpan-coconut-user.jpg')!;
  assert.ok(artwork);
  assert.equal(artwork.assetType, 'illustration');
  assert.equal(artwork.verification, 'pending');
  assert.deepEqual(artwork.pixels, { width: 2304, height: 1008 });
  assert.equal(artwork.pixels.width * 7, artwork.pixels.height * 16);
  assert.deepEqual(artwork.permittedPages, ['common Deity Page A / Add Arpan to your Puja: Coconut image only']);
  assert.deepEqual(
    readFileSync(`${root}/public${artwork.filename}`),
    readFileSync('attached_assets/Meta_AI_897177639_1179670574629488_3566673351921929001_n_20261_1794127227807.jpg'),
  );
});

test('Fruit Basket Arpan uses the exact user artwork in its full 16:7 slot', () => {
  const artwork = assetManifest.find(asset => asset.filename === '/visuals/arpan-fruit-basket-user.jpg')!;
  assert.ok(artwork);
  assert.equal(artwork.assetType, 'illustration');
  assert.equal(artwork.verification, 'pending');
  assert.deepEqual(artwork.pixels, { width: 2304, height: 1008 });
  assert.equal(artwork.pixels.width * 7, artwork.pixels.height * 16);
  assert.deepEqual(artwork.permittedPages, ['common Deity Page A / Add Arpan to your Puja: Fruit Basket image only']);
  assert.deepEqual(
    readFileSync(`${root}/public${artwork.filename}`),
    readFileSync('attached_assets/Meta_AI_895706820_1651547626436034_7994371438330297038_n_20261_1794127237901.jpg'),
  );
});

test('Sweet Prasad Arpan uses the exact user artwork in its full 16:7 slot', () => {
  const artwork = assetManifest.find(asset => asset.filename === '/visuals/arpan-sweet-prasad-user.jpg')!;
  assert.ok(artwork);
  assert.equal(artwork.assetType, 'illustration');
  assert.equal(artwork.verification, 'pending');
  assert.deepEqual(artwork.pixels, { width: 2304, height: 1008 });
  assert.equal(artwork.pixels.width * 7, artwork.pixels.height * 16);
  assert.deepEqual(artwork.permittedPages, ['common Deity Page A / Add Arpan to your Puja: Sweet Prasad image only']);
  assert.deepEqual(
    readFileSync(`${root}/public${artwork.filename}`),
    readFileSync('attached_assets/Meta_AI_897875925_1767071291026448_4376433881911883232_n_2026_1794128040139.webp'),
  );
});

test('Bhog Arpan uses the exact user artwork in its full 16:7 slot', () => {
  const artwork = assetManifest.find(asset => asset.filename === '/visuals/arpan-bhog-user.jpg')!;
  assert.ok(artwork);
  assert.equal(artwork.assetType, 'illustration');
  assert.equal(artwork.verification, 'pending');
  assert.deepEqual(artwork.pixels, { width: 2304, height: 1008 });
  assert.equal(artwork.pixels.width * 7, artwork.pixels.height * 16);
  assert.deepEqual(artwork.permittedPages, ['common Deity Page A / Add Arpan to your Puja: Bhog image only']);
  assert.deepEqual(
    readFileSync(`${root}/public${artwork.filename}`),
    readFileSync('attached_assets/Meta_AI_895257386_1643197167504773_8095063366120203094_n_20261_1794129052513.jpg'),
  );
});

test('Bastra Arpan uses the exact user artwork in its full 16:7 slot', () => {
  const artwork = assetManifest.find(asset => asset.filename === '/visuals/arpan-bastra-shari-user.jpg')!;
  assert.ok(artwork);
  assert.equal(artwork.assetType, 'illustration');
  assert.equal(artwork.verification, 'pending');
  assert.deepEqual(artwork.pixels, { width: 2304, height: 1008 });
  assert.equal(artwork.pixels.width * 7, artwork.pixels.height * 16);
  assert.deepEqual(artwork.permittedPages, ['common Deity Page A / Add Arpan to your Puja: Bastra (Shari) image only']);
  assert.deepEqual(
    readFileSync(`${root}/public${artwork.filename}`),
    readFileSync('attached_assets/Meta_AI_899270911_1388619799781834_5772557624045767245_n_20261_1794131870154.jpg'),
  );
});

test('Jeeva Seva uses the exact user artwork in its full 16:7 slot', () => {
  const artwork = assetManifest.find(asset => asset.filename === '/visuals/jeeva-seva-user.jpg')!;
  assert.ok(artwork);
  assert.equal(artwork.assetType, 'illustration');
  assert.equal(artwork.verification, 'pending');
  assert.deepEqual(artwork.pixels, { width: 2304, height: 1008 });
  assert.equal(artwork.pixels.width * 7, artwork.pixels.height * 16);
  assert.deepEqual(artwork.permittedPages, ['common Deity Page A / Choose Your Dan/Seva: Jeeva Seva image only']);
  assert.deepEqual(
    readFileSync(`${root}/public${artwork.filename}`),
    readFileSync('attached_assets/Meta_AI_897177692_2099983590877300_417228608141471507_n_202611_1794134831970.jpg'),
  );
});

test('Prasad Seva uses the exact user artwork in its full 16:7 slot', () => {
  const artwork = assetManifest.find(asset => asset.filename === '/visuals/prasad-seva-user.jpg')!;
  assert.ok(artwork);
  assert.equal(artwork.assetType, 'illustration');
  assert.equal(artwork.verification, 'pending');
  assert.deepEqual(artwork.pixels, { width: 2304, height: 1008 });
  assert.equal(artwork.pixels.width * 7, artwork.pixels.height * 16);
  assert.deepEqual(artwork.permittedPages, ['common Deity Page A / Choose Your Dan/Seva: Prasad Seva image only']);
  assert.deepEqual(
    readFileSync(`${root}/public${artwork.filename}`),
    readFileSync('attached_assets/Meta_AI_898928664_1053215964408240_5036175545658081085_n_20261_1794150400007.jpg'),
  );
  const styles = readFileSync(`${root}/src/components/deity-puja-booking-page.css`, 'utf8');
  assert.match(styles, /\.puja-arpan-offering__image--artwork\{[^}]*aspect-ratio:16\/7;[^}]*object-fit:contain/);
});

test('Dan/Viksha uses the exact user artwork in its full 16:7 slot', () => {
  const artwork = assetManifest.find(asset => asset.filename === '/visuals/dan-viksha-user.jpg')!;
  assert.ok(artwork);
  assert.equal(artwork.assetType, 'illustration');
  assert.equal(artwork.verification, 'pending');
  assert.deepEqual(artwork.pixels, { width: 2304, height: 1008 });
  assert.equal(artwork.pixels.width * 7, artwork.pixels.height * 16);
  assert.deepEqual(artwork.permittedPages, ['common Deity Page A / Choose Your Dan/Seva: Dan/Viksha image only']);
  assert.deepEqual(
    readFileSync(`${root}/public${artwork.filename}`),
    readFileSync('attached_assets/Meta_AI_897215907_1851923835830364_7025650466030926357_n_2026_1794151139697.webp'),
  );
  const styles = readFileSync(`${root}/src/components/deity-puja-booking-page.css`, 'utf8');
  assert.match(styles, /\.puja-arpan-offering__image--artwork\{[^}]*aspect-ratio:16\/7;[^}]*object-fit:contain/);
});

test('white wordmark presentation is a landing-only variant; the master logo remains separate', () => {
  const landingVariant = assetManifest.find(asset => asset.filename === '/brand/debi-sakti-landing-white-wordmark.png')!;
  const master = assetManifest.find(asset => asset.filename === '/brand/debi-sakti-approved-master.jpg')!;
  assert.ok(landingVariant);
  assert.deepEqual(landingVariant.permittedPages, ['/: welcome-screen logo display only']);
  assert.match(landingVariant.source, /only the DEBI SAKTI wordmark pixels are recolored white/);
  assert.equal(landingVariant.verification, 'owner-approved-identity');
  assert.equal(master.filename, '/brand/debi-sakti-approved-master.jpg');
  assert.deepEqual(landingVariant.pixels, { width: 1254, height: 1254 });
});
test('the supplied transparent monogram is scoped to Satsang export copies', () => {
  const monogram = assetManifest.find(asset => asset.filename === '/brand/debi-sakti-monogram.png')!;
  assert.ok(monogram);
  assert.equal(monogram.verification, 'owner-approved-identity');
  assert.deepEqual(monogram.pixels, { width: 788, height: 842 });
  assert.deepEqual(monogram.permittedPages, ['Satsang: watermark on external image/video copies only']);
  assert.match(monogram.source, /Owner-provided transparent monogram/);
  assert.match(monogram.permission, /Original feed content and the master logo remain unchanged/);
  const uploaded = readFileSync(`${root}/public${monogram.filename}`);
  const provided = readFileSync('attached_assets/debi_sakti_monogram(1)_1795838397390.png');
  assert.deepEqual(uploaded, provided);
  assert.deepEqual([...uploaded.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  assert.equal(uploaded.readUInt32BE(16), monogram.pixels.width);
  assert.equal(uploaded.readUInt32BE(20), monogram.pixels.height);
});
test('all current data/CSS/inline image placements are inventoried', () => {
  const known = new Set(assetManifest.map(asset => asset.filename));
  for(const item of [...directory,...entities.temples,...galleryItems]) if(item.image) assert.ok(known.has(item.image),item.image);
  for(const path of ['src/App.tsx','src/index.css','index.html','src/components/PageMetadata.tsx']){
    const source=readFileSync(`${root}/${path}`,'utf8');
    for(const ref of source.matchAll(/\/(?:visuals|brand)\/[a-z0-9-]+\.(?:jpg|png|webp|svg)/g)) assert.ok(known.has(ref[0]),`${path}: ${ref[0]}`);
  }
});
test('generic imagery is illustrative with unknown provenance, never a verified named temple image', () => {
  for(const asset of assetManifest.filter(asset=>asset.filename.startsWith('/visuals/') && asset.assetType === 'unknown')){
    assert.equal(asset.assetType,'unknown');
    assert.equal(asset.verification,'pending');
    assert.equal(asset.usage,'illustrative');
    assert.equal(asset.location,null);
    assert.equal(asset.creator,null);
    const presentation=imagePresentation(asset.filename,'Adyapeath');
    assert.match(presentation.alt,/Not verified as Adyapeath/);
    assert.match(presentation.caption,/verification pending/);
  }
  assert.match(imagePresentation('/visuals/not-in-manifest.jpg','A temple').caption,/Unregistered image/);
  assert.equal(assetManifest.find(asset=>asset.usage==='brand')?.verification,'owner-approved-identity');
  assert.equal(assetManifest.find(asset=>asset.filename==='/favicon.svg')?.usage,'placeholder');
});
test('owner-supplied banner photographs have scoped permission without invented photographer or venue claims', () => {
  const photos = assetManifest.filter(asset => asset.assetType === 'photo' && asset.permittedPages.includes('/: devotional banner only'));
  assert.equal(photos.length, 2);
  for (const photo of photos) {
    assert.equal(photo.verification, 'pending');
    assert.equal(photo.creator, null);
    assert.match(photo.location!, /owner-supplied/);
    assert.match(photo.permission, /explicitly requested use/);
    assert.match(photo.source, /Original unchanged/);
    assert.match(photo.attribution, /not the DEBI SAKTI event venue/);
    assert.deepEqual(photo.permittedPages, ['/: devotional banner only']);
  }
});
test('Tara devotional photo is reused only in its approved profile and Tarapith association placements', () => {
  const photo = assetManifest.find(asset => asset.filename === '/visuals/maa-tara-devotional-user.jpg')!;
  assert.ok(photo);
  assert.equal(photo.assetType, 'photo');
  assert.equal(photo.usage, 'illustrative');
  assert.equal(photo.verification, 'pending');
  assert.equal(photo.creator, null);
  assert.equal(photo.location, null);
  assert.match(photo.permission, /explicitly requested/);
  assert.match(photo.permission, /broader publication licence\/rights remain unknown\/pending/);
  assert.match(photo.source, /byte-for-byte identical to the original JPEG at 1086×1448/);
  assert.match(photo.source, /no crop, retouch, format conversion, or metadata change/);
  assert.deepEqual(
    readFileSync(`${root}/public${photo.filename}`),
    readFileSync('attached_assets/0_13448_1793272044017.jpg'),
  );
  assert.match(photo.alt, /Maa Tara devotional image with an ornate crown/);
  assert.doesNotMatch(photo.alt, /specific shrine is unverified|photographer|publication rights/i);
  assert.deepEqual(photo.permittedPages, [
    '/dash-mahavidya/tara: primary service-page entry image only',
    '/puja-seva/tara: operational page opening image only',
    '/dash-mahavidya/tara/know-your-deity: profile image and temporary Maa Tara gallery tile; not location evidence',
    '/temples/tarapith: Maa Tara associated-deity portrait only; not a temple photograph or location evidence',
  ]);
  assert.deepEqual(photo.pixels, { width: 1086, height: 1448 });
});
test('Kali profile photo is unchanged and includes the approved Kalighat association placement', () => {
  const photo = assetManifest.find(asset => asset.filename === '/visuals/kali-profile-user.jpg')!;
  assert.ok(photo);
  assert.equal(photo.assetType, 'photo');
  assert.equal(photo.usage, 'illustrative');
  assert.equal(photo.verification, 'pending');
  assert.equal(photo.creator, null);
  assert.equal(photo.location, null);
  assert.match(photo.permission, /explicitly requested use as the Kali profile image on Page A and Page B/);
  assert.match(photo.permission, /broader publication licence\/rights remain unknown\/pending/);
  assert.deepEqual(
    readFileSync(`${root}/public${photo.filename}`),
    readFileSync('attached_assets/0_13512_1793362614695.jpg'),
  );
  assert.deepEqual(photo.permittedPages, [
    '/dash-mahavidya/kali: Page A profile image only',
    '/dash-mahavidya/kali/know-your-deity: Page B profile image only',
    '/temples/kalighat-temple: Maa Kali associated-deity portrait only; not a temple photograph',
  ]);
  assert.deepEqual(photo.pixels, { width: 1086, height: 1448 });
  const pageStyles = readFileSync(`${root}/src/phase-one/phase-one.css`, 'utf8');
  assert.match(pageStyles, /\.kali-profile-image img\{object-fit:contain\}/);
  assert.match(pageStyles, /\.tara-opening \.kali-profile-image img\{width:auto;height:auto;max-width:min\(100%,300px\);max-height:min\(440px,52vh\)\}/);
});
test('Maa Bhavatarini profile photo is unchanged and includes the approved Dakshineswar association placement', () => {
  const photo = assetManifest.find(asset => asset.filename === '/visuals/bhavatarini-profile-user.jpg')!;
  assert.ok(photo);
  assert.equal(photo.assetType, 'photo');
  assert.equal(photo.usage, 'illustrative');
  assert.equal(photo.verification, 'pending');
  assert.equal(photo.creator, null);
  assert.equal(photo.location, null);
  assert.match(photo.permission, /explicitly requested use as the Maa Bhavatarini profile image on Page A and Page B/);
  assert.match(photo.permission, /broader publication licence\/rights remain unknown\/pending/);
  assert.deepEqual(
    readFileSync(`${root}/public${photo.filename}`),
    readFileSync('attached_assets/0_13516_1793364684922.jpg'),
  );
  assert.deepEqual(photo.permittedPages, [
    '/devis/bhavatarini: Page A profile image only',
    '/devis/bhavatarini/know-your-deity: Page B profile image only',
    '/temples/dakshineshwar: Maa Bhavatarini associated-deity portrait only; not a temple photograph',
  ]);
  assert.deepEqual(photo.pixels, { width: 1086, height: 1448 });
});
test('Maa Adya image provenance includes its approved Adyapeath portrait placement', () => {
  const image = assetManifest.find(asset => asset.filename === '/visuals/maa-adya-profile-user.jpg')!;
  assert.ok(image);
  assert.equal(image.assetType, 'illustration');
  assert.equal(image.usage, 'illustrative');
  assert.equal(image.verification, 'pending');
  assert.equal(image.creator, null);
  assert.equal(image.location, null);
  assert.match(image.permission, /explicitly requested this image for the Maa Adya deity tile, Page A, Page B profile placements, and the Adyapeath Temple associated-deity portrait/);
  assert.match(image.permission, /broader publication licence\/rights remain unknown\/pending/);
  assert.deepEqual(
    readFileSync(`${root}/public${image.filename}`),
    readFileSync('attached_assets/Meta_AI_reshaped_1200x1600_top_kept_20261110_125915_1794295915912.jpg'),
  );
  assert.deepEqual(image.permittedPages, [
    '/deity-selection: Maa Adya deity tile only',
    '/devis/adya: Page A Know Your Deity profile image only',
    '/devis/adya/service: Page B Book Your Puja profile image only',
    '/temples/adyapeath: Maa Aadya associated-deity portrait only; not a temple photograph',
  ]);
  assert.deepEqual(image.pixels, { width: 1200, height: 1600 });
});
test('Dashboard cover uses the exact user-supplied image with pending broader rights', () => {
  const cover = assetManifest.find(asset => asset.filename === '/visuals/user-dashboard-cover-user.jpg')!;
  assert.ok(cover);
  assert.equal(cover.assetType, 'illustration');
  assert.equal(cover.usage, 'illustrative');
  assert.equal(cover.verification, 'pending');
  assert.equal(cover.creator, null);
  assert.match(cover.permission, /Owner requested use as the User Dashboard cover image/);
  assert.match(cover.permission, /broader publication rights remain unknown\/pending/i);
  assert.deepEqual(cover.pixels, { width: 1500, height: 600 });
  assert.deepEqual(cover.permittedPages, ['/dashboard: cover image only']);
  assert.deepEqual(
    readFileSync(`${root}/public${cover.filename}`),
    readFileSync('attached_assets/IMG-20261116-WA0005_1794822133980.jpg'),
  );
});
test('temporary Tara gallery artwork is clearly generated concept art rather than Tarapith documentation', () => {
  const galleryAssets = assetManifest.filter(asset =>
    asset.permittedPages.includes('/dash-mahavidya/tara/know-your-deity: temporary gallery placeholder only'),
  );
  assert.equal(galleryAssets.length, 7);
  for (const asset of galleryAssets) {
    assert.equal(asset.assetType, 'generated-concept');
    assert.equal(asset.usage, 'placeholder');
    assert.equal(asset.verification, 'pending');
    assert.equal(asset.location, null);
    assert.match(`${asset.source} ${asset.attribution}`, /not .*Tarapith/i);
    assert.match(asset.attribution, /not a verified Tarapith photograph/);
  }
});
test('Maa Tara strip promotion remains user-supplied artwork with limited use and pending rights', () => {
  const promo = assetManifest.find(asset => asset.filename === '/visuals/debi-sakti-kali-puja-mahalakshmi-promo-user.jpg')!;
  assert.ok(promo);
  assert.equal(promo.assetType, 'illustration');
  assert.equal(promo.usage, 'illustrative');
  assert.equal(promo.verification, 'pending');
  assert.equal(promo.creator, null);
  assert.match(promo.source, /Original image is preserved unchanged/);
  assert.match(promo.permission, /Broader publication rights remain unknown\/pending/);
  assert.deepEqual(promo.pixels, { width: 1600, height: 900 });
  assert.deepEqual(promo.permittedPages, [
    '/dash-mahavidya/tara: top promotion strip specimen',
    '/: Readings devotees return to promotion strip specimen',
    '/dash-mahavidya/kali: top promotion strip specimen only, not a Kali service',
    '/promotions/kali-puja-mahalakshmi: promotion details shell',
  ]);
});
test('second Maa Tara strip promotion is a distinct unchanged user upload with its own details route', () => {
  const promo = assetManifest.find(asset => asset.filename === '/visuals/debi-sakti-promo-specimen-2-user.jpg')!;
  assert.ok(promo);
  assert.equal(promo.assetType, 'illustration');
  assert.equal(promo.usage, 'illustrative');
  assert.equal(promo.verification, 'pending');
  assert.equal(promo.creator, null);
  assert.match(promo.subject, /owner as a Maa Bagalamukhi/);
  assert.match(promo.alt, /identified by the owner as Maa Bagalamukhi/);
  assert.match(promo.source, /Original image is preserved unchanged/);
  assert.match(promo.permission, /Broader publication rights remain unknown\/pending/);
  assert.deepEqual(promo.pixels, { width: 1600, height: 900 });
  assert.deepEqual(promo.permittedPages, [
    '/dash-mahavidya/tara: second top promotion strip specimen',
    '/: Readings devotees return to promotion strip specimen',
    '/dash-mahavidya/kali: top promotion strip specimen only, not a Kali service',
    '/promotions/specimen-two: promotion details shell',
  ]);
  assert.deepEqual(
    readFileSync(`${root}/public${promo.filename}`),
    readFileSync('attached_assets/0_13452_1793274961578.jpg'),
  );
});
test('verification matrix covers current fields, preserves gaps and matches registered citations exactly', () => {
  assert.equal(editorialVerificationMatrix.length,Object.keys(editorialRecords).length*6);
  for(const [page,record] of Object.entries(editorialRecords)){
    for(const field of Object.values(record.fields)){
      const row=editorialVerificationMatrix.find(row=>row.page===page&&row.claim===field.text);
      assert.ok(row,`${page}: ${field.text}`);
      assert.equal(row.kind,field.state==='unavailable'?'content-gap':'claim');
      assert.ok(row.sourceNeeded);
      assert.deepEqual(row.citations,(field.citations ?? []).map(citation=>citation.url));
    }
  }
  for(const form of mahavidyas){
    const row=selectionAndEventMatrix.find(row=>row.field===form.name);
    assert.equal(row?.claim,form.description);
    assert.match(row!.currentOrigin,/User-provided/);
  }
  assert.equal(selectionAndEventMatrix.filter(row=>row.page.startsWith('/debi-peethas/')).length,3);
});
test('Escape is handled at header scope, including the menu trigger; native listing names are preserved', () => {
  const source=readFileSync(`${root}/src/App.tsx`,'utf8');
  assert.match(source,/<header className="header" onKeyDown=/);
  assert.match(source,/if\(menuOpen&&e\.key==='Escape'\)/);
  assert.match(source,/menuButton\.current\?\.focus\(\)/);
  assert.doesNotMatch(source,/<Link className="card" aria-label=\{`Explore/);
});
