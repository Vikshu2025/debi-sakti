import { Link } from 'wouter';
import { assetManifest } from '../asset-provenance';
import { PromotionSlot } from '../components/PromotionSlot';
import { ShareAndDevotion } from './ShareAndDevotion';
import { bhavatariniKnowYourDeityPath, bhavatariniServicePath } from './bhavatarini-paths';
import './phase-one.css';

const profileImagePath = '/visuals/bhavatarini-profile-user.jpg';
const profileImage = assetManifest.find(asset => asset.filename === profileImagePath)!;
if (!profileImage) throw new Error('Maa Bhavatarini profile image provenance is missing.');

const unavailable = <p className="tara-empty-state">Content not yet provided.</p>;
const bhavatariniLocationDescription = 'দক্ষিণেশ্বর কালী মন্দির কলকাতার উত্তরে হুগলি নদীর পূর্ব তীরে দক্ষিণেশ্বর নামক অঞ্চলে অবস্থিত। \nঠিকানা: দক্ষিণেশ্বর, কামারহাটি, উত্তর ২৪ পরগনা জেলা, কলকাতা - ৭০০০৩৫, পশ্চিমবঙ্গ, ভারত ।';
const bhavatariniTempleCoordinates = '22.6550° N, 88.3578° E';
const bhavatariniMapSearchUrl = 'https://www.google.com/maps/search/?api=1&query=22.6550%2C88.3578';
const bhavatariniMapEmbedUrl = 'https://www.openstreetmap.org/export/embed.html?bbox=88.3528%2C22.6500%2C88.3628%2C22.6600&layer=mapnik&marker=22.6550%2C88.3578';

export function BhavatariniServicePage() {
  return (
    <main className="tara-service-page" data-testid="bhavatarini-service-page">
      <PromotionSlot />
      <section className="tara-service-hero" aria-labelledby="bhavatarini-service-title">
        <figure className="tara-service-hero__image bhavatarini-service-profile-image">
          <img
            src={profileImage.filename}
            alt={profileImage.alt}
            width={profileImage.pixels.width}
            height={profileImage.pixels.height}
            loading="eager"
            decoding="async"
          />
          <figcaption>Maa Bhavatarini</figcaption>
        </figure>
        <div className="tara-service-hero__content">
          <h1 id="bhavatarini-service-title">Maa Bhavatarini</h1>
          <h2>Service options</h2>
          <p>Maa Bhavatarini-specific service details are not yet configured. Service selection and booking are unavailable.</p>
          <Link className="btn btn-outline" href={bhavatariniKnowYourDeityPath}>Know Your Deity</Link>
        </div>
      </section>

      <section className="tara-service-panel" aria-labelledby="bhavatarini-options-title">
        <div className="tara-service-section-heading">
          <span className="eyebrow">Operational journey</span>
          <h2 id="bhavatarini-options-title">Configure a service</h2>
        </div>
        <p className="tara-service-notice" role="status">
          No approved Maa Bhavatarini service, package, price or availability is configured.
        </p>
        <div className="tara-service-fields">
          <label>Date<input type="date" disabled aria-describedby="bhavatarini-date-status" /><span id="bhavatarini-date-status" className="tara-service-field-note">Availability not configured.</span></label>
          <label>Pax<input type="number" min="1" disabled aria-describedby="bhavatarini-pax-status" /><span id="bhavatarini-pax-status" className="tara-service-field-note">Participant limits not configured.</span></label>
          <label className="tara-service-fields__wide">Package<select disabled defaultValue="" aria-describedby="bhavatarini-package-status"><option value="">Not configured</option></select><span id="bhavatarini-package-status" className="tara-service-field-note">No approved package is available to select.</span></label>
        </div>
        <div className="tara-service-optional-grid">
          <fieldset><legend>Arpan</legend><p>Options not configured.</p><button type="button" disabled>Choose Arpan · unavailable</button></fieldset>
          <fieldset><legend>Seva</legend><p>Options not configured.</p><button type="button" disabled>Choose Seva · unavailable</button></fieldset>
        </div>
        <div className="tara-service-total" aria-live="polite"><span>Bill / total</span><strong>Not available</strong><p>No approved Maa Bhavatarini-specific prices are configured.</p></div>
      </section>

      <section className="tara-service-panel" aria-labelledby="bhavatarini-next-title">
        <div className="tara-service-section-heading"><span className="eyebrow">Next steps</span><h2 id="bhavatarini-next-title">Account, terms and confirmation</h2></div>
        <ol className="tara-service-journey">
          <li><strong>Registration or sign-in</strong><span>Secure account flow not configured.</span></li>
          <li><strong>Terms acceptance</strong><span>Service-specific terms are not configured.</span></li>
          <li><strong>Booking and payment</strong><span>Disabled; no request or transaction will be submitted.</span></li>
          <li><strong>Confirmation or updates</strong><span>No booking reference or confirmation can be issued.</span></li>
        </ol>
        <label className="tara-service-terms"><input type="checkbox" disabled /><span>Terms acceptance is unavailable until approved service terms are configured.</span></label>
        <button type="button" className="btn" disabled aria-disabled="true">Booking &amp; payment · unavailable</button>
        <p className="tara-service-safety">No personal or devotional-intention information is collected on this page. No service, availability or outcome is promised.</p>
      </section>

      <nav className="tara-service-related" aria-label="Related Maa Bhavatarini pages">
        <Link href={bhavatariniKnowYourDeityPath}>Know Your Deity: Maa Bhavatarini</Link>
        <Link href="/devis">All Devi traditions</Link>
      </nav>
    </main>
  );
}

