export type Place = { slug: string; name: string; location: string; maps: string; note: string };

export const PENDING = 'Pending editorial and source verification. No history has been published here yet.';

export const temples: Place[] = [
  { slug: 'adyapeath', name: 'Adyapeath', location: 'Dakshineswar, Kolkata, West Bengal', maps: 'Adyapeath, Dakshineswar, Kolkata, West Bengal', note: 'Deity: Adya Maa — a divine form of Maa Kali. Name, deity, description and locality supplied in the project brief. Adyapeath is distinct from Dakshineshwar Kali Temple; they are not the same institution. Additional content/source verification pending.' },
  { slug: 'tarakeswar', name: 'Tarakeswar Temple', location: 'Tarakeswar, Hooghly, West Bengal', maps: 'Tarakeswar Temple, Tarakeswar, Hooghly, West Bengal', note: 'Associated in the Pancha Debta listing with Shiva. Temple details await editorial review.' },
  { slug: 'puri-jagannath', name: 'Puri Jagannath Temple', location: 'Puri, Odisha', maps: 'Jagannath Temple, Puri, Odisha', note: 'Associated in the Pancha Debta listing with Vishnu. Temple details await editorial review.' },
  { slug: 'dakshineshwar', name: 'Dakshineswar Kali Temple', location: 'Dakshineswar, Kolkata, West Bengal', maps: 'Dakshineswar Kali Temple, Dakshineswar, Kolkata, West Bengal', note: 'The temple estate address is cited in the location field. Adyapeath is a separate institution.' },
  { slug: 'nabagraha', name: 'Navagraha Mandir', location: 'Chitrasal Hill, Guwahati, Assam', maps: 'Navagraha Temple, Chitrasal Hill, Guwahati, Assam', note: 'Chitrasal follows the Kamrup Metropolitan District source. The alternative Chitrachal spelling remains pending its own source review; the existing /temples/nabagraha route is preserved.' },
  { slug: 'kalighat-temple', name: 'Kalighat Temple', location: 'Kalighat, Kolkata, West Bengal', maps: 'Kalighat Temple, Kolkata, West Bengal', note: 'Distinct from The Hindu Mission, the approved event venue adjacent to Kalighat Temple. No affiliation, hosting relationship or endorsement is implied.' },
  { slug: 'tarapith', name: 'Tarapeeth Temple', location: 'Tarapeeth, Birbhum, West Bengal, near the Dwarka River, coordinates approximately 24.11° N, 87.80° E, nearest city/railway hub Rampurhat.', maps: 'Tarapeeth, Birbhum, West Bengal', note: 'The exact temple pin is not verified. The map is a place-name search, not a verified pin or directions.' },
];

export const peethas: Place[] = [
  { slug: 'kamakhya', name: 'Kamakhya', location: 'Guwahati, Assam', maps: 'Kamakhya Temple, Guwahati, Assam', note: 'Classification pending: whether it is counted as a Maha Shakti Peetha, Shakti Peetha or otherwise depends on the tradition and source.' },
  { slug: 'vimala', name: 'Vimala', location: 'Puri, Odisha', maps: 'Vimala Temple, Puri, Odisha', note: 'Classification pending: listed differently across traditions and sources.' },
];

export const peethaCategories = [
  { slug: 'maha-shakti-peethas', name: 'Maha Shakti Peethas', blurb: 'Figures such as 4 or 18 come from the project brief; they are not universal or independently verified here. A named text, edition, list and regional tradition are still required.' },
  { slug: 'shakti-peethas', name: 'Shakti Peethas', blurb: 'Lists, counts and distinctions from Maha Shakti Peethas vary by source and tradition. A reviewed list with named sources has not yet been published.' },
  { slug: 'upa-peethas', name: 'Upa Peethas', blurb: 'A label encountered in some textual classifications, not a universally fixed tier. Its intended meaning and membership await review against named editions.' },
];

export const debtas = [
  { slug: 'ganesha', name: 'Ganesha', temple: 'Temple to be confirmed', href: '' },
  { slug: 'shiva', name: 'Shiva', temple: 'Tarakeswar Temple', href: '/temples/tarakeswar' },
  { slug: 'vishnu', name: 'Vishnu', temple: 'Puri Jagannath Temple', href: '/temples/puri-jagannath' },
  { slug: 'surya', name: 'Surya', temple: 'Temple to be confirmed', href: '' },
  { slug: 'debi-shakti', name: 'Debi Shakti', temple: 'Debi Peethas', href: '/debi-peethas' },
];

export const acharyaSpecialisations = [
  { name: 'Vedacharya', description: 'Specialists in Vedic traditions and practices.' },
  { name: 'Vaishnavacharya', description: 'Specialists in Vaishnava traditions and practices.' },
  { name: 'Tantracharya', description: 'Specialists in Tantra traditions and practices.' },
  { name: 'Jyotishacharya', description: 'Specialists in Jyotish and traditional astrological practices.' },
  { name: 'Yogacharya', description: 'Specialists in Yoga traditions and practices.', planned: true },
];

export type AcharyaSpecialisationName = typeof acharyaSpecialisations[number]['name'];
export const activeAcharyaSpecialisations = acharyaSpecialisations.filter(specialisation => !specialisation.planned);
export const acharyaSpecialisationPath = (name: AcharyaSpecialisationName) =>
  `/practice-practitioner/acharya/${name.toLowerCase()}`;
export const acharyaListingPaths = activeAcharyaSpecialisations.map(specialisation =>
  acharyaSpecialisationPath(specialisation.name));
