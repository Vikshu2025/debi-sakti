import type { EditorialField, FieldKey } from './editorial';

export type TempleSource = {
  id: string; title: string; publisher: string; url: string;
  type: 'government' | 'temple-institution' | 'related-institution';
  reviewedAt: string; retrieval: string; limitations: string;
};
export type TempleClaim = {
  id: string; slug: string; field: FieldKey; text: string; sourceId: string;
  kind: 'source-description' | 'traditional-belief';
  locator: string; evidence: string[];
};
const reviewedAt = '2026-10-21';

export const templeSources: TempleSource[] = [
  {
    id: 'hooghly-tarakeswar', title: 'Tarakeswar Development Block',
    publisher: 'Hooghly District, Government of West Bengal',
    url: 'https://hooghly.nic.in/tarakeswar-development-block', type: 'government', reviewedAt,
    retrieval: 'Full page retrieved as text; temple paragraphs in Preface reviewed.',
    limitations: 'Government account, not an archaeological study. Its origin legend is explicitly a legend. No exact founding year is adopted.',
  },
  {
    id: 'puri-district', title: 'Shree Jagannath Temple',
    publisher: 'Puri District, Government of Odisha',
    url: 'https://puri.odisha.gov.in/en/tourism/tourist-places/shree-jagannath-temple', type: 'government', reviewedAt,
    retrieval: 'Text extractor failed; direct HTTPS GET returned 200 and the HTML article was read after removing scripts/styles.',
    limitations: 'Attributed district tourism account. Does not independently establish a theological equivalence between Jagannath and Vishnu.',
  },
  {
    id: 'dakshineswar-estate', title: 'Dakshineswar Kali Temple and Debottar Estate',
    publisher: 'Dakshineswar Kali Temple and Debottar Estate',
    url: 'https://dakshineswarkalitemple.org/', type: 'temple-institution', reviewedAt,
    retrieval: 'Both text chunks retrieved; founder/history, Maa Bhavatarini and Temple Office sections reviewed.',
    limitations: 'First-party institutional account. Devotional experiences are not historical proof. Current timings and source photographs are not republished.',
  },
  {
    id: 'adyapeath-temple', title: 'Main Temple — Architecture and Symbolism',
    publisher: 'Dakshineswar Ramkrishna Sangha Adyapeath',
    url: 'https://drsadyapeath.org/main-temple', type: 'temple-institution', reviewedAt,
    retrieval: 'Main Temple article retrieved and read.',
    limitations: 'First-party description and religious interpretation, not independent proof of spiritual claims. No image permission inferred.',
  },
  {
    id: 'adyapeath-contact', title: 'Adyapeath — Connect with us',
    publisher: 'Dakshineswar Ramkrishna Sangha Adyapeath',
    url: 'https://drsadyapeath.org/', type: 'temple-institution', reviewedAt,
    retrieval: 'Home page retrieved; only the Connect with us address reviewed for location.',
    limitations: 'Ticker has questionable timing text; no opening hours, prices or service availability adopted.',
  },
  {
    id: 'adyapeath-usa-history', title: 'About us — Adyapeath USA',
    publisher: 'Dakshineswar Ramkrishna Sangha Adyapeath USA (related institution)',
    url: 'https://adyapeathusa.org/about-us', type: 'related-institution', reviewedAt,
    retrieval: 'About us article retrieved; it identifies the USA organization as a branch and links the Kolkata institution.',
    limitations: 'Related-institution retrospective account, not independent archival corroboration. 1921 refers to Adyapeath founding, not the present temple building or its consecration.',
  },
  {
    id: 'kamrup-navagraha', title: 'Navagraha Temple',
    publisher: 'Kamrup Metropolitan District, Government of Assam',
    url: 'https://kamrupmetro.assam.gov.in/tourist-place-detail/274', type: 'government', reviewedAt,
    retrieval: 'Full district tourism article retrieved and read.',
    limitations: 'Uses Chitrasal. Only the broad 18th-century history is adopted; its Pragjyotishapura origin explanation is explicitly a belief, not proven etymology.',
  },
  {
    id: 'assam-tourism-navagraha', title: 'Temples & Pilgrimages — Nabagraha Temple',
    publisher: 'Department of Tourism, Government of Assam',
    url: 'https://tourism.assam.gov.in/portlet-sub-innerpage/temples-pilgrimages', type: 'government', reviewedAt,
    retrieval: 'Page retrieved; only the Nabagraha Temple subsection reviewed for this pass.',
    limitations: 'Uses Nabagraha in the heading and Navagraha in the paragraph. Other temple content on this page is outside this pass and has not been imported.',
  },
];