export function BhavatariniContent() {
  return (
    <div className="tara-page" data-testid="bhavatarini-editorial-content">
      <section className="tara-section tara-identity" data-bhavatarini-section="identity" aria-labelledby="bhavatarini-opening-title">
        <div className="tara-opening">
          <div className="tara-opening__copy">
            <h1 id="bhavatarini-opening-title">Maa Bhavatarini</h1>
          </div>
          <figure className="tara-photo tara-opening__photo bhavatarini-profile-image">
            <img
              src={profileImage.filename}
              alt={profileImage.alt}
              width={profileImage.pixels.width}
              height={profileImage.pixels.height}
              loading="eager"
              decoding="async"
            />
          </figure>
        </div>
        <div className="bhavatarini-introduction">
          <p>মা ভবতারিণী হলেন দেবী কালীর একটি অত্যন্ত করুণাময়ী এবং জাগ্রত রূপ, যাঁর আরাধনা মূলত পশ্চিমবঙ্গ তথা সমগ্র বাঙালি সনাতন ধর্মে গভীর ভক্তিভরে করা হয়। 'ভবতারিণী' নামের অর্থ হলো—‘যিনি তাঁর সন্তানদের এই মায়াময় ভবসংসারের (জন্ম ও মৃত্যুর চক্র) দুঃখ-কষ্ট থেকে পার করেন বা মুক্তি দেন’।</p>
          <p>{' '}ভবতারিণীকে 'দক্ষিণা কালী' হিসেবে পূজা করা হয় । মা কালীর অন্যান্য উগ্র রূপের তুলনায় মা ভবতারিণী একটি অত্যন্ত শান্ত, মাতৃত্বপূর্ণ ও বরদায়ী রূপ।</p>
          <p>ঊনবিংশ শতাব্দীর মহান সাধক শ্রী রামকৃষ্ণ পরমহংসদেবের সাধনপীঠ হিসেবে এই মন্দির বিশ্বজুড়ে আধ্যাত্মিক পরিচিতি লাভ করে।</p>
        </div>
      </section>
      <section className="tara-section" data-bhavatarini-section="history-mythology" aria-labelledby="bhavatarini-history-heading">
        <h2 id="bhavatarini-history-heading">History / Mythology</h2>
        <div className="bhavatarini-history">
          <p>{`১৮৪৭ সালে কলকাতার জানবাজারের বিখ্যাত জমিদার ও দানশীলা নারী রানী রাসমণি এক বিশাল নৌবহর নিয়ে বারাণসী (কাশী) তীর্থযাত্রার প্রস্তুতি নিচ্ছিলেন। যাত্রার ঠিক আগের রাতে মা কালী তাকে স্বপ্নে দেখা দেন এবং বলেন—"কাশী যাওয়ার কোনো প্রয়োজন নেই। গঙ্গার তীরেই আমার মন্দির তৈরি করে সেখানে মূর্তিপূজার ব্যবস্থা করো, আমি এই মূর্তিতেই প্রকট হয়ে তোমার পূজা গ্রহণ করব।" স্বপ্নে আদেশ পেয়ে রানী রাসমণি কাশীযাত্রা বাতিল করেন। তিনি উত্তর কলকাতার গঙ্গার পূর্ব পাড়ে দক্ষিণেশ্বর গ্রামে জমি ক্রয় করেন। ১৮৪৭ সালে মন্দিরের নির্মাণকাজ শুরু হয় এবং ১৮৫৫ সালে প্রায় ৯ লক্ষ টাকা খরচে সম্পন্ন হয়।`}</p>
          <p>{`১৮৫৫ সালের ৩১ মে (১২৬২ বঙ্গাব্দের ৮ই জ্যৈষ্ঠ) স্নানযাত্রার পুণ্য তিথিতে মহাসমারোহে মন্দিরের গর্ভগৃহে দেবীমূর্তি প্রতিষ্ঠা করা হয়। দেবী কালীর এই বিশেষ রূপটির নাম দেওয়া হয় 'ভবতারিণী', যার অর্থ—"যিনি তাঁর ভক্তদের এই সংসার-সমুদ্র (ভব) থেকে মুক্তি বা ত্রাণ করেন।" মা ভবতারিণীর মূর্তিটি কষ্টিপাথরের তৈরি। তিনি একটি হাজার-পাপড়ির রুপোর পদ্মের ওপর শায়িত মহাদেবের (শিব) বুকের ওপর দণ্ডায়মান।`}</p>
          <p>{`মন্দির প্রতিষ্ঠার পর রানী রাসমণি ও তাঁর জামাতা মথুরবাবু রামকুমার চট্টোপাধ্যায়কে প্রধান পূজারী হিসেবে নিযুক্ত করেন। কিছুদিনের মধ্যেই তাঁর অনুজ গদাধর চট্টোপাধ্যায়—যিনি পরবর্তীকালে শ্রীরামকৃষ্ণ পরমহংসদেব নামে পরিচিত হন—মন্দিরের পূজার কাজ শুরু করেন। দক্ষিণেশ্বর মন্দির প্রাঙ্গণই ছিল শ্রীরামকৃষ্ণের কঠোর আধ্যাত্মিক সাধনা ও মা কালীর প্রত্যক্ষ দর্শনের প্রধান কেন্দ্র। তাঁর উপস্থিতির কারণে দক্ষিণেশ্বর একটি সাধারণ পারিবারিক জমিদারী মন্দির থেকে বিশ্ববিখ্যাত আধ্যাত্মিক তীর্থক্ষেত্রে পরিণত হয়। শ্রীরামকৃষ্ণের সহধর্মিণী ও আধ্যাত্মিক সঙ্গী শ্রীশ্রী মা সারদা দেবীও এখানকার 'নাহাবতখানায়' অবস্থান করে সাধনা করেছিলেন।`}</p>
        </div>
      </section>
      <section className="tara-section" data-bhavatarini-section="spiritual-significance" aria-labelledby="bhavatarini-significance-heading">
        <h2 id="bhavatarini-significance-heading">Spiritual Significance</h2>
        <div className="bhavatarini-significance">
          <p>{`সংস্কৃতে 'ভব' শব্দের অর্থ পার্থিব সংসার বা জন্ম-মৃত্যুর চক্র, এবং 'তারিণী' শব্দের অর্থ যিনি পার করে দেন বা নিস্তার দেন। ভক্তরা ভবতারিণী মাকে ভয়ংকর রূপের বিপরীতে, মন্দিরে অত্যন্ত শান্ত এবং স্নেহের এক উজ্জ্বল মহিমায় আরাধনা করেন । বিশ্বাস করা হয় যে, তিনি মানুষের অহংকার, মায়া ও মোহ দূর করে জীবাত্মাকে পরমাত্মার দিকে এগিয়ে নিয়ে যান।`}</p>
          <p>{`দক্ষিণাকালী রূপের বৈশিষ্ট্য অনুযায়ী মা ভবতারিণীর ডান পা ভগবান শিবের বুকের ওপর স্থাপিত। দেবীর ডান দিকের দুটি হাত 'অভয়' মুদ্রা (ভয় দূর করার ভঙ্গি) এবং 'বর' মুদ্রায় (আশীর্বাদ ও বর দেওয়ার ভঙ্গি) দীপ্তমান। এটি প্রমাণ করে যে মা তাঁর শরণাগত সন্তানকে সর্বদা রক্ষা করেন।`}</p>
          <p>{`শ্রীরামকৃষ্ণ এই বিগ্রহকে কোনো জড় পাথরের মূর্তি মনে করতেন না, বরং এক পরম জীবন্ত ও জাগ্রত সত্তা হিসেবে দেখতেন। তিনি মায়ের সাথে কথা বলতেন, নিজের হাতে অন্ন খাইয়ে দিতেন এবং মায়ের ভাবে বিভোর হয়ে থাকতেন। তাঁর এই ব্যাকুলতা সনাতন ধর্মে মাতৃসাধনার এক নতুন দিগন্ত উন্মোচন করেছিল।`}</p>
          <p>{`স্বামী বিবেকানন্দ (পূর্বাশ্রমের নাম নরেন্দ্রনাথ দত্ত) । ১৮৮১ সালে তিনি প্রথম দক্ষিণেশ্বর কালীবাড়িতে শ্রীরামকৃষ্ণ পরমহংসদেবের সাথে পরিচিত হন। স্বামী বিবেকানন্দ পরবর্তীকালে উল্লেখ করেছিলেন যে, দক্ষিণেশ্বরেই তিনি ঈশ্বরকে মানুষেরূপে এবং অনুভূতির স্তরে প্রত্যক্ষ করেছিলেন।`}</p>
        </div>
      </section>
      <section className="tara-section" data-bhavatarini-section="gallery" aria-labelledby="bhavatarini-gallery-heading">
        <h2 id="bhavatarini-gallery-heading">Gallery</h2>{unavailable}
      </section>
      <section className="tara-section" data-bhavatarini-section="location" aria-labelledby="bhavatarini-location-heading">
        <h2 id="bhavatarini-location-heading">Location</h2>
        <p lang="bn" style={{ whiteSpace: 'pre-line' }}>{bhavatariniLocationDescription}</p>
        <div className="tara-map-placeholder" role="group" aria-label="Dakshineswar Temple map preview">
          <div className="kali-map-preview">
            <iframe
              title={`Map preview for Dakshineswar Temple at ${bhavatariniTempleCoordinates}`}
              src={bhavatariniMapEmbedUrl}
              loading="lazy"
              referrerPolicy="no-referrer"
              aria-hidden="true"
              tabIndex={-1}
            />
            <a
              className="kali-map-preview__open"
              href={bhavatariniMapSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open Dakshineswar Temple in Google Maps at ${bhavatariniTempleCoordinates} (opens in a new tab)`}
            >
              <span>Dakshineswar Temple</span>
              <span>Tap to open map · {bhavatariniTempleCoordinates}</span>
            </a>
          </div>
          <p>Dakshineswar Temple at coordinates {bhavatariniTempleCoordinates}.</p>
        </div>
      </section>
      <section className="tara-section" data-bhavatarini-section="other-information" aria-labelledby="bhavatarini-other-heading">
        <h2 id="bhavatarini-other-heading">Other Relevant Information</h2>
        {unavailable}
        <nav className="tara-service-related" aria-label="Related Maa Bhavatarini pages">
          <Link className="btn btn-outline" href={bhavatariniServicePath}>Book Your Service</Link>
          <Link href="/devis">All Devi traditions</Link>
        </nav>
        <ShareAndDevotion title="Maa Bhavatarini" />
      </section>
    </div>
  );
}
