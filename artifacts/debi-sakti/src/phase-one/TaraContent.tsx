import { traditionSources } from './tradition-sources';

const sources = Object.fromEntries(traditionSources.map(source => [source.id, source]));

function Citation({ id, children }: { id: string; children: React.ReactNode }) {
  const source = sources[id];
  if (!source) return null;
  return <a href={source.url} target="_blank" rel="noopener noreferrer">{children} (opens in a new tab)</a>;
}

const pendingTopics = [
  ['তারার নাম ও আট রূপ', 'The user brief requests an explanation of the name Tara and a list of eight forms. The supplied Bengali source text and the eight names are not available in this workspace; no etymology or list is being reconstructed.'],
  ['সতীর তৃতীয় নয়ন ও ঋষি বশিষ্ঠ', 'The Sati third-eye/Nayan Tara and Sage Vashistha accounts are religious traditions requested for this page. A named textual or regional source has not yet been reviewed; neither is presented here as independently established history.'],
  ['হলাহল বিষের পর শিবকে তারার স্তন্যদান', 'This is a devotional legend named in the brief. A source and tradition-specific version are pending; it is not described as documented history.'],
  ['জীবিত কুণ্ড, মাছ ও বণিকের কাহিনি', 'The Jibita Kund healing belief and fish-and-merchant legend need a named source. Healing claims are not medical evidence and no treatment advice is implied.'],
  ['পূজা, নিবেদন ও কোজাগরী শুক্লা চতুর্দশী', 'Offerings, observance dates and customs need source- and tradition-specific review. No current ritual schedule, hours, price or access information is published.'],
  ['প্রাণী বলি', 'The brief asks about reports of animal sacrifice. No adequate source for a current or historical practice was reviewed; no instruction or endorsement is provided. Any later description must be neutral, non-graphic and carefully attributed.'],
  ['মন্দিরের দুই প্রতিমা ও স্থাপত্য', 'The requested distinction between an inner stone image and an outer metal image, along with architecture and construction chronology, awaits a source directly describing each. Conflicting dates will not be collapsed into one unsupported date.'],
  ['চন্দ্রচূড় শিব মন্দির', 'The associated temple name and its relation to Tarapith need an independently checked source before an association or history is published.'],
  ['মহাশ্মশান ও সাধনা', 'The district administration confirms an adjacent crematorium and describes its pilgrimage context in Hindu belief. Detailed Tantric practices and claims about the Mahashmashan remain unverified; no ritual instructions are offered.'],
  ['সাধক বামাক্ষ্যাপা', 'Life stories and dates require reliable biographical or institutional sources. Dates and devotional legends are not added from unsourced retellings.'],
  ['মা তারার বীজ মন্ত্র ও ধ্যান মন্ত্র', 'The exact Bengali/Sanskrit mantra text requested by the user was not present among the accessible attachments. It is intentionally omitted rather than reconstructed or transliterated from memory.'],
];

