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

const adyaProfileIntroduction = [
  'মা আদ্যাশক্তি মহাকালী, সৃষ্টির আদি শক্তি, জগতের চিরন্তন মহামায়া। সনাতন হিন্দুধর্মে মা আদ্যাশক্তি মহাকালী হলেন সৃষ্টির আদি শক্তি, অনন্ত শক্তি ও পরম চৈতন্যের স্বরূপ। \'আদ্যা\' শব্দের অর্থ আদি বা প্রথম। তিনি সেই পরম শক্তি, যাঁর থেকে সমগ্র বিশ্বব্রহ্মাণ্ডের সৃষ্টি, যাঁর শক্তিতে তার স্থিতি এবং যাঁর মধ্যেই শেষ পর্যন্ত সমস্ত সৃষ্টির বিলয় ঘটে। তিনি কেবল দেবী নন, তিনি স্বয়ং শক্তির আদি উৎস।',
  'মা আদ্যাশক্তি একদিকে যেমন অশুভ বিনাশিনী, অন্যদিকে তেমনই তিনি অসীম স্নেহময়ী বিশ্বজননী। ভক্তের কাছে তিনি আশ্রয়, সাহস, শক্তি ও পরম ভরসার প্রতীক। তাঁর কৃপায় মানুষের অহংকার, অজ্ঞানতা, ভয় ও নেতিবাচকতা দূর হয় বলে ভক্তদের বিশ্বাস।',
  'তিনি ভক্তকে শুধু জাগতিক বিপদ থেকে রক্ষা করেন না, বরং আত্মোপলব্ধি ও আধ্যাত্মিক মুক্তির পথেও পরিচালিত করেন।',
];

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
        <>
          <h1 className="adya-profile-title-sr-only">{record.title}</h1>
          <figure className="tara-service-hero__image tara-profile-image adya-profile-image">
            <img
              src={adyaProfileImagePath}
              alt={adyaProfileImage.alt}
              width={adyaProfileImage.pixels.width}
              height={adyaProfileImage.pixels.height}
              decoding="async"
            />
            <figcaption>Maa Adya</figcaption>
          </figure>
          <div className="adya-profile-introduction" lang="bn">
            {adyaProfileIntroduction.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
          </div>
        </>
      )}
      {path !== adyaMaaInformationPath && (
        <>
          <div className="eyebrow">DEBI SAKTI · {sacredSite ? 'Sacred sites' : 'Devi traditions'}</div>
          <h1>{record.title}</h1>
          <p>Explore this named tradition with field-specific source status. No universal interpretation or temple association is assumed.</p>
        </>
      )}
    </div></div>
    <section className="section"><div className="wrap">
      <nav aria-label="Breadcrumb"><Link href={parentHref}>{parentLabel}</Link> / <span aria-current="page">{record.title}</span></nav>
      <div className="p1-two" style={{marginTop:24}}><EditorialFields
        record={record}
        hiddenFields={path === adyaMaaInformationPath ? { association: true } : undefined}
      />
         <aside aria-label={`${record.title} page actions`}>
            {path === adyaMaaInformationPath && <Link className="btn btn-outline" href={adyaMaaServicePath}>Book Your Service</Link>}
           <SavedPlace name={record.title} href={path} kind={sacredSite?'Sacred Site':'Devi'}/>
           <ShareAndDevotion title={record.title} attribution="Provided descriptions are labelled per field; independent editorial/source verification is pending."/>
         </aside>
      </div>
    </div></section>
  </>;
}
