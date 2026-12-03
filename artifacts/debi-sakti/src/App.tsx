import { createContext, useContext, useMemo, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Link, Route, Switch, Router as WouterRouter, useLocation } from 'wouter';
import { ArrowRight, Menu, Search, MapPin, CalendarDays, Play, Heart, ShieldCheck, X, Check, Globe2 } from 'lucide-react';
import { categories, directory, devis, entities, galleryItems, navItems, searchIndex } from './data';
import CommunityExperience from './components/community-hub/CommunityExperience';
import SatsangDistributionAdmin from './components/community-hub/SatsangDistributionAdmin';

const queryClient = new QueryClient();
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
const navTranslations: Record<string, string[]> = {
  বাংলা: ['আবিষ্কার', 'মন্দির', 'পূজা ও সেবা', 'সাধক-সাধিকা', 'উৎসব ও অনুষ্ঠান', 'গ্যালারি', 'অনুসন্ধান'],
  हिन्दी: ['खोजें', 'मंदिर', 'पूजा एवं सेवा', 'साधक', 'उत्सव एवं आयोजन', 'गैलरी', 'खोज'],
};

function Shell({ children }: { children: React.ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [language, setLanguage] = useState(localStorage.getItem('debi-language') || 'English');
  const [signedIn, setSignedIn] = useState(localStorage.getItem('debi-demo-user') === 'true');
  const selectLanguage = (value: string) => { setLanguage(value); localStorage.setItem('debi-language', value); };
  const toggleAccount = () => { const next = !signedIn; setSignedIn(next); localStorage.setItem('debi-demo-user', String(next)); };
  return <LanguageContext.Provider value={language}><div>
    <div className="topline">A living cultural platform for Devi Shakti traditions · <span>Prototype sample content</span></div>
    <header className="header">
      <div className="wrap navrow">
        <Link href="/" aria-label="DEBI SAKTI home" data-testid="link-home-logo"><img className="brand-img" src={logo} alt="DEBI SAKTI — The Divine Within" /></Link>
        <nav className="navlinks" aria-label="Main navigation">{navItems.map(([name, href],i) => <Link key={href} href={href} data-testid={`link-nav-${name.toLowerCase().replaceAll(' ','-')}`}>{navTranslations[language]?.[i]||name}</Link>)}<Link href="/community" data-testid="link-nav-satsang">Satsang</Link></nav>
        <div className="nav-actions">
          <select className="lang-select" aria-label="Choose language" data-testid="select-language" value={language} onChange={e => selectLanguage(e.target.value)}><option>English</option><option>বাংলা</option><option>हिन्दी</option></select>
          <button className="btn" data-testid="button-account-toggle" onClick={toggleAccount}>{signedIn ? 'My DEBI SAKTI' : 'Join / Sign In'}</button>
        </div>
        <button className="mobile-toggle" data-testid="button-mobile-menu" aria-label={menuOpen ? 'Close menu' : 'Open menu'} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={19}/> : <Menu size={19}/>}</button>
      </div>
      {menuOpen && <nav className="mobile-nav" aria-label="Mobile navigation">
        {[...navItems, ['Satsang','/community'], ['Devis','/devis'], ['Sacred Sites','/sacred-sites'], ['Shop','/shop'], ['My DEBI SAKTI','/account']].map(([name, href],i) => <Link key={href} onClick={() => setMenuOpen(false)} href={href} data-testid={`mobile-link-${name.toLowerCase().replaceAll(' ','-')}`}>{navTranslations[language]?.[i]||name}</Link>)}
        <label className="data-note">Language
          <select className="select-field" value={language} onChange={e => selectLanguage(e.target.value)}><option>English</option><option>বাংলা</option><option>हिन्दी</option></select>
        </label>
      </nav>}
    </header>
    {children}
    <Footer/>
  </div></LanguageContext.Provider>;
}

function Footer() {
  return <footer className="footer"><div className="wrap">
    <div className="footer-grid">
      <div><img src={logo} alt="DEBI SAKTI — The Divine Within" style={{width:150,background:'#fffaf1',borderRadius:4}}/><p>One Shakti. Many forms. A living connection.<br/>A digital cultural platform for discovering and preserving living traditions.</p><span className="data-note" style={{color:'#d9c9c9'}}>Prototype · sample information, not official institutional listings</span></div>
      <div><h4>Discover</h4><p><Link href="/devis">Devi traditions</Link><br/><Link href="/sacred-sites">Sacred sites</Link><br/><Link href="/temples">Temple network</Link><br/><Link href="/gallery">Stories & gallery</Link></p></div>
      <div><h4>Participate</h4><p><Link href="/puja-seva">Puja & Seva</Link><br/><Link href="/events">Events</Link><br/><Link href="/practitioners">Practitioners</Link><br/><Link href="/shop">Curated offerings</Link></p></div>
      <div><h4>About</h4><p><Link href="/about">Our approach</Link><br/><Link href="/help">Help centre</Link><br/><Link href="/contact">Contact</Link><br/><Link href="/admin">Prototype admin</Link></p></div>
    </div>
    <div className="footer-bottom"><span>© 2026 DEBI SAKTI · Frontend product prototype</span><span>Respecting many traditions, sources and community experiences.</span></div>
  </div></footer>;
}

