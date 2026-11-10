import { Link } from 'wouter';
import { EditorialFields } from './EditorialFields';
import { editorialRecords } from './editorial';
import { SavedPlace } from './SavedPlace';
import { ShareAndDevotion } from './ShareAndDevotion';
import { assetManifest } from '../asset-provenance';
import { bhavatariniKnowYourDeityPath, bhavatariniServicePath } from './bhavatarini-paths';
import { adyaMaaInformationPath, adyaMaaServicePath } from '../launch-menu';
import { BhavatariniContent, BhavatariniServicePage } from './BhavatariniPages';

const adyaProfileImagePath = '/visuals/maa-adya-profile-user.jpg';
const adyaProfileImage = assetManifest.find(asset => asset.filename === adyaProfileImagePath)!;
if (!adyaProfileImage) throw new Error('Maa Adya profile image provenance is missing.');

export function DeviInformationPage({ path }: { path: string }) {
  if (path === bhavatariniServicePath) return <BhavatariniServicePage />;
  if (path === bhavatariniKnowYourDeityPath) return <BhavatariniContent />;
  const record = editorialRecords[path];
  const sacredSite = path.startsWith('/sacred-sites/');
  const parentHref = sacredSite ? '/sacred-sites' : '/devis';
  const parentLabel = sacredSite ? 'Sacred sites' : 'Devis';
  if (!record) return <section className="section"><div className="wrap"><h1>Devi entry not available</h1><p>Content/source verification pending.</p><Link href="/devis">Browse Devi traditions</Link></div></section>;
  return <>
    <div className="page-hero"><div className="wrap">
      {path === adyaMaaInformationPath && (
        <figure className="tara-service-hero__image tara-profile-image">
          <img
            src={adyaProfileImagePath}
            alt={adyaProfileImage.alt}
            width={adyaProfileImage.pixels.width}
            height={adyaProfileImage.pixels.height}
            decoding="async"
          />
          <figcaption>Maa Adya</figcaption>
        </figure>
      )}
      <div className="eyebrow">DEBI SAKTI · {sacredSite ? 'Sacred sites' : 'Devi traditions'}</div><h1>{record.title}</h1><p>Explore this named tradition with field-specific source status. No universal interpretation or temple association is assumed.</p>
    </div></div>
    <section className="section"><div className="wrap">
      <nav aria-label="Breadcrumb"><Link href={parentHref}>{parentLabel}</Link> / <span aria-current="page">{record.title}</span></nav>
      <div className="p1-two" style={{marginTop:24}}><EditorialFields record={record}/>
         <aside aria-label={`${record.title} page actions`}>
            {path === adyaMaaInformationPath && <Link className="btn btn-outline" href={adyaMaaServicePath}>Book Your Service</Link>}
           <SavedPlace name={record.title} href={path} kind={sacredSite?'Sacred Site':'Devi'}/>
           <ShareAndDevotion title={record.title} attribution="Provided descriptions are labelled per field; independent editorial/source verification is pending."/>
         </aside>
      </div>
    </div></section>
  </>;
}
