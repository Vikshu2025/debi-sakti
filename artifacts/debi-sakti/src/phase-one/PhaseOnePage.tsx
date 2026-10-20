import { useEffect, useMemo, useState } from 'react';
import { Link } from 'wouter';
import { ArrowRight, MapPin } from 'lucide-react';
import { entities } from '../data';
import { ShareAndDevotion } from './ShareAndDevotion';
import { SavedPlace } from './SavedPlace';
import { PENDING, debtas, meta, peethaCategories, peethas, roles, temples } from './content';
import type { Place } from './content';
import './phase-one.css';

const peethaPaths = ['/debi-peethas', ...peethaCategories.map(c => `/debi-peethas/${c.slug}`), ...peethas.map(p => `/debi-peethas/${p.slug}`)];
export const phaseOnePaths: string[] = [
  '/pancha-debta', ...debtas.map(d => `/pancha-debta/${d.slug}`),
  ...peethaPaths,
  '/practice-practitioner', '/practitioners', '/daan-viksha-sahayata',
  '/sacred-temples', '/significant-temples', '/temples', ...temples.map(t => `/temples/${t.slug}`),
];

const Hero = ({ title, intro }: { title: string; intro: string }) => (
  <div className="page-hero"><div className="wrap"><div className="eyebrow">DEBI SAKTI · Explore</div><h1>{title}</h1><p>{intro}</p><span className="data-note">Prototype content. Histories and significance are pending editorial and source verification.</span></div></div>
);
const Pending = ({ children = PENDING }: { children?: string }) => <div className="p1-pending">{children}</div>;
const Sec = ({ children, soft }: { children: React.ReactNode; soft?: boolean }) => <section className={`section${soft ? ' soft' : ''}`}><div className="wrap">{children}</div></section>;

function PlaceDetail({ place, kind, back }: { place: Place; kind: string; back: [string, string] }) {
  const q = encodeURIComponent(place.maps);
  return <>
    <Hero title={place.name} intro={`${kind} · ${place.location}`} />
    <Sec><div className="p1-two">
      <div className="p1-stack">
        <div className="p1-panel"><span className="eyebrow">Location</span><h3>{place.location}</h3>
          <p>{place.note}</p>
          <div className="mini-actions" style={{ marginTop: 10 }}>
            <a className="btn btn-outline" href={`https://www.google.com/maps/search/?api=1&query=${q}`} target="_blank" rel="noopener noreferrer" data-testid="link-maps-search"><MapPin size={14} /> SEARCH ON GOOGLE MAPS</a>
            <a className="btn btn-outline" href={`https://www.google.com/maps/dir/?api=1&destination=${q}`} target="_blank" rel="noopener noreferrer" data-testid="link-maps-directions">DIRECTIONS</a>
          </div>
          <p className="data-note">External search for the query "{place.maps}". No coordinates are held here. Please verify the destination in Maps before travelling.</p></div>
        <div className="p1-panel"><span className="eyebrow">History</span><h3>History</h3><Pending /></div>
        <div className="p1-panel"><span className="eyebrow">Significance</span><h3>Significance</h3><Pending /></div>
        <div className="p1-panel"><span className="eyebrow">Gallery</span><h3>Gallery</h3><div className="p1-gallery">No images yet. Verified or licensed images will appear here; stock images are not used.</div></div>
        <div className="p1-panel"><span className="eyebrow">Other information</span><h3>Other information</h3><Pending>Visiting hours, customs and festivals are not yet published. Please confirm with the institution directly.</Pending></div>
        <div className="p1-panel"><span className="eyebrow">Editorial attribution</span><h3>Sources</h3><Pending>No editorial source attribution has been recorded for this entry yet.</Pending></div>
      </div>
      <aside><SavedPlace name={place.name} href={kind.startsWith('Temple') ? `/temples/${place.slug}` : `/debi-peethas/${place.slug}`} kind={kind.startsWith('Temple') ? 'Temple' : 'Sacred Site'}/><ShareAndDevotion title={place.name} attribution={`Name/location: project brief. ${place.location}. Historical and classification sources await editorial verification.`} /><Link className="btn-quiet" href={back[0]}>{back[1]} <ArrowRight size={14} /></Link></aside>
    </div></Sec>
  </>;
}