const acharyaListingMetadata: Record<string, { title: string; desc: string }> = Object.fromEntries(
  activeAcharyaSpecialisations.map(specialisation => [
    acharyaSpecialisationPath(specialisation.name),
    {
      title: `${specialisation.name} — DEBI SAKTI`,
      desc: `Approved ${specialisation.name} provider listings. Only registered and approved Acharyas are shown; none are currently connected.`,
    },
  ]),
);

export const meta: Record<string, { title: string; desc: string }> = {
  '/significant-temples': { title: 'Significant Temples — DEBI SAKTI', desc: 'Content being curated. A significant-temple selection has not yet been editorially confirmed.' },
  '/temples/adyapeath': { title: 'Adyapeath — DEBI SAKTI', desc: 'Adya Maa, a divine form of Maa Kali. Dakshineswar, Kolkata, West Bengal. Additional content/source verification pending.' },
  '/pancha-debta': { title: 'Pancha Debta — DEBI SAKTI', desc: 'The five deities Ganesha, Shiva, Vishnu, Surya and Debi Shakti, with associations supplied in the project brief rather than independent verification.' },
  '/pancha-debta/ganesha': { title: 'Ganesha, Pancha Debta — DEBI SAKTI', desc: 'Ganesha within the Pancha Debta. Temple to be confirmed.' },
  '/pancha-debta/shiva': { title: 'Shiva, Pancha Debta — DEBI SAKTI', desc: 'Shiva within the Pancha Debta, linked to Tarakeswar Temple.' },
  '/pancha-debta/vishnu': { title: 'Vishnu, Pancha Debta — DEBI SAKTI', desc: 'Vishnu within the Pancha Debta, linked to Puri Jagannath Temple.' },
  '/pancha-debta/surya': { title: 'Surya, Pancha Debta — DEBI SAKTI', desc: 'Surya within the Pancha Debta. Temple to be confirmed.' },
  '/pancha-debta/debi-shakti': { title: 'Debi Shakti, Pancha Debta — DEBI SAKTI', desc: 'Debi Shakti within the Pancha Debta, linked to the Debi Peethas.' },
  '/debi-peethas': { title: 'Debi Peethas — DEBI SAKTI', desc: 'Debi Peethas by category. Counts vary by tradition and source.' },
  '/debi-peethas/maha-shakti-peethas': { title: 'Maha Shakti Peethas — DEBI SAKTI', desc: 'Maha Shakti Peethas as counted by some traditions; numbers vary.' },
  '/debi-peethas/shakti-peethas': { title: 'Shakti Peethas — DEBI SAKTI', desc: 'Shakti Peethas as counted by some traditions; numbers vary.' },
  '/debi-peethas/upa-peethas': { title: 'Upa Peethas — DEBI SAKTI', desc: 'Upa Peethas, with source-dependent membership.' },
  '/debi-peethas/kamakhya': { title: 'Kamakhya, Guwahati — DEBI SAKTI', desc: 'Kamakhya in Guwahati, Assam. Classification pending.' },
  '/debi-peethas/vimala': { title: 'Vimala, Puri — DEBI SAKTI', desc: 'Vimala in Puri, Odisha. Classification pending.' },
  '/practice-practitioner': { title: 'Kriya & Acharya — DEBI SAKTI', desc: 'Five informational Acharya specialisations. Yogacharya is planned only; no provider services or bookings are active.' },
  '/practitioners': { title: 'Kriya & Acharya — DEBI SAKTI', desc: 'Five informational Acharya specialisations. Yogacharya is planned only; no provider services or bookings are active.' },
  ...acharyaListingMetadata,
  '/daan-viksha-sahayata': { title: 'Daan, Viksha & Sahayata — DEBI SAKTI', desc: 'Informational page on giving and support. No payments are taken.' },
  '/sacred-temples': { title: 'Sacred Temples — DEBI SAKTI', desc: 'Temple listings including Kalighat, Tarapeeth, Tarakeswar, Puri Jagannath, Dakshineshwar and Nabagraha.' },
  '/temples': { title: 'Temples — DEBI SAKTI', desc: 'Temple listings including Kalighat, Tarakeswar, Puri Jagannath, Dakshineshwar, Nabagraha and Tarapeeth.' },
  '/temples/tarakeswar': { title: 'Tarakeswar Temple — DEBI SAKTI', desc: 'Tarakeswar Temple, Hooghly, West Bengal.' },
  '/temples/tarapith': { title: 'Tarapeeth Temple — DEBI SAKTI', desc: 'Tarapeeth Temple, Birbhum, West Bengal. Exact temple pin remains unverified.' },
  '/temples/puri-jagannath': { title: 'Puri Jagannath Temple — DEBI SAKTI', desc: 'Puri Jagannath Temple, Puri, Odisha.' },
  '/temples/dakshineshwar': { title: 'Dakshineswar Kali Temple — DEBI SAKTI', desc: 'Dakshineswar Kali Temple, Kolkata. Selected descriptions cite the temple estate; traditional accounts and pending details are distinguished.' },
  '/temples/nabagraha': { title: 'Navagraha Mandir, Guwahati — DEBI SAKTI', desc: 'Navagraha Temple on Chitrasal hills, Guwahati, as described by Kamrup Metropolitan District. Alternative Chitrachal spelling remains under review.' },
  '/temples/kalighat-temple': { title: 'Kalighat Temple — DEBI SAKTI', desc: 'Kalighat Temple, Kolkata. Distinct from The Hindu Mission event venue; historical sources pending editorial verification.' },
};
