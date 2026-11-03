import { Link } from 'wouter';
import { ArrowRight } from 'lucide-react';
import { PromotionSlot } from '../components/PromotionSlot';
import { specimenPromotions } from '../components/specimen-promotions';
import { ShareAndDevotion } from './ShareAndDevotion';
import { kaliKnowYourDeityPath } from './mahavidya-content';
import { assetManifest } from '../asset-provenance';
import './phase-one.css';

export const kaliIntroduction =
  "তান্ত্রিক হিন্দুধর্মের পরিমণ্ডলে আদি মহাশক্তির দশটি বিশেষ রূপ 'দশমহাবিদ্যা' নামে পরিচিত, যা সাধককে পরম জ্ঞান ও আধ্যাত্মিক মুক্তির ভিন্ন ভিন্ন পথ প্রদর্শন করে। এই দশ মহাবিদার মধ্যে প্রথম ও প্রধান হলেন স্বয়ং দেবী কালী। প্রখ্যাত তান্ত্রিক শ্লোক অনুযায়ী—“কালিকা সর্ববিদ্যানাং প্রথমা পরিকীর্তিতা” অর্থাৎ, সমস্ত ঐশ্বরিক বিদ্যার মধ্যে কালিকা হলেন আদি ও প্রধান।\nকালী' শব্দটি এসেছে 'কাল' বা সময় থেকে। তন্ত্র মতে, মহাবিশ্বের সূচনা হয়েছে সময়ের স্পন্দনের সাথে। আলো ও সৃষ্টির উদ্ভবের আগে যে পরম আদিম অন্ধকার ও শূন্যতা বিদ্যমান ছিল, দেবী কালী হলেন তারই মূর্ত প্রতীক।\nনির্বাণ তন্ত্রসহ বিভিন্ন প্রধান তন্ত্রগ্রন্থে দেবীকে পরম ব্রহ্ম বা সর্বোচ্চ সত্য বলা হয়েছে। বাকি নয়জন মহাবিদ্যাকে দেবী কালীরই বিভিন্ন রূপ বা মহাজাগতিক প্রকাশ হিসেবে গণ্য করা হয়।";

export const kaliHistoryMythology = `​প্রাক-বৈদিক ও আদিবাসী সংস্কৃতি থেকে শুরু করে পৌরাণিক কাল পর্যন্ত দেবীর রূপের বিবর্তন লক্ষ্য করা যায়।
​প্রাক-বৈদিক মূল: বৈদিক সাহিত্যে (যেমন অথর্ববেদ-এ) 'কালী' নামটি অগ্নির সপ্ত জিহ্বার একটি হিসেবে উল্লিখিত হলেও, স্বতন্ত্র দেবী হিসেবে তাঁর প্রকাশ ঘটে পরবর্তীতে। গবেষকদের মতে, দক্ষিণ এশিয়ার প্রাক-আর্য ও আদিবাসী সংস্কৃতির মধ্যেই এই দেবীর আদি রূপের ধারণা নিহিত ছিল।
​পৌরাণিক গ্রন্থে আত্মপ্রকাশ: পঞ্চম থেকে ষষ্ঠ শতাব্দীর বিখ্যাত গ্রন্থ দেবী মাহাত্ম্যম্ (শ্রীশ্রীচণ্ডী)-এ দেবীর উগ্র রূপ সুপ্রতিষ্ঠিত হয়।
মহাকালী রূপ : অসুর মধু ও কৈটভ বধের সময় বিষ্ণুর যোগনিদ্রা ভঙ্গ করতে মহাকালী রূপের প্রকাশ ঘটে।
কালিকা রূপ: চণ্ড ও মুণ্ড নামক দুই অসুর সেনাপতিকে বধ করতে দেবী কৌশিকীর (দুর্গা) ললাট বা ভ্রুকুটি থেকে এক উগ্র দেবীর জন্ম হয়, যিনি চামুণ্ডা বা কালিকা নামে পরিচিত। পরবর্তীতে তিনি রক্তবীজ নামক অসুরের রক্ত মাটিতে পড়ার আগেই তা পান করে তাকে ধ্বংস করেন।
 পরবর্তীতে কালিকা পুরাণ, মহানির্বাণ তন্ত্র এবং বিভিন্ন শাক্ত দর্শন গ্রন্থে দেবীর পূজা পদ্ধতি ও তাত্ত্বিক রূপ বিস্তারিতভাবে ব্যাখ্যা করা হয়েছে।
ঐতিহাসিক ও ভাষাবিদদের মতে, 'কলকাতা' নামটির উৎপত্তি মূলত 'কালীক্ষেত্র' বা 'কালীঘাট' শব্দ থেকেই হয়েছে।`;