export const selectedTempleSlugs = ['tarakeswar', 'puri-jagannath', 'dakshineshwar', 'adyapeath', 'nabagraha'] as const;
export const templeClaims: TempleClaim[] = [
  {
    id: 'TAR-A', slug: 'tarakeswar', field: 'association', sourceId: 'hooghly-tarakeswar', kind: 'source-description',
    text: 'Hooghly District describes Tarakeswar as a Shiva pilgrimage centre and identifies the shrine as Taraknath Temple.',
    locator: 'Preface, temple paragraphs',
    evidence: ['Tarakeswar holds a traditional place of pilgrimage', 'the greatest centre of the Shiva sect in West Bengal', 'Taraknath Temple of Tarakeshwar'],
  },
  {
    id: 'TAR-L', slug: 'tarakeswar', field: 'location', sourceId: 'hooghly-tarakeswar', kind: 'source-description',
    text: 'Tarakeswar, Hooghly district, West Bengal — the locality described by the district administration.',
    locator: 'Preface, opening paragraph',
    evidence: ['Tarakeswar is an assembly constituency in Hooghly district', 'state of West Bengal'],
  },
  {
    id: 'TAR-H', slug: 'tarakeswar', field: 'history', sourceId: 'hooghly-tarakeswar', kind: 'source-description',
    text: 'The Hooghly District account dates Taraknath Temple to the 18th century. An exact founding year has not been adopted in this pass.',
    locator: 'Preface, Taraknath Temple paragraph',
    evidence: ['This temple dates back to the 18th century.'],
  },
  {
    id: 'TAR-S', slug: 'tarakeswar', field: 'significance', sourceId: 'hooghly-tarakeswar', kind: 'traditional-belief',
    text: 'The district page retells a local legend in which a discovered Shivalingam and a revealing dream explain the shrine’s origin. This is a traditional narrative, not verification that those events occurred.',
    locator: 'Preface, origin legend',
    evidence: ['Legend has it', 'A dream is said to have revealed to them that this Shivalingam was a manifestation of Tarakeshwar'],
  },
  {
    id: 'PUR-A', slug: 'puri-jagannath', field: 'association', sourceId: 'puri-district', kind: 'source-description',
    text: 'The Puri District page identifies Jagannath, Balabhadra and Subhadra as the deities worshipped here. The separate Pancha Debta link to Vishnu remains user-provided context, not a theological conclusion verified by this source.',
    locator: 'Tourist-place description, first paragraph',
    evidence: ['Mahaprabhu Shri Jagannath alomg with sister Devi Subhadra and elder brother Mahaprabhu Shri Balabhadra are being worshipped in Puri'],
  },
  {
    id: 'PUR-L', slug: 'puri-jagannath', field: 'location', sourceId: 'puri-district', kind: 'source-description',
    text: 'Puri, Odisha — the temple location identified by Puri District’s tourism page.',
    locator: 'Tourist-place description',
    evidence: ['Indian State Odisha', 'at the seashore Puri'],
  },
  {
    id: 'PUR-H', slug: 'puri-jagannath', field: 'history', sourceId: 'puri-district', kind: 'source-description',
    text: 'Puri District attributes the temple to the Ganga-dynasty ruler Ananta Varman Chodaganga Deva in the 12th century.',
    locator: 'Tourist-place description, construction paragraph',
    evidence: ['Ananta Varman Chodaganga Deva dating back to 12th century'],
  },
  {
    id: 'PUR-S', slug: 'puri-jagannath', field: 'significance', sourceId: 'puri-district', kind: 'source-description',
    text: 'The district tourism account identifies Ratha Yatra and Bahuda Yatra among the temple’s principal festivals. No festival date or current programme is asserted here.',
    locator: 'Tourist-place description, festivals paragraph',
    evidence: ['The most important festival is the World famous Rath Yatra (Car Festival) & Bahuda Yatra.'],
  },
  {
    id: 'DAK-A', slug: 'dakshineshwar', field: 'association', sourceId: 'dakshineswar-estate', kind: 'source-description',
    text: 'The temple estate identifies the goddess worshipped here as Bhavatarini Kali.',
    locator: 'Maa Bhavatarini / about sections',
    evidence: ['Bhavatarini Kali Temple'],
  },
  {
    id: 'DAK-L', slug: 'dakshineshwar', field: 'location', sourceId: 'dakshineswar-estate', kind: 'source-description',
    text: 'The temple office lists Dakshineswar, Kolkata, West Bengal 700035. This is the Dakshineswar Kali Temple record, not Adyapeath.',
    locator: 'Temple Office, Address',
    evidence: ['Address: Dakshineswar, Kolkata, West Bengal 700035'],
  },
  {
    id: 'DAK-H', slug: 'dakshineshwar', field: 'history', sourceId: 'dakshineswar-estate', kind: 'source-description',
    text: 'The estate’s history identifies Rani Rashmoni as founder and dates the establishment of the deities to 31 May 1855.',
    locator: 'About / A Living Legacy of Spirituality',
    evidence: ['This revered shrine was founded in 1855 A.D. by the illustrious philanthropist and devotee, Rani Rashmoni.', 'The idols of the Gods and the Goddesses were established on the 31st of May 1855 AD'],
  },
  {
    id: 'DAK-S', slug: 'dakshineshwar', field: 'significance', sourceId: 'dakshineswar-estate', kind: 'traditional-belief',
    text: 'In the estate’s devotional account, Sri Ramakrishna realised the living presence of the Divine Mother here. This is the institution’s religious interpretation, not verification of a spiritual outcome.',
    locator: 'Sri Sri Jagadiswari Kalimata Thakurani',
    evidence: ['Paramhansa Dev Sri Ramakrishna realised the living presence of the Divine Mother'],
  },
  {
    id: 'ADY-A', slug: 'adyapeath', field: 'association', sourceId: 'adyapeath-temple', kind: 'source-description',
    text: 'The Sangha’s temple account describes worship of Kali in the form of Adya Maa together with Radha-Krishna.',
    locator: 'The Main Altar',
    evidence: ['worship of Kali (in the form of Adya Maa) and Radha-Krishna'],
  },
  {
    id: 'ADY-L', slug: 'adyapeath', field: 'location', sourceId: 'adyapeath-contact', kind: 'source-description',
    text: 'The Sangha lists Adyapeath at 50, D.D. Mondal Ghat Road, Dakshineswar, Kolkata-700076, West Bengal. Adyapeath remains distinct from Dakshineswar Kali Temple.',
    locator: 'Connect with us, Address',
    evidence: ['50, D.D. Mondal Ghat Road, Dakshineswar, Kolkata-700076, West Bengal'],
  },
  {
    id: 'ADY-H', slug: 'adyapeath', field: 'history', sourceId: 'adyapeath-usa-history', kind: 'source-description',
    text: 'The related Adyapeath USA institution dates Adyapeath’s founding by Sri Annada Thakur to 1921. This is an attributed institutional account, not independent archival corroboration or the construction/consecration date of the present temple.',
    locator: 'About us, second paragraph',
    evidence: ['Adyapeath was founded in 1921 by Sri Annada Thakur'],
  },
  {
    id: 'ADY-S', slug: 'adyapeath', field: 'significance', sourceId: 'adyapeath-temple', kind: 'traditional-belief',
    text: 'The Sangha interprets the temple’s combined altar and symbols as expressing unity across traditions and religions. This is the institution’s devotional interpretation.',
    locator: 'Architecture and Symbolism / The Main Altar',
    evidence: ['the unity of all religions toward a common goal: humanity’s realization of God'],
  },
  {
    id: 'NAV-A', slug: 'nabagraha', field: 'association', sourceId: 'kamrup-navagraha', kind: 'source-description',
    text: 'The district page describes nine Shivalingas representing the nine grahas, each covered with a differently coloured cloth. This describes the temple’s religious iconography, not a modern astronomical classification.',
    locator: 'Opening temple paragraph',
    evidence: ['Each of the nine planets in this temple is represented by a Shivalinga', 'Covered by different coloured clothes'],
  },
  {
    id: 'NAV-L', slug: 'nabagraha', field: 'location', sourceId: 'kamrup-navagraha', kind: 'source-description',
    text: 'The Kamrup Metropolitan District source places Navagraha Temple on Chitrasal hills in Guwahati. Chitrasal is the spelling used in that source; the project’s alternative Chitrachal spelling still needs its own source review.',
    locator: 'Opening paragraph and history paragraph',
    evidence: ['located on Chitrasal hills', 'temples of Guwahati'],
  },
  {
    id: 'NAV-H', slug: 'nabagraha', field: 'history', sourceId: 'kamrup-navagraha', kind: 'source-description',
    text: 'The district account dates the temple’s origins to the 18th century, during the reign of Ahom King Rajeswar Singha. No exact construction year is adopted here.',
    locator: 'Second temple paragraph',
    evidence: ['The origin of this temple dates back to the 18th century', 'reign of Ahom King Rajeswar Singha'],
  },
  {
    id: 'NAV-S', slug: 'nabagraha', field: 'significance', sourceId: 'kamrup-navagraha', kind: 'traditional-belief',
    text: 'The district page reports a belief linking Guwahati’s ancient name Pragjyotishapura to this temple. This is an attributed belief, not a verified etymology.',
    locator: 'Final temple paragraph',
    evidence: ['it is believed that the ancient name of Guwahati, Pragjyotishapura originated from this temple'],
  },
];

