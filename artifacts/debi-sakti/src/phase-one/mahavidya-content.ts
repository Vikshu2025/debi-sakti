export type Mahavidya = { slug: string; name: string; description: string };

export const dashMahavidyaIntroduction =
  'পরমব্রহ্মের দুর্লভ তত্ত্ব যে সকল মহামন্ত্রের মধ্যে সমাহিত, যা তাঁর চৈতন্যময়ী কুলকুণ্ডলিনী স্বরূপের শব্দময়ী মূর্তি, সেই মন্ত্রসকলই মহাবিদ্যা। মহাবিদ্যা বা দশমহাবিদ্যা সনাতন ধর্মে দেবী অর্থাৎ দিব্য জননী নিরাকার আদ্যাশক্তি পার্বতীর সাকার দশটি বিশেষ রূপের সমষ্টিগত নাম। এই দশটি রূপ হল দেবী পার্বতীর দশটি স্বরূপ। দেবীত্বের এই ক্রমবিকাশে একদিকে যেমন রয়েছেন ভয়ংকরী দেবীমূর্তি, তেমনই অন্য প্রান্তে রয়েছেন অপরূপা সুন্দরী দেবীপ্রতিমা। মুণ্ডমালা তন্ত্র অনুসারে দশমহাবিদ্যা হলেন কালী, তারা, ষোড়শী, ভুবনেশ্বরী, ভৈরবী, ছিন্নমস্তা, ধূমাবতী, বগলামুখী, মাতঙ্গী ও কমলা।';

export const mahavidyas: Mahavidya[] = [
  { slug: 'kali', name: 'Kali', description: 'Time and transformation; she cuts through ego and illusion.' },
  { slug: 'tara', name: 'Tara', description: 'Guidance and protection; she offers refuge to the distressed.' },
  { slug: 'tripura-sundari', name: 'Tripura Sundari (Shodashi)', description: 'Supreme beauty and consciousness; she reveals the ultimate truth.' },
  { slug: 'bhuvaneshwari', name: 'Bhuvaneshwari', description: 'The vast cosmos; she symbolizes boundless space and universal potential.' },
  { slug: 'tripura-bhairavi', name: 'Tripura Bhairavi', description: 'Fierce purification; she burns impurities and fuels intense sadhana.' },
  { slug: 'chinnamasta', name: 'Chinnamasta', description: 'Self-sacrifice and awakening; she destroys ignorance and reveals enlightenment.' },
  { slug: 'dhumavati', name: 'Dhumavati', description: 'Emptiness and the void; she teaches detachment and transcendence.' },
  { slug: 'bagalamukhi', name: 'Bagalamukhi', description: 'Stillness and control; she silences negativity and neutralizes adversaries.' },
  { slug: 'matangi', name: 'Matangi', description: 'Expression and wisdom; she governs speech, music, and creative power.' },
  { slug: 'kamala', name: 'Kamala', description: 'Abundance and grace; she grants both spiritual and material prosperity.' },
];

export const taraKnowYourDeityPath = '/dash-mahavidya/tara/know-your-deity';
export const kaliKnowYourDeityPath = '/dash-mahavidya/kali/know-your-deity';
export const mahavidyaPaths: string[] = [
  '/dash-mahavidya',
  ...mahavidyas.map(m => `/dash-mahavidya/${m.slug}`),
  kaliKnowYourDeityPath,
  taraKnowYourDeityPath,
];

export const mahavidyaMeta: Record<string, { title: string; desc: string }> = {
  '/dash-mahavidya': { title: 'Dash Mahavidya | DEBI SAKTI', desc: 'The ten Mahavidyas, listed with short introductions. Histories and temples are pending verification.' },
  ...Object.fromEntries(mahavidyas.map(m => [`/dash-mahavidya/${m.slug}`, { title: `${m.name} | Dash Mahavidya | DEBI SAKTI`, desc: `${m.name} — ${m.description}` }])),
  [taraKnowYourDeityPath]: {
    title: 'Maa Tara | Know Your Deity | DEBI SAKTI',
    desc: 'Tara — Guidance and protection; she offers refuge to the distressed.',
  },
  [kaliKnowYourDeityPath]: {
    title: 'Kali | Know Your Deity | DEBI SAKTI',
    desc: 'Kali — First Mahavidya.',
  },
};
