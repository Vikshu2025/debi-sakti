import { Link } from 'wouter';
import { ShareAndDevotion } from './ShareAndDevotion';
import { SourceStatus } from './EditorialFields';
import { editorialRecords } from './editorial';
import { traditionContext } from './tradition-sources';
import { taraOwnerSource } from './tara-source-content';
import './phase-one.css';

const taraRecord = editorialRecords['/dash-mahavidya/tara'];
const taraContextNotes = traditionContext('/dash-mahavidya/tara');
function contextClaim(id: string) {
  return taraContextNotes.find(field => field.citations?.some(citation => citation.claimId === id))!;
}

const pendingTopics = [
  ['তারার নামের ব্যুৎপত্তি', 'A sourced explanation of the name Tara remains pending; the uploaded notes list forms but do not discuss the name’s meaning.'],
  ['সতীর তৃতীয় নয়ন ও ঋষি বশিষ্ঠ', 'The Sati third-eye/Nayan Tara and Sage Vashistha accounts are religious traditions requested for this page. A named textual or regional source has not yet been reviewed; neither is presented here as independently established history.'],
  ['হলাহল বিষের পর শিবকে তারার স্তন্যদান', 'This is a devotional legend named in the brief. A source and tradition-specific version are pending; it is not described as documented history.'],
  ['জীবিত কুণ্ড, মাছ ও বণিকের কাহিনি', 'The Jibita Kund healing belief and fish-and-merchant legend need a named source. Healing claims are not medical evidence and no treatment advice is implied.'],
  ['পূজা, নিবেদন ও কোজাগরী শুক্লা চতুর্দশী', 'Offerings, observance dates and customs need source- and tradition-specific review. No current ritual schedule, hours, price or access information is published.'],
  ['প্রাণী বলি', 'The brief asks about reports of animal sacrifice. No adequate source for a current or historical practice was reviewed; no instruction or endorsement is provided. Any later description must be neutral, non-graphic and carefully attributed.'],
  ['মন্দিরের দুই প্রতিমা ও স্থাপত্য', 'The requested distinction between an inner stone image and an outer metal image, along with architecture and construction chronology, awaits a source directly describing each. Conflicting dates will not be collapsed into one unsupported date.'],
  ['চন্দ্রচূড় শিব মন্দির', 'The associated temple name and its relation to Tarapith need an independently checked source before an association or history is published.'],
  ['মহাশ্মশান ও সাধনা', 'The district administration confirms an adjacent crematorium and describes its pilgrimage context in Hindu belief. Detailed Tantric practices and claims about the Mahashmashan remain unverified; no ritual instructions are offered.'],
  ['সাধক বামাক্ষ্যাপা', 'Life stories and dates require reliable biographical or institutional sources. Dates and devotional legends are not added from unsourced retellings.'],
];

