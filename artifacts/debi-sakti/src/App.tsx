import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ClerkProvider, SignIn, SignUp, useAuth, useClerk } from '@clerk/react';
import { publishableKeyFromHost } from '@clerk/react/internal';
import { shadcn } from '@clerk/themes';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Link, Redirect, Route, Switch, Router as WouterRouter, useLocation } from 'wouter';
import { ArrowRight, Menu, Search, MapPin, CalendarDays, Play, Heart, ShieldCheck, X, Check, Globe2 } from 'lucide-react';
import { approvedAcharyaRecords, categories, directory, deviTiles, entities, galleryItems, launchDiscoverDirectory, navItems, searchIndex } from './data';
import { FestivalCalendar } from './components/FestivalCalendar';
import { kaliPujaEvent } from './event-calendar';
import { PhaseOnePage, phaseOnePaths } from './phase-one/PhaseOnePage';
import { ShareAndDevotion } from './phase-one/ShareAndDevotion';
import { PageMetadata } from './components/PageMetadata';
import { ServicePreview } from './components/ServicePreview';
import {
  AboutPage,
  businessInformationPaths,
  ContactPage,
  LegalApprovalChecklistPage,
  PolicyPage,
  ServicesInformationPage,
} from './components/BusinessInformationPages';
import { WebsitePublicationApprovalPack } from './components/WebsitePublicationApprovalPack';
import { MaaTaraServicePage, maaTaraServicePath } from './components/MaaTaraServicePage';
import { PromotionDetailsPage, SecondPromotionDetailsPage, kaliPujaPromotionPath, secondPromotionPath } from './components/PromotionDetailsPage';
import { LivePreview } from './components/LivePreview';
import { MahavidyaPage } from './phase-one/MahavidyaPage';
import { mahavidyaPaths } from './phase-one/mahavidya-content';
import { EventRegistration } from './components/EventRegistration';
import { DeviInformationPage } from './phase-one/DeviInformationPage';
import { bhavatariniKnowYourDeityPath } from './phase-one/bhavatarini-paths';
import { CollectionSourceNote } from './phase-one/EditorialFields';
import { resolveInformationalRoute } from './phase-one/informational-routes';
import { imagePresentation } from './asset-provenance';
import BottomNavigation from './components/BottomNavigation';
import AiSevakPage from './components/AiSevakPage';
import DevotionalHome from './components/DevotionalHome';
import PrefaceIntroPage from './components/PrefaceIntroPage';
import InformationPage, { informationPagePaths, ProfileControl } from './components/InformationPage';
import {
  adyaMaaInformationPath,
  adyaMaaServicePath,
  launchMenuItems,
  launchSelectionRoutes,
  legacyAdyaMaaInformationPath,
  legacyAdyaMaaServicePath,
} from './launch-menu';
import { officialSocialAccountsPath } from './official-social-accounts';
import { DeitySelectionPage, MoreDeitiesPage } from './components/LaunchSelections';
import { AdyaMaaServicePage } from './phase-one/AdyaMaaServicePage';
import { RemedyPage } from './components/RemedyPage';
import { SevaDanPage } from './components/SevaDanPage';
import ConnectWithDebiSaktiPage from './components/ConnectWithDebiSaktiPage';
import { PujaArpanBanner } from './components/PujaArpanBanner';
import type { PujaOffering } from './components/PujaArpanBanner';
import { PujaPromotionTiles } from './components/PujaPromotionTiles';
import { ArpanPromotionTiles } from './components/ArpanPromotionTiles';
import { DasMahavidyaPujaDetailsPage, dasMahavidyaPujaPath } from './components/DasMahavidyaPujaDetailsPage';
import { DasMahavidyaBookingPage, dasMahavidyaBookingPath } from './components/DasMahavidyaBookingPage';
import { ScheduledPujaBookingPage, scheduledPujaBookingPaths } from './components/ScheduledPujaBookingPages';
import { ScheduledPujaDetailsPage } from './components/ScheduledPujaDetailsPage';
import { scheduledPujaDetailsPaths } from './components/scheduled-puja-details';
import PanchangPage from './components/PanchangPage';
import SavedPujaDraftsPage from './components/SavedPujaDraftsPage';
import { PujaDeliveryAddressPreviewPage } from './components/PujaCheckoutDeliveryAddressForm';
import { PujaAddressPrivacyNoticePreviewPage } from './components/PujaAddressPrivacyNoticePreview';
import PujaAdminOperationsSandbox from './components/PujaAdminOperationsSandbox';
import PujaCheckoutPage from './components/PujaCheckoutPage';
import GlobalFooter from './components/GlobalFooter';
import CommunityTopNavigation from './components/community-hub/CommunityTopNavigation';
import SatsangSocialStrip from './components/community-hub/SatsangSocialStrip';
import './components/puja-address-privacy-preview.css';
import './components/puja-admin-operations-sandbox.css';
import './components/global-footer.css';
import './components/business-information-pages.css';
import {
  ClerkSignedInContext,
  ClerkUiReadyContext,
  PlatformIdentityContext,
  PlatformUserIdContext,
  type PlatformIdentityContextValue,
  type PublicPlatformIdentity,
} from './components/clerk-ui-context';

const queryClient = new QueryClient();
const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');
const logo = '/brand/debi-sakti-approved-master.jpg';
const eventPath = '/events/debi-sakti-kali-puja-2026';
const LanguageContext = createContext('English');
const useLanguage = () => useContext(LanguageContext);
type SavedRecord = { href: string; name: string; kind: string };
type DemoCartItem = { href:string; name:string; price:number; quantity:number };
type DemoOrder = { reference:string; items:DemoCartItem[]; total:number; status:string; placedAt:string };
type DemoBooking = { reference: string; service: string; temple: string; practitioner: string; date: string; time: string; participant: string; status: string };
type ModerationEntry = { id:string; kind:string; name:string; country:string; city?:string; message:string; status:string };
function readSavedRecords(): SavedRecord[] {
  try {
    return JSON.parse(localStorage.getItem('debi-saved-items') || '[]') as SavedRecord[];
  } catch {
    return [];
  }
}
function readDemoBookings(): DemoBooking[] {
  try {
    return JSON.parse(localStorage.getItem('debi-demo-bookings') || '[]') as DemoBooking[];
  } catch {
    return [];
  }
}
function readDemoCart(): DemoCartItem[] {
  const raw=localStorage.getItem('debi-cart');
  if(!raw)return [];
  try {
    const parsed=JSON.parse(raw);
    if(Array.isArray(parsed))return parsed as DemoCartItem[];
    if(typeof parsed==='number'&&parsed>0)return [{href:'/shop/puja-essentials',name:'Puja Essentials',price:451,quantity:parsed}];
    return [];
  } catch {
    const legacyQuantity=Number(raw);
    return legacyQuantity>0?[{href:'/shop/puja-essentials',name:'Puja Essentials',price:451,quantity:legacyQuantity}]:[];
  }
}
function readDemoOrders(): DemoOrder[] {
  try {
    return JSON.parse(localStorage.getItem('debi-demo-orders')||'[]') as DemoOrder[];
  } catch {
    return [];
  }
}
function queueModerationEntry(entry:Omit<ModerationEntry,'id'|'status'>) {
  const current=JSON.parse(localStorage.getItem('debi-moderation-queue')||'[]') as ModerationEntry[];
  const next=[...current,{...entry,id:`${Date.now()}`,status:'Pending Moderation'}];
  localStorage.setItem('debi-moderation-queue',JSON.stringify(next));
}
function readModerationQueue(): ModerationEntry[] {
  try {
    const entries=JSON.parse(localStorage.getItem('debi-moderation-queue')||'[]');
    return Array.isArray(entries)?entries as ModerationEntry[]:[];
  } catch {
    return [];
  }
}
const navTranslations: Record<string, Record<string, string>> = {
  বাংলা: { '/discover':'আবিষ্কার', '/events':'উৎসব ও অনুষ্ঠান', '/gallery':'গ্যালারি', '/search':'অনুসন্ধান' },
  हिन्दी: { '/discover':'खोजें', '/events':'उत्सव एवं आयोजन', '/gallery':'गैलरी', '/search':'खोज' },
};
function Shell({ children }: { children: React.ReactNode }) {
  const [currentPath] = useLocation();
  const isLandingPage = currentPath === '/' || currentPath === '/home';
  const isCommunityPage = currentPath.startsWith('/community');
  const isDashboardPage = currentPath === '/dashboard';
  const isDasMahavidyaPage = currentPath === dasMahavidyaPujaPath
    || Object.values(scheduledPujaDetailsPaths).includes(currentPath as typeof scheduledPujaDetailsPaths[keyof typeof scheduledPujaDetailsPaths]);
  const hasSatsangHeader = isCommunityPage || isDashboardPage;
  const menuButton = useRef<HTMLButtonElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [language, setLanguage] = useState(localStorage.getItem('debi-language') || 'English');
  const disabledMore = launchMenuItems.find(item => item.key === 'more' && item.disabled);
  const selectLanguage = (value: string) => { setLanguage(value); localStorage.setItem('debi-language', value); };
  return <LanguageContext.Provider value={language}><div className={`app-shell${isLandingPage ? '' : ' app-shell--compact'}${isCommunityPage ? ' app-shell--community' : ''}${isDashboardPage ? ' app-shell--dashboard' : ''}${isDasMahavidyaPage ? ' app-shell--das-mahavidya' : ''}${hasSatsangHeader ? ' app-shell--satsang-header' : ''}`}>
    <a className="skip-link" href="#main-content">Skip to main content</a>
    <header className="header" onKeyDown={e=>{if(menuOpen&&e.key==='Escape'){e.preventDefault();setMenuOpen(false);menuButton.current?.focus();}}}>
      <div className="wrap navrow">
        <Link
          href="/"
          aria-label={hasSatsangHeader ? "DEBI SAKTI home — Satsang" : "DEBI SAKTI home"}
          className={hasSatsangHeader ? "community-app-brand" : undefined}
          data-testid="link-home-logo"
        >
          <img className="brand-img" src={isLandingPage ? '/brand/debi-sakti-landing-transparent.png' : logo} alt={isLandingPage ? 'DEBI SAKTI — The Divine Within' : 'DEBI SAKTI monogram'} />
          {hasSatsangHeader && <span className="community-app-brand__label">Satsang</span>}
        </Link>
        {hasSatsangHeader && <CommunityTopNavigation />}
        <div className="nav-rail">
          <nav className="navlinks" aria-label="Main navigation">
            {navItems.map(([name, href]) => <Link key={href} href={href} aria-current={currentPath===href?'page':undefined} data-testid={`link-nav-${name.toLowerCase().replaceAll(' ','-')}`}>{navTranslations[language]?.[href]||name}</Link>)}
            {disabledMore && <button className="navlinks__disabled" type="button" disabled aria-disabled="true" aria-label="More, available after launch" data-testid="link-nav-more">{disabledMore.label}</button>}
          </nav>
          <div className="nav-actions">
            <select className="lang-select" aria-label="Choose language" data-testid="select-language" value={language} onChange={e => selectLanguage(e.target.value)}><option>English</option><option>বাংলা</option><option>हिन्दी</option></select>
          </div>
          <nav className="identity-controls" aria-label={isLandingPage || isCommunityPage || isDashboardPage ? 'Profile and account navigation' : 'AI Sevak, Profile and account navigation'}>
            {!isLandingPage && !isCommunityPage && !isDashboardPage && <Link className="nav-ai-sevak" href="/ai-sevak" aria-current={currentPath==='/ai-sevak'?'page':undefined} data-testid="link-ai-sevak"><span aria-hidden="true">✦</span> AI Sevak</Link>}
            <ProfileControl active={currentPath==='/profile'||currentPath==='/community/profile'||currentPath==='/account'} onNavigate={()=>setMenuOpen(false)}/>
          </nav>
        </div>
        <div className="nav-utility">
          {isLandingPage && <Link className="nav-ai-sevak" href="/ai-sevak" data-testid="link-ai-sevak"><span aria-hidden="true">✦</span> AI Sevak</Link>}
          <button ref={menuButton} className="mobile-toggle" data-testid="button-mobile-menu" aria-controls="mobile-navigation" aria-expanded={menuOpen} aria-label={menuOpen ? 'Close menu' : 'Open menu'} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={19} aria-hidden="true"/> : <Menu size={19} aria-hidden="true"/>}</button>
        </div>
      </div>
      {hasSatsangHeader && <SatsangSocialStrip />}
      {menuOpen && <nav id="mobile-navigation" className="mobile-nav" aria-label="Mobile navigation">
        {launchMenuItems.map(({ label, href, key, disabled }) => disabled
          ? <button key={key} type="button" disabled aria-disabled="true" data-testid={`mobile-link-${key}`}>{label}</button>
          : <Link key={key} aria-current={currentPath===href?'page':undefined} onClick={() => setMenuOpen(false)} href={href!} data-testid={`mobile-link-${key}`}>{label}</Link>)}
        {!isLandingPage && !isCommunityPage && (
          <Link
            href="/ai-sevak"
            aria-current={currentPath==='/ai-sevak'?'page':undefined}
            onClick={() => setMenuOpen(false)}
            data-testid="supplemental-link-ai-sevak"
          >
            AI Sevak
          </Link>
        )}
        <label className="data-note">Language
          <select className="select-field" value={language} onChange={e => selectLanguage(e.target.value)}><option>English</option><option>বাংলা</option><option>हिन्दी</option></select>
        </label>
      </nav>}
    </header>
    <main id="main-content" tabIndex={-1}>{children}</main>
    <BottomNavigation onNavigate={()=>setMenuOpen(false)}/>
    <GlobalFooter/>
  </div></LanguageContext.Provider>;
}

