import { debtas, peethas, temples } from './content';
import { mahavidyas, taraKnowYourDeityPath } from './mahavidya-content';
import { bhavatariniKnowYourDeityPath } from './bhavatarini-paths';
import { deviTiles, directory } from '../data';
import { selectedTempleSlugs, sourceFieldsForTemple } from './temple-sources';
import { traditionFields } from './tradition-sources';
import { adyaMaaInformationPath } from '../launch-menu';

export type SourceState = 'verified' | 'user-supplied' | 'review-needed' | 'unavailable';
export type Citation = { title: string; url: string; attribution: string; claimId?: string; reviewedAt?: string };
export type EditorialField = {
  state: SourceState;
  text: string;
  citations?: Citation[];
  href?: string;
  claimType?: 'source-description' | 'traditional-belief';
};
export const fieldNames = {
  association: 'Associated temples / deity',
  location: 'Location and directions',
  history: 'History',
  significance: 'Significance',
  gallery: 'Gallery',
  other: 'Other information',
} as const;
export type FieldKey = keyof typeof fieldNames;
export type EditorialRecord = {
  title: string;
  fields: Record<FieldKey, EditorialField>;
};
export const sourceStateLabels: Record<SourceState, string> = {
  verified: 'Verified / source cited',
  'user-supplied': 'User-supplied',
  'review-needed': 'Editorial review needed',
  unavailable: 'Not yet available',
};
export const pendingText = 'Content/source verification pending.';
export const unavailableField = (text = pendingText): EditorialField => ({ state: 'unavailable', text });
const provided = (text: string, href?: string): EditorialField => ({ state: 'user-supplied', text, href });
const review = (text: string): EditorialField => ({ state: 'review-needed', text });
const emptyFields = (): EditorialRecord['fields'] => ({
  association: unavailableField('No temple association has been established for this entry.'),
  location: unavailableField('No sufficiently sourced location or map destination is available.'),
  history: unavailableField('No sourced history is available.'),
  significance: unavailableField('No sourced account of significance is available.'),
  gallery: unavailableField('No verified or licensed images are available.'),
  other: unavailableField('Visiting information, customs and other details are not yet available.'),
});

export function usableCitations(field: EditorialField) {
  return (field.citations ?? []).filter(citation => {
    try {
      return new URL(citation.url).protocol === 'https:' &&
        Boolean(citation.title.trim() && citation.attribution.trim());
    } catch { return false; }
  });
}
export function effectiveSourceState(field: EditorialField): SourceState {
  // Fail closed if someone sets "verified" without even an attributable source.
  // A link alone does not verify facts: the editorial decision remains manual.
  return field.state === 'verified' && usableCitations(field).length === 0 ? 'review-needed' : field.state;
}

function placeRecord(place: (typeof temples)[number]): EditorialRecord {
  const fields = emptyFields();
  fields.location = ['adyapeath', 'nabagraha'].includes(place.slug)
    ? provided(place.location) : review(place.location);
  fields.other = review(place.note);
  if (place.slug === 'adyapeath') {
    fields.association = provided('Adya Maa — a divine form of Maa Kali.', adyaMaaInformationPath);
    fields.significance = provided('Provided description: a divine form of Maa Kali. This is not an independently verified historical account.');
    fields.other = provided(place.note);
  }
  if (place.slug === 'tarakeswar') fields.association = provided('Shiva', '/pancha-debta/shiva');
  if (place.slug === 'puri-jagannath') fields.association = provided('Vishnu', '/pancha-debta/vishnu');
  return { title: place.name, fields };
}

export const editorialRecords: Record<string, EditorialRecord> = {};
for (const place of temples) editorialRecords[`/temples/${place.slug}`] = placeRecord(place);
const kalighat = temples.find(place => place.slug === 'kalighat-temple')!;
editorialRecords['/sacred-sites/kalighat'] = {
  title: 'Kalighat',
  fields: { ...emptyFields(), location: review(kalighat.location),
    other: review('This sacred-site record is kept separate from the Kalighat Temple record. Classification and traditional accounts need source verification.') },
};
for (const place of peethas) {
  const record = placeRecord(place);
  record.fields.other = review(place.note);
  editorialRecords[`/debi-peethas/${place.slug}`] = record;
}
for (const debta of debtas) {
  const fields = emptyFields();
  fields.association = debta.href
    ? provided(debta.temple, debta.href) : unavailableField('Temple to be confirmed.');
  const associated = editorialRecords[debta.href];
  if (associated) fields.location = associated.fields.location;
  editorialRecords[`/pancha-debta/${debta.slug}`] = { title: debta.name, fields };
}
for (const form of mahavidyas) {
  const fields = emptyFields();
  fields.significance = provided(form.description);
  const path = form.slug === 'tara' ? taraKnowYourDeityPath : `/dash-mahavidya/${form.slug}`;
  editorialRecords[path] = { title: form.name, fields };
}
// Preserve every existing named Devi destination, not only the reordered tiles.
export const deviEntries = [...deviTiles, ...directory.filter(item => item.type === 'Devi')]
  .filter(item => item.href.startsWith('/devis/'))
  .filter((item, index, entries) => entries.findIndex(other => other.href === item.href) === index);
export const deviDetailPaths = [...deviEntries.map(item => item.href), bhavatariniKnowYourDeityPath];
for (const entry of deviEntries) {
  const fields = emptyFields();
  if (entry.name === 'Adya Maa') {
    fields.association = provided('Adyapeath', '/temples/adyapeath');
    fields.location = provided('Dakshineswar, Kolkata, West Bengal');
    fields.significance = provided('Provided description: a divine form of Maa Kali.');
  }
  const suppliedForm = mahavidyas.find(form => form.name === entry.name);
  if (suppliedForm) fields.significance = provided(suppliedForm.description);
  editorialRecords[entry.href] = { title: entry.name, fields };
}

// Apply only to these temple records after constructing all other records.
// Do not silently promote Pancha Debta, Devi or Peetha pages through inheritance.
for (const slug of selectedTempleSlugs) {
  const record = editorialRecords[`/temples/${slug}`];
  const updates = sourceFieldsForTemple(slug);
  for (const key of Object.keys(fieldNames) as FieldKey[]) {
    const field = updates[key];
    if (field) record.fields[key] = { ...record.fields[key], ...field };
  }
}
// Reviewed notes augment only the requested Mahavidya/Peetha detail routes.
// The owner-approved significance summaries and all unrelated records stay intact.
for (const path of [
  ...mahavidyas.map(form => form.slug === 'tara' ? taraKnowYourDeityPath : `/dash-mahavidya/${form.slug}`),
  ...peethas.map(place => `/debi-peethas/${place.slug}`),
]) {
  const updates = traditionFields(path);
  for (const key of Object.keys(fieldNames) as FieldKey[]) {
    const field = updates[key];
    if (field) editorialRecords[path].fields[key] = { ...editorialRecords[path].fields[key], ...field };
  }
}

export function sourceSummary(record: EditorialRecord) {
  const fields = Object.values(record.fields);
  const citations = fields.flatMap(usableCitations);
  return {
    hasProvided: fields.some(field => field.state === 'user-supplied'),
    citations: citations.filter((citation, index) => citations.findIndex(other => other.url === citation.url) === index),
  };
}