function Home() {
  const language=useLanguage();
  const translated = language!=='English';
  return <>
    <section className="hero"><div className="wrap"><div className="hero-content">
      <div className="eyebrow">{translated?'Living traditions · জীবন্ত ঐতিহ্য · जीवंत परंपराएँ':'A digital home for living traditions'}</div>
      <h1>{language==='বাংলা'?<>এক শক্তি।<br/>অনেক রূপ।<br/>এক জীবন্ত সংযোগ।</>:language==='हिन्दी'?<>एक शक्ति।<br/>अनेक रूप।<br/>एक जीवंत जुड़ाव।</>:<>ONE SHAKTI.<br/>MANY FORMS.<br/>A LIVING CONNECTION.</>}</h1>
      <p>{language==='বাংলা'?'দেবী ঐতিহ্য, পবিত্র স্থান, মন্দির, উৎসব ও অংশগ্রহণের অর্থপূর্ণ পথ আবিষ্কার করুন — ভারত থেকে সারা বিশ্বে।':language==='हिन्दी'?'देवी परंपराओं, पवित्र स्थलों, मंदिरों, उत्सवों और भागीदारी के सार्थक तरीकों को भारत से दुनिया तक जानें।':'Discover Devi traditions, sacred sites, temples, festivals, practitioners and meaningful ways to participate — from India to the world.'}</p>
      <div className="hero-ctas"><Link className="btn" href="/devis" data-testid="button-explore-devi">{language==='বাংলা'?'দেবী অন্বেষণ':language==='हिन्दी'?'देवी को जानें':'EXPLORE DEVI'} <ArrowRight size={16}/></Link><Link className="btn btn-outline" href="/sacred-sites" data-testid="button-discover-sites">{language==='বাংলা'?'পবিত্র স্থান আবিষ্কার':language==='हिन्दी'?'पवित्र स्थल खोजें':'DISCOVER SACRED SITES'}</Link></div>
      <div className="hero-note"><span>দেবী শক্তি</span><span>·</span><span>देवी शक्ति</span><span>·</span><span>The Divine Within</span></div>
    </div></div></section>
    <section className="section"><div className="wrap pillars">
      {['Discover','Connect','Participate','Experience','Preserve'].map((x,i)=><div key={x} className="pillar"><strong>0{i+1} / {x}</strong><p>{['Meet traditions across regions','Find places, people and practice','Join meaningful cultural moments','Be present wherever you are','Keep living knowledge in view'][i]}</p></div>)}
    </div></section>
    <section className="event-feature"><div className="event-inner"><div className="event-copy">
      <span className="event-label">Featured gathering · Sample event</span><h2>DEBI SAKTI<br/>KALI PUJA 2026</h2>
      <p>A Living Kali Puja Experience from Kalighat, Kolkata<br/><strong>Connecting Devotees Across the World</strong></p>
      <p className="data-note" style={{color:'#d9c7c8'}}>At The Hindu Mission, Kalighat — adjacent to Kalighat Temple.</p>
      <div className="mini-actions"><Link className="btn" href={eventPath} data-testid="button-join-kali-puja">JOIN KALI PUJA</Link><Link className="btn btn-outline" style={{color:'#f9eddf',borderColor:'#cda9b4'}} href="/puja-seva" data-testid="button-book-puja">BOOK A PUJA</Link><Link className="btn btn-outline" style={{color:'#f9eddf',borderColor:'#cda9b4'}} href={`${eventPath}/live`} data-testid="button-watch-live"><Play size={14}/> WATCH LIVE</Link></div>
    </div><div className="event-visual" role="img" aria-label="Kali Puja preparations"></div></div></section>
    <section className="section"><div className="wrap">
      <div className="section-head"><div><div className="eyebrow">Explore Devi</div><h2>Many names. Many living traditions.</h2></div><Link className="btn-quiet" href="/devis" data-testid="link-all-devis">View all Devis <ArrowRight size={15}/></Link></div>
      <div className="grid grid-4">{devis.map((name,i)=><Link key={name} href={`/devis/${name.toLowerCase().replaceAll(' ','-')}`} className="card devi-card" style={{'--media':`linear-gradient(135deg,${['#713452','#84566b','#633d56','#9b6674'][i%4]},#321a2c)`} as React.CSSProperties} data-testid={`card-devi-${name.toLowerCase()}`}><div><span className="event-label">Devi tradition</span><h3>{name}</h3></div></Link>)}</div>
    </div></section>
    <section className="section soft"><div className="wrap split"><div className="editorial-photo" role="img" aria-label="Historic temple corridor"></div><div><div className="eyebrow">Places with meaning</div><h2 className="serif" style={{fontSize:'clamp(2rem,4vw,3.2rem)',fontWeight:500,color:'#421a2e'}}>Sacred sites and temples are connected — and distinct.</h2><p style={{color:'#6e6063',lineHeight:1.8}}>Explore sacred geographies, regional accounts and temple communities with clear context. Where traditions differ, we make room for more than one telling.</p><div className="mini-actions"><Link className="btn" href="/sacred-sites">EXPLORE SACRED SITES</Link><Link className="btn btn-outline" href="/temples">TEMPLE NETWORK</Link></div></div></div></section>
    <section className="section"><div className="wrap"><div className="section-head"><div><div className="eyebrow">Temple network</div><h2>Places of worship, in context.</h2></div><Link className="btn-quiet" href="/temples" data-testid="link-temple-directory">Explore temples <ArrowRight size={15}/></Link></div><Listing items={entities.temples} compact/></div></section>
    <section className="section soft"><div className="wrap"><div className="section-head"><div><div className="eyebrow">Puja & Seva</div><h2>Ways to take part with care.</h2></div><Link className="btn-quiet" href="/puja-seva">Browse services <ArrowRight size={15}/></Link></div><Listing items={entities.services} compact/></div></section>
    <section className="section"><div className="wrap split"><div><div className="eyebrow">Practitioner network</div><h2 className="serif" style={{fontSize:'3rem',fontWeight:500,color:'#421a2e'}}>Knowledge held in practice.</h2><p style={{lineHeight:1.8,color:'#6e6063'}}>Find practitioners by role, tradition, language and location. Platform verification is a future workflow demonstration; it is not government certification or scientific validation.</p><div className="grid grid-2">{['Sebayet','Pujari','Purohit','Panda','Devi Upasak','Yagya / Havan'].map(t=><span className="tag" key={t}>{t}</span>)}</div><Link className="btn" style={{marginTop:25}} href="/practitioners">MEET PRACTITIONERS</Link></div><div className="story-card"><span className="tag"><ShieldCheck size={12}/> Demo verification</span><h3 className="serif">A clear distinction matters.</h3><p>Verified, affiliated, partner and featured are different concepts. Sample profiles are labelled as such and do not imply institutional endorsement.</p><Link className="btn-quiet" href="/about">Our information principles <ArrowRight size={14}/></Link></div></div></section>
    <section className="section soft"><div className="wrap"><div className="section-head"><div><div className="eyebrow">Festivals & events</div><h2>Come together across distance.</h2></div><Link className="btn-quiet" href="/events">All events <ArrowRight size={14}/></Link></div><Listing items={[{name:'DEBI SAKTI Kali Puja 2026',subtitle:'The Hindu Mission, Kalighat · Sample event',href:eventPath,type:'Event',image:'/visuals/event-lights.jpg',tag:'Featured'},...['Durga Puja','Navaratri'].map(name=>({name,subtitle:'Regional celebrations · Explore traditions',href:'/events',type:'Festival'}))]}/></div></section>
    <section className="section"><div className="wrap split"><div className="detail-art"><div><span className="event-label">Live & virtual</span><h2>Keep a place<br/>in the moment.</h2></div></div><div><div className="eyebrow">Experience together</div><h2 className="serif" style={{fontSize:'2.8rem',fontWeight:500,color:'#421a2e'}}>Present, wherever you are.</h2><p style={{lineHeight:1.8,color:'#6e6063'}}>Follow a simulated live programme, share a prayer for moderation, and see how people gather from different cities around the world.</p><div className="mini-actions"><Link className="btn" href={`${eventPath}/live`}>ENTER LIVE EXPERIENCE</Link><Link className="btn btn-outline" href={eventPath}>EVENT DETAILS</Link></div></div></div></section>
    <section className="section soft"><div className="wrap"><div className="section-head"><div><div className="eyebrow">Stories & traditions</div><h2>Knowledge is a living inheritance.</h2></div><Link className="btn-quiet" href="/gallery">Explore the gallery <ArrowRight size={14}/></Link></div><Listing items={entities.stories}/></div></section>
    <section className="section"><div className="wrap"><div className="section-head"><div><div className="eyebrow">Curated offerings · Receive</div><h2>Objects for practice and memory.</h2></div><Link className="btn-quiet" href="/shop">Visit the shop <ArrowRight size={14}/></Link></div><div className="grid grid-3">{['Puja Essentials','Books & Knowledge','Traditional & Cultural'].map((x,i)=><Link className="card" href="/shop" key={x}><div className="card-body"><span className="eyebrow">Curated collection 0{i+1}</span><h3>{x}</h3><p>Explore a considered selection of cultural and devotional offerings.</p><span className="btn-quiet">Explore collection <ArrowRight size={14}/></span></div></Link>)}</div></div></section>
    <section className="section" style={{background:'#eadde0'}}><div className="wrap split"><div><div className="eyebrow">Your journey, gathered</div><h2 className="serif" style={{fontSize:'2.8rem',fontWeight:500,color:'#421a2e'}}>Keep your DEBI SAKTI journey in one place.</h2><p>Save sacred places, follow traditions, participate in events and keep personal moments together.</p><Link className="btn" href="/account">BECOME A DEBI SAKTI MEMBER <ArrowRight size={15}/></Link></div><div><div className="notice">Demo account state is stored only in this browser. This prototype does not provide production authentication or payment.</div></div></div></section>
  </>;
}

