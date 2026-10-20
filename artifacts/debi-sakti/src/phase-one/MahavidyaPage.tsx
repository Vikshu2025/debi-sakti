import { useEffect } from 'react';
import { Link } from 'wouter';
import { ArrowRight } from 'lucide-react';
import { ShareAndDevotion } from './ShareAndDevotion';
import { EditorialFields, CollectionSourceNote } from './EditorialFields';
import { editorialRecords } from './editorial';
import { mahavidyas, mahavidyaMeta } from './mahavidya-content';
import './phase-one.css';

const Hero = ({ title, intro }: { title: string; intro: string }) => (
  <div className="page-hero"><div className="wrap"><div className="eyebrow">DEBI SAKTI · Dash Mahavidya</div><h1>{title}</h1><p>{intro}</p><span className="data-note">Prototype content. Histories and significance are pending editorial and source verification.</span></div></div>
);
const Sec = ({ children }: { children: React.ReactNode }) => <section className="section"><div className="wrap">{children}</div></section>;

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
        <Link href="/devis" data-testid="link-breadcrumb-devis">Devis</Link> / <Link href="/dash-mahavidya" data-testid="link-breadcrumb-landing">Dash Mahavidya</Link> / <span aria-current="page">{v.name}</span>
      </nav>
      <div className="p1-two">
        <EditorialFields record={editorialRecords[p]}/>
        <aside aria-label={`${v.name} page actions`}>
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
      <CollectionSourceNote provided/>
      <div className="p1-grid">{mahavidyas.map(m => (
        <Link key={m.slug} href={`/dash-mahavidya/${m.slug}`} aria-label={`Explore ${m.name}`} className="card" data-testid={`card-mahavidya-${m.slug}`}>
          <div className="card-body"><span className="eyebrow">Mahavidya · User-supplied description</span><h2>{m.name}</h2><p>{m.name} — {m.description}</p><span className="btn-quiet">Open <ArrowRight size={14} aria-hidden="true" /></span></div>
        </Link>))}</div>
      <ShareAndDevotion title="Dash Mahavidya" />
    </Sec>
  </>;
}

export default MahavidyaPage;