function Temples() {
  const items = [...entities.temples.map(t => ({ name: t.name, href: t.href, sub: t.subtitle })), ...temples.filter(t => !entities.temples.some(item => item.href === `/temples/${t.slug}`)).map(t => ({ name: t.name, href: `/temples/${t.slug}`, sub: t.location }))];
  return <><Hero title="Sacred temples" intro="Temple listings kept distinct from sacred sites. Entries are unverified prototype records, not official institutional listings." />
    <Sec><div className="p1-grid">{items.map(i => <Link key={i.href} href={i.href} className="card" data-testid={`card-temple-${i.href.split('/').pop()}`}><div className="card-body"><span className="eyebrow">Temple</span><h3>{i.name}</h3><p>{i.sub}</p><span className="btn-quiet">Open <ArrowRight size={14} /></span></div></Link>)}</div></Sec></>;
}

function SignificantTemples() {
  return <><Hero title="Significant Temples" intro="Content being curated. No editorially confirmed selection of significant temples has been published yet." />
    <Sec><div className="p1-panel"><h2>Content being curated</h2><p>Existing temple records remain available in Sacred Temples. Their presence does not designate them as an approved Significant Temples selection.</p><Link className="btn btn-outline" href="/sacred-temples">Browse Sacred Temples</Link></div>
      <div className="p1-panel"><h3>Temple-page structure ready</h3><p>Selected entries will reuse the existing temple detail structure: name, location and map/directions where verified, history, significance, gallery, other information and source attribution.</p><Pending>Content/source verification pending. No additional temple list, historical claims or images have been invented.</Pending></div>
    </Sec></>;
}

function Peethas({ path }: { path: string }) {
  const cat = peethaCategories.find(c => path.endsWith(c.slug));
  return <><Hero title={cat ? cat.name : 'Debi Peethas'} intro={cat ? cat.blurb : 'Seats of Devi, grouped by category. Counts such as 4 or 18 vary by tradition and source and are not universal.'} />
    <Sec>
      <div className="notice" style={{ marginBottom: 22 }}>Classification is source-dependent. The examples below are shown without a final category until editorial review.</div>
      {!cat && <div className="p1-grid" style={{ marginBottom: 30 }}>{peethaCategories.map(c => <Link key={c.slug} href={`/debi-peethas/${c.slug}`} className="card" data-testid={`card-peetha-category-${c.slug}`}><div className="card-body"><span className="eyebrow">Category</span><h3>{c.name}</h3><p>{c.blurb}</p><span className="btn-quiet">Open <ArrowRight size={14} /></span></div></Link>)}</div>}
      <span className="eyebrow">Examples · classification pending</span>
      <div className="p1-grid" style={{ marginTop: 12 }}>{peethas.map(p => <Link key={p.slug} href={`/debi-peethas/${p.slug}`} className="card" data-testid={`card-peetha-${p.slug}`}><div className="card-body"><span className="eyebrow">Classification pending</span><h3>{p.name}</h3><p>{p.location}</p><span className="btn-quiet">Open <ArrowRight size={14} /></span></div></Link>)}</div>
      {cat && <div style={{ marginTop: 24 }}><Pending>A verified list for this category has not been published. Membership differs between sources.</Pending></div>}
      <ShareAndDevotion title={cat ? cat.name : 'Debi Peethas'} />
    </Sec></>;
}

function PanchaDebta({ path }: { path: string }) {
  const d = debtas.find(x => path.endsWith(`/${x.slug}`));
  if (!d) return <><Hero title="Pancha Debta" intro="Five deities: Ganesha, Shiva, Vishnu, Surya and Debi Shakti. Temple links are shown only where confirmed." />
    <Sec><div className="p1-grid">{debtas.map(x => <Link key={x.slug} href={`/pancha-debta/${x.slug}`} className="card" data-testid={`card-debta-${x.slug}`}><div className="card-body"><span className="eyebrow">Pancha Debta</span><h3>{x.name}</h3><p>{x.temple}</p><span className="btn-quiet">Open <ArrowRight size={14} /></span></div></Link>)}</div></Sec></>;
  return <><Hero title={d.name} intro="One of the Pancha Debta." />
    <Sec><div className="p1-two"><div className="p1-stack">
      <div className="p1-panel"><span className="eyebrow">Associated temple</span><h3>{d.temple}</h3>{d.href ? <Link className="btn" href={d.href} data-testid="link-debta-temple">VIEW {d.href === '/debi-peethas' ? 'DEBI PEETHAS' : 'TEMPLE'}</Link> : <Pending>Temple to be confirmed.</Pending>}</div>
      <div className="p1-panel"><span className="eyebrow">History and significance</span><h3>Pending</h3><Pending /></div>
      <Link className="btn-quiet" href="/pancha-debta">All Pancha Debta <ArrowRight size={14} /></Link>
    </div><aside><ShareAndDevotion title={`${d.name} · Pancha Debta`} /></aside></div></Sec></>;
}