function Listing({ items, compact=false }: {items: typeof directory; compact?:boolean}) {
  return <div className={`grid ${compact?'grid-2':'grid-3'}`}>{items.map((item,i)=><Link className="card" href={item.href} key={`${item.name}-${i}`} data-testid={`card-listing-${item.name.toLowerCase().replaceAll(' ','-')}`}>
    {item.image && <div className="card-media" style={{backgroundImage:`url(${item.image})`}}/>}
    <div className="card-body"><span className="eyebrow">{item.type}</span><h3>{item.name}</h3><p>{item.subtitle}</p><div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>{item.tag&&<span className="tag">{item.tag}</span>}<span className="btn-quiet">Explore <ArrowRight size={14}/></span></div></div>
  </Link>)}</div>;
}

const descriptors: Record<string,{title:string;intro:string;items?:typeof directory;kind?:string}> = {
  '/discover':{title:'Discover',intro:'A starting point for exploring Devi traditions, sacred sites, temples, events and stories.',items:directory},
  '/devis':{title:'Devi traditions',intro:'Explore regional traditions and the many names and forms of Devi. Content is sample and source-aware.',items:directory.filter(x=>x.type==='Devi')},
  '/sacred-sites':{title:'Sacred sites',intro:'Explore sacred geographies and their living traditions. Site classification and traditional accounts may vary by source.',items:directory.filter(x=>x.type==='Sacred Site')},
  '/temples':{title:'Temple network',intro:'Discover temple listings as distinct entities from sacred sites. Sample profiles are not official institutional listings.',items:entities.temples},
  '/practitioners':{title:'Practitioner network',intro:'Find practitioner roles and traditions. Demo verification does not imply government certification or institutional endorsement.',items:entities.practitioners},
  '/puja-seva':{title:'Puja & Seva',intro:'Explore sample temple puja, personal spiritual services and traditional practices. No guaranteed outcomes are claimed.',items:entities.services},
  '/events':{title:'Festivals & events',intro:'Gatherings, seasonal events and festival traditions from communities near and far.',items:[directory[3],{name:'Durga Puja',subtitle:'Bengal and beyond · Explore regional traditions',href:'/events',type:'Festival'}, {name:'Navaratri',subtitle:'Many regions, many ways of gathering',href:'/events',type:'Festival'}]},
  '/gallery':{title:'Stories & gallery',intro:'An editorial collection of places, practices, festival moments and community memories.',items:[...entities.stories,directory[1],directory[3]]},
  '/shop':{title:'Curated offerings',intro:'A secondary marketplace prototype for devotional, cultural and knowledge-based products.',items:entities.products},
};

function PageIntro({title, intro}:{title:string;intro:string}) {
  return <div className="page-hero"><div className="wrap"><div className="eyebrow">DEBI SAKTI · Explore</div><h1>{title}</h1><p>{intro}</p><span className="data-note">Sample / demo information for product demonstration</span></div></div>;
}

