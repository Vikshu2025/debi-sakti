import { Link } from 'wouter';
import { ShareAndDevotion } from './ShareAndDevotion';
import { editorialRecords } from './editorial';
import { taraOwnerSource } from './tara-source-content';
import './phase-one.css';

const taraRecord = editorialRecords['/dash-mahavidya/tara/know-your-deity'];

export function TaraContent() {
  return <div className="tara-page" data-testid="tara-editorial-content">
    <section className="tara-section tara-identity" data-tara-section="identity" aria-labelledby="tara-section-deity-heading">
      <div className="tara-opening">
        <div className="tara-opening__copy">
          <span className="eyebrow">DEBI SAKTI · <Link href="/dash-mahavidya">Dash Mahavidya</Link></span>
          <h1>Maa Tara</h1>
          <h2 id="tara-section-deity-heading">Deity Identity</h2>
          <p className="tara-intro">Guidance and protection; she offers refuge to the distressed.</p>
        </div>
        <figure className="tara-photo tara-opening__photo">
          <img
            src="/visuals/maa-tara-devotional-user.webp"
            alt="A front-facing devotional image identified by the user as Maa Tara, with an ornate silver-toned crown, white flowers and red offerings; the specific shrine is unverified."
            width="467"
            height="980"
            loading="eager"
            decoding="async"
          />
          <figcaption>
            User-supplied devotional photograph identified as Maa Tara; not verified as an image from Tarapith or a particular shrine.
          </figcaption>
        </figure>
      </div>
      <div className="tara-identity-copy">
        <p lang="bn">দেবী তারা (সংস্কৃত: तारा) হলেন মহাশক্তির একটি বিশিষ্ট রূপ। দেবী তাঁরা দশমহাবিদ্যার দ্বিতীয় মহাবিদ্যা। যিনি তারণ (রক্ষা) করেন, তিনি তারা। বিশ্বের উৎস হিরণ্যগর্ভের শক্তি এবং মহাশূন্যের প্রতীক। তাঁর বাম চরণ শবরূপী শিবের হৃদয়ে স্থাপিত। তাঁরা মায়ের আটটি রূপ হল- ১. উগ্র তারা, ২. মহোগ্রা তারা, ৩. একজটা তারা, ৪. বজ্র তারা, ৫. নীলসরস্বতী তারা, ৬. নিত্যা তারা, ৭. তারিণী তারা, ৮. কামেশ্বরী তারা।</p>
        <p className="data-note">Photographer and broader publication rights remain unknown/pending; the original upload is preserved unchanged.</p>
      </div>
    </section>

    <section className="tara-section" id="tara-temple-history" data-tara-section="temple-history" aria-labelledby="tara-temple-history-heading">
      <h2 id="tara-temple-history-heading">Temple History</h2>
      <p className="tara-empty-state">Content not yet provided.</p>
    </section>

    <section className="tara-section" id="tara-spiritual-significance" data-tara-section="spiritual-significance" aria-labelledby="tara-spiritual-significance-heading">
      <h2 id="tara-spiritual-significance-heading">Spiritual Significance</h2>
      <p className="tara-empty-state">Content not yet provided.</p>
    </section>

    <section className="tara-section" id="tara-gallery" data-tara-section="gallery" aria-labelledby="tara-gallery-heading">
      <h2 id="tara-gallery-heading">Gallery</h2>
      <p className="tara-empty-state">Content not yet provided.</p>
    </section>

    <section className="tara-section" id="tara-location" data-tara-section="location" aria-labelledby="tara-location-heading">
      <h2 id="tara-location-heading">Location and Visitor Information</h2>
      <p>Tarapith, Birbhum, West Bengal, near the Dwarka River, coordinates approximately 24.11° N, 87.80° E, nearest city/railway hub Rampurhat.</p>
      <p><a href="https://www.google.com/maps/search/?api=1&query=Tarapith%2C+Birbhum%2C+West+Bengal" target="_blank" rel="noopener noreferrer">Open a place-name map search for Tarapith (opens in a new tab)</a></p>
    </section>

    <section className="tara-section" id="tara-other-information" data-tara-section="other-information" aria-labelledby="tara-other-information-heading">
      <h2 id="tara-other-information-heading">Other Relevant Information</h2>
      <div className="tara-copy-block">
        <ol className="tara-forms" lang="bn">{taraOwnerSource.eightForms.map(form =>
          <li key={form}>{form}</li>)}</ol>
      </div>

      <div className="tara-copy-block">
        <h3 lang="bn">মা তারার বীজ মন্ত্র</h3>
        <blockquote className="tara-mantra" lang="bn">{taraOwnerSource.bijaMantra}</blockquote>
        <h3 lang="bn">মা তারার ধ্যান মন্ত্র</h3>
        <pre className="tara-mantra tara-dhyana" lang="bn">{taraOwnerSource.dhyanaMantra}</pre>
      </div>

      <p><Link className="btn-quiet" href="/puja-seva">Puja &amp; Seva</Link></p>
      <ShareAndDevotion title="Maa Tara · Dash Mahavidya" />
    </section>
  </div>;
}