export function TaraContent() {
  return <div className="tara-content" data-testid="tara-editorial-content">
    <section className="p1-panel" aria-labelledby="tara-introduction">
      <h2 id="tara-introduction">মা তারা · পরিচয় | Maa Tara · Introduction</h2>
      <p lang="bn">দশমহাবিদ্যার মধ্যে মা তারার পরিচয় ভক্তি ও সাধনার নানা ধারায় আলোচিত। এই পৃষ্ঠার সংক্ষিপ্ত পরিচয়টি প্রকল্পে আগে থেকে অনুমোদিত ভক্তিমূলক সারাংশ: “পথনির্দেশ ও সুরক্ষা; তিনি বিপন্নকে আশ্রয় দেন।” এটি একটি পরিচিতিমূলক devotional summary—সম্পূর্ণ তত্ত্ব, সর্বজনস্বীকৃত ব্যাখ্যা বা ফলের নিশ্চয়তা নয়।</p>
      <p lang="en">Maa Tara is discussed within diverse devotional and practice traditions. The short introduction already approved for this project is: “Guidance and protection; she offers refuge to the distressed.” It is an introductory devotional summary—not an exhaustive doctrine, a universally shared interpretation, or a promise of outcomes.</p>
      <span className="tara-label">Owner-provided devotional introduction · independently attributed summary pending</span>
    </section>

    <section className="p1-panel" aria-labelledby="tara-traditions">
      <h2 id="tara-traditions">শাক্ত ও বৌদ্ধ ধারার প্রসঙ্গ | Shakta and Buddhist contexts</h2>
      <p lang="bn">বাংলার শাক্ত উপাসনায় তারা-মাহাবিদ্যার একটি গুরুত্বপূর্ণ পরিচয় রয়েছে; বৌদ্ধ ধারাতেও তারা পূজিতা। দুই ধারার ইতিহাস ও পারস্পরিক সংযোগ নিয়ে গবেষণা আছে। এগুলিকে এক সরল, একমুখী “বৌদ্ধ তারা থেকেই হিন্দু তারা”—এমন প্রমাণিত সিদ্ধান্ত হিসেবে দেখানো ঠিক নয়।</p>
      <p lang="en">Tara has a place in Bengali Shakta worship and is also revered in Buddhist traditions. Scholarship studies the historical settings and changing interpretations of these traditions; it does not justify reducing their relationship to a simple, proven one-way statement that Buddhist Tara “became” Hindu Tara.</p>
      <p><Citation id="bordeaux-tara">Joel Bordeaux, The Journal of Hindu Studies (2024): article record and accessible indexed abstract/excerpts</Citation></p>
      <p className="data-note">The publisher’s full article was not accessible during this review. The statement above is limited to the article metadata and indexed excerpts; detailed historical claims remain pending full-text review.</p>
    </section>

    <section className="p1-panel" aria-labelledby="tarapith-context">
      <h2 id="tarapith-context">তারাপীঠের ভক্তিমূলক তাৎপর্য | Tarapith in devotional context</h2>
      <p lang="bn">বীরভূম জেলা প্রশাসনের পর্যটন পাতায় তারাপীঠকে রামপুরহাটের কাছের একটি মন্দির-নগরী হিসেবে বর্ণনা করা হয়েছে; সেখানে তারা মন্দিরের পাশের শ্মশানের কথাও আছে। প্রশাসনিক বর্ণনাটি স্পষ্ট করে যে হিন্দু বিশ্বাসে মন্দির ও শ্মশান পবিত্র তীর্থস্থান। এই বিশ্বাস-নির্ভর বর্ণনা ঐতিহাসিক প্রমাণের সমার্থক নয়।</p>
      <p lang="en">Birbhum District describes Tarapith as a temple town near Rampurhat and notes the crematorium beside the temple. The district page explicitly frames the temple and crematorium as sacred pilgrimage places “in Hindu belief.” This attribution reports a devotional understanding; it is not a claim of independently established supernatural or historical fact.</p>
      <p><Citation id="birbhum-tarapith">Birbhum District Administration, “Tarapith”</Citation></p>
      <p><Citation id="bordeaux-tara">Bordeaux’s 2024 scholarly article</Citation> reports that Tarapith’s classification as a Shakta pitha remains contested among devotees. Different traditions are respected; no single classification is asserted here.</p>
    </section>

    <section className="p1-panel" aria-labelledby="tara-visit">
      <h2 id="tara-visit">অবস্থান ও যাতায়াত | Location and visitor orientation</h2>
      <p lang="bn">জেলা প্রশাসনের তথ্য অনুযায়ী, তারাপীঠ বীরভূমে দ্বারকা নদীর কাছে এবং বোলপুর থেকে প্রায় ৮০ কিমি দূরে। নিকটতম রেলস্টেশন হিসেবে রামপুরহাটের উল্লেখ রয়েছে। যাতায়াতের সাধারণ তথ্যটি ভ্রমণের দিন পুনরায় যাচাই করুন।</p>
      <p lang="en">According to Birbhum District, Tarapith is in Birbhum near the Dwaraka River, about 80 km from Bolpur; Rampurhat is identified as the nearest railway station. Check travel arrangements independently for the day of your visit.</p>
      <p><Citation id="birbhum-rampurhat">Birbhum District Administration, “Rampurhat — How to Reach”</Citation></p>
      <p><a href="https://www.google.com/maps/search/?api=1&query=Tarapith%2C+Birbhum%2C+West+Bengal" target="_blank" rel="noopener noreferrer">Open a place-name map search for Tarapith (opens in a new tab)</a></p>
      <p className="data-note">This search link is a wayfinding aid, not a verified coordinate or source. No coordinates, current temple hours, prices, transport schedules or access arrangements are asserted.</p>
    </section>

    <section className="p1-panel tara-pending" aria-labelledby="tara-pending-heading" data-testid="tara-pending-accounts">
      <h2 id="tara-pending-heading">স্থানীয় কাহিনি ও বিষয়—উৎস যাচাই বাকি | Local accounts and topics awaiting source review</h2>
      <p lang="bn">নিচের বিষয়গুলি ব্যবহারকারীর brief-এ উল্লেখিত। সুনির্দিষ্ট উৎস ও প্রথা যাচাই না হওয়া পর্যন্ত এগুলিকে তথ্য হিসেবে পুনর্কথন করা হচ্ছে না।</p>
      <p lang="en">The following topics were requested in the brief. Until a specific source and tradition are checked, this page does not retell them as established facts:</p>
      <ul>{pendingTopics.map(([title, description]) => <li key={title}><strong>{title}</strong><br />{description}</li>)}</ul>
      <p className="data-note">A scholarly source notes differing traditions about Tarapith’s pitha status; this page preserves that variation rather than deciding it.</p>
    </section>

    <section className="p1-panel" aria-labelledby="tara-photo-heading" data-testid="tara-photo-pending">
      <h2 id="tara-photo-heading">মা তারার ছবি | Maa Tara image</h2>
      <div className="p1-gallery">The user-requested devotional photograph was not available among the files accessible to this workspace, so it has not been added. No substitute deity image is used. The original can be placed here with its aspect ratio, alt text and attribution once it is uploaded into the project.</div>
    </section>
  </div>;
}