function DirectoryPage({path}:{path:string}) {
  const content=descriptors[path]||descriptors['/discover'];
  const [search,setSearch]=useState('');
  const [category,setCategory]=useState('All');
  const items=useMemo(()=>content.items?.filter(item=>(item.name+' '+item.subtitle).toLowerCase().includes(search.toLowerCase())&&(category==='All'||item.type===category))||[],[content.items,search,category]);
  return <><PageIntro title={content.title} intro={content.intro}/><section className="section"><div className="wrap content-layout">
    <aside className="filter-box"><span className="eyebrow">Refine discovery</span><label htmlFor="directory-search">Search</label><input id="directory-search" className="field" placeholder="Name, place, tradition…" value={search} onChange={e=>setSearch(e.target.value)} data-testid="input-directory-search"/><label htmlFor="directory-category">Category</label><select id="directory-category" className="select-field" value={category} onChange={e=>setCategory(e.target.value)} data-testid="select-directory-category"><option>All</option>{[...new Set(content.items?.map(i=>i.type)||[])].map(x=><option key={x}>{x}</option>)}</select><label>Place</label><select className="select-field" data-testid="select-directory-location"><option>All locations</option><option>West Bengal</option><option>Kolkata</option></select><p className="data-note">Filters apply to sample content.</p></aside>
    <div><div className="section-head"><div><span className="eyebrow">{items.length} sample results</span><h2 style={{fontSize:'1.8rem'}}>Explore at your pace</h2></div><Link className="btn-quiet" href="/search"><Search size={15}/> Global search</Link></div>{items.length?<Listing items={items}/>:<div className="story-card"><h3>No sample listings match</h3><p>Try another search or category.</p><button className="btn-outline btn" onClick={()=>{setSearch('');setCategory('All');}}>CLEAR FILTERS</button></div>}</div>
  </div></section></>;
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
  const profile=entities.practitioners.find(item=>item.href===path);
  const title=site?'Kalighat':temple?(isTarakeswar?'Tarakeswar Temple':'Kalighat Temple'):devi?(isDurga?'Durga':slugTitle):practitioner?(profile?.name||slugTitle):'Tradition detail';
  const savedKind=site?'Sacred Site':temple?'Temple':practitioner?'Practitioner':'Devi';
  const [saved,setSaved]=useState(()=>readSavedRecords().some(item=>item.href===path));
  const toggleSaved=()=>{
    const current=readSavedRecords();
    const next=saved?current.filter(item=>item.href!==path):[...current,{href:path,name:title,kind:savedKind}];
    localStorage.setItem('debi-saved-items',JSON.stringify(next));
    setSaved(!saved);
  };
  const intro=site?'A sacred site in Kalighat, Kolkata. Traditional accounts and classifications are presented with context.':isTarakeswar?'A sample parent temple record with a historic Kali Temple within its complex.':isKalighatTemple?'A sample temple record within The Hindu Mission premises, distinct from the Kalighat sacred-site record.':practitioner?'A sample practitioner profile. Demo verification does not imply government certification or institutional endorsement.':temple?'A sample temple profile, presented separately from related sacred-site records.':'Explore this tradition through overview, regional practice and related places.';
  return <><PageIntro title={title} intro={intro}/>
    <section className="section">
      <div className="wrap detail-banner">
        <div>
          <span className="tag">{site?'Sacred site':practitioner?'Practitioner profile':'Sample listing'} · {site?'Traditional account':'Demo information'}</span>
          {practitioner&&<p className="tag"><ShieldCheck size={13}/> DEMO VERIFICATION · SAMPLE PROFILE</p>}
          <h2 className="serif" style={{fontSize:'2.7rem',fontWeight:500,color:'#421a2e'}}>{site?'A place held in many accounts':temple?'Temple and site, clearly connected':practitioner?'Practice, knowledge and service':'A living tradition, many expressions'}</h2>
          <p style={{lineHeight:1.8,color:'#6e6063'}}>This prototype distinguishes platform information, traditional accounts, source-based information, regional belief and community experience. Specific classifications and associations can differ between sources and traditions.</p>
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
          <h2 className="serif" style={{fontSize:'2rem'}}>{practitioner?'A sample profile, clearly labelled':'Tradition, place and practice'}</h2>
          <p style={{lineHeight:1.8,color:'#685a5e'}}>{practitioner?`${title} · ${profile?.type||'Practitioner'} · Bengali, Hindi · Kolkata, West Bengal. Sample expertise: Devi Puja and traditional observances. Availability is illustrative only.`:'Stories around sacred places have been carried through regional practice, texts and community memory. DEBI SAKTI aims to show these alongside their sources and points of difference.'}</p>
          {practitioner&&<div className="mini-actions"><Link className="btn" href="/puja-seva">VIEW SAMPLE SERVICES</Link><Link className="btn btn-outline" href="/contact">ENQUIRE</Link></div>}
        </div>
        <div>
          <span className="eyebrow">Relationships</span><h2 className="serif" style={{fontSize:'2rem'}}>Connected records</h2>
          {isTarakeswar?<div className="story-card"><span className="tag">Parent / Main Temple</span><h3>Tarakeswar Temple</h3><p>The main temple record contains related places within its complex.</p><div style={{borderLeft:'2px solid #b09463',paddingLeft:16,marginTop:18}}><span className="tag">Within Complex</span><h3>Historic Kali Temple</h3><p>A historic Kali Temple within Tarakeswar Temple complex.</p></div></div>
          :isKalighatTemple?<div className="story-card"><span className="tag">Temple record · sample</span><h3>Kalighat Temple</h3><p>The sample temple record is distinct from the Kalighat sacred-site record and reflects the old Kali Temple maintained on The Hindu Mission premises.</p><Link className="btn-quiet" href="/sacred-sites/kalighat">View related sacred site <ArrowRight size={14}/></Link></div>
          :site?<div className="story-card"><span className="tag">Separate entity</span><h3>Kalighat Temple</h3><p>A related temple record is distinct from the sacred site record.</p><Link className="btn-quiet" href="/temples/kalighat-temple">Browse temple record <ArrowRight size={14}/></Link></div>
          :practitioner?<div className="story-card"><span className="tag">Affiliation · sample</span><h3>Temple association</h3><p>Sample association only. Affiliation does not imply institutional endorsement or authorization.</p><Link className="btn-quiet" href="/temples">Explore temple network <ArrowRight size={14}/></Link></div>
          :<div className="story-card"><span className="tag">Related site</span><h3>Kalighat</h3><p>A connected sacred-site record, kept separate from temple profiles.</p><Link className="btn-quiet" href="/sacred-sites/kalighat">View sacred site <ArrowRight size={14}/></Link></div>}
        </div>
      </div>
    </section>
    <section className="section"><div className="wrap grid grid-3"><div className="card"><div className="card-body"><span className="eyebrow">Festivals</span><h3>Seasonal observances</h3><p>Festival details are sample and should be confirmed with relevant institutions.</p><Link className="btn-quiet" href="/events">Explore events <ArrowRight size={14}/></Link></div></div><div className="card"><div className="card-body"><span className="eyebrow">Puja & Seva</span><h3>Participate with care</h3><p>Explore sample services and demo booking journeys.</p><Link className="btn-quiet" href="/puja-seva">View services <ArrowRight size={14}/></Link></div></div><div className="card"><div className="card-body"><span className="eyebrow">Sources & references</span><h3>Source-aware content</h3><p>Traditional accounts, source-based information and community experiences should remain distinguishable.</p><span className="tag">Under review · Prototype</span></div></div></div></section>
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
    <div className="form-card">{complete?<><span className="tag"><Check size={13}/> DEMO CONFIRMED</span><h2 className="serif">Your sample booking is ready.</h2><p className="data-note">Booking Reference · {reference}</p><p>Service: {service} · Temple: {temple} · Date: {bookingDate} · Time: {bookingTime} · Participant: {name||'Guest'} · Amount: ₹1,501 · Status: Demo confirmed</p><Link className="btn" href="/account">VIEW IN MY DEBI SAKTI</Link></>:<><div className="eyebrow">Step {step+1} of 7</div><h2 className="serif" style={{fontWeight:500}}>{steps[step]}</h2>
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
  const [message,setMessage]=useState('');
  const [sent,setSent]=useState(false);
  const [prayerError,setPrayerError]=useState('');
  const [amount,setAmount]=useState('1001');
  const [path,setPath]=useState('');
  const [interest,setInterest]=useState('');
  const [submitted,setSubmitted]=useState(false);
  const ids=['about','venue','schedule','participate','viksha','sponsorship','advertising','corpus','live','prayer','announcements','faq'];
  const titleMap=['About','Venue','Schedule','Participate','Puja Viksha','Sponsorship','Advertisement','Corpus information','Live','Prayer / Message','Announcements','FAQs'];
  const tribute=['501','1001','2501','5001','10001'];
  return <>
    <section className="page-hero" style={{background:'#4a1730',color:'#fff4e9'}}><div className="wrap"><span className="event-label">Flagship event · Sample / demo details</span><h1 style={{color:'#fff4e9'}}>DEBI SAKTI<br/>KALI PUJA 2026</h1><p style={{color:'#e7d5d5',fontSize:'1.1rem'}}>A Living Kali Puja Experience from Kalighat, Kolkata<br/><strong>Connecting Devotees Across the World</strong></p><div className="mini-actions"><Link className="btn" href="#participate">JOIN KALI PUJA</Link><Link className="btn btn-outline" style={{color:'#fff',borderColor:'#cfb2bb'}} href="/puja-seva">BOOK A PUJA</Link><Link className="btn btn-outline" style={{color:'#fff',borderColor:'#cfb2bb'}} href={`${eventPath}/live`}><Play size={14}/> WATCH LIVE</Link></div></div></section>
    <nav className="event-nav"><div className="wrap">{ids.map((id,i)=><a href={`#${id}`} key={id}>{titleMap[i]}</a>)}</div></nav>
    <div className="wrap" style={{paddingTop:34}}><div className="notice">Sample event information for prototype demonstration. No official endorsement, partnership, or authorization is implied.</div></div>
    <section id="about" className="section"><div className="wrap split"><div><span className="eyebrow">A gathering across distance</span><h2 className="serif" style={{fontSize:'2.8rem',fontWeight:500,color:'#421a2e'}}>A living Kali Puja experience.</h2><p style={{lineHeight:1.8,color:'#685b5e'}}>An event prototype to show how devotees can discover the programme, take part remotely, follow announcements and share a prayer for moderation.</p></div><div className="editorial-photo" style={{backgroundImage:'url(/visuals/event-lights.jpg)'}}/></div></section>
    <section id="venue" className="section soft"><div className="wrap grid grid-2"><div><span className="eyebrow">Venue · stated accurately</span><h2 className="serif">The Hindu Mission, Kalighat</h2><p>32B, Harish Chatterjee Street,<br/>Kalighat, Kolkata – 700026</p><p>Adjacent to Kalighat Temple. The premises contain an old Kali Temple maintained by The Hindu Mission.</p></div><div className="story-card"><MapPin/><h3>Venue and nearby site are distinct</h3><p>This sample event venue is The Hindu Mission, Kalighat. It is not described as hosted by Kalighat Temple.</p></div></div></section>
    <section id="schedule" className="section"><div className="wrap"><div className="section-head"><div><span className="eyebrow">Programme</span><h2>Gathering, in its own time.</h2></div><span className="tag">Sample schedule</span></div><div className="grid grid-3">{[['09:00','Temple doors & welcome'],['11:30','Puja and community prayers'],['18:30','Evening observance']].map(([time,txt])=><div className="card" key={time}><div className="card-body"><CalendarDays color="#8d174c"/><h3>{time}</h3><p>{txt}</p></div></div>)}</div></div></section>
    <section id="participate" className="section soft"><div className="wrap split"><div><span className="eyebrow">Participate</span><h2 className="serif" style={{fontSize:'2.5rem'}}>Join from wherever you are.</h2><p>Watch the simulated live programme, book a sample Puja & Seva experience or share a message for moderation.</p><Link className="btn" href={`${eventPath}/live`}>OPEN LIVE EXPERIENCE <ArrowRight size={15}/></Link></div><div className="story-card"><Globe2/><h3>Where are you joining from?</h3><p>India · United Kingdom · United States · Bangladesh · Singapore · Australia · Canada · UAE</p><span className="data-note">Sample participation view · not a leaderboard</span></div></div></section>
    <section id="viksha" className="section"><div className="wrap grid grid-2"><div><span className="eyebrow">Event-specific contribution</span><h2 className="serif" style={{fontSize:'2.4rem'}}>Puja Viksha</h2><p>Offer your contribution towards the DEBI SAKTI Kali Puja 2026. This is event-specific and not a recurring membership subscription.</p><div className="notice">Prototype UI only. No real funds are collected or financial claims made.</div></div><div className="form-card"><h3>MAKE A PUJA VIKSHA</h3><div className="grid grid-3">{tribute.map(x=><button key={x} className={`btn ${amount===x?'':'btn-outline'}`} onClick={()=>setAmount(x)} data-testid={`button-viksha-${x}`}>₹{Number(x).toLocaleString('en-IN')}</button>)}</div><label style={{display:'block',marginTop:15}}>Contribute any amount<input className="field" type="number" min="1" placeholder="Enter amount (demo)" onChange={e=>setAmount(e.target.value)} data-testid="input-viksha-amount"/></label><p className="data-note">Selected demo amount: ₹{Number(amount||0).toLocaleString('en-IN')}</p><button className="btn" onClick={()=>setPath('Puja Viksha selection saved in local demo state. No payment taken.')} data-testid="button-make-viksha">CONTINUE · DEMO ONLY</button>{path.startsWith('Puja Viksha')&&<div className="toast-note">{path}</div>}</div></div></section>
    <section id="sponsorship" className="section soft"><div className="wrap"><div className="section-head"><div><span className="eyebrow">Separate pathway</span><h2>Sponsorship</h2><p>Illustrative packages only; not a commercial commitment.</p></div><button className="btn" onClick={()=>setPath('Sponsorship')}>BECOME A PUJA SPONSOR</button></div><div className="grid grid-3">{[['Principal Sponsor','Illustrative lead presence'],['Puja Sponsor','Support a programme element'],['Seva Sponsor','Support event services'],['Cultural Sponsor','Support cultural programme'],['Supporting Sponsor','Contribute event support']].map(([name,desc],i)=><div className="card" key={name}><div className="card-body"><span className="tag">Example package</span><h3>{name}</h3><p>{desc} · Package details to be confirmed.</p><strong>Indicative · ₹{['1,00,000','51,000','25,000','21,000','11,000'][i]}</strong></div></div>)}</div>{path==='Sponsorship'&&<form className="form-card" onSubmit={e=>{e.preventDefault();setSubmitted(true);}}><h3>Sponsor enquiry</h3><div className="field-row"><input required className="field" placeholder="Organisation / name"/><input required className="field" type="email" placeholder="Email"/></div><button className="btn" style={{marginTop:12}}>SEND DEMO ENQUIRY</button>{submitted&&<span className="toast-note">Enquiry saved in this prototype.</span>}</form>}</div></section>
    <section id="advertising" className="section"><div className="wrap grid grid-2"><div><span className="eyebrow">Commercial placement · Separate from sponsorship</span><h2 className="serif" style={{fontSize:'2.5rem'}}>Advertisement</h2><p>Advertising is a commercial placement enquiry — never a contribution or Puja Viksha.</p><button className="btn" onClick={()=>setPath('Advertisement')}>ADVERTISE WITH DEBI SAKTI</button></div><div className="form-card"><h3>Advertising enquiry journey</h3><label>Choose placement<select className="select-field" value={interest} onChange={e=>setInterest(e.target.value)} data-testid="select-ad-placement"><option value="">Select placement</option>{['Event Website','Live Page','Digital Programme','Social Media','Video Placement','Event Material','Other Approved Placement'].map(x=><option key={x}>{x}</option>)}</select></label><label>Format<select className="select-field"><option>Choose after placement</option><option>Display</option><option>Video</option><option>Editorial listing</option></select></label><label>Duration<select className="select-field"><option>Choose duration</option><option>Event period</option><option>One week</option></select></label><label>Advertiser name<input className="field" placeholder="Organisation"/></label><label>Creative file<input className="field" type="file" accept="image/*,.pdf"/></label><button className="btn" onClick={()=>setSubmitted(true)} data-testid="button-submit-ad">SUBMIT FOR APPROVAL</button>{submitted&&<div className="toast-note">Submitted for review in local prototype. Nothing is automatically published.</div>}</div></div></section>
    <section id="corpus" className="section soft"><div className="wrap grid grid-2"><div><span className="eyebrow">External referral · Not collected here</span><h2 className="serif" style={{fontSize:'2.3rem'}}>Corpus Fund for Renovation & Development of Temples and Spiritual Sites</h2><p>Your contribution can support the preservation, renovation and development of temples and spiritual sites.</p><p><strong>Current intended utilisation: The Hindu Mission, Kalighat.</strong></p></div><div className="form-card"><div className="notice">DEBI SAKTI DOES NOT COLLECT THIS CORPUS DONATION. No amount is requested, entered, stored or receipted here.</div><p>DEBI SAKTI → Corpus Fund Information → Vikshu Foundation Website → Corpus Donation</p><a className="btn" href="https://www.vikshufoundation.com" target="_blank" rel="noreferrer" data-testid="link-corpus-external">SUPPORT THE CORPUS <ArrowRight size={15}/></a></div></div></section>
    <section id="live" className="section"><div className="wrap split"><div><span className="eyebrow">Simulated live</span><h2 className="serif">Watch from anywhere.</h2><p>Sample live player and programme. Future streaming provider integration is not included.</p><Link className="btn" href={`${eventPath}/live`}>OPEN LIVE PAGE</Link></div><div className="live-screen"><div><span className="tag"><span className="live-dot"/>LIVE NOW · SIMULATED</span><h3 className="serif">Evening observance</h3><p>Next: Community prayers · 18:30</p><span className="data-note" style={{color:'#eee'}}>Global participation preview · no live count shown</span></div></div></div></section>
    <section id="prayer" className="section soft"><div className="wrap grid grid-2"><div><span className="eyebrow">Moderated community messages</span><h2 className="serif">Send a prayer / message</h2><p>Message entry is stored in this browser only as a moderation demo. Nothing is sent to a live service.</p></div><form className="form-card" onSubmit={e=>{e.preventDefault();const data=new FormData(e.currentTarget);try{queueModerationEntry({kind:'Prayer message',name:String(data.get('name')||''),country:String(data.get('country')||''),city:String(data.get('city')||''),message:String(data.get('message')||'')});setSent(true);setPrayerError('');}catch{setPrayerError('This browser could not store the moderation demo. Nothing was sent.');}}}><label>Name<input name="name" className="field" required placeholder="Your name"/></label><div className="field-row"><label>Country<input name="country" className="field" required placeholder="Country"/></label><label>City<input name="city" className="field" placeholder="City"/></label></div><label>Message<textarea name="message" className="textarea" required value={message} onChange={e=>setMessage(e.target.value)} maxLength={280} placeholder="Share a short prayer or message"/></label><button className="btn" data-testid="button-send-prayer">SUBMIT FOR MODERATION</button>{sent&&<div className="toast-note" data-testid="status-prayer">Saved locally as “Pending Moderation” · not sent to a live service.</div>}{prayerError&&<p className="toast-note" role="alert">{prayerError}</p>}</form></div></section>
    <section id="announcements" className="section"><div className="wrap"><span className="eyebrow">Announcements · Sample</span><h2 className="serif">Updates from the gathering</h2><div className="story-card"><span className="tag">Sample update</span><h3>Programme details will be shared here.</h3><p>Updates shown in this prototype are illustrative and not official event notices.</p></div></div></section>
    <section id="faq" className="section soft"><div className="wrap"><span className="eyebrow">Helpful context</span><h2 className="serif">Frequently asked</h2><div className="grid grid-2"><div className="story-card"><h3>Is this a real payment?</h3><p>No. This is a frontend prototype with no real transactions.</p></div><div className="story-card"><h3>Is the event hosted by Kalighat Temple?</h3><p>The sample venue is The Hindu Mission, Kalighat, adjacent to Kalighat Temple.</p></div></div></div></section>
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
  const categoryTypes:Record<string,string[]>={'Devis':['Devi'],'Sacred Sites':['Sacred Site'],'Temples':['Temple'],'Puja & Seva':['Service'],'Practitioners':['Pujari','Sebayet','Devi Upasak'],'Festivals & Events':['Event','Festival'],'Gallery':['Story','Reading'],'Shop':['Puja Essentials','Books & Knowledge','Traditional & Cultural']};
  const results=searchIndex.filter(item=>(item.name+' '+item.subtitle+' '+item.type).toLowerCase().includes(query.toLowerCase())&&(category==='All'||categoryTypes[category]?.includes(item.type)));
  return <><PageIntro title="Search DEBI SAKTI" intro="Search across Devi traditions, sacred sites, temples, services, events and stories. Results use local sample data."/><section className="section"><div className="wrap" style={{maxWidth:900}}><div style={{position:'relative'}}><Search style={{position:'absolute',left:15,top:15,color:'#8d174c'}}/><input className="field" style={{paddingLeft:46,fontSize:'1.05rem'}} value={query} onChange={e=>setQuery(e.target.value)} placeholder="What are you looking for?" data-testid="input-global-search"/></div><div className="section-head" style={{marginTop:26}}><span className="eyebrow">{results.length} matching sample results</span><select className="select-field" style={{maxWidth:200}} value={category} onChange={e=>setCategory(e.target.value)} data-testid="select-search-category"><option value="All">All categories</option>{categories.filter(x=>x!=='Discover').map(x=><option key={x}>{x}</option>)}</select></div>{results.length?<Listing items={results}/>:<div className="story-card"><h3>No results yet</h3><p>Try a different phrase or browse the directories.</p><Link className="btn" href="/discover">DISCOVER</Link></div>}</div></section></>;
}

function GalleryPage() {
  const [category,setCategory]=useState('All');
  const items=galleryItems.filter(item=>category==='All'||item.type===category);
  return <><PageIntro title="Stories & gallery" intro="An editorial collection of places, practices, festival moments and community memories."/><section className="section"><div className="wrap"><div className="section-head"><div><span className="eyebrow">Curated visual stories</span><h2>Moments held in culture and place</h2></div><label>Explore by category<select className="select-field" value={category} onChange={e=>setCategory(e.target.value)} data-testid="select-gallery-category"><option>All</option>{['Devis','Temples','Sacred Sites','Festivals','Events','Practitioners'].map(x=><option key={x}>{x}</option>)}</select></label></div><Listing items={items}/></div></section></>;
}

function EventListPage(){ return <DirectoryPage path="/events"/>; }

function AccountPage() {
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
        :tab==='Events'?<div className="story-card"><span className="tag">Event discovery · sample</span><h3>DEBI SAKTI Kali Puja 2026</h3><p>No event registration is recorded in this prototype.</p><Link className="btn" href={eventPath}>VIEW EVENT</Link></div>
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
  const notes=['Your Puja booking is confirmed.','Kali Puja 2026 begins soon.','A temple you saved has a new event.','Your prayer message was approved.'];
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
  let title='About DEBI SAKTI',intro='A digital cultural platform for discovering, connecting with, participating in, experiencing and preserving living Devi Shakti traditions.';
  if(path==='/about'){title='One Shakti. Many forms. A living connection.';}
  if(path==='/help'){title='Help centre';intro='Find your way through the prototype journeys and understand what is simulated.';}
  if(path==='/contact'){title='Contact';intro='Share a question or prototype feedback. This demo form is not connected to a live inbox.';}
  if(path==='/cart'){title='Your cart';intro='A local cart demonstration. No real products are purchased.';}
  if(path==='/checkout'){title='Checkout · Demo';intro='Prototype checkout only. No real payment or order settlement.';}
  return <><PageIntro title={title} intro={intro}/><section className="section"><div className="wrap">
    {path==='/contact'||path==='/help'?<div className="grid grid-2"><form className="form-card" onSubmit={e=>{e.preventDefault();setNotice('Demo form complete. Your message was not sent or stored.');}}><h2 className="serif">{path==='/help'?'Ask for help':'Write to the team'}</h2><p className="data-note">Prototype only · nothing is sent to a live inbox.</p><label>Name<input required className="field" placeholder="Your name"/></label><label>Email<input required className="field" type="email" placeholder="you@example.com"/></label><label>Message<textarea required className="textarea" placeholder="How can we help?"/></label><button className="btn">SEND DEMO MESSAGE</button>{notice&&<p className="toast-note">{notice}</p>}</form><div className="story-card"><span className="eyebrow">Prototype note</span><h3>We're building with care.</h3><p>Content is sample data. Verification badges and booking/payment states are demonstrations only.</p><Link className="btn-quiet" href="/about">Read our approach <ArrowRight size={14}/></Link></div></div>
    :path==='/cart'?<div className="grid grid-2"><div className="form-card"><h2 className="serif">Sample cart</h2>{cart.length?cart.map(item=><div className="result-row" key={item.href}><div><strong>{item.name}</strong><p>₹{item.price.toLocaleString('en-IN')} each · quantity {item.quantity}</p></div><div className="mini-actions"><button className="btn-quiet" onClick={()=>updateQuantity(item.href,-1)} aria-label={`Remove one ${item.name}`}>−</button><button className="btn-quiet" onClick={()=>updateQuantity(item.href,1)} aria-label={`Add one ${item.name}`}>+</button></div></div>):<div className="story-card"><h3>Your cart is empty</h3><p>Browse the sample catalogue to add an item.</p><Link className="btn" href="/shop">BROWSE SHOP</Link></div>}</div><div className="form-card"><h3>Cart summary</h3><p>Items: {cartCount}</p><p>Demo subtotal: ₹{cartTotal.toLocaleString('en-IN')}</p>{cart.length?<Link className="btn" href="/checkout">CONTINUE TO DEMO CHECKOUT</Link>:<button className="btn" disabled>CONTINUE TO DEMO CHECKOUT</button>}{notice&&<p className="toast-note">{notice}</p>}</div></div>
    :path==='/checkout'?<form className="form-card" style={{maxWidth:650}} onSubmit={placeDemoOrder}><div className="notice"><strong>DEMO CHECKOUT</strong> · No real payment is collected and no personal details are requested or stored.</div><h2 className="serif">Review your sample order</h2>{cart.length?cart.map(item=><p key={item.href}>{item.name} × {item.quantity} · ₹{(item.price*item.quantity).toLocaleString('en-IN')}</p>):<p>Your sample cart is empty.</p>}<p><strong>Demo subtotal · ₹{cartTotal.toLocaleString('en-IN')}</strong></p><label className="result-row"><input type="checkbox" checked={checkoutAcknowledged} onChange={e=>setCheckoutAcknowledged(e.target.checked)}/> I understand this is a demo order; no purchase or payment is processed.</label><button className="btn" disabled={!cart.length||!checkoutAcknowledged}>PLACE DEMO ORDER</button>{notice&&<p className="toast-note" role="status">{notice} {notice.includes('DSK-ORDER-')&&<Link href="/account"> View in My DEBI SAKTI</Link>}</p>}</form>
    :<div className="grid grid-2"><div className="story-card"><span className="eyebrow">Information discipline</span><h3>Respecting many traditions.</h3><p>We distinguish verified platform information, traditional accounts, source-based information, regional belief, community experience and content under review.</p></div><div className="form-card"><h3>Explore the prototype</h3><div className="menu-list"><Link href="/discover">Discover traditions</Link><Link href="/events">Upcoming events</Link><Link href="/about">About the platform</Link><Link href="/admin">Admin prototype</Link></div></div></div>}
  </div></section></>;
}

type AdminRecord={id:string;name:string;status:string};
const adminModules=['Overview','Devis','Sacred Sites','Temples','Practitioners','Services / Puja / Viksha','Festivals','Events','Bookings','Payments','Media','Users / Roles','Verification','Content / Stories','Marketplace','Community / Moderation','Notifications','Support','Analytics','Settings'];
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
      <div className="notice">Prototype admin only · local sample data · no user, payment or institutional records are connected.</div>
      <div className="grid grid-4" style={{margin:'22px 0'}}>{[['Modules',adminModules.length-1],['Sample records',Object.values(records).reduce((sum,list)=>sum+list.length,0)],['Approval stages',approvalStatuses.length],['Environment','Demo']].map(([label,value])=><div className="card" key={String(label)}><div className="card-body"><span className="eyebrow">Prototype overview</span><h3>{value}</h3><p>{label}</p></div></div>)}</div>
      <div className="content-layout">
        <aside className="menu-list">{adminModules.map(item=><button className="menu-button" key={item} onClick={()=>{setModule(item);setEditingId('');setDraftName('');setNotice('');}} style={{color:module===item?'#8d174c':''}} data-testid={`button-admin-${item.toLowerCase().replaceAll(/[^a-z0-9]+/g,'-')}`}>{item}</button>)}</aside>
        <div className="form-card">
          <span className="tag">Admin · Demo only</span><h2 className="serif">{module}</h2>
          {module==='Overview'?<><p>Choose a module to view and manage its sample records. Status labels model the proposed review workflow.</p><div className="grid grid-2">{approvalStatuses.map(status=><div className="story-card" key={status}><span className="tag">{status}</span><p>Approval lifecycle stage · sample workflow</p></div>)}</div></>:<>
            {module==='Payments'&&<div className="notice">Payment records are illustrative only. No payment methods, transactions, amounts due or settlement actions are available.</div>}
            {module==='Community / Moderation'&&<div className="story-card" style={{margin:'18px 0'}}><h3>Prayer & message moderation queue</h3><p className="data-note">Local browser demo only · submitted messages are not sent to a live service.</p>{moderationEntries.length?moderationEntries.map(entry=><div className="result-row" key={entry.id}><div><span className="tag">{entry.status}</span><strong>{entry.name} · {entry.country}</strong><p>{entry.message}</p></div><div className="mini-actions"><button className="btn-quiet" onClick={()=>updateModeration(entry.id,'Approved')}>Approve</button><button className="btn-quiet" onClick={()=>updateModeration(entry.id,'Rejected')}>Reject</button></div></div>):<p>No local messages in the queue.</p>}</div>}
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
  if(path==='/sign-in') return <PageIntro title="Sign-in is unavailable in this review build" intro="Public Satsang browsing is available. Posting and administrative actions require a verified Clerk session; this isolated reconstruction does not include the browser sign-in flow."/>;
  if(path==='/community/admin/distribution') return <SatsangDistributionAdmin/>;
  if(path.startsWith('/community')) return <CommunityExperience path={path} platformUserId={null}/>;
  if(path==='/') return <Home/>;
  if(path===eventPath) return <EventPage/>;
  if(path===`${eventPath}/live`) return <LivePage/>;
  if(path==='/search') return <SearchPage/>;
  if(path==='/account') return <AccountPage/>;
  if(path==='/events') return <EventListPage/>;
   if(path==='/gallery') return <GalleryPage/>;
  if(path==='/admin') return <AdminPage/>;
  if(path==='/cart'||path==='/checkout'||path==='/about'||path==='/help'||path==='/contact') return <SimplePage path={path}/>;
   if(path.startsWith('/devis/')||path.startsWith('/sacred-sites/')||path.startsWith('/temples/')||path.startsWith('/practitioners/')) return <DetailPage key={path} path={path}/>;
   if(path.startsWith('/puja-seva/')) {
     return <BookingPage key={path} slug={path.split('/').pop()||'devi-puja'}/>;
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

const routes=['/','/discover','/devis','/devis/durga','/devis/:slug','/sacred-sites','/sacred-sites/kalighat','/sacred-sites/:slug','/temples','/temples/tarakeswar','/temples/:slug','/practitioners','/practitioners/:slug','/puja-seva','/puja-seva/devi-puja','/puja-seva/:slug','/events','/events/debi-sakti-kali-puja-2026','/events/debi-sakti-kali-puja-2026/live','/events/:slug','/gallery','/search','/shop','/shop/:slug','/cart','/checkout','/account','/about','/help','/contact','/admin','/sign-in','/community/admin/distribution','/community','/community/discover','/community/communities','/community/social-connect'];

function Router() {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}><Shell><Switch>{routes.map(path=><Route key={path} path={path}><RouteView path={path.includes(':slug')?location:path}/></Route>)}<Route component={NotFound}/></Switch></Shell></ErrorBoundary>;
}

function App() {
  return <QueryClientProvider client={queryClient}><TooltipProvider><WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}><Router/></WouterRouter><Toaster/></TooltipProvider></QueryClientProvider>;
}

export default App;
