import { Link } from 'wouter';
import { EditorialFields } from './EditorialFields';
import { editorialRecords } from './editorial';
import { SavedPlace } from './SavedPlace';
import { ShareAndDevotion } from './ShareAndDevotion';
import { bhavatariniKnowYourDeityPath, bhavatariniServicePath } from './bhavatarini-paths';
import { adyaMaaServicePath } from '../launch-menu';
import { BhavatariniContent, BhavatariniServicePage } from './BhavatariniPages';

export function DeviInformationPage({ path }: { path: string }) {
  if (path === bhavatariniServicePath) return <BhavatariniServicePage />;
  if (path === bhavatariniKnowYourDeityPath) return <BhavatariniContent />;
  const record = editorialRecords[path];
  const sacredSite = path.startsWith('/sacred-sites/');
  const parentHref = sacredSite ? '/sacred-sites' : '/devis';
  const parentLabel = sacredSite ? 'Sacred sites' : 'Devis';
  if (!record) return <section className="section"><div className="wrap"><h1>Devi entry not available</h1><p>Content/source verification pending.</p><Link href="/devis">Browse Devi traditions</Link></div></section>;
  return <>
    <div className="page-hero"><div className="wrap"><div className="eyebrow">DEBI SAKTI · {sacredSite ? 'Sacred sites' : 'Devi traditions'}</div><h1>{record.title}</h1><p>Explore this named tradition with field-specific source status. No universal interpretation or temple association is assumed.</p></div></div>
    <section className="section"><div className="wrap">
      <nav aria-label="Breadcrumb"><Link href={parentHref}>{parentLabel}</Link> / <span aria-current="page">{record.title}</span></nav>
      <div className="p1-two" style={{marginTop:24}}><EditorialFields record={record}/>
         <aside aria-label={`${record.title} page actions`}>
           {path === '/devis/adya-maa' && <Link className="btn btn-outline" href={adyaMaaServicePath}>Book Your Service</Link>}
           <SavedPlace name={record.title} href={path} kind={sacredSite?'Sacred Site':'Devi'}/>
           <ShareAndDevotion title={record.title} attribution="Provided descriptions are labelled per field; independent editorial/source verification is pending."/>
         </aside>
      </div>
    </div></section>
  </>;
}