function Home() {
  return <DevotionalHome language={useLanguage()}/>;
}

function Listing({ items, compact=false }: {items: typeof directory; compact?:boolean}) {
  return <div className={`grid ${compact?'grid-2':'grid-3'}`}>{items.map((item,i)=><Link className="card" href={item.href} key={`${item.name}-${i}`} data-testid={`card-listing-${item.name.toLowerCase().replaceAll(' ','-')}`}>
    {item.image && <figure className="listing-image"><img className="card-media" src={item.image} loading="lazy" decoding="async" alt={imagePresentation(item.image,item.name).alt}/><figcaption className="illustrative-caption">{imagePresentation(item.image,item.name).caption}</figcaption></figure>}
    <div className="card-body"><span className="eyebrow">{item.type}</span><h3>{item.name}</h3><p>{item.subtitle}</p><div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>{item.tag&&<span className="tag">{item.tag}</span>}<span className="btn-quiet">Explore <ArrowRight size={14}/></span></div></div>
  </Link>)}</div>;
}

const descriptors: Record<string,{title:string;intro:string;items?:typeof directory;kind?:string}> = {
  '/discover':{title:'Discover',intro:'Explore launch destinations and related information.',items:launchDiscoverDirectory},
  '/devis':{title:'Devi traditions',intro:'Explore regional traditions and the many names and forms of Devi. Content is sample and source-aware.',items:deviTiles},
  '/sacred-sites':{title:'Sacred sites',intro:'Explore sacred geographies and their living traditions. Site classification and traditional accounts may vary by source.',items:directory.filter(x=>x.type==='Sacred Site')},
  '/temples':{title:'Temple network',intro:'Discover temple listings as distinct entities from sacred sites. Sample profiles are not official institutional listings.',items:entities.temples},
  '/practitioners':{title:'Kriya & Acharya',intro:'Five informational Acharya specialisations. Yogacharya is planned only; no provider services or bookings are active.',items:approvedAcharyaRecords},
  '/puja-seva':{title:'Puja & Kriya',intro:'Explore the existing informational catalogue. Details, availability and all transactional actions require configuration; no service is live.',items:[{name:'Maa Tara · service page',subtitle:'Operational page preview · Maa Tara packages are not configured.',href:maaTaraServicePath,type:'Service page',tag:'Not configured'},...entities.services]},
  '/events':{title:'Festivals & events',intro:'Gatherings, seasonal events and festival traditions from communities near and far.',items:[directory[3],{name:'Durga Puja',subtitle:'Bengal and beyond · Explore regional traditions',href:'/events',type:'Festival'}, {name:'Navaratri',subtitle:'Many regions, many ways of gathering',href:'/events',type:'Festival'}]},
  '/gallery':{title:'Stories & gallery',intro:'An editorial collection of places, practices, festival moments and community memories.',items:[...entities.stories,directory[1],directory[3]]},
  '/shop':{title:'Curated offerings',intro:'A secondary marketplace prototype for devotional, cultural and knowledge-based products.',items:entities.products},
};

function PageIntro({title, intro}:{title:string;intro:string}) {
  return <div className="page-hero"><div className="wrap"><div className="eyebrow">DEBI SAKTI · Explore</div><h1>{title}</h1><p>{intro}</p><span className="data-note">Sample / demo information for product demonstration</span></div></div>;
}

export function DirectoryPage({path}:{path:string}) {
  const content=descriptors[path]||descriptors['/discover'];
  const [search,setSearch]=useState('');
  const [category,setCategory]=useState('All');
  const isPujaKriya=path==='/puja-seva';
  const [activeOffering,setActiveOffering]=useState<PujaOffering>('Puja');
  const items=useMemo(()=>content.items?.filter(item=>
    (item.name+' '+item.subtitle).toLowerCase().includes(search.toLowerCase())
    &&(category==='All'||item.type===category)
  )||[],[content.items,search,category]);
  return <>{isPujaKriya ? <PujaArpanBanner activeOffering={activeOffering} onSelect={setActiveOffering} /> : <PageIntro title={content.title} intro={content.intro} />}{path==='/devis'&&<section className="section" style={{paddingBottom:0}}><div className="wrap"><CollectionSourceNote provided/></div></section>}
  {isPujaKriya&&activeOffering==='Puja'&&<PujaPromotionTiles />}
  {isPujaKriya&&activeOffering==='Arpan'&&<ArpanPromotionTiles />}
  {!isPujaKriya&&<section className="section"><div className="wrap content-layout">
    <aside className="filter-box"><span className="eyebrow">Refine discovery</span><label htmlFor="directory-search">Search</label><input id="directory-search" className="field" placeholder="Name, place, tradition…" value={search} onChange={e=>setSearch(e.target.value)} data-testid="input-directory-search"/><label htmlFor="directory-category">Category</label><select id="directory-category" className="select-field" value={category} onChange={e=>setCategory(e.target.value)} data-testid="select-directory-category"><option>All</option>{[...new Set(content.items?.map(i=>i.type)||[])].map(x=><option key={x}>{x}</option>)}</select><label>Place</label><select className="select-field" data-testid="select-directory-location"><option>All locations</option><option>West Bengal</option><option>Kolkata</option></select><p className="data-note">Filters apply to sample content.</p></aside>
     <div><div className="section-head"><div><span className="eyebrow">{items.length} sample results</span><h2 style={{fontSize:'var(--type-section-heading)',lineHeight:'var(--leading-heading)'}}>Explore at your pace</h2></div><Link className="btn-quiet" href="/search"><Search size={15}/> Global search</Link></div>{items.length?<Listing items={items}/>:<div className="story-card"><h3>No sample listings match</h3><p>Try another search or category.</p><button className="btn-outline btn" onClick={()=>{setSearch('');setCategory('All');}}>CLEAR FILTERS</button></div>}</div>
  </div></section>}
  </>;
}