function Practitioners() {
  const [cat, setCat] = useState('All');
  const shown = useMemo(() => roles.filter(r => cat === 'All' || r.key === cat), [cat]);
  return <><Hero title="Practice & Practitioner" intro="Six practice categories. Services, location, experience and verification are interface concepts only; nothing here is verified." />
    <Sec>
      <div className="p1-chips" role="group" aria-label="Filter by category">{['All', ...roles.map(r => r.key)].map(k => <button key={k} className="p1-chip" aria-pressed={cat === k} onClick={() => setCat(k)} data-testid={`button-category-${k.toLowerCase().replace(/\W+/g, '-')}`}>{k}</button>)}</div>
      <div className="p1-grid">{shown.map(r => <div key={r.key} className="p1-panel" data-testid={`panel-category-${r.key.toLowerCase().replace(/\W+/g, '-')}`}><span className="eyebrow">{r.key}</span><h3>{r.roles}</h3><p>{r.note}</p><span className="tag">Verification: not available</span>
        <div className="mini-actions"><button className="btn p1-btn-off" disabled>REQUEST · COMING SOON</button><button className="btn btn-outline p1-btn-off" disabled>SCHEDULE · COMING SOON</button></div></div>)}</div>
      <div style={{ marginTop: 34 }}><span className="eyebrow">Sample profiles</span>
        <div className="p1-grid" style={{ marginTop: 12 }}>{entities.practitioners.map(p => <Link key={p.href} href={p.href} className="card"><div className="card-body"><span className="eyebrow">{p.type}</span><h3>{p.name}</h3><p>{p.subtitle}</p><span className="tag">Sample, unverified</span></div></Link>)}</div></div>
      <div className="p1-panel" style={{ marginTop: 30 }}><span className="eyebrow">Consent, privacy and safeguarding</span><h3>Practice with care</h3>
        <p>Every practice must be consensual, lawful and safe. This platform does not support unsafe, unlawful, coercive or non-consensual practices, and this applies with particular weight to Tantra Kriya. No outcome is guaranteed and nothing here is medical advice. Personal details are not collected on this page. Sebak / Sebika registration and authorization are not yet available, and no requests, bookings or completed rituals are simulated.</p></div>
      <ShareAndDevotion title="Practice & Practitioner" />
    </Sec></>;
}

function Daan() {
  return <><Hero title="Daan / Viksha / Sahayata" intro="Information about giving and support. This page is informational only." />
    <Sec><div className="p1-grid">
      <div className="p1-panel"><span className="eyebrow">Giving</span><h3>No payments here</h3><p>This page has no payment, amount fields, receipts or tax claims, and no contribution link is active.</p></div>
      <div className="p1-panel"><span className="eyebrow">Vikshu Foundation</span><h3>Eligibility review pending</h3><p>Eligibility has not been confirmed. Vikshu Foundation is not designated or enabled as a recipient here. It may be considered only after legal and payment eligibility are confirmed.</p></div>
      <div className="p1-panel"><span className="eyebrow">Corpus renovation</span><h3>Referral only</h3><p>Informational referral. DEBI SAKTI does not collect or hold funds.</p></div>
      <div className="p1-panel"><span className="eyebrow">Technology support</span><h3>XVERSEIX</h3><p>Technology support by XVERSEIX is separate from giving and support.</p></div>
    </div><ShareAndDevotion title="Daan, Viksha & Sahayata" /></Sec></>;
}

export function PhaseOnePage({ path }: { path: string }) {
  const p = path.replace(/\/+$/, '') || '/';
  useEffect(() => {
    const m = meta[p]; if (!m) return;
    document.title = m.title;
    let el = document.querySelector('meta[name="description"]');
    if (!el) { el = document.createElement('meta'); el.setAttribute('name', 'description'); document.head.appendChild(el); }
    el.setAttribute('content', m.desc);
  }, [p]);
  if (p.startsWith('/pancha-debta')) return <PanchaDebta path={p} />;
  if (p === '/debi-peethas/kamakhya' || p === '/debi-peethas/vimala') return <PlaceDetail place={peethas.find(x => p.endsWith(x.slug))!} kind="Debi Peetha · classification pending" back={['/debi-peethas', 'All Debi Peethas']} />;
  if (p.startsWith('/debi-peethas')) return <Peethas path={p} />;
  if (p === '/practice-practitioner' || p === '/practitioners') return <Practitioners />;
  if (p === '/daan-viksha-sahayata') return <Daan />;
  if (p === '/significant-temples') return <SignificantTemples />;
  if (p === '/sacred-temples' || p === '/temples') return <Temples />;
  const t = temples.find(x => p === `/temples/${x.slug}`);
  if (t) return <PlaceDetail place={t} kind="Temple" back={['/temples', 'All temples']} />;
  return null;
}

export default PhaseOnePage;
