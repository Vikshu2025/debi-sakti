import { useEffect } from 'react';
import { Link } from 'wouter';
import { ArrowRight } from 'lucide-react';
import { ShareAndDevotion } from './ShareAndDevotion';
import { PENDING } from './content';
import { mahavidyas, mahavidyaMeta } from './mahavidya-content';
import './phase-one.css';

const Hero = ({ title, intro }: { title: string; intro: string }) => (
  <div className="page-hero"><div className="wrap"><div className="eyebrow">DEBI SAKTI · Dash Mahavidya</div><h1>{title}</h1><p>{intro}</p><span className="data-note">Prototype content. Histories and significance are pending editorial and source verification.</span></div></div>
);
const Pending = ({ children = PENDING }: { children?: React.ReactNode }) => <div className="p1-pending">{children}</div>;
const Sec = ({ children }: { children: React.ReactNode }) => <section className="section"><div className="wrap">{children}</div></section>;
const VERIFY = 'Content/source verification pending.';

export function MahavidyaPage({ path }: { path: string }) {
  const p = path.replace(/\/+$/, '') || '/';
  useEffect(() => {
    const m = mahavidyaMeta[p]; if (!m) return;
    document.title = m.title;
    let el = document.querySelector('meta[name="description"]');
    if (!el) { el = document.createElement('meta'); el.setAttribute('name', 'description'); document.head.appendChild(el); }
    el.setAttribute('content', m.desc);
  }, [p]);

  const v = mahavidyas.find(x => p === `/dash-mahavidya/${x.slug}`);
  if (v) return <>
    <Hero title={v.name} intro={v.description} />
    <Sec>
      <nav aria-label="Breadcrumb" className="data-note" style={{ marginBottom: 18 }} data-testid="nav-breadcrumb-mahavidya">
        <Link href="/devis" data-testid="link-breadcrumb-devis">Devis</Link> / <Link href="/dash-mahavidya" data-testid="link-breadcrumb-landing">Dash Mahavidya</Link> / {v.name}
      </nav>
      <div className="p1-two">
        <div className="p1-stack">
          <div className="p1-panel"><span className="eyebrow">Associated temples</span><h3>Associated temples</h3><Pending>{VERIFY} No temples have been associated with this Mahavidya yet.</Pending></div>
          <div className="p1-panel"><span className="eyebrow">Location and directions</span><h3>Location and directions</h3><Pending>Location and map directions: not available. {VERIFY}</Pending></div>
          <div className="p1-panel"><span className="eyebrow">History</span><h3>History</h3><Pending /></div>
          <div className="p1-panel"><span className="eyebrow">Significance</span><h3>Significance</h3>
            <p>User-supplied introduction: {v.description}</p>
            <Pending>Historical source verification pending.</Pending></div>
          <div className="p1-panel"><span className="eyebrow">Gallery</span><h3>Gallery</h3><div className="p1-gallery">No images yet. Verified or licensed images will appear here.</div></div>
          <div className="p1-panel"><span className="eyebrow">Other information</span><h3>Other information</h3><Pending>{VERIFY}</Pending></div>
          <div className="p1-panel"><span className="eyebrow">Sources</span><h3>Sources</h3><Pending>{VERIFY} Introduction supplied by the user.</Pending></div>
        </div>
        <aside>
          <ShareAndDevotion title={`${v.name} · Dash Mahavidya`} attribution="Introduction supplied by the user; historical source verification pending." />
          <Link className="btn-quiet" href="/dash-mahavidya" data-testid="link-back-mahavidya">All Dash Mahavidya <ArrowRight size={14} /></Link>
        </aside>
      </div>
    </Sec>
  </>;

  return <>
    <Hero title="Dash Mahavidya" intro="The ten Mahavidyas. Each introduction below is user-supplied; historical source verification is pending." />
    <Sec>
      <nav aria-label="Breadcrumb" className="data-note" style={{ marginBottom: 18 }}><Link href="/devis" data-testid="link-breadcrumb-devis">Devis</Link> / Dash Mahavidya</nav>
      <div className="p1-grid">{mahavidyas.map(m => (
        <Link key={m.slug} href={`/dash-mahavidya/${m.slug}`} className="card" data-testid={`card-mahavidya-${m.slug}`}>
          <div className="card-body"><span className="eyebrow">Mahavidya</span><h3>{m.name}</h3><p>{m.name} — {m.description}</p><span className="btn-quiet">Open <ArrowRight size={14} /></span></div>
        </Link>))}</div>
      <ShareAndDevotion title="Dash Mahavidya" />
    </Sec>
  </>;
}

export default MahavidyaPage;
