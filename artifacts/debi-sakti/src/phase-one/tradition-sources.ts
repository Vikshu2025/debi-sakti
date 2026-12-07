import type { EditorialField, FieldKey } from './editorial';

export type TraditionSource = {
  id: string; title: string; publisher: string; url: string;
  type: 'academic-publisher' | 'museum' | 'religious-institution' | 'government' | 'curator-article';
  reviewedAt: string; scope: string; limitations: string;
};
export type TraditionClaim = {
  id: string; path: string; field: FieldKey | 'context'; text: string; sourceId: string;
  kind: 'source-description' | 'traditional-belief'; locator: string; evidence: string[];
};
const reviewedAt = '2026-10-21';
const taraReviewedAt = '2026-10-23';
export const traditionSources: TraditionSource[] = [
  {
    id: 'uc-kinsley', title: 'Tantric Visions of the Divine Feminine — The Ten Mahavidyas',
    publisher: 'University of California Press; David Kinsley', type: 'academic-publisher',
    url: 'https://www.ucpress.edu/books/tantric-visions-of-the-divine-feminine/paper', reviewedAt,
    scope: 'Publisher description, publication information and table of contents were retrieved.',
    limitations: 'Full monograph was not read. The catalogue supports research context, not every owner summary or a doctrinal definition. Some catalogue transliterations appear inconsistent.',
  },
  {
    id: 'met-tara', title: 'Goddess Tara, object 2021.196',
    publisher: 'The Metropolitan Museum of Art', type: 'museum',
    url: 'https://www.metmuseum.org/art/collection/search/849496', reviewedAt,
    scope: 'Object description and Artwork Details; ca. 1880–85 Calcutta lithograph.',
    limitations: 'A particular artwork, not a universal Tara image, a temple location or the origin date of Tara worship. The Met image is not reproduced; no permission to reuse it is asserted.',
  },
  {
    id: 'bordeaux-tara', title: 'From Bauddha Deśa to Śākta Pīṭha: Re/Locating the Hindu Goddess Tārā',
    publisher: 'Joel Bordeaux, The Journal of Hindu Studies, 17(2), 2024, pp. 175–199',
    type: 'academic-publisher',
    url: 'https://academic.oup.com/jhs/article/17/2/175/7635536',
    reviewedAt: taraReviewedAt,
    scope: 'Article metadata and indexed abstract/excerpts were reviewed. The article examines changing historical interpretations of Bengal’s Buddhist heritage and Tārā’s place in Śākta geography; its indexed text describes her as the second Mahāvidyā and notes that Tarapith’s Śākta pīṭha status is contested.',
    limitations: 'The full article could not be retrieved in this review. Claims here are limited to the publisher metadata and accessible indexed abstract/excerpts; no detailed chronology, origin theory or doctrinal conclusion is inferred.',
  },
  {
    id: 'birbhum-tarapith', title: 'Tarapith',
    publisher: 'Birbhum District Administration, Government of West Bengal',
    type: 'government',
    url: 'https://birbhum.gov.in/gallery/tarapith/',
    reviewedAt: taraReviewedAt,
    scope: 'District page describes the temple town near Rampurhat, Tara worship, an adjacent crematorium and the site’s sacred-pilgrimage significance in Hindu belief.',
    limitations: 'The page does not establish the specific Sati-body-part, Vashistha, Jibita Kund, temple-building, ritual, image, or Bamakhepa claims requested in the project brief. Its account of sacredness is explicitly a statement about Hindu belief.',
  },
  {
    id: 'birbhum-rampurhat', title: 'Rampurhat — How to Reach',
    publisher: 'Birbhum District Administration, Government of West Bengal',
    type: 'government',
    url: 'https://birbhum.gov.in/tourist-place/rampurhat/',
    reviewedAt: taraReviewedAt,
    scope: 'District visitor information says Tarapith is near the Dwaraka River in Birbhum, about 80 km from Bolpur, identifies Rampurhat as the nearest railway station, and describes general train, road and air approaches.',
    limitations: 'General orientation only. It is not a live transport or accessibility update and does not provide verified coordinates, current schedules, temple hours, fees or current access arrangements.',
  },
  {
    id: 'met-bhuvanesvari', title: 'Bhuvanesvari/Bagala, object 2012.523.3',
    publisher: 'The Metropolitan Museum of Art', type: 'museum',
    url: 'https://www.metmuseum.org/art/collection/search/78250', reviewedAt,
    scope: 'Left-hand Bhuvanesvari print and object date 1880–90 only.',
    limitations: 'The paired right-hand Bagala depiction is not imported as an independently checked Bagalamukhi identity/temple association. Source spelling retained in attribution.',
  },
  {
    id: 'met-bhairavi', title: 'Goddess Bhairavi, object 2021.190',
    publisher: 'The Metropolitan Museum of Art', type: 'museum',
    url: 'https://www.metmuseum.org/art/collection/search/849487', reviewedAt,
    scope: 'Object description and Artwork Details; Shib Gobin Lal, ca. 1870–80.',
    limitations: 'Source calls the represented Mahavidya Bhairavi. This documents that image, not every Tripura Bhairavi tradition or a temple association.',
  },
  {
    id: 'met-dhumavati', title: 'Dhumavati, object 2020.15',
    publisher: 'The Metropolitan Museum of Art', type: 'museum',
    url: 'https://www.metmuseum.org/art/collection/search/838320', reviewedAt,
    scope: 'Object description and Artwork Details; Calcutta lithograph, 1875–80.',
    limitations: 'Art-historical representation, not a social judgement about widows, an origin date or a temple photograph. No image reused.',
  },
  {
    id: 'vedanta-one', title: 'The Mahavidyas: The Powers of Consciousness Conceptualized — Part 1',
    publisher: 'Devadatta Kali, Vedanta Society of Southern California', type: 'religious-institution',
    url: 'https://vedanta.org/2010/articles/the-mahavidyas-the-powers-of-consciousness-conceptualized-part-1', reviewedAt,
    scope: 'Kali, Tripurasundari and Chinnamasta sections.',
    limitations: 'Named contemporary religious interpretation, not academic consensus, a ritual manual or a universal doctrinal definition.',
  },
  {
    id: 'vedanta-two', title: 'The Mahavidyas: The Powers of Consciousness Conceptualized — Part 2',
    publisher: 'Devadatta Kali, Vedanta Society of Southern California', type: 'religious-institution',
    url: 'https://vedanta.org/2010/articles/the-mahavidyas-the-powers-of-consciousness-conceptualized-part-2/', reviewedAt,
    scope: 'Bagalamukhi, Matangi and Kamala sections.',
    limitations: 'Named contemporary religious interpretation. No claims of magical efficacy or instructions to control others are adopted.',
  },
  {
    id: 'assam-kamakhya', title: 'Temples & Pilgrimages — Kamakhya Temple',
    publisher: 'Department of Tourism, Government of Assam', type: 'government',
    url: 'https://tourism.assam.gov.in/portlet-sub-innerpage/temples-pilgrimages', reviewedAt,
    scope: 'Kamakhya subsection: site, locality, complex and attributed rebuilding date.',
    limitations: 'Regional tourism account. No universal count, shrine-to-form crosswalk, body-part concordance or archaeology claim imported.',
  },
  {
    id: 'singh-peethas', title: 'Sakta Pithas of Purusottama Kshetra, Orissa Review, June 2006',
    publisher: 'Prabhas Kumar Singh, Assistant Curator (Archaeology), Orissa State Museum; Government of Odisha publication',
    type: 'curator-article',
    url: 'https://magazines.odisha.gov.in/orissareview/june2006/engpdf/91-95.pdf', reviewedAt,
    scope: 'Retrieved article: introductory textual discussion and Vimala paragraphs; author identified at the end.',
    limitations: 'Authored regional secondary account, not a critical edition or a declaration of academic consensus. Its different body-part and deity/Bhairava accounts are not converted into a concordance. Full cited primary texts were not reviewed.',
  },
];

