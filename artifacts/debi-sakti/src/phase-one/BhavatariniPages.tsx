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
        <h2 id="bhavatarini-history-heading">History / Mythology</h2>{unavailable}
      </section>
      <section className="tara-section" data-bhavatarini-section="spiritual-significance" aria-labelledby="bhavatarini-significance-heading">
        <h2 id="bhavatarini-significance-heading">Spiritual Significance</h2>{unavailable}
      </section>
      <section className="tara-section" data-bhavatarini-section="gallery" aria-labelledby="bhavatarini-gallery-heading">
        <h2 id="bhavatarini-gallery-heading">Gallery</h2>{unavailable}
      </section>
      <section className="tara-section" data-bhavatarini-section="location" aria-labelledby="bhavatarini-location-heading">
        <h2 id="bhavatarini-location-heading">Location</h2>{unavailable}
      </section>
      <section className="tara-section" data-bhavatarini-section="other-information" aria-labelledby="bhavatarini-other-heading">
        <h2 id="bhavatarini-other-heading">Other Relevant Information</h2>
        {unavailable}
        <nav className="tara-service-related" aria-label="Related Maa Bhavatarini pages">
          <Link href={bhavatariniServicePath}>Maa Bhavatarini · Page A</Link>
          <Link href="/devis">All Devi traditions</Link>
        </nav>
        <ShareAndDevotion title="Maa Bhavatarini" />
      </section>
    </div>
  );
}
