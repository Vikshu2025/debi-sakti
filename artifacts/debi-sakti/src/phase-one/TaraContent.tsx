import { Link } from 'wouter';
import { ShareAndDevotion } from './ShareAndDevotion';
import { editorialRecords } from './editorial';
import { taraOwnerSource } from './tara-source-content';
import { assetManifest } from '../asset-provenance';
import './phase-one.css';

const taraRecord = editorialRecords['/dash-mahavidya/tara/know-your-deity'];
const taraImage = assetManifest.find(asset => asset.filename === '/visuals/maa-tara-devotional-user.jpg')!;
if (!taraImage) throw new Error('Maa Tara image provenance is missing.');

const taraGalleryItems: Array<{ filename: string; title: string; generated: boolean; contain?: boolean }> = [
  { filename: '/visuals/debi-tara-gallery-entrance.jpg', title: 'Temple exterior / entrance', generated: true },
  { filename: taraImage.filename, title: 'Maa Tara / deity', generated: false, contain: true },
  { filename: '/visuals/debi-tara-gallery-sanctum.jpg', title: 'Temple sanctum', generated: true },
  { filename: '/visuals/debi-tara-gallery-offerings.jpg', title: 'Puja and offerings', generated: true },
  { filename: '/visuals/debi-tara-gallery-courtyard.jpg', title: 'Temple premises / courtyard', generated: true },
  { filename: '/visuals/debi-tara-gallery-ceremony.jpg', title: 'Religious ceremony', generated: true },
  { filename: '/visuals/debi-tara-gallery-pilgrims.jpg', title: 'Pilgrims / devotees', generated: true },
  { filename: '/visuals/debi-tara-gallery-surroundings.jpg', title: 'Temple surroundings', generated: true },
];