export const kaliSpiritualSignificance = `মহাবিদ্যা হিসেবে কালী হলেন জ্ঞান শক্তির প্রতীক। তিনি ভক্তকে কেবল সাময়িক পার্থিব সুখ দেন না, বরং তাঁর জ্ঞানের খড়্গ দিয়ে মানুষের সমস্ত দুঃখের মূল কারণ—'অহংকার' ও 'ভয়' কেটে ফেলেন। কালীর সাধনা করলে মানুষ মৃত্যুর ভয়কে জয় করতে পারে, সুখ-দুঃখের দ্বৈততা থেকে মুক্ত হয় এবং জন্ম-মৃত্যুর চক্র থেকে মুক্তি বা মোক্ষ লাভ করে।
দেবী কালিকা (যিনি কালী, মহাকালী বা দক্ষিণ কালিকা নামেও পরিচিত) হলেন হিন্দুধর্মের অন্যতম প্রধান এবং অত্যন্ত শক্তিশালী এক দেবী। তিনি সময়, পরিবর্তন, সৃষ্টি এবং অহংকার ও অজ্ঞানতার সংহারকারী রূপের প্রতীক।
শাক্ত ঐতিহ্য অনুযায়ী, তিনি কেবল সংহারকর্ত্রী নন; তিনি হলেন মহাজাগতিক শক্তির উৎস (আদ্যাশক্তি) এবং পরম করুণাময়ী জননী। তিনি তাঁর ভক্তদের সব রকমের ভয় ও নেতিবাচকতা থেকে মুক্ত করে মোক্ষ বা মুক্তি প্রদান করেন।`;

export const kaliLocationDescription = `কালীঘাট হলো ভারতের পশ্চিমবঙ্গ রাজ্যের দক্ষিণ কলকাতার একটি অন্যতম ঐতিহাসিক এবং ঘনবসতিপূর্ণ এলাকা। এটি বিশ্ববিখ্যাত কালীঘাট কালী মন্দিরের জন্য পরিচিত। এই মন্দির আদি গঙ্গার (হুগলি নদীর আদি প্রবাহ) তীরে অবস্থিত।
পিনকোড: কালীঘাট এলাকার প্রধান পিনকোড হলো ৭০০০২৬ (পার্শ্ববর্তী এলাকাভেদে ৭০০০২৫ এবং ৭০০০২৯-ও প্রযোজ্য)।`;

export const kaliOtherInformationHeading = 'দশমহাবিদ্যায় কালীর গূঢ় আধ্যাত্মিক প্রতীক :';

export const kaliOtherInformationParagraphs = [
  'পৌরাণিক কাহিনীতে কালীকে যুদ্ধের ময়দানের উগ্র দেবী হিসেবে দেখানো হলেও, দশমহাবিদ্যা ঐতিহ্যে তাঁর রূপের পেছনে অত্যন্ত গভীর ও সূক্ষ্ম তান্ত্রিক তত্ত্ব লুকিয়ে রয়েছে:',
  'ঘন কৃষ্ণবর্ণ গায়ের রং: এটি অনন্ত মহাজাগতিক শূন্যতার প্রতীক, যা মহাপ্রলয়ের সময় সমগ্র সৃষ্টিকে নিজের মধ্যে গুটিয়ে নেয়। যেভাবে সমস্ত রং কালো রঙের মধ্যে মিশে যায়, ঠিক তেমনই জগতের সমস্ত নাম ও রূপ দেবী কালীর মধ্যে বিলীন হয়ে যায়।',
  'দিগম্বরী রূপ (বস্ত্রহীন): এর অর্থ হল দেবী মায়ার আবরণ মুক্ত। তিনি কোনো সামাজিক সংস্কার, জাগতিক কন্ডিশনিং বা কৃত্রিমতার ঊর্ধ্বে—তিনিই পরম ও নগ্ন সত্য।',
  'বাহান্নটি নরমুণ্ডের মালা: এই মুণ্ডগুলো আসলে সংস্কৃত বর্ণমালার (মাতৃকা) প্রতীক। এটি বোঝায় যে তিনি শব্দ, কম্পন এবং সমস্ত বিদ্যার মূল উৎস, এবং তিনিই মানুষের মিথ্যা অহংকার ও পরিচিতির সংহারক।',
  'শিবের বুকে চণ্ডী: ভগবান শিব হলেন নিষ্ক্রিয়, পরম চেতনা (Consciousness) এবং দেবী কালী হলেন গতিশীল, সক্রিয় আদি শক্তি (Energy)। শিবের স্থির দেহের ওপর কালীর নৃত্য দেখায় যে, শক্তির স্পর্শ ছাড়া চেতনা নিজে নিষ্ক্রিয় বা জড়বৎ থাকে।',
] as const;

