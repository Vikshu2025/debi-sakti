import { Link } from 'wouter';
import {
  effectiveSourceState, fieldNames, pendingText, sourceStateLabels, sourceSummary,
  usableCitations, type EditorialField, type EditorialRecord, type FieldKey,
} from './editorial';
import './editorial.css';

export function SourceStatus({ field }: { field: EditorialField }) {
  const state = effectiveSourceState(field);
  const label = state === 'verified' && field.claimType
    ? field.claimType === 'traditional-belief' ? 'Traditional belief — source attributed' : 'Source-backed description — citation checked'
    : sourceStateLabels[state];
  return <div className="editorial-source" data-source-state={state} data-claim-type={field.claimType}>
    <span className="editorial-status">{label}</span>
    {state === 'verified' && field.claimType === 'source-description' && <p>The cited source directly supports this attributed wording; this is not comprehensive verification of every detail.</p>}
    {state === 'verified' && field.claimType === 'traditional-belief' && <p>The citation supports attribution of this religious account, not proof that the belief or spiritual event is historical fact.</p>}
    {state === 'user-supplied' && <p>Provided in the project brief; not independently verified.</p>}
    {state === 'review-needed' && <p>Existing project content needs editorial review. {pendingText}</p>}
    {state === 'unavailable' && <p>{pendingText}</p>}
    {usableCitations(field).map(citation => <p key={citation.url}>
      <a href={citation.url} target="_blank" rel="noopener noreferrer">{citation.title} (opens in a new tab)</a>
      {' — '}{citation.attribution}
    </p>)}
  </div>;
}

export function SourceAttribution({ record }: { record: EditorialRecord }) {
  const summary = sourceSummary(record);
  return <section className="p1-panel editorial-sources" aria-label={`Sources for ${record.title}`}>
    <h2>Sources and attribution</h2>
    {summary.hasProvided && <p>Names, descriptions or associations labelled user-supplied come from the user-provided project brief. That brief is not an independent historical or institutional source.</p>}
    {summary.citations.length === 0
      ? <p>{pendingText} No independently verified external citations have been recorded for this entry.</p>
      : summary.citations.map(citation => <p key={citation.url}><a href={citation.url} target="_blank" rel="noopener noreferrer">{citation.title} (opens in a new tab)</a> — {citation.attribution}</p>)}
    <p className="data-note">These labels describe the current content, not a completed editorial approval workflow. A Maps search is a navigation aid, not a source citation or institutional endorsement.</p>
  </section>;
}

export function EditorialFields({ record, slots = {}, hiddenFields = {}, suppressAssociationDetails = false, suppressFieldHeading = {}, fieldAriaLabels = {}, suppressFieldSourceAndText = {}, suppressFieldStatus = {}, fieldTextOverrides = {}, fieldLinkLabels = {}, suppressSourceAttribution = false }: {
  record: EditorialRecord;
  slots?: Partial<Record<FieldKey, React.ReactNode>>;
  hiddenFields?: Partial<Record<FieldKey, boolean>>;
  suppressAssociationDetails?: boolean;
  suppressFieldHeading?: Partial<Record<FieldKey, boolean>>;
  fieldAriaLabels?: Partial<Record<FieldKey, string>>;
  suppressFieldSourceAndText?: Partial<Record<FieldKey, boolean>>;
  suppressFieldStatus?: Partial<Record<FieldKey, boolean>>;
  fieldTextOverrides?: Partial<Record<FieldKey, React.ReactNode>>;
  fieldLinkLabels?: Partial<Record<FieldKey, string>>;
  suppressSourceAttribution?: boolean;
}) {
  return <div className="p1-stack" data-testid="editorial-fields">
    {(Object.keys(fieldNames) as FieldKey[]).filter(key => !hiddenFields[key]).map(key => {
      const field = record.fields[key];
      const hideAssociationDetails = key === 'association' && suppressAssociationDetails;
      const hideFieldSourceAndText = hideAssociationDetails || suppressFieldSourceAndText[key];
      const linkLabel = fieldLinkLabels[key] ?? `Explore ${field.text}`;
      return <section className="p1-panel editorial-field" key={key} aria-label={hideAssociationDetails ? 'Associated Deity portrait and link' : fieldAriaLabels[key] ?? fieldNames[key]} data-editorial-field={key}>
        {!hideAssociationDetails && !suppressFieldHeading[key] && <h2>{fieldNames[key]}</h2>}
        {!hideFieldSourceAndText && !suppressFieldStatus[key] && <SourceStatus field={field}/>}
        {!hideFieldSourceAndText && (fieldTextOverrides[key] ?? <p>{field.text}</p>)}
        {field.href && <Link className="btn-quiet" href={field.href} aria-label={linkLabel}>{linkLabel}</Link>}
        {key === 'gallery' && <div className="p1-gallery">No verified or licensed images are approved for this gallery. Any user-supplied image shown separately is labelled and is not documentary evidence of a named place or universal depiction.</div>}
        {slots[key]}
      </section>;
    })}
    {!suppressSourceAttribution && <SourceAttribution record={record}/>}
  </div>;
}

export function CollectionSourceNote({ provided = false }: { provided?: boolean }) {
  return <div className="notice editorial-collection" aria-label="Content source status">
    <strong>{provided ? 'User-supplied' : 'Editorial review needed'}</strong>
    <p>{provided ? 'The selection and provided descriptions come from the project brief, not independent verification.' : 'Existing project listings are not independently verified institutional or historical records.'} {pendingText}</p>
    <p>Individual pages distinguish temple association, location, history, significance, gallery and other-information states. No source or photo licence is implied by listing an entry.</p>
  </div>;
}

export function ContextSourceNotes({ notes }: { notes: EditorialField[] }) {
  return <section className="p1-panel" aria-label="Research context and limits">
    <h2>Research context and limits</h2>
    {notes.map(field => <div key={field.citations?.[0].claimId}>
      <SourceStatus field={field}/><p>{field.text}</p>
    </div>)}
  </section>;
}