function entry(id: string, path: string, field: TraditionClaim['field'], text: string, sourceId: string, locator: string, evidence: string[], kind: TraditionClaim['kind'] = 'source-description'): TraditionClaim {
  return { id, path, field, text, sourceId, locator, evidence, kind };
}

export const traditionClaims: TraditionClaim[] = [
  entry('MAH-CONTEXT', '/dash-mahavidya', 'context',
    'UC Press describes David Kinsley’s 1997 study of ten Mahavidyas using textual and contemporary practitioner material. Only the publisher’s description and contents were reviewed, not the full book or each doctrinal claim.',
    'uc-kinsley', 'Publication details / About the Book', ['Publication Date:Aug 1997', 'Sanskrit and vernacular texts']),
  entry('MAH-SITE', '/dash-mahavidya', 'context',
    'Assam Tourism describes Kamakhya as the central temple of a ten-Mahavidya complex. This is regional site-level context, not a checked shrine-to-form crosswalk; individual temple associations remain pending.',
    'assam-kamakhya', 'Kamakhya Temple, opening paragraph', ['central temple in a complex dedicated to the ten Mahavidyas']),
  entry('PEETHA-CONTEXT', '/debi-peethas', 'context',
    'Prabhas Kumar Singh’s regional curatorial article discusses multiple textual accounts, including Mahapithas and Upapithas. Counts, names and classifications need a named text, edition and regional tradition; this article is not a universal list or a reviewed body-part concordance.',
    'singh-peethas', 'Introductory textual discussion / Vimala discussion', ['Mahapithas', 'Upapithas', 'Sivacharita']),
  entry('KALI-ICON', '/dash-mahavidya/kali', 'other',
    'Devadatta Kali interprets Dakshinakali’s fear-dispelling and boon-giving gestures in a nondual devotional framework. This is one named interpretation, not universal doctrine.',
    'vedanta-one', 'Kali', ['the gesture of boon-giving', 'reassuring us to have no fear'], 'traditional-belief'),
  entry('TARA-HIST', '/dash-mahavidya/tara/know-your-deity', 'history',
    'The Met dates its Calcutta lithograph Goddess Tara to ca. 1880–85. That dates one artwork, not the origin of Tara worship or a temple.',
    'met-tara', 'Artwork Details', ['ca. 1880–85', 'Lithograph']),
  entry('TARA-ICON', '/dash-mahavidya/tara/know-your-deity', 'other',
    'The Met describes this Tara print with a dark-blue complexion and white lotus. Its comparison with Kali concerns this depiction, not an identity rule for every tradition.',
    'met-tara', 'Object description', ['dark blue complexion', 'a white lotus']),
  entry('TARA-LOCATION', '/dash-mahavidya/tara/know-your-deity', 'location',
    'Birbhum District places Tarapith near the Dwaraka River in Birbhum, about 80 km from Bolpur, and identifies Rampurhat as the nearest railway station. Its page also lists general travel approaches; verify current transport separately.',
    'birbhum-rampurhat', 'Rampurhat / How to Reach', ['near the Dwaraka River in Birbhum', '80 km from Bolpur', 'nearest railway station is Rampurhat']),
  entry('TARA-SITE-BELIEF', '/dash-mahavidya/tara/know-your-deity', 'context',
    'Birbhum District describes Tarapith as a Tara-worship temple town with an adjacent crematorium and says that, in Hindu belief, the temple and crematorium are sacred pilgrimage places.',
    'birbhum-tarapith', 'Tarapith overview', ['temple town located near Rampurhat', 'crematorium adjacent to the temple', 'In Hindu belief, this temple and crematorium is a sacred place of pilgrimage'], 'traditional-belief'),
  entry('TARA-SCHOLARSHIP', '/dash-mahavidya/tara/know-your-deity', 'context',
    'Joel Bordeaux’s 2024 Journal of Hindu Studies article examines the historical interpretation of Bengal’s Buddhist heritage and the placement of Tārā within Śākta pīṭha geography. The article’s indexed text describes Tārā as the second of the ten Mahāvidyās. This supports a nuanced account of historical interaction, not a simple, proven one-way claim that Buddhist Tārā became Hindu Tārā.',
    'bordeaux-tara', 'Article abstract and indexed excerpts; full text not retrieved', ['second of the Ten Mahāvidyās', 're-evaluation of Bengal’s Buddhist heritage', 're-locating the Hindu Goddess Tārā']),
  entry('TARA-PEETHA-STATUS', '/dash-mahavidya/tara/know-your-deity', 'context',
    'Bordeaux’s article notes that Tarapith’s status as a Śākta pīṭha remains contested even among devotees. This is a scholarly report of variation, not a ruling against local devotional understandings.',
    'bordeaux-tara', 'Article abstract and indexed excerpts; full text not retrieved', ['status of Tarapith as a śakti pīṭha remains contested even among the faithful']),
  entry('TRIPURA-ICON', '/dash-mahavidya/tripura-sundari', 'other',
    'Devadatta Kali interprets Tripurasundari’s sugarcane bow and flower arrows through mind and perception. This is an attributed devotional reading, not an exhaustive definition.',
    'vedanta-one', 'Tripurasundari', ['one made of sugarcane', 'are made of flowers'], 'traditional-belief'),
  entry('BHUV-HIST', '/dash-mahavidya/bhuvaneshwari', 'history',
    'The Met dates the paired Bhuvanesvari/Bagala lithograph to 1880–90. This is an artwork date, not the origin of goddess worship.',
    'met-bhuvanesvari', 'Artwork Details', ['1880–90', 'Lithograph']),
  entry('BHUV-ICON', '/dash-mahavidya/bhuvaneshwari', 'other',
    'The Met identifies the left print as Bhuvanesvari, holding an elephant goad and cord. This describes that print, not every iconographic tradition.',
    'met-bhuvanesvari', 'First object-description paragraph', ['labeled Bhuvanesvari', 'an elephant goad and a cord']),
  entry('BHAI-HIST', '/dash-mahavidya/tripura-bhairavi', 'history',
    'The Met catalogues Shib Gobin Lal’s Goddess Bhairavi at ca. 1870–80. This documents an artwork; it does not date the origin of Tripura Bhairavi worship.',
    'met-bhairavi', 'Artwork Details', ['Shib Gobin Lal', 'ca. 1870–80']),
  entry('BHAI-ICON', '/dash-mahavidya/tripura-bhairavi', 'other',
    'The Met’s Bhairavi description notes a crescent moon, third eye and royal throne setting. This is one catalogued representation, not a universal visual rule.',
    'met-bhairavi', 'Object description', ['crescent moon', 'third eye', 'a low throne']),
  entry('CHIN-ICON', '/dash-mahavidya/chinnamasta', 'other',
    'Devadatta Kali reads Chinnamasta’s severed-head symbolism as release from conditioned identity. This is religious symbolism, never an instruction for self-harm or violence.',
    'vedanta-one', 'Chinnamasta', ['symbolizes liberation'], 'traditional-belief'),
  entry('DHUM-HIST', '/dash-mahavidya/dhumavati', 'history',
    'The Met dates its Calcutta Dhumavati lithograph to 1875–80. This is a date for that artwork, not the beginning of her worship.',
    'met-dhumavati', 'Artwork Details', ['1875–80', 'Lithograph']),
  entry('DHUM-ICON', '/dash-mahavidya/dhumavati', 'other',
    'The Met describes Dhumavati in this print as an elderly widow with crows drawing her carriage. This is iconography, not a judgement about widows or their worth.',
    'met-dhumavati', 'Object description', ['an elderly widow', 'Crows are her insignia']),
  entry('BAGA-ICON', '/dash-mahavidya/bagalamukhi', 'other',
    'Devadatta Kali notes divergent interpretations of Bagalamukhi. This account is not consensus or support for coercion, harming others or promised magical results.',
    'vedanta-two', 'Bagalamukhi', ['Her symbology varies widely'], 'traditional-belief'),
  entry('MATA-ICON', '/dash-mahavidya/matangi', 'other',
    'Devadatta Kali connects Matangi’s vina and accompanying parrot with expression and speech. This is a named devotional interpretation, not universal doctrine.',
    'vedanta-two', 'Matangi', ['the vina that she plays', 'associations with speech'], 'traditional-belief'),
  entry('KAMA-ICON', '/dash-mahavidya/kamala', 'other',
    'Devadatta Kali discusses Kamala’s lotus and elephants as religious symbols. This is devotional interpretation, not a promise of wealth or spiritual attainment.',
    'vedanta-two', 'Kamala', ['She sits on a lotus', 'two elephants'], 'traditional-belief'),
  entry('KAMAK-A', '/debi-peethas/kamakhya', 'association',
    'Assam Tourism calls Kamakhya an ancient Shakti Peeth and the central temple of a ten-Mahavidya complex. This does not assign it to a universal Maha/Upa category or identify each shrine with a particular form.',
    'assam-kamakhya', 'Kamakhya Temple, opening paragraph', ['an ancient Shakti Peeth in Guwahati']),
  entry('KAMAK-L', '/debi-peethas/kamakhya', 'location',
    'Assam Tourism places Kamakhya Temple on Nilachal Hills in Guwahati, Assam. Map links remain named searches, not independently checked coordinates.',
    'assam-kamakhya', 'Kamakhya Temple, opening paragraph', ['perched on the top of Nilachal Hills']),
  entry('KAMAK-H', '/debi-peethas/kamakhya', 'history',
    'Assam Tourism states that the present temple was rebuilt in 1565. This is an attributed tourism account, not independent archival dating or an origin date for the tradition.',
    'assam-kamakhya', 'Kamakhya Temple, history paragraph', ['The present temple was rebuilt in 1565']),
  entry('VIM-A', '/debi-peethas/vimala', 'association',
    'Prabhas Kumar Singh’s article describes Vimala as Puri’s pitha-devi. This is an attributed regional account, not an approved universal deity/Bhairava/body-part mapping.',
    'singh-peethas', 'Opening Vimala discussion', ['Vimala is the pitha devi of Puri']),
  entry('VIM-L', '/debi-peethas/vimala', 'location',
    'Singh discusses the Vimala shrine within the Jagannath temple compound at Puri. This is a distinct shrine record, not a replacement for the Jagannath Temple page.',
    'singh-peethas', 'Vimala temple architecture paragraph', ['within the Jagannath temple compound']),
  entry('VIM-H', '/debi-peethas/vimala', 'history',
    'Singh explicitly describes Vimala’s origins at Purusottama Kshetra as obscure. A corroborated founding date and detailed chronology remain pending.',
    'singh-peethas', 'Vimala origin paragraph', ['shrouded in obscurity']),
];

export function fieldForTraditionClaim(claim: TraditionClaim): EditorialField {
  const source = traditionSources.find(source => source.id === claim.sourceId)!;
  return {
    state: 'verified', text: claim.text, claimType: claim.kind,
    citations: [{
      title: source.title, url: source.url, claimId: claim.id, reviewedAt: source.reviewedAt,
      attribution: `${source.publisher} · source checked ${source.reviewedAt} · claim ${claim.id}`,
    }],
  };
}
export function traditionFields(path: string): Partial<Record<FieldKey, EditorialField>> {
  const fields: Partial<Record<FieldKey, EditorialField>> = {};
  for (const claim of traditionClaims.filter(claim => claim.path === path && claim.field !== 'context')) {
    fields[claim.field as FieldKey] = fieldForTraditionClaim(claim);
  }
  return fields;
}
export function traditionContext(path: string) {
  return traditionClaims.filter(claim => claim.path === path && claim.field === 'context').map(fieldForTraditionClaim);
}