const kaliTempleCoordinates = '22.52034° N, 88.34342° E';
const kaliMapSearchUrl = 'https://www.google.com/maps/search/?api=1&query=22.52034%2C88.34342';
const kaliMapEmbedUrl = 'https://www.openstreetmap.org/export/embed.html?bbox=88.33842%2C22.51534%2C88.34842%2C22.52534&layer=mapnik&marker=22.52034%2C88.34342';
const kaliProfileImage = '/visuals/kali-profile-user.jpg';
const kaliProfileImageInfo = assetManifest.find(asset => asset.filename === kaliProfileImage)!;
if (!kaliProfileImageInfo) throw new Error('Kali profile image provenance is missing.');

const pending = <p className="tara-empty-state">Content not yet provided.</p>;

export function KaliServicePage() {
  return (
    <main className="tara-service-page" data-testid="kali-service-page">
      <PromotionSlot promotions={specimenPromotions} />
      <section className="tara-service-hero" aria-labelledby="kali-service-title">
        <figure className="tara-service-hero__image kali-profile-image">
          <img
            src={kaliProfileImage}
            alt={kaliProfileImageInfo.alt}
            width={kaliProfileImageInfo.pixels.width}
            height={kaliProfileImageInfo.pixels.height}
            decoding="async"
          />
        </figure>
        <div className="tara-service-hero__content">
          <h1 id="kali-service-title">Kali</h1>
          <h2>Service options</h2>
          <p>Kali-specific service details are not yet configured. Service selection and booking are unavailable.</p>
          <Link className="btn btn-outline" href={kaliKnowYourDeityPath}>Know Your Deity</Link>
        </div>
      </section>

      <section className="tara-service-panel" aria-labelledby="kali-service-options-title">
        <div className="tara-service-section-heading">
          <span className="eyebrow">Operational journey</span>
          <h2 id="kali-service-options-title">Configure a service</h2>
        </div>
        <p className="tara-service-notice" role="status">
          No approved Kali-specific service is configured. Existing catalogue entries are illustrative and are not identified as Kali services.
        </p>
        <div className="tara-service-fields">
          <label>Date<input type="date" disabled aria-describedby="kali-date-status" /><span id="kali-date-status" className="tara-service-field-note">Availability not configured.</span></label>
          <label>Pax<input type="number" min="1" disabled aria-describedby="kali-pax-status" /><span id="kali-pax-status" className="tara-service-field-note">Participant limits not configured.</span></label>
          <label className="tara-service-fields__wide">Package<select disabled defaultValue="" aria-describedby="kali-package-status"><option value="">Not configured</option></select><span id="kali-package-status" className="tara-service-field-note">No approved Kali package is available to select.</span></label>
        </div>
        <div className="tara-service-optional-grid">
          <fieldset><legend>Arpan</legend><p>Options not configured.</p><button type="button" disabled>Choose Arpan · unavailable</button></fieldset>
          <fieldset><legend>Seva</legend><p>Options not configured.</p><button type="button" disabled>Choose Seva · unavailable</button></fieldset>
        </div>
        <div className="tara-service-total" aria-live="polite"><span>Bill / total</span><strong>Not available</strong><p>No approved Kali-specific prices are configured.</p></div>
      </section>

      <section className="tara-service-panel" aria-labelledby="kali-service-next-title">
        <div className="tara-service-section-heading"><span className="eyebrow">Next steps</span><h2 id="kali-service-next-title">Account, terms and confirmation</h2></div>
        <ol className="tara-service-journey">
          <li><strong>Registration or sign-in</strong><span>Secure account flow not configured.</span></li>
          <li><strong>Terms acceptance</strong><span>Service-specific terms are not configured.</span></li>
          <li><strong>Booking and payment</strong><span>Disabled; no request or transaction will be submitted.</span></li>
          <li><strong>Confirmation or updates</strong><span>No booking reference or confirmation can be issued.</span></li>
        </ol>
        <label className="tara-service-terms"><input type="checkbox" disabled /><span>Terms acceptance is unavailable until approved service terms are configured.</span></label>
        <button type="button" className="btn" disabled aria-disabled="true">Booking &amp; payment · unavailable</button>
        <p className="tara-service-safety">Do not enter personal, contact, health or devotional-intention information here. No service, ritual, availability, or outcome is promised.</p>
      </section>
      <nav className="tara-service-related" aria-label="Related Kali pages">
        <Link href={kaliKnowYourDeityPath}>Know Your Deity: Kali</Link>
        <Link href="/dash-mahavidya">All Dash Mahavidya <ArrowRight size={14} aria-hidden="true" /></Link>
      </nav>
    </main>
  );
}