function DetailPage({path}:{path:string}) {
  const site=path.includes('sacred-sites');
  const temple=path.includes('/temples/');
  const devi=path.includes('/devis/');
  const practitioner=path.includes('/practitioners/');
  const isDurga=path.endsWith('durga');
  const slugTitle=(path.split('/').pop()||'tradition').split('-').map(word=>word.charAt(0).toUpperCase()+word.slice(1)).join(' ');
  const isTarakeswar=path.endsWith('tarakeswar');
  const isKalighatTemple=path.endsWith('kalighat-temple');
  const profile=approvedAcharyaRecords.find(item=>item.href===path);
  const profileUnavailable=practitioner&&!profile;
  const title=site?'Kalighat':temple?(isTarakeswar?'Tarakeswar Temple':'Kalighat Temple'):devi?(isDurga?'Durga':slugTitle):practitioner?(profile?.name||slugTitle):'Tradition detail';
  const savedKind=site?'Sacred Site':temple?'Temple':practitioner?'Practitioner':'Devi';
  const [saved,setSaved]=useState(()=>readSavedRecords().some(item=>item.href===path));
  const toggleSaved=()=>{
    const current=readSavedRecords();
    const next=saved?current.filter(item=>item.href!==path):[...current,{href:path,name:title,kind:savedKind}];
    localStorage.setItem('debi-saved-items',JSON.stringify(next));
    setSaved(!saved);
  };
  if(profileUnavailable) return <><PageIntro title="Profile unavailable" intro="This legacy demo profile is no longer listed. No provider profile or verified service is available here."/><section className="section"><div className="wrap"><Link className="btn btn-outline" href="/practice-practitioner">Explore Kriya & Acharya</Link></div></section></>;
  if(practitioner&&profile) return <><PageIntro title={profile.name} intro={profile.specialisation}/><section className="section"><div className="wrap p1-stack"><span className="tag">Registered · approved</span><p>This listing is shown from a provider record marked registered and approved.</p><Link className="btn btn-outline" href="/practice-practitioner">Back to Kriya & Acharya</Link></div></section></>;
  const intro=site?'A sacred site in Kalighat, Kolkata. Traditional accounts and classifications are presented with context.':isTarakeswar?'A sample parent temple record with a historic Kali Temple within its complex.':isKalighatTemple?'A sample temple record within The Hindu Mission premises, distinct from the Kalighat sacred-site record.':practitioner?'A sample practitioner profile. Demo verification does not imply government certification or institutional endorsement.':temple?'A sample temple profile, presented separately from related sacred-site records.':'Explore this tradition through overview, regional practice and related places.';
  return <><PageIntro title={title} intro={intro}/>
    {path===adyaMaaInformationPath&&<section className="section"><div className="wrap"><h2>Associated temple</h2><p>User-supplied association: Adya Maa — a divine form of Maa Kali. Additional content/source verification pending.</p><Link className="btn btn-outline" href="/temples/adyapeath">Adyapeath · Dakshineswar, Kolkata, West Bengal</Link></div></section>}
    {(site||temple||devi)&&<section className="section"><div className="wrap"><ShareAndDevotion title={title} attribution="Editorial sources and traditional accounts require verification; no universal interpretation is claimed."/></div></section>}
    <section className="section">
      <div className="wrap detail-banner">
        <div>
          <span className="tag">{site?'Sacred site':practitioner?'Practitioner profile':'Sample listing'} · {site?'Traditional account':'Demo information'}</span>
          {practitioner&&<p className="tag"><ShieldCheck size={13}/> UNVERIFIED · SAMPLE PROFILE</p>}
          <h2 className="serif" style={{fontSize:'var(--type-section-heading)',fontWeight:'var(--weight-medium)',lineHeight:'var(--leading-heading)',color:'#421a2e'}}>{site?'A place held in many accounts':temple?'Temple and site, clearly connected':practitioner?'Practice, knowledge and service':'A living tradition, many expressions'}</h2>
          <p style={{fontSize:'var(--type-body)',lineHeight:'var(--leading-body)',color:'#6e6063'}}>This prototype distinguishes platform information, traditional accounts, source-based information, regional belief and community experience. Specific classifications and associations can differ between sources and traditions.</p>
          <div className="notice">{site?'Sacred Site is a separate entity from Temple. This Kalighat page is a sample and does not represent an official institutional listing.':temple?'Temple profile shown as a sample. Affiliation does not imply endorsement.':practitioner?'Sample profile for demonstration. Future platform verification is separate from government, medical, scientific or institutional certification.':'Sample content for product demonstration; not a claim of universal interpretation.'}</div>
          <div className="mini-actions">
            <button className="btn" onClick={toggleSaved} data-testid="button-save-item"><Heart size={15} fill={saved?'currentColor':'none'}/>{saved?'SAVED':'SAVE TO MY DEBI SAKTI'}</button>
            <Link className="btn btn-outline" href={site?'/temples':practitioner?'/puja-seva':'/sacred-sites'}>RELATED {site?'TEMPLES':practitioner?'SERVICES':'SACRED SITES'}</Link>
          </div>
        </div>
        <div className="detail-art" style={{backgroundImage:'linear-gradient(0deg,rgba(58,19,40,.55),rgba(58,19,40,.12)),url(/visuals/temple-corridor.jpg)',backgroundSize:'cover'}}>
          <div><span className="event-label">{practitioner?'Sample profile · West Bengal · India':'West Bengal · Sample'}</span><h2>{title}</h2></div>
        </div>
      </div>
    </section>
    <section className="section soft">
      <div className="wrap grid grid-2">
        <div>
          <span className="eyebrow">{practitioner?'Practitioner profile':'Overview'}</span>
          <h2 className="serif" style={{fontSize:'var(--type-section-heading)',lineHeight:'var(--leading-heading)'}}>{practitioner?'A sample profile, clearly labelled':'Tradition, place and practice'}</h2>
          <p style={{fontSize:'var(--type-body)',lineHeight:'var(--leading-body)',color:'#685a5e'}}>{practitioner?`${title} · ${profile?.type||'Practitioner'} · Bengali, Hindi · Kolkata, West Bengal. Sample expertise: Devi Puja and traditional observances. Availability is illustrative only.`:'Stories around sacred places have been carried through regional practice, texts and community memory. DEBI SAKTI aims to show these alongside their sources and points of difference.'}</p>
          {practitioner&&<><p>Experience: awaiting verification. Location and services above are sample information, not confirmed availability.</p><p className="data-note">Consent, privacy and safeguarding apply to all services. No unsafe, unlawful, coercive or non-consensual practice, including Tantra Kriya, is supported. No ritual or outcome is promised.</p><div className="mini-actions"><Link className="btn" href="/puja-seva">VIEW SERVICE PREVIEW</Link><button className="btn btn-outline" disabled>REQUEST / SCHEDULE · COMING SOON</button></div></>}
        </div>
        <div>
          <span className="eyebrow">Relationships</span><h2 className="serif" style={{fontSize:'var(--type-section-heading)',lineHeight:'var(--leading-heading)'}}>Connected records</h2>
          {isTarakeswar?<div className="story-card"><span className="tag">Parent / Main Temple</span><h3>Tarakeswar Temple</h3><p>The main temple record contains related places within its complex.</p><div style={{borderLeft:'2px solid #b09463',paddingLeft:16,marginTop:18}}><span className="tag">Within Complex</span><h3>Historic Kali Temple</h3><p>A historic Kali Temple within Tarakeswar Temple complex.</p></div></div>
          :isKalighatTemple?<div className="story-card"><span className="tag">Temple record · sample</span><h3>Kalighat Temple</h3><p>The sample temple record is distinct from the Kalighat sacred-site record and reflects the old Kali Temple maintained on The Hindu Mission premises.</p><Link className="btn-quiet" href="/sacred-sites/kalighat">View related sacred site <ArrowRight size={14}/></Link></div>
          :site?<div className="story-card"><span className="tag">Separate entity</span><h3>Kalighat Temple</h3><p>A related temple record is distinct from the sacred site record.</p><Link className="btn-quiet" href="/temples/kalighat-temple">Browse temple record <ArrowRight size={14}/></Link></div>
          :practitioner?<div className="story-card"><span className="tag">Affiliation · sample</span><h3>Temple association</h3><p>Sample association only. Affiliation does not imply institutional endorsement or authorization.</p><Link className="btn-quiet" href="/temples">Explore temple network <ArrowRight size={14}/></Link></div>
          :<div className="story-card"><span className="tag">Related site</span><h3>Kalighat</h3><p>A connected sacred-site record, kept separate from temple profiles.</p><Link className="btn-quiet" href="/sacred-sites/kalighat">View sacred site <ArrowRight size={14}/></Link></div>}
        </div>
      </div>
    </section>
    <section className="section"><div className="wrap grid grid-3"><div className="card"><div className="card-body"><span className="eyebrow">Festivals</span><h3>Seasonal observances</h3><p>Festival details are sample and should be confirmed with relevant institutions.</p><Link className="btn-quiet" href="/events">Explore events <ArrowRight size={14}/></Link></div></div><div className="card"><div className="card-body"><span className="eyebrow">Puja & Kriya</span><h3>Participate with care</h3><p>Explore the informational catalogue; service requests and transactions remain disabled.</p><Link className="btn-quiet" href="/puja-seva">View services <ArrowRight size={14}/></Link></div></div><div className="card"><div className="card-body"><span className="eyebrow">Sources & references</span><h3>Source-aware content</h3><p>Traditional accounts, source-based information and community experiences should remain distinguishable.</p><span className="tag">Under review · Prototype</span></div></div></div></section>
  </>;
}

