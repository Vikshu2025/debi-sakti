import { useEffect } from 'react';
import { Link } from 'wouter';
import { ArrowRight } from 'lucide-react';
import { ShareAndDevotion } from './ShareAndDevotion';
import { EditorialFields } from './EditorialFields';
import { editorialRecords } from './editorial';
import { dashMahavidyaIntroduction, kaliKnowYourDeityPath, mahavidyas, mahavidyaMeta, taraKnowYourDeityPath } from './mahavidya-content';
import { TaraContent } from './TaraContent';
import { MaaTaraServicePage } from '../components/MaaTaraServicePage';
import { KaliContent, KaliServicePage } from './KaliPages';
import './phase-one.css';

const Hero = ({ title, intro, lang }: { title: string; intro: string; lang?: string }) => (
  <div className="page-hero"><div className="wrap"><div className="eyebrow">DEBI SAKTI · Dash Mahavidya</div><h1>{title}</h1><p lang={lang}>{intro}</p><span className="data-note">Owner-approved introductory devotional summaries — not exhaustive doctrinal definitions or guarantees. Selected sourced notes are labelled by author and scope; temple associations, unsupported history and image rights remain pending.</span></div></div>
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

  const v = mahavidyas.find(x =>
    p === `/dash-mahavidya/${x.slug}` ||
    (x.slug === 'tara' && p === taraKnowYourDeityPath) ||
    (x.slug === 'kali' && p === kaliKnowYourDeityPath),
  );
  if (v?.slug === 'tara') {
    return p === taraKnowYourDeityPath ? <TaraContent /> : <MaaTaraServicePage />;
  }
  if (v?.slug === 'kali') {
    return p === kaliKnowYourDeityPath ? <KaliContent /> : <KaliServicePage />;
  }
  if (v) return <>
    <Hero title={v.name} intro={v.description} />
    <Sec>
      <nav aria-label="Breadcrumb" className="data-note" style={{ marginBottom: 18 }} data-testid="nav-breadcrumb-mahavidya">
        <Link href="/devis" data-testid="link-breadcrumb-devis">Devis</Link> / <Link href="/dash-mahavidya" data-testid="link-breadcrumb-landing">Dash Mahavidya</Link> / <span aria-current="page">{v.name}</span>
      </nav>
      <div className="p1-two">
        <EditorialFields record={editorialRecords[p]}/>
        <aside aria-label={`${v.name} page actions`}>
          <ShareAndDevotion title={`${v.name} · Dash Mahavidya`} attribution="Owner-approved introductory devotional summary, not an exhaustive doctrinal definition. Selected source-attributed notes have separate scope and limitations; temple associations and other gaps remain pending." />
          <Link className="btn-quiet" href="/dash-mahavidya" data-testid="link-back-mahavidya">All Dash Mahavidya <ArrowRight size={14} /></Link>
        </aside>
      </div>
    </Sec>
  </>;

  return <>
    <Hero title="Dash Mahavidya" intro={dashMahavidyaIntroduction} lang="bn" />
    <Sec>
      <nav aria-label="Breadcrumb" className="data-note" style={{ marginBottom: 18 }}><Link href="/devis" data-testid="link-breadcrumb-devis">Devis</Link> / Dash Mahavidya</nav>
      <div className="p1-grid">{mahavidyas.map(m => (
        <Link key={m.slug} href={`/dash-mahavidya/${m.slug}`} aria-label={`Explore ${m.slug === 'tara' ? 'Maa Tara' : m.name}`} className="card" data-testid={`card-mahavidya-${m.slug}`}>
          <div className="card-body"><span className="eyebrow">Mahavidya · Owner-provided devotional introduction</span><h2>{m.slug === 'tara' ? 'Maa Tara' : m.name}</h2><p>{m.name} — {m.description}</p><span className="btn-quiet">Open <ArrowRight size={14} aria-hidden="true" /></span></div>
        </Link>))}</div>
      <ShareAndDevotion title="Dash Mahavidya" />
    </Sec>
  </>;
}

export default MahavidyaPage;