export function KaliContent() {
  return (
    <div className="tara-page" data-testid="kali-editorial-content">
      <section className="tara-section tara-identity" data-kali-section="identity" aria-labelledby="kali-opening-title">
        <div className="tara-opening">
          <div className="tara-opening__copy">
            <h1 id="kali-opening-title">Kali</h1>
            <h2>First Mahavidya</h2>
          </div>
          <figure className="tara-photo tara-opening__photo kali-profile-image">
            <img
              src={kaliProfileImage}
              alt={kaliProfileImageInfo.alt}
              width={kaliProfileImageInfo.pixels.width}
              height={kaliProfileImageInfo.pixels.height}
              decoding="async"
            />
          </figure>
        </div>
        <div className="tara-identity-copy">
          <p lang="bn" style={{ whiteSpace: 'pre-line' }}>{kaliIntroduction}</p>
        </div>
      </section>
      <section className="tara-section" data-kali-section="history-mythology" aria-labelledby="kali-history-heading">
        <h2 id="kali-history-heading">History / Mythology</h2>
        <p lang="bn" style={{ whiteSpace: 'pre-line' }}>{kaliHistoryMythology}</p>
      </section>
      <section className="tara-section" data-kali-section="spiritual-significance" aria-labelledby="kali-significance-heading">
        <h2 id="kali-significance-heading">Spiritual Significance</h2>
        <p lang="bn" style={{ whiteSpace: 'pre-line' }}>{kaliSpiritualSignificance}</p>
      </section>
      <section className="tara-section" data-kali-section="gallery" aria-labelledby="kali-gallery-heading">
        <h2 id="kali-gallery-heading">Gallery</h2>{pending}
      </section>
      <section className="tara-section" data-kali-section="location" aria-labelledby="kali-location-heading">
        <h2 id="kali-location-heading">Location</h2>
        <p lang="bn" style={{ whiteSpace: 'pre-line' }}>{kaliLocationDescription}</p>
        <div className="tara-map-placeholder" role="group" aria-label="Kalighat Kali Temple map preview">
          <div className="kali-map-preview">
            <iframe
              title={`Map preview for Kalighat Kali Temple at ${kaliTempleCoordinates}`}
              src={kaliMapEmbedUrl}
              loading="lazy"
              referrerPolicy="no-referrer"
              aria-hidden="true"
              tabIndex={-1}
            />
            <a
              className="kali-map-preview__open"
              href={kaliMapSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open Kalighat Kali Temple in Google Maps at ${kaliTempleCoordinates} (opens in a new tab)`}
            >
              <span>Kalighat Kali Temple</span>
              <span>Tap to open map · {kaliTempleCoordinates}</span>
            </a>
          </div>
          <p>Kalighat Kali Temple at coordinates {kaliTempleCoordinates}.</p>
        </div>
      </section>
      <section className="tara-section" data-kali-section="other-information" aria-labelledby="kali-other-heading">
        <h2 id="kali-other-heading">Other Relevant Information</h2>
        <h3 lang="bn">{kaliOtherInformationHeading}</h3>
        <div className="tara-copy-block">
          {kaliOtherInformationParagraphs.map((paragraph) => <p lang="bn" key={paragraph}>{paragraph}</p>)}
        </div>
        <nav className="tara-service-related" aria-label="Related Kali pages">
          <Link className="btn btn-outline" href="/dash-mahavidya/kali">Book Your Service</Link>
          <Link href="/dash-mahavidya">All Dash Mahavidya</Link>
        </nav>
        <ShareAndDevotion title="Kali · Dash Mahavidya" />
      </section>
    </div>
  );
}