function BookingPage({slug}:{slug:string}) {
  const [step,setStep]=useState(0);
  const [complete,setComplete]=useState(false);
  const [name,setName]=useState('');
  const [service,setService]=useState(slug.replaceAll('-',' '));
  const [temple,setTemple]=useState('Sample temple listing');
  const [practitioner,setPractitioner]=useState('Assign from sample availability');
  const [bookingDate,setBookingDate]=useState('2026-10-18');
  const [bookingTime,setBookingTime]=useState('Morning · 9:00 AM');
  const [reference,setReference]=useState('');
  const [bookingNotice,setBookingNotice]=useState('');
  const [paymentAcknowledged,setPaymentAcknowledged]=useState(false);
  const steps=['Choose service','Temple / practitioner','Date & time','Devotee details','Sankalp / purpose','Review','Demo payment','Confirmation'];
  const completeBooking=()=>{
    const booking:DemoBooking={reference:`DSK-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`,service,temple,practitioner,date:bookingDate,time:bookingTime,participant:name||'Guest',status:'Demo confirmed'};
    try { localStorage.setItem('debi-demo-bookings',JSON.stringify([...readDemoBookings(),booking]));setReference(booking.reference);setComplete(true); }
    catch { setBookingNotice('Could not save this demo booking in this browser. No booking was submitted.'); }
  };
  const next=()=>{ if(step===6&&!paymentAcknowledged)return; if(step<6)setStep(step+1); else completeBooking(); };
  return <><PageIntro title={complete?'Booking confirmation':'Book a Puja or Seva'} intro="A simulated booking journey using local browser state. No booking settlement or real payment is performed."/><section className="section"><div className="wrap" style={{maxWidth:850}}>
    <div className="notice">DEMO BOOKING · Sample service and details. No real reservation is made.</div>
    <ol className="booking-steps">{steps.slice(0,7).map((label,i)=><li key={label} className={i===step?'active':''}>{i+1}. {label}</li>)}</ol>
    <div className="form-card">{complete?<><span className="tag"><Check size={13}/> DEMO CONFIRMED</span><h2 className="serif">Your sample booking is ready.</h2><p className="data-note">Booking Reference · {reference}</p><p>Service: {service} · Temple: {temple} · Date: {bookingDate} · Time: {bookingTime} · Participant: {name||'Guest'} · Amount: ₹1,501 · Status: Demo confirmed</p><Link className="btn" href="/account">VIEW IN MY DEBI SAKTI</Link></>:<><div className="eyebrow">Step {step+1} of 7</div><h2 className="serif" style={{fontWeight:'var(--weight-medium)',fontSize:'var(--type-section-heading)',lineHeight:'var(--leading-heading)'}}>{steps[step]}</h2>
      {step===0&&<><label>Service<select className="select-field" value={service} onChange={e=>setService(e.target.value)} data-testid="select-booking-service"><option>{slug.replaceAll('-',' ')}</option><option>Sankalp & Archana</option><option>Havan / Yagya</option></select></label><p className="data-note">Demo price: ₹1,501 · At temple · approx. 45 minutes</p></>}
      {step===1&&<><label>Temple<select className="select-field" value={temple} onChange={e=>setTemple(e.target.value)} data-testid="select-booking-temple"><option>Sample temple listing</option><option>The Hindu Mission, Kalighat (event venue)</option></select></label><label>Practitioner<select className="select-field" value={practitioner} onChange={e=>setPractitioner(e.target.value)}><option>Assign from sample availability</option><option>Sample Pujari profile</option></select></label></>}
      {step===2&&<div className="field-row"><label>Date<input className="field" type="date" value={bookingDate} onChange={e=>setBookingDate(e.target.value)} data-testid="input-booking-date"/></label><label>Time<select className="select-field" value={bookingTime} onChange={e=>setBookingTime(e.target.value)}><option>Morning · 9:00 AM</option><option>Afternoon · 2:00 PM</option></select></label></div>}
      {step===3&&<><label>Devotee name<input className="field" value={name} onChange={e=>setName(e.target.value)} placeholder="Your name" data-testid="input-devotee-name"/></label><p className="data-note">Only the demo name is stored locally for this booking. No email or contact details are collected.</p></>}
      {step===4&&<><label>Sankalp / purpose <span className="data-note">(optional)</span><textarea className="textarea" placeholder="Share a short purpose or prayer intention"/></label><p className="data-note">Please do not include sensitive personal information.</p></>}
      {step===5&&<div className="story-card"><h3>Review your sample booking</h3><p>{service} · {temple} · {bookingDate} · {bookingTime} · {name||'Guest'} · Demo amount ₹1,501</p></div>}
       {step===6&&<div className="notice"><strong>DEMO / PROTOTYPE PAYMENT</strong><p>This is a local UI demonstration only. No real payment will be processed and no money is collected.</p><label><input type="checkbox" checked={paymentAcknowledged} onChange={e=>setPaymentAcknowledged(e.target.checked)} data-testid="checkbox-demo-payment"/> I understand this is a prototype payment step.</label></div>}
        {bookingNotice&&<p className="toast-note" role="alert">{bookingNotice}</p>}
       <div className="mini-actions"><button className="btn btn-outline" disabled={step===0} onClick={()=>setStep(step-1)} data-testid="button-booking-back">BACK</button><button className="btn" disabled={step===6&&!paymentAcknowledged} onClick={next} data-testid="button-booking-next">{step===6?'CONFIRM DEMO BOOKING':'CONTINUE'} <ArrowRight size={15}/></button></div>
    </>}</div>
  </div></section></>;
}