export function TaraContent() {
  return <div className="tara-page" data-testid="tara-editorial-content">
    <section className="tara-section tara-identity" data-tara-section="identity" aria-labelledby="tara-opening-title">
      <div className="tara-opening">
        <div className="tara-opening__copy">
          <h1 id="tara-opening-title">Maa Tara</h1>
          <p className="tara-intro">Guidance and protection; she offers refuge to the distressed.</p>
        </div>
        <figure className="tara-photo tara-opening__photo tara-profile-image">
          <img
            src={taraImage.filename}
            alt={taraImage.alt}
            width={taraImage.pixels.width}
            height={taraImage.pixels.height}
            loading="eager"
            decoding="async"
          />
        </figure>
      </div>
      <div className="tara-identity-copy">
        <p lang="bn">দেবী তারা (সংস্কৃত: तारा) হলেন মহাশক্তির একটি বিশিষ্ট রূপ। দেবী তাঁরা দশমহাবিদ্যার দ্বিতীয় মহাবিদ্যা। যিনি তারণ (রক্ষা) করেন, তিনি তারা। বিশ্বের উৎস হিরণ্যগর্ভের শক্তি এবং মহাশূন্যের প্রতীক। তাঁর বাম চরণ শবরূপী শিবের হৃদয়ে স্থাপিত। তাঁরা মায়ের আটটি রূপ হল- ১. উগ্র তারা, ২. মহোগ্রা তারা, ৩. একজটা তারা, ৪. বজ্র তারা, ৫. নীলসরস্বতী তারা, ৬. নিত্যা তারা, ৭. তারিণী তারা, ৮. কামেশ্বরী তারা।</p>
      </div>
    </section>

    <section className="tara-section" id="tara-temple-history" data-tara-section="temple-history" aria-labelledby="tara-temple-history-heading">
      <h2 id="tara-temple-history-heading">History / Mythology</h2>
      <p lang="bn" style={{ whiteSpace: 'pre-line' }}>{'কিংবদন্তি অনুসারে:\nশিবের স্ত্রী সতী তার পিতা দক্ষের "শিবহীন" যজ্ঞ সম্পাদনার ঘটনায় অপমানিত বোধ করে। স্বামীনিন্দা সহ্য করতে না পেরে তিনি যজ্ঞস্থলেই আত্মাহুতি দেন। এই ঘটনায় শিব ক্রুদ্ধ হয়ে সতীর দেহ কাঁধে নিয়ে প্রলয়নৃত্য শুরু করেন। তখন বিষ্ণু শিবের ক্রোধ শান্ত করতে সুদর্শন চক্র দ্বারা সতীর দেহ খণ্ডবিখণ্ড করে দেন। সতীর দেহ একান্নটি খণ্ডে ছিন্ন হয়ে পৃথিবীর নানা স্থানে পতিত হয়। এইসকল স্থান "শক্তিপীঠ" হিসেবে পরিগনিত হয় । সতীর তৃতীয় নয়ন বা নয়নতারা তারাপুর গ্রামে পড়ে এবং প্রস্তরীভূত হয়ে যায় এবং তারাপীঠ নামে প্রসিদ্ধি লাভ করে।'}</p>
      <p lang="bn" style={{ whiteSpace: 'pre-line' }}>{'অপর একটি কিংবদন্তি অনুসারে:\nসমুদ্র মন্থনের সময় উত্থিত হলাহল বিষ পান করার পর বিষের জ্বালায় শিবের কণ্ঠ জ্বলতে শুরু করে। এই সময় তারাদেবী শিবকে আপন স্তন্য পান করিয়ে তার জ্বালা নিবারণ করেন। স্থানীয় কিংবদন্তি অনুসারে, বশিষ্ঠ তারাপীঠ নামে প্রসিদ্ধ এই তীর্থে দেবী সতীর পূজা শুরু করেন। পীঠস্থানগুলির মধ্যে তারাপীঠ একটি "সিদ্ধপীঠ", অর্থাৎ এখানে সাধনা করলে সাধক জ্ঞান, আনন্দ ও সিদ্ধি বা অলৌকিক ক্ষমতা প্রাপ্ত হন।'}</p>
      <p lang="bn">লোকমুখে প্রচারিত অপর একটি কিংবদন্তি অনুসারে : বশিষ্ঠ এখানে তারাদেবীর তপস্যা করেছিলেন। কিন্তু তিনি অসফল হন। তখন তিনি তিব্বতে গিয়ে বিষ্ণুর অবতার বুদ্ধের সঙ্গে সাক্ষাৎ করেন। বুদ্ধ তাকে বামমার্গে পঞ্চমকার সহ তারাদেবীর পূজা করতে বলেন।  বুদ্ধের উপদেশক্রমে বশিষ্ঠ তারাপীঠে এসে ৩ লক্ষ বার তারা মন্ত্র জপ করেন। তারাদেবী প্রীত হয়ে বশিষ্ঠকে দর্শন দেন।</p>
    </section>

    <section className="tara-section" id="tara-spiritual-significance" data-tara-section="spiritual-significance" aria-labelledby="tara-spiritual-significance-heading">
      <h2 id="tara-spiritual-significance-heading">Spiritual Significance</h2>
      <p lang="bn">বাংলায় দেবী তারা বা মা তারা হিন্দু ধর্ম, বিশেষ করে তান্ত্রিক সাধনা এবং শাক্তধর্মে এক অত্যন্ত গুরুত্বপূর্ণ ও প্রভাবশালী শক্তিপীঠের দেবী। হিন্দু ধর্মে দশমহাবিদ্যার দ্বিতীয় রূপ হলেন দেবী তারা। কালীর মতোই তিনি উগ্রা, প্রক্ষোভহীন এবং মহাশক্তির প্রতীক। তান্ত্রিক সাধনায় তাঁকে জ্ঞানের দেবী বলা হয়, যিনি ভক্তদের সংসারের অন্ধকার ও মায়া থেকে মুক্ত করেন। "তারিণী" অর্থ যিনি উদ্ধার করেন; সেই অনুসারে তিনি বিপদ ও সংসার সাগর থেকে উদ্ধারকর্ত্রী। দেবী তাঁর ভক্তদের যেকোনো উগ্র বা ভীষণ বিপদ থেকে রক্ষা করেন, তাই তাঁর আরেক নাম উগ্রতারা।</p>
    </section>

    <section className="tara-section" id="tara-gallery" data-tara-section="gallery" aria-labelledby="tara-gallery-heading">
      <h2 id="tara-gallery-heading">Gallery</h2>
      <p className="tara-gallery-note">Temporary gallery visuals for layout review only. Generated scenes are illustrative concepts; none of these images are verified photographs of Tarapith.</p>
      <div className="tara-gallery-grid" data-testid="tara-gallery-grid">
        {taraGalleryItems.map(item => {
          const asset = assetManifest.find(record => record.filename === item.filename);
          if (!asset) throw new Error(`Gallery asset provenance is missing: ${item.filename}`);
          return <figure className="tara-gallery-item" key={item.title} data-testid={`tara-gallery-${item.title.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-')}`}>
            <img
              src={asset.filename}
              alt={asset.alt}
              width={asset.pixels.width}
              height={asset.pixels.height}
              loading="eager"
              decoding="async"
              className={item.contain ? 'tara-gallery-image tara-gallery-image--contain' : 'tara-gallery-image'}
            />
            <figcaption>
              <span className="tara-gallery-item__title">{item.title}</span>
              <span className="tara-gallery-item__badge">{item.generated ? 'Temporary illustration' : 'Temporary gallery image'}</span>
            </figcaption>
          </figure>;
        })}
      </div>
    </section>

    <section className="tara-section" id="tara-location" data-tara-section="location" aria-labelledby="tara-location-heading">
      <h2 id="tara-location-heading">Location</h2>
      <p>Tarapith, Birbhum, West Bengal, near the Dwarka River, coordinates approximately 24.11° N, 87.80° E, nearest city/railway hub Rampurhat.</p>
      <div className="tara-map-placeholder" role="group" aria-label="Tarapith map preview">
        <div className="tara-map-placeholder__surface" aria-hidden="true">
          <span>Map preview</span>
        </div>
        <p>Exact temple pin not verified; map preview pending location verification.</p>
        <a href="https://www.google.com/maps/search/?api=1&query=Tarapith%2C+Birbhum%2C+West+Bengal" target="_blank" rel="noopener noreferrer">Search Tarapith on a map (place-name search; opens in a new tab)</a>
      </div>
    </section>

    <section className="tara-section" id="tara-other-information" data-tara-section="other-information" aria-labelledby="tara-other-information-heading">
      <h2 id="tara-other-information-heading">Other Relevant Information</h2>
      <div className="tara-copy-block">
        <h3 lang="bn">মা তারার বীজ মন্ত্র</h3>
        <blockquote className="tara-mantra" lang="bn">{taraOwnerSource.bijaMantra}</blockquote>
        <h3 lang="bn">মা তারার ধ্যান মন্ত্র</h3>
        <pre className="tara-mantra tara-dhyana" lang="bn">{taraOwnerSource.dhyanaMantra}</pre>
      </div>

      <p><Link className="btn btn-outline" href="/dash-mahavidya/tara">Book Your Service</Link></p>
      <ShareAndDevotion title="Maa Tara · Dash Mahavidya" />
    </section>
  </div>;
}