export function sourceFieldsForTemple(slug: string): Partial<Record<FieldKey, EditorialField>> {
  if (!selectedTempleSlugs.some(selected => selected === slug)) return {};
  const fields: Partial<Record<FieldKey, EditorialField>> = {
    other: { state: 'unavailable', text: 'Visiting hours, entry/accessibility rules, customs, prices and current arrangements remain pending institutional confirmation. Only the source-linked descriptions above were checked in this pass.' },
  };
  for (const claim of templeClaims.filter(claim => claim.slug === slug)) {
    const source = templeSources.find(source => source.id === claim.sourceId)!;
    fields[claim.field] = {
      state: 'verified', text: claim.text, claimType: claim.kind,
      citations: [{
        title: source.title, url: source.url, claimId: claim.id, reviewedAt: source.reviewedAt,
        attribution: `${source.publisher} · source checked ${source.reviewedAt} · claim ${claim.id}`,
      }],
    };
  }
  if (slug === 'adyapeath') fields.other = {
    state: 'user-supplied',
    text: 'Original project description: Adya Maa — a divine form of Maa Kali. Adyapeath is distinct from Dakshineshwar Kali Temple; they are not the same institution. This supplied copy is preserved separately from source-backed fields. Further visiting information remains pending institutional confirmation.',
  };
  return fields;
}