function EventPage() {
  const [amount,setAmount]=useState('1001');
  const [path,setPath]=useState('');
  const [interest,setInterest]=useState('');
  const [submitted,setSubmitted]=useState(false);
  const ids=['about','venue','schedule','participate','viksha','sponsorship','advertising','corpus','live','prayer','announcements','faq'];
  const titleMap=['About','Venue','Schedule','Participate','Puja Viksha','Sponsorship','Advertisement','Corpus information','Live','Prayer / Message','Announcements','FAQs'];
  const tribute=['501','1001','2501','5001','10001'];
  return <>
     <section className="page-hero" style={{background:'#4a1730',color:'#fff4e9'}}><div className="wrap"><span className="event-label">Event archive · date passed · <time dateTime={kaliPujaEvent.date}>{kaliPujaEvent.dateLabel}</time></span><h1 style={{color:'#fff4e9',fontSize:'var(--type-page-title)',fontWeight:'var(--weight-medium)',lineHeight:'var(--leading-tight)'}}>DEBI SAKTI<br/>KALI PUJA 2026</h1><p style={{color:'#e7d5d5',fontSize:'var(--type-body)',lineHeight:'var(--leading-body)'}}>{kaliPujaEvent.subtitle}<br/><strong>{kaliPujaEvent.supportLine}</strong></p><div className="mini-actions"><a className="btn" href="#participate">ARCHIVED PARTICIPATION INFORMATION</a><Link className="btn btn-outline" style={{color:'#fff',borderColor:'#cfb2bb'}} href="/dash-mahavidya/kali">REGULAR MAA KALI PUJA SERVICES</Link><Link className="btn btn-outline" style={{color:'#fff',borderColor:'#cfb2bb'}} href={`${eventPath}/live`}><Play size={14}/> LIVE PREVIEW</Link></div></div></section>
    <nav className="event-nav"><div className="wrap">{ids.map((id,i)=><a href={`#${id}`} key={id}>{titleMap[i]}</a>)}</div></nav>
    <div className="wrap" style={{paddingTop:34}}><div className="notice">Archived event information only; the 8 November 2026 date has passed. Title, date and venue are from the approved DEBI SAKTI event brief. The sample programme, contribution examples and availability details are historical/informational only, not current operational commitments. No institutional endorsement is implied. Private registration is available for synthetic development testing only; public registration and payments are not enabled.</div></div>
    <FestivalCalendar/>
     <section id="about" className="section"><div className="wrap split"><div><span className="eyebrow">A gathering across distance</span><h2 className="serif" style={{fontSize:'var(--type-section-heading)',fontWeight:'var(--weight-medium)',lineHeight:'var(--leading-heading)',color:'#421a2e'}}>A living Kali Puja experience.</h2><p style={{fontSize:'var(--type-body)',lineHeight:'var(--leading-body)',color:'#685b5e'}}>An event prototype to show how devotees can discover the programme, take part remotely, follow announcements and share a prayer for moderation.</p></div><div className="editorial-photo" style={{backgroundImage:'url(/visuals/event-lights.jpg)'}}/></div></section>
    <section id="venue" className="section soft"><div className="wrap grid grid-2"><div><span className="eyebrow">Venue · approved event brief</span><h2 className="serif">The Hindu Mission, Kalighat</h2><p>{kaliPujaEvent.venue}</p><a className="btn btn-outline" href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent('The Hindu Mission, 32B Harish Chatterjee Street, Kalighat, Kolkata 700026')}`} target="_blank" rel="noopener noreferrer">MAP / DIRECTIONS</a><p className="data-note">External named-place search. Verify the destination before travelling.</p></div><div className="story-card"><MapPin/><h3>Venue and nearby site are distinct</h3><p>The event venue is The Hindu Mission, adjacent to Kalighat Temple. They are not the same institution, and no endorsement by Kalighat Temple is implied.</p></div></div></section>
    <section id="schedule" className="section"><div className="wrap"><div className="section-head"><div><span className="eyebrow">Archived programme information</span><h2>Gathering, in its own time.</h2></div><span className="tag">Historical sample schedule · not current</span></div><div className="grid grid-3">{[['09:00','Temple doors & welcome'],['11:30','Puja and community prayers'],['18:30','Evening observance']].map(([time,txt])=><div className="card" key={time}><div className="card-body"><CalendarDays color="#8d174c"/><h3>{time}</h3><p>{txt}</p></div></div>)}</div></div></section>
    <section id="participate" className="section soft"><div className="wrap"><div className="section-head"><div><span className="eyebrow">Private event registration · development testing</span><h2>Connecting Devotees Across the World</h2><p>8 November 2026 · {kaliPujaEvent.subtitle}</p></div></div><div className="grid grid-2"><div><h3>{kaliPujaEvent.title}</h3><p>{kaliPujaEvent.venue}</p><div className="notice">The Hindu Mission and Kalighat Temple are distinct institutions. No endorsement by either institution is implied.</div><p>Registration does not book a Puja, guarantee attendance, or activate a public message or live feed. Public participation arrangements remain unconfirmed.</p><Link className="btn btn-outline" href={`${eventPath}/live`}>OPEN LIVE PREVIEW <ArrowRight size={15}/></Link></div><EventRegistration/></div></div></section>
    <section id="viksha" className="section"><div className="wrap grid grid-2"><div><span className="eyebrow">Archived contribution information</span><h2 className="serif" style={{fontSize:'var(--type-section-heading)',lineHeight:'var(--leading-heading)'}}>Puja Viksha</h2><p>Historical contribution examples for the DEBI SAKTI Kali Puja 2026. They are informational only, not a current request, offer or commitment.</p><div className="notice">Archived prototype UI only. No real funds were collected; these example amounts are not current contribution options.</div></div><div className="form-card"><h3>ARCHIVED PUJA VIKSHA EXAMPLES</h3><div className="grid grid-3">{tribute.map(x=><button key={x} className={`btn ${amount===x?'':'btn-outline'}`} onClick={()=>setAmount(x)} data-testid={`button-viksha-${x}`}>₹{Number(x).toLocaleString('en-IN')}</button>)}</div><label style={{display:'block',marginTop:15}}>Historical demo amount<input className="field" type="number" min="1" placeholder="Enter amount (demo)" onChange={e=>setAmount(e.target.value)} data-testid="input-viksha-amount"/></label><p className="data-note">Selected historical demo amount: ₹{Number(amount||0).toLocaleString('en-IN')}</p><button className="btn" onClick={()=>setPath('Archived Puja Viksha example selected in local demo state. No payment taken.')} data-testid="button-make-viksha">VIEW ARCHIVE EXAMPLE · DEMO ONLY</button>{path.startsWith('Archived Puja Viksha')&&<div className="toast-note">{path}</div>}</div></div></section>
    <section id="sponsorship" className="section soft"><div className="wrap"><div className="section-head"><div><span className="eyebrow">Separate pathway · preview only</span><h2>Sponsorship</h2><p>Illustrative packages and amounts are unconfirmed, not offers or commercial commitments. No enquiry is collected.</p></div><button className="btn" disabled>SPONSOR ENQUIRIES · COMING SOON</button></div><div className="grid grid-3">{[['Principal Sponsor','Illustrative lead presence'],['Puja Sponsor','Support a programme element'],['Seva Sponsor','Support event services'],['Cultural Sponsor','Support cultural programme'],['Supporting Sponsor','Contribute event support']].map(([name,desc],i)=><div className="card" key={name}><div className="card-body"><span className="tag">Unconfirmed example package</span><h3>{name}</h3><p>{desc} · Package details to be confirmed.</p><strong>Demo amount only · ₹{['1,00,000','51,000','25,000','21,000','11,000'][i]}</strong></div></div>)}</div></div></section>
    <section id="advertising" className="section"><div className="wrap grid grid-2"><div><span className="eyebrow">Commercial placement · separate from sponsorship</span><h2 className="serif" style={{fontSize:'var(--type-section-heading)',lineHeight:'var(--leading-heading)'}}>Advertisement</h2><p>Advertising is a proposed commercial pathway, never a contribution or Puja Viksha. Placement, format, duration and availability remain unconfirmed.</p></div><div className="form-card"><h3>Advertising enquiry preview</h3><p>Secure enquiries and creative uploads are coming soon. No advertiser details or files are collected here, and nothing is submitted for approval.</p><button className="btn" disabled>SUBMISSION · COMING SOON</button></div></div></section>
    <section id="corpus" className="section soft"><div className="wrap grid grid-2"><div><span className="eyebrow">Informational referral only</span><h2 className="serif" style={{fontSize:'var(--type-section-heading)',lineHeight:'var(--leading-heading)'}}>Corpus Fund for Renovation & Development of Temples and Spiritual Sites</h2><p>Learn about the proposed preservation and renovation pathway. Recipient eligibility, permissions and utilisation need verification.</p></div><div className="form-card"><div className="notice">DEBI SAKTI DOES NOT COLLECT CORPUS DONATIONS. No eligibility, tax deductibility or receipt is claimed. Vikshu Foundation is not an approved or enabled recipient here; legal/payment eligibility must first be confirmed.</div><Link className="btn" href="/daan-viksha-sahayata">READ CONTRIBUTION INFORMATION <ArrowRight size={15}/></Link></div></div></section>
    <section id="live" className="section"><div className="wrap split"><div><span className="eyebrow">Live experience · coming soon</span><h2 className="serif">Watch from anywhere.</h2><p>Streaming integration and programme timings are unconfirmed. Only a player preview is available; it is not a broadcast or a server-backed public feed.</p><Link className="btn" href={`${eventPath}/live`}>OPEN LIVE PREVIEW</Link></div><div className="live-screen"><div><span className="tag">PLAYER PREVIEW · NOT LIVE</span><h3 className="serif">Programme to be confirmed</h3><p>No broadcast, attendance or live count is connected.</p></div></div></div></section>
    <section id="prayer" className="section soft"><div className="wrap grid grid-2"><div><span className="eyebrow">Prayer · private symbolic preview</span><h2 className="serif">A moment of devotion</h2><p>Public prayers and a live offering wall are coming soon, pending secure storage, authentication, privacy and moderation. This preview sends nothing and performs no physical ritual.</p></div><ShareAndDevotion title={kaliPujaEvent.title} attribution="Approved event brief; programme and Panjika verification pending."/></div></section>
    <section id="announcements" className="section"><div className="wrap"><span className="eyebrow">Announcements · Sample</span><h2 className="serif">Updates from the gathering</h2><div className="story-card"><span className="tag">Sample update</span><h3>Programme details will be shared here.</h3><p>Updates shown in this prototype are illustrative and not official event notices.</p></div></div></section>
    <section id="faq" className="section soft"><div className="wrap"><span className="eyebrow">Helpful context</span><h2 className="serif">Frequently asked</h2><div className="grid grid-2"><div className="story-card"><h3>Is this a real payment?</h3><p>No. No funds are collected or transactions processed.</p></div><div className="story-card"><h3>Is the event hosted by Kalighat Temple?</h3><p>The venue is The Hindu Mission, Kalighat, adjacent to Kalighat Temple. No hosting relationship or endorsement by Kalighat Temple is asserted.</p></div></div></div></section>
  </>;
}

function LivePage() {
  const [previewPlaying,setPreviewPlaying]=useState(false);
  const [messageSent,setMessageSent]=useState(false);
  const [messageError,setMessageError]=useState('');
  return <><PageIntro title="Live from Kalighat" intro="A simulated live experience. Future streaming provider connection is not part of this frontend prototype."/><section className="section"><div className="wrap"><div className="grid grid-2"><div className="live-screen"><div><span className="tag"><span className="live-dot"/>LIVE NOW · SIMULATED</span><h2 className="serif">DEBI SAKTI Kali Puja</h2><p>Video player placeholder · simulated</p><button className="btn" onClick={()=>setPreviewPlaying(!previewPlaying)} data-testid="button-live-play"><Play size={14}/>{previewPlaying?'PAUSE PREVIEW':'PLAY PREVIEW'}</button></div></div><div><span className="eyebrow">Programme now</span><h2 className="serif">Evening observance</h2><p>Next programme: Community prayers · 18:30</p><p>Global participation preview · no live count shown</p><div className="story-card"><h3>Joining across the world</h3><p>India · United Kingdom · United States · Bangladesh · Singapore · Australia · Canada · UAE</p></div></div></div><div className="grid grid-2" style={{marginTop:36}}><form className="form-card" onSubmit={e=>{e.preventDefault();const data=new FormData(e.currentTarget);try{queueModerationEntry({kind:'Prayer message',name:String(data.get('name')||''),country:String(data.get('country')||''),message:String(data.get('message')||'')});setMessageSent(true);setMessageError('');}catch{setMessageError('This browser could not store the moderation demo. Nothing was sent.');}}}><h3>Send a prayer / message</h3><p className="data-note">Stored in this browser only; it is not sent to a live service.</p><input name="name" className="field" required placeholder="Name"/><input name="country" className="field" required placeholder="Country" style={{marginTop:10}}/><textarea name="message" className="textarea" required placeholder="Message" style={{marginTop:10}}/><button className="btn" style={{marginTop:10}}>SUBMIT FOR MODERATION</button>{messageSent&&<p className="toast-note">Saved locally as “Pending Moderation” · not sent to a live service.</p>}{messageError&&<p className="toast-note" role="alert">{messageError}</p>}</form><div className="story-card"><span className="eyebrow">Announcements</span><h3>Programme update</h3><p>Live schedule and highlights shown here are sample information.</p><Link className="btn-quiet" href={eventPath}>Back to event details <ArrowRight size={14}/></Link></div></div></div></section></>;
}

function SearchPage() {
  const [query,setQuery]=useState('');
  const [category,setCategory]=useState('All');
  const categoryTypes:Record<string,string[]>={'Devis':['Devi'],'Sacred Sites':['Sacred Site'],'Temples':['Temple'],'Puja & Kriya':['Service'],'Kriya & Acharya':['Kriya & Acharya'],'Festivals & Events':['Event','Festival'],'Gallery':['Story','Reading'],'Shop':['Puja Essentials','Books & Knowledge','Traditional & Cultural']};
  const results=searchIndex.filter(item=>(item.name+' '+item.subtitle+' '+item.type).toLowerCase().includes(query.toLowerCase())&&(category==='All'||categoryTypes[category]?.includes(item.type)));
  return <><PageIntro title="Search DEBI SAKTI" intro="Search across Devi traditions, sacred sites, temples, services, events and stories. Results use local sample data."/><section className="section"><div className="wrap" style={{maxWidth:900}}><div style={{position:'relative'}}><Search style={{position:'absolute',left:15,top:15,color:'#8d174c'}}/><input className="field" style={{paddingLeft:46,fontSize:'var(--type-body)',lineHeight:'var(--leading-body)'}} value={query} onChange={e=>setQuery(e.target.value)} placeholder="What are you looking for?" data-testid="input-global-search"/></div><div className="section-head" style={{marginTop:26}}><span className="eyebrow">{results.length} matching sample results</span><select className="select-field" style={{maxWidth:200}} value={category} onChange={e=>setCategory(e.target.value)} data-testid="select-search-category"><option value="All">All categories</option>{categories.filter(x=>x!=='Discover').map(x=><option key={x}>{x}</option>)}</select></div>{results.length?<Listing items={results}/>:<div className="story-card"><h3>No results yet</h3><p>Try a different phrase or browse the available launch sections.</p></div>}</div></section></>;
}

function GalleryPage() {
  const [category,setCategory]=useState('All');
  const items=galleryItems.filter(item=>category==='All'||item.type===category);
  return <><PageIntro title="Stories & gallery" intro="An editorial collection of places, practices, festival moments and community memories."/><section className="section"><div className="wrap"><div className="section-head"><div><span className="eyebrow">Curated visual stories</span><h2>Moments held in culture and place</h2></div><label>Explore by category<select className="select-field" value={category} onChange={e=>setCategory(e.target.value)} data-testid="select-gallery-category"><option>All</option>{['Devis','Temples','Sacred Sites','Festivals','Events','Kriya & Acharya'].map(x=><option key={x}>{x}</option>)}</select></label></div><Listing items={items}/></div></section></>;
}

function EventListPage(){ return <><FestivalCalendar/><DirectoryPage path="/events"/></>; }

// Unrouted legacy browser-local demo, retained without reading or deleting its data.
function LegacyAccountPage() {
  const [tab,setTab]=useState('Overview');
  const [name,setName]=useState(localStorage.getItem('debi-account-name')||'Ananya');
  const sections=['Overview','Profile','Saved Devis','Saved Temples','Saved Sacred Sites','Upcoming Puja','Bookings','Events','Orders','Notifications','Participation History','Preferences'];
  const updateName=(value:string)=>{setName(value);localStorage.setItem('debi-account-name',value);};
  const saved=readSavedRecords();
  const bookings=readDemoBookings();
  const orders=readDemoOrders();
  const savedKind=tab==='Saved Devis'?'Devi':tab==='Saved Temples'?'Temple':tab==='Saved Sacred Sites'?'Sacred Site':'';
  const savedForTab=saved.filter(item=>item.kind===savedKind);
  const bookingPanel=<>{bookings.length?bookings.map(booking=><div className="result-row" key={booking.reference}><div><span className="tag">{booking.status}</span><h3>{booking.service}</h3><p>{booking.temple} · {booking.date} · {booking.time}</p><p className="data-note">Reference · {booking.reference} · {booking.participant}</p></div></div>):<div className="story-card"><h3>No demo bookings yet</h3><p>Choose a sample Puja or Seva and complete the clearly labelled demo flow.</p><Link className="btn" href="/puja-seva">EXPLORE PUJA & SEVA</Link></div>}</>;
  return <>
    <PageIntro title="My DEBI SAKTI" intro="A local simulated account experience. Your prototype preferences are stored in this browser only."/>
    <section className="section"><div className="wrap content-layout">
      <aside className="menu-list">{sections.map(x=><button onClick={()=>setTab(x)} key={x} className="menu-button" style={{color:tab===x?'#8d174c':''}} data-testid={`button-account-${x.toLowerCase().replaceAll(' ','-')}`}>{x}</button>)}</aside>
      <div className="form-card"><span className="tag">Demo account · Simulated</span><h2 className="serif">{tab}</h2>
        {tab==='Overview'||tab==='Profile'?<><p>Welcome, {name}. Your personal journey is ready to take shape.</p><label>Display name<input className="field" value={name} onChange={e=>updateName(e.target.value)}/></label><p className="data-note">This is not production authentication. Local browser state only.</p></>
        :tab==='Notifications'?<NotificationCenter/>
        :tab==='Bookings'||tab==='Upcoming Puja'?bookingPanel
        :tab==='Saved Devis'||tab==='Saved Temples'||tab==='Saved Sacred Sites'?savedForTab.length?<div className="menu-list">{savedForTab.map(item=><Link key={item.href} href={item.href} className="menu-button" data-testid={`link-saved-${item.kind.toLowerCase().replaceAll(' ','-')}`}>{item.name} <ArrowRight size={14}/></Link>)}</div>:<div className="story-card"><h3>No saved records yet</h3><p>Explore the platform and save a place or tradition to see it here.</p><Link className="btn" href="/discover">EXPLORE</Link></div>
        :tab==='Events'?<div className="story-card"><span className="tag">Local account demo · not authenticated</span><h3>DEBI SAKTI Kali Puja 2026</h3><p>This browser-local account cannot access private server registrations. Keep the reference supplied by the event form; there is no account-linked registration history.</p><Link className="btn" href={eventPath}>VIEW EVENT</Link></div>
        :tab==='Orders'?orders.length?<div>{orders.map(order=><div className="result-row" key={order.reference}><div><span className="tag">{order.status}</span><h3>Demo order · {order.reference}</h3><p>{order.items.map(item=>`${item.name} × ${item.quantity}`).join(' · ')}</p><p>Demo subtotal · ₹{order.total.toLocaleString('en-IN')} · {order.placedAt}</p></div></div>)}</div>:<div className="story-card"><h3>No demo orders yet</h3><p>Sample checkout records appear here. No payment or real purchase is processed.</p><Link className="btn" href="/shop">BROWSE SAMPLE SHOP</Link></div>
        :tab==='Preferences'?<PreferencesPanel/>
        :tab==='Participation History'?<>{bookings.length?bookingPanel:<div className="story-card"><h3>No activity recorded</h3><p>Your prototype participation history will reflect local demo bookings only.</p><Link className="btn" href="/events">EXPLORE EVENTS</Link></div>}</>
        :<div className="story-card"><h3>{tab} · demo</h3><p>This prototype keeps account activity in this browser only.</p><Link className="btn" href="/discover">EXPLORE</Link></div>}
      </div>
    </div></section>
  </>;
}

function PreferencesPanel() {
  const [updates,setUpdates]=useState(()=>localStorage.getItem('debi-pref-updates')!=='false');
  const [reminders,setReminders]=useState(()=>localStorage.getItem('debi-pref-reminders')!=='false');
  const save=(key:string,value:boolean)=>localStorage.setItem(key,String(value));
  return <div><p>Choose which prototype reminders you would like to see.</p><label className="result-row">Festival and event updates<input type="checkbox" checked={updates} onChange={e=>{setUpdates(e.target.checked);save('debi-pref-updates',e.target.checked);}}/></label><label className="result-row">Puja booking reminders<input type="checkbox" checked={reminders} onChange={e=>{setReminders(e.target.checked);save('debi-pref-reminders',e.target.checked);}}/></label><p className="data-note">Preferences are stored locally and do not send messages.</p></div>;
}

function NotificationCenter() {
  const [read,setRead]=useState<string[]>(JSON.parse(localStorage.getItem('debi-read-notifications')||'[]'));
  const notes=['Preview: Puja requests and scheduling are coming soon.','Approved event date: Kali Puja, 8 November 2026.','Preview: saved-temple updates are not connected.','Preview: public prayer moderation is not enabled.'];
  const mark=(note:string)=>{const next=read.includes(note)?read: [...read,note];setRead(next);localStorage.setItem('debi-read-notifications',JSON.stringify(next));};
  return <div>{notes.map((note,i)=><div className="result-row" key={note}><div><span className="tag">{read.includes(note)?'Read':'Unread'}</span><p>{note}</p></div><button className="btn-quiet" onClick={()=>mark(note)} data-testid={`button-mark-read-${i}`}>{read.includes(note)?'Read':'Mark as read'}</button></div>)}</div>;
}

function SimplePage({path}:{path:string}) {
  const [notice,setNotice]=useState('');
  const [cart,setCart]=useState<DemoCartItem[]>(readDemoCart);
  const [checkoutAcknowledged,setCheckoutAcknowledged]=useState(false);
  const cartCount=cart.reduce((sum,item)=>sum+item.quantity,0);
  const cartTotal=cart.reduce((sum,item)=>sum+item.quantity*item.price,0);
  const updateQuantity=(href:string,delta:number)=>{
    const next=cart.map(item=>item.href===href?{...item,quantity:item.quantity+delta}:item).filter(item=>item.quantity>0);
    try { localStorage.setItem('debi-cart',JSON.stringify(next));setCart(next); }
    catch { setNotice('Could not update the sample cart in this browser.'); }
  };
  const placeDemoOrder=(event:React.FormEvent<HTMLFormElement>)=>{
    event.preventDefault();
    if(!cart.length){setNotice('Your sample cart is empty. Browse the shop first.');return;}
    const order:DemoOrder={reference:`DSK-ORDER-${Date.now().toString().slice(-6)}`,items:cart,total:cartTotal,status:'Demo order · no payment',placedAt:new Date().toLocaleDateString('en-IN')};
    try {
      localStorage.setItem('debi-demo-orders',JSON.stringify([...readDemoOrders(),order]));
      localStorage.setItem('debi-cart','[]');
      setCart([]);
      setNotice(`Demo order ${order.reference} saved in this browser. No payment was taken.`);
    } catch {
      setNotice('This browser could not save the demo order. No order was submitted.');
    }
  };
  let title='Help centre',intro='Find your way through the prototype journeys and understand what is simulated.';
  if(path==='/help'){title='Help centre';intro='Find your way through the prototype journeys and understand what is simulated.';}
  if(path==='/cart'){title='Your cart';intro='A local cart demonstration. No real products are purchased.';}
  if(path==='/checkout'){title='Checkout · Demo';intro='Prototype checkout only. No real payment or order settlement.';}
  return <><PageIntro title={title} intro={intro}/><section className="section"><div className="wrap">
    {path==='/help'?<div className="grid grid-2"><form className="form-card" onSubmit={e=>{e.preventDefault();setNotice('Demo form complete. Your message was not sent or stored.');}}><h2 className="serif">Ask for help</h2><p className="data-note">Prototype only · nothing is sent to a live inbox.</p><label>Name<input required className="field" placeholder="Your name"/></label><label>Email<input required className="field" type="email" placeholder="you@example.com"/></label><label>Message<textarea required className="textarea" placeholder="How can we help?"/></label><button className="btn">SEND DEMO MESSAGE</button>{notice&&<p className="toast-note">{notice}</p>}</form><div className="story-card"><span className="eyebrow">Prototype note</span><h3>We're building with care.</h3><p>Content is sample data. Verification badges and booking/payment states are demonstrations only.</p><Link className="btn-quiet" href="/about">Read our approach <ArrowRight size={14}/></Link></div></div>
    :path==='/cart'?<div className="grid grid-2"><div className="form-card"><h2 className="serif">Sample cart</h2>{cart.length?cart.map(item=><div className="result-row" key={item.href}><div><strong>{item.name}</strong><p>₹{item.price.toLocaleString('en-IN')} each · quantity {item.quantity}</p></div><div className="mini-actions"><button className="btn-quiet" onClick={()=>updateQuantity(item.href,-1)} aria-label={`Remove one ${item.name}`}>−</button><button className="btn-quiet" onClick={()=>updateQuantity(item.href,1)} aria-label={`Add one ${item.name}`}>+</button></div></div>):<div className="story-card"><h3>Your cart is empty</h3><p>Browse the sample catalogue to add an item.</p><Link className="btn" href="/shop">BROWSE SHOP</Link></div>}</div><div className="form-card"><h3>Cart summary</h3><p>Items: {cartCount}</p><p>Demo subtotal: ₹{cartTotal.toLocaleString('en-IN')}</p>{cart.length?<Link className="btn" href="/checkout">CONTINUE TO DEMO CHECKOUT</Link>:<button className="btn" disabled>CONTINUE TO DEMO CHECKOUT</button>}{notice&&<p className="toast-note">{notice}</p>}</div></div>
    :path==='/checkout'?<form className="form-card" style={{maxWidth:650}} onSubmit={placeDemoOrder}><div className="notice"><strong>DEMO CHECKOUT</strong> · No real payment is collected and no personal details are requested or stored.</div><h2 className="serif">Review your sample order</h2>{cart.length?cart.map(item=><p key={item.href}>{item.name} × {item.quantity} · ₹{(item.price*item.quantity).toLocaleString('en-IN')}</p>):<p>Your sample cart is empty.</p>}<p><strong>Demo subtotal · ₹{cartTotal.toLocaleString('en-IN')}</strong></p><label className="result-row"><input type="checkbox" checked={checkoutAcknowledged} onChange={e=>setCheckoutAcknowledged(e.target.checked)}/> I understand this is a demo order; no purchase or payment is processed.</label><button className="btn" disabled={!cart.length||!checkoutAcknowledged}>PLACE DEMO ORDER</button>{notice&&<p className="toast-note" role="status">{notice} {notice.includes('DSK-ORDER-')&&<Link href="/account"> View in My DEBI SAKTI</Link>}</p>}</form>
    :<div className="grid grid-2"><div className="story-card"><span className="eyebrow">Information discipline</span><h3>Respecting many traditions.</h3><p>We distinguish verified platform information, traditional accounts, source-based information, regional belief, community experience and content under review.</p></div><div className="form-card"><h3>Explore the prototype</h3><div className="menu-list"><Link href="/discover">Discover traditions</Link><Link href="/events">Upcoming events</Link><Link href="/about">About the platform</Link><Link href="/admin">Admin prototype</Link></div></div></div>}
  </div></section></>;
}

type AdminRecord={id:string;name:string;status:string};
const adminModules=['Overview','Devis','Sacred Sites','Temples','Kriya & Acharya','Services / Puja / Viksha','Festivals','Events','Bookings','Payments','Media','Users / Roles','Verification','Content / Stories','Marketplace','Satsang / Moderation','Notifications','Support','Analytics','Settings'];
const approvalStatuses=['Draft','Under Review','More Information Required','Approved','Rejected','Verified','Published','Archived'];
const initialAdminRecords=()=>Object.fromEntries(adminModules.slice(1).map((module,index)=>[module,[{id:`sample-${index}`,name:`${module} sample record`,status:approvalStatuses[index%approvalStatuses.length]}]])) as Record<string,AdminRecord[]>;

function AdminPage() {
  const [module,setModule]=useState('Overview');
  const [records,setRecords]=useState<Record<string,AdminRecord[]>>(()=>JSON.parse(localStorage.getItem('debi-admin-records')||'null')||initialAdminRecords());
  const [moderationEntries,setModerationEntries]=useState(readModerationQueue);
  const [notice,setNotice]=useState('');
  const [draftName,setDraftName]=useState('');
  const [draftStatus,setDraftStatus]=useState('Draft');
  const [editingId,setEditingId]=useState('');
  const rows=records[module]||[];
  const persist=(next:Record<string,AdminRecord[]>)=>{
    try { localStorage.setItem('debi-admin-records',JSON.stringify(next));setRecords(next);setNotice('Saved in this browser · prototype data only.'); }
    catch { setNotice('The browser could not save this prototype change.'); }
  };
  const saveRecord=(event:React.FormEvent<HTMLFormElement>)=>{
    event.preventDefault();
    const name=draftName.trim();
    if(!name)return;
    const nextRows=editingId?rows.map(row=>row.id===editingId?{...row,name,status:draftStatus}:row):[...rows,{id:`${Date.now()}`,name,status:draftStatus}];
    persist({...records,[module]:nextRows});
    setDraftName('');setDraftStatus('Draft');setEditingId('');
  };
  const editRecord=(row:AdminRecord)=>{setEditingId(row.id);setDraftName(row.name);setDraftStatus(row.status);};
  const removeRecord=(row:AdminRecord)=>{
    if(!window.confirm(`Remove the local sample record “${row.name}”? This only affects prototype data in this browser.`))return;
    persist({...records,[module]:rows.filter(item=>item.id!==row.id)});
  };
  const updateModeration=(id:string,status:string)=>{
    const next=moderationEntries.map(entry=>entry.id===id?{...entry,status}:entry);
    try { localStorage.setItem('debi-moderation-queue',JSON.stringify(next));setModerationEntries(next); }
    catch { setNotice('Could not save this moderation demo update.'); }
  };
  return <><PageIntro title="Admin prototype" intro="A role-oriented content and operations dashboard. Changes are stored locally in this browser; no production authorization or payment processing is connected."/>
    <section className="section"><div className="wrap">
      <div className="notice">DEMO ONLY · not authenticated or authorized. Local sample data only. This dashboard cannot view, edit or export private event registrations. No payment or institutional records are connected.</div>
      <div className="grid grid-4" style={{margin:'22px 0'}}>{[['Modules',adminModules.length-1],['Sample records',Object.values(records).reduce((sum,list)=>sum+list.length,0)],['Approval stages',approvalStatuses.length],['Environment','Demo']].map(([label,value])=><div className="card" key={String(label)}><div className="card-body"><span className="eyebrow">Prototype overview</span><h3>{value}</h3><p>{label}</p></div></div>)}</div>
      <div className="content-layout">
        <aside className="menu-list">{adminModules.map(item=><button className="menu-button" key={item} onClick={()=>{setModule(item);setEditingId('');setDraftName('');setNotice('');}} style={{color:module===item?'#8d174c':''}} data-testid={`button-admin-${item.toLowerCase().replaceAll(/[^a-z0-9]+/g,'-')}`}>{item}</button>)}</aside>
        <div className="form-card">
          <span className="tag">Admin · Demo only</span><h2 className="serif">{module}</h2>
          {module==='Overview'?<><p>Choose a module to view and manage its sample records. Status labels model the proposed review workflow.</p><div className="grid grid-2">{approvalStatuses.map(status=><div className="story-card" key={status}><span className="tag">{status}</span><p>Approval lifecycle stage · sample workflow</p></div>)}</div></>:<>
            {module==='Payments'&&<div className="notice">Payment records are illustrative only. No payment methods, transactions, amounts due or settlement actions are available.</div>}
            {module==='Satsang / Moderation'&&<div className="story-card" style={{margin:'18px 0'}}><h3>Prayer & message moderation queue</h3><p className="data-note">Local browser demo only · submitted messages are not sent to a live service.</p>{moderationEntries.length?moderationEntries.map(entry=><div className="result-row" key={entry.id}><div><span className="tag">{entry.status}</span><strong>{entry.name} · {entry.country}</strong><p>{entry.message}</p></div><div className="mini-actions"><button className="btn-quiet" onClick={()=>updateModeration(entry.id,'Approved')}>Approve</button><button className="btn-quiet" onClick={()=>updateModeration(entry.id,'Rejected')}>Reject</button></div></div>):<p>No local messages in the queue.</p>}</div>}
            <form className="grid grid-2" onSubmit={saveRecord} style={{alignItems:'end',margin:'18px 0'}}>
              <label>Record name<input className="field" required value={draftName} onChange={event=>setDraftName(event.target.value)} placeholder={`Add a ${module.toLowerCase()} sample`}/></label>
              <label>Workflow status<select className="select-field" value={draftStatus} onChange={event=>setDraftStatus(event.target.value)}>{approvalStatuses.map(status=><option key={status}>{status}</option>)}</select></label>
              <div className="mini-actions" style={{gridColumn:'1 / -1'}}><button className="btn" data-testid="button-admin-save">{editingId?'SAVE CHANGES':'ADD SAMPLE RECORD'}</button>{editingId&&<button type="button" className="btn btn-outline" onClick={()=>{setEditingId('');setDraftName('');setDraftStatus('Draft');}}>CANCEL</button>}</div>
            </form>
            {notice&&<p className="toast-note" role="status">{notice}</p>}
            {rows.length?<div>{rows.map(row=><div className="result-row" key={row.id}><div><strong>{row.name}</strong><p className="tag">{row.status}</p></div><div className="mini-actions"><button className="btn-quiet" onClick={()=>editRecord(row)} data-testid={`button-edit-admin-${row.id}`}>Edit</button><button className="btn-quiet" onClick={()=>removeRecord(row)} data-testid={`button-delete-admin-${row.id}`}>Remove</button></div></div>)}</div>:<div className="story-card"><h3>No sample records</h3><p>Add a local prototype record using the form above.</p></div>}
          </>}
        </div>
      </div>
    </div></section>
  </>;
}

function RouteView({path}:{path:string}) {
  const informational = resolveInformationalRoute(path);
  const checkoutMatch = path.match(/^\/puja-checkout\/([0-9a-f-]{36})$/i);
  if (checkoutMatch) return <PujaCheckoutPage checkoutId={checkoutMatch[1]} />;
  if (import.meta.env.DEV && path === '/_dev/puja-delivery-checkout-preview') {
    return <PujaDeliveryAddressPreviewPage />;
  }
  if (import.meta.env.DEV && path === '/_dev/puja-address-privacy-preview') {
    return <PujaAddressPrivacyNoticePreviewPage />;
  }
  if (import.meta.env.DEV && path === '/_dev/puja-admin-operations-preview') {
    return <PujaAdminOperationsSandbox />;
  }
  if (path === legacyAdyaMaaServicePath) {
    return <Redirect to={`${adyaMaaServicePath}${window.location.search}`} />;
  }
  if (path === legacyAdyaMaaInformationPath) {
    return <Redirect to={adyaMaaInformationPath} />;
  }
  if(path==='/'||path==='/home'||path==='/mini-app') return <Home/>;
  if(path==='/preface') return <PrefaceIntroPage/>;
  if(path==='/panchang') return <PanchangPage/>;
  if(path==='/deity-selection') return <DeitySelectionPage/>;
  if(path==='/more') return <MoreDeitiesPage/>;
  if(path===adyaMaaServicePath) return <AdyaMaaServicePage/>;
  if(path==='/remedy') return <RemedyPage/>;
  if(path==='/seva-dan') return <SevaDanPage/>;
  if(path===businessInformationPaths.about) return <AboutPage/>;
  if(path===businessInformationPaths.contact) return <ContactPage/>;
  if(path===businessInformationPaths.privacy) return <PolicyPage kind="privacy"/>;
  if(path===businessInformationPaths.terms) return <PolicyPage kind="terms"/>;
  if(path===businessInformationPaths.refunds) return <PolicyPage kind="refunds"/>;
  if(path===businessInformationPaths.services) return <ServicesInformationPage/>;
  if(path===businessInformationPaths.legalReview) return <LegalApprovalChecklistPage/>;
  if(path===businessInformationPaths.websitePublicationPack) return <WebsitePublicationApprovalPack/>;
  if(path===dasMahavidyaBookingPath) return <DasMahavidyaBookingPage/>;
  if(path===scheduledPujaDetailsPaths['vishnu-sahasranam']) return <ScheduledPujaDetailsPage deitySlug="vishnu-sahasranam"/>;
  if(path===scheduledPujaDetailsPaths['neel-saraswati']) return <ScheduledPujaDetailsPage deitySlug="neel-saraswati"/>;
  if(path===scheduledPujaDetailsPaths.bagalamukhi) return <ScheduledPujaDetailsPage deitySlug="bagalamukhi"/>;
  if(path===scheduledPujaBookingPaths['vishnu-sahasranam']) return <ScheduledPujaBookingPage deitySlug="vishnu-sahasranam"/>;
  if(path===scheduledPujaBookingPaths['neel-saraswati']) return <ScheduledPujaBookingPage deitySlug="neel-saraswati"/>;
  if(path===scheduledPujaBookingPaths.bagalamukhi) return <ScheduledPujaBookingPage deitySlug="bagalamukhi"/>;
  if(path===dasMahavidyaPujaPath) return <DasMahavidyaPujaDetailsPage/>;
  if(informational?.kind==='mahavidya') return <MahavidyaPage key={path} path={informational.path}/>;
  if(informational?.kind==='phase-one') return <PhaseOnePage key={path} path={informational.path}/>;
  if(informational?.kind==='devi') return <DeviInformationPage key={path} path={informational.path}/>;
  if(path.startsWith('/devis/')||path.startsWith('/temples/')||path.startsWith('/sacred-sites/')) return <NotFound/>;
  if(path==='/ai-sevak') return <AiSevakPage/>;
  if(path===officialSocialAccountsPath) return <ConnectWithDebiSaktiPage/>;
   if(informationPagePaths.some(route=>route===path || (route==='/community/posts/:postId' && /^\/community\/posts\/[0-9a-f-]{36}$/i.test(path)))) return <InformationPage path={path}/>;
  if(path===eventPath) return <EventPage/>;
   if(path===maaTaraServicePath) return <MaaTaraServicePage/>;
   if(path===kaliPujaPromotionPath) return <PromotionDetailsPage/>;
    if(path===secondPromotionPath) return <SecondPromotionDetailsPage/>;
  if(path===`${eventPath}/live`) return <LivePreview/>;
  if(path==='/search') return <SearchPage/>;
  if(path==='/events') return <EventListPage/>;
   if(path==='/gallery') return <GalleryPage/>;
  if(path==='/admin') return <AdminPage/>;
  if(path==='/cart'||path==='/checkout'||path==='/help') return <SimplePage path={path}/>;
   if(path.startsWith('/devis/')||path.startsWith('/sacred-sites/')||path.startsWith('/temples/')||path.startsWith('/practitioners/')) return <DetailPage key={path} path={path}/>;
   if(path.startsWith('/puja-seva/')) {
      return <ServicePreview slug={path.split('/').pop()||'devi-puja'}/>;
  }
   if(path.startsWith('/shop/')) return <ProductDetail key={path} slug={path.split('/').pop()||'puja-essentials'}/>;
  if(path.startsWith('/events/')) return <PageIntro title={path.split('/').pop()?.replaceAll('-',' ')||'Festival'} intro="Sample event details. Explore our featured Kali Puja gathering or browse festival traditions."/> ;
  if(descriptors[path]) return <DirectoryPage path={path}/>;
  return <NotFound/>;
}

function ProductDetail({slug}:{slug:string}) {
  const [added,setAdded]=useState(false);
  const product=entities.products.find(item=>item.href.endsWith(slug))||entities.products[0];
  const price=product.subtitle.match(/₹([\d,]+)/)?.[1]||'451';
  const addToCart=()=>{
    const current=readDemoCart();
    const existing=current.find(item=>item.href===product.href);
    const line:DemoCartItem={href:product.href,name:product.name,price:Number(price.replaceAll(',','')),quantity:(existing?.quantity||0)+1};
    const next=existing?current.map(item=>item.href===product.href?line:item):[...current,line];
    localStorage.setItem('debi-cart',JSON.stringify(next));
    setAdded(true);
  };
  return <><PageIntro title="A considered offering" intro="Sample product detail · catalogue and fulfilment are not live."/><section className="section"><div className="wrap grid grid-2"><div className="detail-art"><h2>{product.name}</h2></div><div className="form-card"><span className="tag">Sample product</span><h2 className="serif">{product.name}</h2><p>{product.subtitle.split('·')[0]}</p><strong>Demo price · ₹{Number(price).toLocaleString('en-IN')}</strong><p className="data-note">No purchase or settlement is processed.</p><button className="btn" onClick={addToCart} data-testid="button-add-to-cart">ADD TO CART</button>{added&&<p className="toast-note">Added to local demo cart. <Link href="/cart">View cart</Link></p>}</div></div></section></>;
}

export const routes=[...mahavidyaPaths,...phaseOnePaths,...informationPagePaths,...launchSelectionRoutes,...(import.meta.env.DEV?['/_dev/puja-delivery-checkout-preview','/_dev/puja-address-privacy-preview','/_dev/puja-admin-operations-preview']:[]),'/puja-checkout/:checkoutId',adyaMaaServicePath,legacyAdyaMaaServicePath,legacyAdyaMaaInformationPath,'/remedy','/seva-dan','/ai-sevak',officialSocialAccountsPath,...Object.values(businessInformationPaths),'/','/preface','/panchang','/home','/mini-app','/discover','/devis','/devis/durga',bhavatariniKnowYourDeityPath,'/devis/:slug','/sacred-sites','/sacred-sites/kalighat','/sacred-sites/:slug','/temples/:slug','/practitioners/:slug','/puja-seva','/puja-seva/devi-puja',maaTaraServicePath,dasMahavidyaBookingPath,...Object.values(scheduledPujaDetailsPaths),...Object.values(scheduledPujaBookingPaths),'/puja-seva/:slug',kaliPujaPromotionPath,secondPromotionPath,'/events','/events/debi-sakti-kali-puja-2026','/events/debi-sakti-kali-puja-2026/live','/events/:slug','/gallery','/search','/shop','/shop/:slug','/cart','/checkout','/help','/admin'];

function Router() {
  const [location] = useLocation();
  if (location.startsWith('/sign-in')) {
    return <main className="auth-screen"><SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} /></main>;
  }
  if (location.startsWith('/sign-up')) {
    return <main className="auth-screen"><SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} /></main>;
  }
  return <ErrorBoundary resetKey={location}><PageMetadata path={location}/><Shell><Switch>{routes.map(path=><Route key={path} path={path}><RouteView path={path.includes(':slug') || path.includes(':checkoutId') || path.includes(':postId') ? location : path}/></Route>)}<Route component={NotFound}/></Switch></Shell></ErrorBoundary>;
}

function ClerkSessionCacheInvalidator({ children }: { children: React.ReactNode }) {
  const { addListener } = useClerk();
  const { isLoaded, isSignedIn, userId } = useAuth();
  const [identity, setIdentity] = useState<PublicPlatformIdentity | null>(null);
  const [identityStatus, setIdentityStatus] = useState<PlatformIdentityContextValue['status']>('idle');
  const [identityError, setIdentityError] = useState('');
  const identityRequestId = useRef(0);
  const refreshIdentity = useCallback(async () => {
    const requestId = ++identityRequestId.current;
    if (!isLoaded || !isSignedIn || !userId) {
      setIdentity(null);
      setIdentityStatus(isLoaded ? 'idle' : 'loading');
      setIdentityError('');
      return;
    }
    setIdentity(null);
    setIdentityStatus('loading');
    setIdentityError('');
    try {
      const response = await fetch('/api/platform-identity/me', {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.message || 'DEBI SAKTI identity is not available yet.');
      if (requestId !== identityRequestId.current) return;
      setIdentity(body.identity as PublicPlatformIdentity);
      setIdentityStatus('ready');
    } catch (error) {
      if (requestId !== identityRequestId.current) return;
      setIdentity(null);
      setIdentityStatus('unavailable');
      setIdentityError(error instanceof Error ? error.message : 'DEBI SAKTI identity is not available yet.');
    }
  }, [isLoaded, isSignedIn, userId]);
  useEffect(() => { void refreshIdentity(); }, [refreshIdentity]);
  const saveProfileName = useCallback(async (profileName: string) => {
    const response = await fetch('/api/platform-identity/me/profile-name', {
      method: 'PATCH',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profileName }),
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body.message || 'Profile Name could not be saved.');
    const updated = body.identity as PublicPlatformIdentity;
    setIdentity(updated);
    setIdentityStatus('ready');
    setIdentityError('');
    return updated;
  }, []);
  const identityContext: PlatformIdentityContextValue = {
    identity,
    status: identityStatus,
    error: identityError,
    refresh: refreshIdentity,
    saveProfileName,
  };
  useEffect(() => {
    let previousUserId: string | null | undefined;
    return addListener(({ user }) => {
      const nextUserId = user?.id ?? null;
      if (previousUserId !== undefined && previousUserId !== nextUserId) {
        queryClient.clear();
        identityRequestId.current += 1;
        setIdentity(null);
        setIdentityStatus('idle');
        setIdentityError('');
      }
      previousUserId = nextUserId;
    });
  }, [addListener]);
  return <ClerkUiReadyContext.Provider value={isLoaded}>
    <ClerkSignedInContext.Provider value={Boolean(isLoaded && isSignedIn)}>
      <PlatformUserIdContext.Provider value={userId ?? null}>
        <PlatformIdentityContext.Provider value={identityContext}>
          {children}
        </PlatformIdentityContext.Provider>
      </PlatformUserIdContext.Provider>
    </ClerkSignedInContext.Provider>
  </ClerkUiReadyContext.Provider>;
}

function stripBase(path: string) {
  return basePath && path.startsWith(basePath) ? path.slice(basePath.length) || '/' : path;
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();
  if (!clerkPubKey) throw new Error('Missing VITE_CLERK_PUBLISHABLE_KEY for account-backed puja drafts.');
  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={{
        theme: shadcn,
        cssLayerName: 'clerk',
        variables: {
          colorPrimary: '#7d1647',
          colorForeground: '#392d31',
          colorMutedForeground: '#74666a',
          colorDanger: '#a32b36',
          colorBackground: '#fffaf1',
          colorInput: '#ffffff',
          colorInputForeground: '#392d31',
          colorNeutral: '#392d31',
           fontFamily: 'var(--app-font-sans)',
          borderRadius: '0.75rem',
        },
      }}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      routerPush={to => setLocation(stripBase(to))}
      routerReplace={to => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <ClerkSessionCacheInvalidator>
            <Router />
            <Toaster />
          </ClerkSessionCacheInvalidator>
        </TooltipProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return <WouterRouter base={basePath}><ClerkProviderWithRoutes /></WouterRouter>;
}

export default App;