export function TaraContent() {
  return <div className="tara-page" data-testid="tara-editorial-content">
    <section className="tara-section tara-identity" data-tara-section="identity" aria-labelledby="tara-section-deity-heading">
      <div className="tara-opening">
        <div className="tara-opening__copy">
          <span className="eyebrow">DEBI SAKTI · Dash Mahavidya</span>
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
        <p lang="bn">দশমহাবিদ্যার মধ্যে মা তারার পরিচয় ভক্তি ও সাধনার নানা ধারায় আলোচিত। এই পৃষ্ঠার সংক্ষিপ্ত পরিচয়টি প্রকল্পে আগে থেকে অনুমোদিত ভক্তিমূলক সারাংশ: “পথনির্দেশ ও সুরক্ষা; তিনি বিপন্নকে আশ্রয় দেন।” এটি একটি পরিচিতিমূলক devotional summary—সম্পূর্ণ তত্ত্ব, সর্বজনস্বীকৃত ব্যাখ্যা বা ফলের নিশ্চয়তা নয়।</p>
        <p lang="en">This is an introductory devotional summary, not an exhaustive doctrine, a universally shared interpretation, or a promise of outcomes.</p>
        <SourceStatus field={taraRecord.fields.significance} />
        <p className="data-note">Photographer and broader publication rights remain unknown/pending; the original upload is preserved unchanged.</p>
        <nav aria-label="Breadcrumb" className="tara-breadcrumb">
          <Link href="/devis">Devis</Link><span aria-hidden="true">/</span>
          <Link href="/dash-mahavidya">Dash Mahavidya</Link><span aria-hidden="true">/</span>
          <span aria-current="page">Maa Tara</span>
        </nav>
      </div>
    </section>

    <section className="tara-section" id="tara-temple-history" data-tara-section="temple-history" aria-labelledby="tara-temple-history-heading">
      <h2 id="tara-temple-history-heading">Temple History</h2>
      <div className="tara-pending" role="note">
        <strong>Content/source verification pending.</strong>
        <p>No reviewed source in this page’s source register establishes the construction or reconstruction chronology of Tarapith Temple. The available district material describes the temple town and visitor context, not a temple-building date. No date is asserted here.</p>
      </div>
    </section>

    <section className="tara-section" id="tara-spiritual-significance" data-tara-section="spiritual-significance" aria-labelledby="tara-spiritual-significance-heading">
      <h2 id="tara-spiritual-significance-heading">Spiritual Significance</h2>
      <div className="tara-copy-block">
        <h3>শাক্ত ও বৌদ্ধ ধারার প্রসঙ্গ | Shakta and Buddhist contexts</h3>
        <p lang="bn">বাংলার শাক্ত উপাসনায় তারা-মাহাবিদ্যার একটি গুরুত্বপূর্ণ পরিচয় রয়েছে; বৌদ্ধ ধারাতেও তারা পূজিতা। দুই ধারার ইতিহাস ও পারস্পরিক সংযোগ নিয়ে গবেষণা আছে। এগুলিকে এক সরল, একমুখী “বৌদ্ধ তারা থেকেই হিন্দু তারা”—এমন প্রমাণিত সিদ্ধান্ত হিসেবে দেখানো ঠিক নয়।</p>
        <SourceStatus field={contextClaim('TARA-SCHOLARSHIP')} />
        <p lang="en">{contextClaim('TARA-SCHOLARSHIP').text}</p>
        <p className="data-note">The publisher’s full article was not accessible during this review. The wording is limited to metadata and indexed excerpts; detailed historical claims remain pending full-text review.</p>
      </div>
      <div className="tara-copy-block">
        <h3>তারাপীঠের ভক্তিমূলক তাৎপর্য | Tarapith in local devotional context</h3>
        <p lang="bn">বীরভূম জেলা প্রশাসনের পর্যটন পাতায় তারাপীঠকে রামপুরহাটের কাছের একটি মন্দির-নগরী হিসেবে বর্ণনা করা হয়েছে; সেখানে তারা মন্দিরের পাশের শ্মশানের কথাও আছে। প্রশাসনিক বর্ণনাটি স্পষ্ট করে যে হিন্দু বিশ্বাসে মন্দির ও শ্মশান পবিত্র তীর্থস্থান। এই বিশ্বাস-নির্ভর বর্ণনা ঐতিহাসিক প্রমাণের সমার্থক নয়।</p>
        <SourceStatus field={contextClaim('TARA-SITE-BELIEF')} />
        <p lang="en">{contextClaim('TARA-SITE-BELIEF').text}</p>
        <SourceStatus field={contextClaim('TARA-PEETHA-STATUS')} />
        <p lang="en">{contextClaim('TARA-PEETHA-STATUS').text}</p>
      </div>
    </section>

    <section className="tara-section" id="tara-gallery" data-tara-section="gallery" aria-labelledby="tara-gallery-heading">
      <h2 id="tara-gallery-heading">Gallery</h2>
      <SourceStatus field={taraRecord.fields.gallery} />
      <div className="tara-empty-gallery" role="status">
        No separate verified or licensed Tarapith gallery images are approved. The devotional portrait at the opening is user-supplied and is not documentary evidence of Tarapith or a particular shrine.
      </div>
    </section>

    <section className="tara-section" id="tara-location" data-tara-section="location" aria-labelledby="tara-location-heading">
      <h2 id="tara-location-heading">Location and Visitor Information</h2>
      <h3>Tarapith site information</h3>
      <SourceStatus field={taraRecord.fields.location} />
      <p lang="bn">জেলা প্রশাসনের তথ্য অনুযায়ী, তারাপীঠ বীরভূমে দ্বারকা নদীর কাছে এবং বোলপুর থেকে প্রায় ৮০ কিমি দূরে। নিকটতম রেলস্টেশন হিসেবে রামপুরহাটের উল্লেখ রয়েছে। যাতায়াতের সাধারণ তথ্যটি ভ্রমণের দিন পুনরায় যাচাই করুন।</p>
      <p lang="en">{taraRecord.fields.location.text}</p>
      <p><a href="https://www.google.com/maps/search/?api=1&query=Tarapith%2C+Birbhum%2C+West+Bengal" target="_blank" rel="noopener noreferrer">Open a place-name map search for Tarapith (opens in a new tab)</a></p>
      <p className="data-note">The map search is a wayfinding aid, not a verified coordinate or source. No coordinates, current temple hours, prices, transport schedules or access arrangements are asserted.</p>
    </section>

    <section className="tara-section" id="tara-other-information" data-tara-section="other-information" aria-labelledby="tara-other-information-heading">
      <h2 id="tara-other-information-heading">Other Relevant Information</h2>
      <div className="tara-copy-block">
        <h3>Iconography and dated artwork</h3>
        <SourceStatus field={taraRecord.fields.history} />
        <p>{taraRecord.fields.history.text}</p>
        <SourceStatus field={taraRecord.fields.other} />
        <p>{taraRecord.fields.other.text}</p>
      </div>

      <div className="tara-copy-block">
        <h3>তারার আট রূপ | Eight forms named in the supplied notes</h3>
        <p lang="bn">ব্যবহারকারীর দেওয়া এক-পৃষ্ঠার বাংলা নথিতে তারার আটটি রূপের নাম এভাবে রয়েছে। এটি একটি user-supplied তালিকা—স্বতন্ত্রভাবে যাচাইকৃত, সর্বজনীন বা সব শাক্ত/বৌদ্ধ ধারায় অভিন্ন তালিকা নয়।</p>
        <p lang="en">The owner-supplied Bengali notes list the following eight forms. This is provided copy, not an independently verified or universal list, and is not presented as shared by every Shakta or Buddhist tradition.</p>
        <ol className="tara-forms" lang="bn">{taraOwnerSource.eightForms.map((form, index) =>
          <li key={form}><span>{form}</span><span lang="en"> — {taraOwnerSource.eightFormsRomanized[index]}</span></li>)}</ol>
        <p className="tara-label">User-supplied transcription · source/lineage review pending</p>
      </div>

      <div className="tara-copy-block">
        <h3>মন্ত্রের পাঠ | Mantra texts</h3>
        <p lang="bn">নিচের পাঠগুলি সংযুক্ত বাংলা নথি থেকে লিপ্যন্তর করা হয়েছে। পঙ্‌ক্তিবিন্যাস পাঠযোগ্যতার জন্য সাজানো; বানান, পাঠভেদ ও পরম্পরা স্বাধীনভাবে যাচাই করা হয়নি।</p>
        <p lang="en">These texts are transcribed from the supplied Bengali document. Line breaks are arranged for readability; spelling, recensions and lineage have not been independently verified. No transliteration, translation or ritual instructions are inferred.</p>
        <h4>মা তারার বীজ মন্ত্র | Maa Tara bija mantra</h4>
        <blockquote className="tara-mantra" lang="bn">{taraOwnerSource.bijaMantra}</blockquote>
        <h4>মা তারার ধ্যান মন্ত্র | Maa Tara dhyana mantra</h4>
        <pre className="tara-mantra tara-dhyana" lang="bn">{taraOwnerSource.dhyanaMantra}</pre>
        <p className="data-note">{taraOwnerSource.sourceStatus}</p>
      </div>

      <aside className="tara-pending" aria-labelledby="tara-pending-heading" data-testid="tara-pending-accounts">
        <h3 id="tara-pending-heading">স্থানীয় কাহিনি ও বিষয়—উৎস যাচাই বাকি | Local accounts and topics awaiting source review</h3>
        <p lang="bn">নিচের বিষয়গুলি ব্যবহারকারীর brief-এ উল্লেখিত। সুনির্দিষ্ট উৎস ও প্রথা যাচাই না হওয়া পর্যন্ত এগুলিকে তথ্য হিসেবে পুনর্কথন করা হচ্ছে না।</p>
        <p lang="en">The following topics were requested in the brief. Until a specific source and tradition are checked, this page does not retell them as established facts:</p>
        <ul>{pendingTopics.map(([title, description]) => <li key={title}><strong>{title}</strong><br />{description}</li>)}</ul>
      </aside>

      <div className="tara-page-a-note">
        <h3>Separate Puja &amp; Seva service area</h3>
        <p>Service and package selection, Arpan/Seva, bill calculation, booking and payment are separate from this informational page. The existing Puja &amp; Seva destination is a catalogue preview; this page does not create a booking or collect payment.</p>
        <Link className="btn-quiet" href="/puja-seva">View Puja &amp; Seva catalogue preview</Link>
      </div>
      <ShareAndDevotion title="Maa Tara · Dash Mahavidya" attribution="Informational page; user-supplied and source-attributed material is labelled by scope." />
    </section>
  </div>;
}
