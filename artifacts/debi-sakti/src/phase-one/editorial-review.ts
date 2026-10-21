import { editorialRecords, fieldNames, usableCitations } from './editorial';
import { debtas, peethaCategories } from './content';
import { devis } from '../data';
import { mahavidyas } from './mahavidya-content';
import { kaliPujaEvent } from '../event-calendar';

export const requiredSourceTypes = {
  association: 'Institutional deity/temple record or named tradition/text with the relevant passage; classifications must identify the tradition.',
  location: 'Institutional contact/address record or reliable civic record; independently check the named Maps destination.',
  history: 'Dated primary records or reliable historical scholarship with author, edition/date and relevant passage.',
  significance: 'Attributed traditional text, named lineage/practice account or scholarship; identify the viewpoint rather than claiming universality.',
  gallery: 'Original creator/source, written permission or licence, image identity/capture context and required attribution.',
  other: 'Institutional confirmation for practical details; museum catalogue or named scholarship/interpretation for iconography; explicit source and scope.',
} as const;

export type VerificationRow = {
  page: string; field: string; claim: string; kind: 'claim' | 'content-gap';
  currentOrigin: string; citations: string[]; sourceNeeded: string; pending: string;
};

// Exact field copy, not a second collection of religious facts. New informational
// entries automatically join the audit, including fields that are still gaps.
export const editorialVerificationMatrix: VerificationRow[] = Object.entries(editorialRecords).flatMap(([page, record]) =>
  Object.entries(record.fields).map(([key, field]) => ({
    page, field: fieldNames[key as keyof typeof fieldNames], claim: field.text,
    kind: field.state === 'unavailable' ? 'content-gap' as const : 'claim' as const,
    currentOrigin: field.state === 'user-supplied' ? 'User-provided project brief; not independently verified'
      : field.state === 'verified' ? `${field.claimType === 'traditional-belief' ? 'Traditional account' : 'Source-backed description'}; citation checked against the editorial source register`
      : field.state === 'unavailable' ? 'No substantive content supplied'
      : 'Existing project record; independent source review pending',
    citations: usableCitations(field).map(citation => citation.url),
    sourceNeeded: requiredSourceTypes[key as keyof typeof requiredSourceTypes],
    pending: field.state === 'verified'
      ? 'Only this source-attributed wording was checked; traditional accounts are not proven facts. Other fields and image rights remain separately pending.'
      : 'No independent review recorded. Do not promote to verified until the exact claim and rights, where applicable, are reviewed.',
  })),
);

function suppliedRow(page: string, field: string, claim: string, sourceNeeded: string): VerificationRow {
  return { page, field, claim, kind: 'claim', currentOrigin: 'User-provided approved project brief; not independently sourced',
    citations: [], sourceNeeded, pending: 'Owner copy approval is not independent historical, institutional, calendar or rights verification.' };
}

export const selectionAndEventMatrix: VerificationRow[] = [
  ...debtas.map(debta => suppliedRow('/pancha-debta', debta.name, debta.temple,
    debta.href ? requiredSourceTypes.association : 'Owner/editor must select a temple first; do not invent one.')),
  suppliedRow('/devis', 'Requested display order', devis.join('; '), 'Owner/editor selection, not an assertion that this is a universal devotional list.'),
  ...mahavidyas.map(form => suppliedRow(`/dash-mahavidya/${form.slug}`, form.name, form.description, requiredSourceTypes.significance)),
  ...peethaCategories.map(category => ({
    page: `/debi-peethas/${category.slug}`, field: category.name, claim: category.blurb, kind: 'claim' as const,
    currentOrigin: 'Existing source-aware project caveat; no named text/edition cited',
    citations: [], sourceNeeded: 'Named text/list, edition and commentator or tradition; verify each count and membership against that specific source.',
    pending: 'Allow conflicting lists. Do not turn 4, 18 or any other count into a universal classification.',
  })),
  suppliedRow('/significant-temples', 'Selection', 'Content being curated', 'Owner/editor must confirm selection criteria and membership; no list is approved yet.'),
  ...(['title', 'subtitle', 'supportLine', 'dateLabel', 'venue'] as const).map(field =>
    suppliedRow(kaliPujaEvent.href, field, kaliPujaEvent[field],
      field === 'venue' ? 'Organizer confirmation and venue permission/contact evidence; verify adjacency without implying institutional endorsement.'
      : field === 'dateLabel' ? 'Organizer confirmation for event date; separate named Panjika, edition, tradition and Kolkata location for any tithi/timing claim.'
      : 'Approved owner copy; separate evidence is needed before inferring services, availability, physical rituals or endorsements.')),
  {
    page: kaliPujaEvent.href, field: 'Panjika', claim: kaliPujaEvent.panjika, kind: 'content-gap',
    currentOrigin: 'Explicit pending state, not a published calendar calculation', citations: [],
    sourceNeeded: 'Panjika name/publisher, edition/year, tradition, Kolkata reference location, relevant page and reviewed timings.',
    pending: 'Event date remains the approved brief date; do not invent ritual timings or other festival dates.',
  },
];
