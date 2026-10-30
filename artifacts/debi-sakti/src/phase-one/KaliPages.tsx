import { Link } from 'wouter';
import { ArrowRight } from 'lucide-react';
import { PromotionSlot } from '../components/PromotionSlot';
import { ShareAndDevotion } from './ShareAndDevotion';
import { kaliKnowYourDeityPath } from './mahavidya-content';
import './phase-one.css';

export const kaliIntroduction =
  "তান্ত্রিক হিন্দুধর্মের পরিমণ্ডলে আদি মহাশক্তির দশটি বিশেষ রূপ 'দশমহাবিদ্যা' নামে পরিচিত, যা সাধককে পরম জ্ঞান ও আধ্যাত্মিক মুক্তির ভিন্ন ভিন্ন পথ প্রদর্শন করে। এই দশ মহাবিদার মধ্যে প্রথম ও প্রধান হলেন স্বয়ং দেবী কালী। প্রখ্যাত তান্ত্রিক শ্লোক অনুযায়ী—“কালিকা সর্ববিদ্যানাং প্রথমা পরিকীর্তিতা” অর্থাৎ, সমস্ত ঐশ্বরিক বিদ্যার মধ্যে কালিকা হলেন আদি ও প্রধান।\nকালী' শব্দটি এসেছে 'কাল' বা সময় থেকে। তন্ত্র মতে, মহাবিশ্বের সূচনা হয়েছে সময়ের স্পন্দনের সাথে। আলো ও সৃষ্টির উদ্ভবের আগে যে পরম আদিম অন্ধকার ও শূন্যতা বিদ্যমান ছিল, দেবী কালী হলেন তারই মূর্ত প্রতীক।\nনির্বাণ তন্ত্রসহ বিভিন্ন প্রধান তন্ত্রগ্রন্থে দেবীকে পরম ব্রহ্ম বা সর্বোচ্চ সত্য বলা হয়েছে। বাকি নয়জন মহাবিদ্যাকে দেবী কালীরই বিভিন্ন রূপ বা মহাজাগতিক প্রকাশ হিসেবে গণ্য করা হয়।";

const pending = <p className="tara-empty-state">Content not yet provided.</p>;

export function KaliServicePage() {
  return (
    <main className="tara-service-page" data-testid="kali-service-page">
      <PromotionSlot />
      <section className="tara-service-hero" aria-labelledby="kali-service-title">
        <div className="kali-service-image-placeholder">Image not yet provided</div>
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
        </div>
        <div className="tara-identity-copy">
          <p lang="bn" style={{ whiteSpace: 'pre-line' }}>{kaliIntroduction}</p>
        </div>
      </section>
      <section className="tara-section" data-kali-section="history-mythology" aria-labelledby="kali-history-heading">
        <h2 id="kali-history-heading">History / Mythology</h2>{pending}
      </section>
      <section className="tara-section" data-kali-section="spiritual-significance" aria-labelledby="kali-significance-heading">
        <h2 id="kali-significance-heading">Spiritual Significance</h2>{pending}
      </section>
      <section className="tara-section" data-kali-section="gallery" aria-labelledby="kali-gallery-heading">
        <h2 id="kali-gallery-heading">Gallery</h2>{pending}
      </section>
      <section className="tara-section" data-kali-section="location" aria-labelledby="kali-location-heading">
        <h2 id="kali-location-heading">Location</h2>{pending}
      </section>
      <section className="tara-section" data-kali-section="other-information" aria-labelledby="kali-other-heading">
        <h2 id="kali-other-heading">Other Relevant Information</h2>{pending}
        <nav className="tara-service-related" aria-label="Related Kali pages">
          <Link href="/dash-mahavidya/kali">Kali Page A · Service options</Link>
          <Link href="/dash-mahavidya">All Dash Mahavidya</Link>
        </nav>
        <ShareAndDevotion title="Kali · Dash Mahavidya" />
      </section>
    </div>
  );
}
