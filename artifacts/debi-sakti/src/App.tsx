import { createContext, useContext, useMemo, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Link, Route, Switch, Router as WouterRouter, useLocation } from 'wouter';
import { ArrowRight, Menu, Search, MapPin, CalendarDays, Play, Heart, ShieldCheck, X, Check, Globe2 } from 'lucide-react';
import { categories, directory, devis, entities, navItems } from './data';

const queryClient = new QueryClient();
const logo = '/brand/debi-sakti-approved-master.jpg';
const eventPath = '/events/debi-sakti-kali-puja-2026';
const LanguageContext = createContext('English');
const useLanguage = () => useContext(LanguageContext);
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
        <nav className="navlinks" aria-label="Main navigation">{navItems.map(([name, href],i) => <Link key={href} href={href} data-testid={`link-nav-${name.toLowerCase().replaceAll(' ','-')}`}>{navTranslations[language]?.[i]||name}</Link>)}</nav>
        <div className="nav-actions">
          <select className="lang-select" aria-label="Choose language" data-testid="select-language" value={language} onChange={e => selectLanguage(e.target.value)}><option>English</option><option>বাংলা</option><option>हिन्दी</option></select>
          <button className="btn" data-testid="button-account-toggle" onClick={toggleAccount}>{signedIn ? 'My DEBI SAKTI' : 'Join / Sign In'}</button>
        </div>
        <button className="mobile-toggle" data-testid="button-mobile-menu" aria-label={menuOpen ? 'Close menu' : 'Open menu'} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={19}/> : <Menu size={19}/>}</button>
      </div>
      {menuOpen && <nav className="mobile-nav" aria-label="Mobile navigation">
        {[...navItems, ['Devis','/devis'], ['Sacred Sites','/sacred-sites'], ['Shop','/shop'], ['My DEBI SAKTI','/account']].map(([name, href],i) => <Link key={href} onClick={() => setMenuOpen(false)} href={href} data-testid={`mobile-link-${name.toLowerCase().replaceAll(' ','-')}`}>{navTranslations[language]?.[i]||name}</Link>)}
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
      <div className="grid grid-4">{devis.slice(0,8).map((name,i)=><Link key={name} href={name==='Durga'?'/devis/durga':'/devis'} className="card devi-card" style={{'--media':`linear-gradient(135deg,${['#713452','#84566b','#633d56','#9b6674'][i%4]},#321a2c)`} as React.CSSProperties} data-testid={`card-devi-${name.toLowerCase()}`}><div><span className="event-label">Devi tradition</span><h3>{name}</h3></div></Link>)}</div>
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
  '/devis':{title:'Devi traditions',intro:'Explore regional traditions and the many names and forms of Devi. Content is sample and source-aware.',items:directory.filter(x=>x.type==='Devi'||x.name==='Durga')},
  '/sacred-sites':{title:'Sacred sites',intro:'Explore sacred geographies and their living traditions. Site classification and traditional accounts may vary by source.',items:[directory[1],directory[2]]},
  '/temples':{title:'Temple network',intro:'Discover temple listings as distinct entities from sacred sites. Sample profiles are not official institutional listings.',items:entities.temples},
  '/practitioners':{title:'Practitioner network',intro:'Find practitioner roles and traditions. Demo verification does not imply government certification or institutional endorsement.',items:[
    {name:'Pujari · Kalighat tradition',subtitle:'Bengali · Kolkata, West Bengal',href:'/practitioners',type:'Sample profile',tag:'Demo verification'},
    {name:'Yagya / Havan Practitioner',subtitle:'Hindi, English · West Bengal',href:'/practitioners',type:'Sample profile',tag:'Sample listing'},
    {name:'Devi Upasak',subtitle:'Regional tradition · Enquire for details',href:'/practitioners',type:'Sample profile',tag:'Sample listing'},
  ]},
  '/puja-seva':{title:'Puja & Seva',intro:'Explore sample temple puja, personal spiritual services and traditional practices. No guaranteed outcomes are claimed.',items:entities.services},
  '/events':{title:'Festivals & events',intro:'Gatherings, seasonal events and festival traditions from communities near and far.',items:[directory[3],{name:'Durga Puja',subtitle:'Bengal and beyond · Explore regional traditions',href:'/events',type:'Festival'}, {name:'Navaratri',subtitle:'Many regions, many ways of gathering',href:'/events',type:'Festival'}]},
  '/gallery':{title:'Stories & gallery',intro:'An editorial collection of places, practices, festival moments and community memories.',items:[...entities.stories,directory[1],directory[3]]},
  '/shop':{title:'Curated offerings',intro:'A secondary marketplace prototype for devotional, cultural and knowledge-based products.',items:['Puja Essentials','Books & Knowledge','Festival & Culture'].map((x,i)=>({name:x,subtitle:['Items for ritual practice','Reading and cultural knowledge','Festival objects and keepsakes'][i],href:'/cart',type:'Collection',tag:'Sample catalogue'}))},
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
  const isDurga=path.endsWith('durga');
  const title=site?'Kalighat':temple?'Tarakeswar Temple':isDurga?'Durga':path.includes('puja-seva')?'Devi Puja':'Tradition detail';
  const [saved,setSaved]=useState(false);
  return <><PageIntro title={title} intro={site?'A sacred site in Kalighat, Kolkata. Traditional accounts and classifications are presented with context.':temple?'A sample temple profile, presented separately from related sacred-site records.':'Explore this tradition through overview, regional practice and related places.'}/>
    <section className="section"><div className="wrap detail-banner"><div><span className="tag">{site?'Sacred site':'Sample listing'} · {site?'Traditional account':'Demo information'}</span><h2 className="serif" style={{fontSize:'2.7rem',fontWeight:500,color:'#421a2e'}}>{site?'A place held in many accounts':temple?'Temple and site, clearly connected':'A living tradition, many expressions'}</h2><p style={{lineHeight:1.8,color:'#6e6063'}}>This prototype distinguishes platform information, traditional accounts, source-based information, regional belief and community experience. Specific classifications and associations can differ between sources and traditions.</p><div className="notice">{site?'Sacred Site is a separate entity from Temple. This Kalighat page is a sample and does not represent an official institutional listing.':temple?'Temple profile shown as a sample. Affiliation does not imply endorsement.':'Sample content for product demonstration; not a claim of universal interpretation.'}</div><div className="mini-actions"><button className="btn" onClick={()=>setSaved(!saved)} data-testid="button-save-item"><Heart size={15} fill={saved?'currentColor':'none'}/>{saved?'SAVED':'SAVE TO MY DEBI SAKTI'}</button><Link className="btn btn-outline" href={site?'/temples':'/sacred-sites'}>RELATED {site?'TEMPLES':'SACRED SITES'}</Link></div></div><div className="detail-art" style={{backgroundImage:'linear-gradient(0deg,rgba(58,19,40,.55),rgba(58,19,40,.12)),url(/visuals/temple-corridor.jpg)',backgroundSize:'cover'}}><div><span className="event-label">{site?'West Bengal · India':'West Bengal · Sample'}</span><h2>{title}</h2></div></div></div></section>
    <section className="section soft"><div className="wrap grid grid-2"><div><span className="eyebrow">Overview</span><h2 className="serif" style={{fontSize:'2rem'}}>Tradition, place and practice</h2><p style={{lineHeight:1.8,color:'#685a5e'}}>Stories around sacred places have been carried through regional practice, texts and community memory. DEBI SAKTI aims to show these alongside their sources and points of difference.</p></div><div><span className="eyebrow">Relationships</span><h2 className="serif" style={{fontSize:'2rem'}}>Connected records</h2>{temple?<div className="story-card"><span className="tag">Parent / Main Temple</span><h3>Tarakeswar Temple</h3><p>The main temple record contains related places within its complex.</p><div style={{borderLeft:'2px solid #b09463',paddingLeft:16,marginTop:18}}><span className="tag">Within Complex</span><h3>Historic Kali Temple</h3><p>A historic Kali Temple within Tarakeswar Temple complex.</p></div></div>:site?<div className="story-card"><span className="tag">Separate entity</span><h3>Kalighat Temple</h3><p>A related temple record is distinct from the sacred site record.</p><Link className="btn-quiet" href="/temples">Browse temple network <ArrowRight size={14}/></Link></div>:<div className="story-card"><span className="tag">Related site</span><h3>Kalighat</h3><p>A connected sacred-site record, kept separate from the temple profile.</p><Link className="btn-quiet" href="/sacred-sites/kalighat">View sacred site <ArrowRight size={14}/></Link></div>}</div></div></section>
    <section className="section"><div className="wrap grid grid-3"><div className="card"><div className="card-body"><span className="eyebrow">Festivals</span><h3>Seasonal observances</h3><p>Festival details are sample and should be confirmed with relevant institutions.</p><Link className="btn-quiet" href="/events">Explore events <ArrowRight size={14}/></Link></div></div><div className="card"><div className="card-body"><span className="eyebrow">Puja & Seva</span><h3>Participate with care</h3><p>Explore sample services and demo booking journeys.</p><Link className="btn-quiet" href="/puja-seva">View services <ArrowRight size={14}/></Link></div></div><div className="card"><div className="card-body"><span className="eyebrow">Sources & references</span><h3>Source-aware content</h3><p>Traditional accounts, source-based information and community experiences should remain distinguishable.</p><span className="tag">Under review · Prototype</span></div></div></div></section>
  </>;
}

function BookingPage({slug}:{slug:string}) {
  const [step,setStep]=useState(0);
  const [complete,setComplete]=useState(false);
  const [name,setName]=useState('');
  const steps=['Choose service','Temple / practitioner','Date & time','Devotee details','Sankalp / purpose','Review','Demo payment','Confirmation'];
  const next=()=>{ if(step<6)setStep(step+1); else setComplete(true); };
  return <><PageIntro title={complete?'Booking confirmation':'Book a Puja or Seva'} intro="A simulated booking journey using local browser state. No booking settlement or real payment is performed."/><section className="section"><div className="wrap" style={{maxWidth:850}}>
    <div className="notice">DEMO BOOKING · Sample service and details. No real reservation is made.</div>
    <ol className="booking-steps">{steps.slice(0,7).map((label,i)=><li key={label} className={i===step?'active':''}>{i+1}. {label}</li>)}</ol>
    <div className="form-card">{complete||step===7?<><span className="tag"><Check size={13}/> DEMO CONFIRMED</span><h2 className="serif">Your sample booking is ready.</h2><p className="data-note">Booking Reference · DSK-2026-000184</p><p>Service: {slug.replaceAll('-',' ')} · Temple: Sample temple · Date: 18 October 2026 · Participant: {name||'Guest'} · Amount: ₹1,501 · Status: Demo confirmed</p><Link className="btn" href="/account">VIEW IN MY DEBI SAKTI</Link></>:<><div className="eyebrow">Step {step+1} of 7</div><h2 className="serif" style={{fontWeight:500}}>{steps[step]}</h2>
      {step===0&&<><label>Service<select className="select-field" data-testid="select-booking-service"><option>{slug.replaceAll('-',' ')}</option><option>Sankalp & Archana</option><option>Havan / Yagya</option></select></label><p className="data-note">Demo price: ₹1,501 · At temple · approx. 45 minutes</p></>}
      {step===1&&<><label>Temple<select className="select-field" data-testid="select-booking-temple"><option>Sample temple listing</option><option>The Hindu Mission, Kalighat (event venue)</option></select></label><label>Practitioner<select className="select-field"><option>Assign from sample availability</option><option>Sample Pujari profile</option></select></label></>}
      {step===2&&<div className="field-row"><label>Date<input className="field" type="date" defaultValue="2026-10-18" data-testid="input-booking-date"/></label><label>Time<select className="select-field"><option>Morning · 9:00 AM</option><option>Afternoon · 2:00 PM</option></select></label></div>}
      {step===3&&<div className="field-row"><label>Devotee name<input className="field" value={name} onChange={e=>setName(e.target.value)} placeholder="Your name" data-testid="input-devotee-name"/></label><label>Email<input className="field" type="email" placeholder="you@example.com"/></label></div>}
      {step===4&&<><label>Sankalp / purpose <span className="data-note">(optional)</span><textarea className="textarea" placeholder="Share a short purpose or prayer intention"/></label><p className="data-note">Please do not include sensitive personal information.</p></>}
      {step===5&&<div className="story-card"><h3>Review your sample booking</h3><p>{slug.replaceAll('-',' ')} · Sample temple · 18 October 2026 · {name||'Guest'} · Demo amount ₹1,501</p></div>}
      {step===6&&<div className="notice"><strong>DEMO / PROTOTYPE PAYMENT</strong><p>This is a local UI demonstration only. No real payment will be processed and no money is collected.</p><label><input type="checkbox" data-testid="checkbox-demo-payment"/> I understand this is a prototype payment step.</label></div>}
      <div className="mini-actions"><button className="btn btn-outline" disabled={step===0} onClick={()=>setStep(step-1)} data-testid="button-booking-back">BACK</button><button className="btn" onClick={next} data-testid="button-booking-next">{step===6?'CONFIRM DEMO BOOKING':'CONTINUE'} <ArrowRight size={15}/></button></div>
    </>}</div>
  </div></section></>;
}

function EventPage() {
  const [message,setMessage]=useState('');
  const [sent,setSent]=useState(false);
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
    <section id="live" className="section"><div className="wrap split"><div><span className="eyebrow">Simulated live</span><h2 className="serif">Watch from anywhere.</h2><p>Sample live player and programme. Future streaming provider integration is not included.</p><Link className="btn" href={`${eventPath}/live`}>OPEN LIVE PAGE</Link></div><div className="live-screen"><div><span className="tag"><span className="live-dot"/>LIVE NOW · SIMULATED</span><h3 className="serif">Evening observance</h3><p>Next: Community prayers · 18:30</p><span className="data-note" style={{color:'#eee'}}>1,284 sample participants</span></div></div></div></section>
    <section id="prayer" className="section soft"><div className="wrap grid grid-2"><div><span className="eyebrow">Moderated community messages</span><h2 className="serif">Send a prayer / message</h2><p>Messages are shown as pending moderation. This is not unrestricted public chat.</p></div><form className="form-card" onSubmit={e=>{e.preventDefault();setSent(true);}}><label>Name<input className="field" required placeholder="Your name"/></label><div className="field-row"><label>Country<input className="field" required placeholder="Country"/></label><label>City<input className="field" placeholder="City"/></label></div><label>Message<textarea className="textarea" required value={message} onChange={e=>setMessage(e.target.value)} maxLength={280} placeholder="Share a short prayer or message"/></label><button className="btn" data-testid="button-send-prayer">SUBMIT FOR MODERATION</button>{sent&&<div className="toast-note" data-testid="status-prayer">Received · Pending Moderation. Thank you for sharing.</div>}</form></div></section>
    <section id="announcements" className="section"><div className="wrap"><span className="eyebrow">Announcements · Sample</span><h2 className="serif">Updates from the gathering</h2><div className="story-card"><span className="tag">Sample update</span><h3>Programme details will be shared here.</h3><p>Updates shown in this prototype are illustrative and not official event notices.</p></div></div></section>
    <section id="faq" className="section soft"><div className="wrap"><span className="eyebrow">Helpful context</span><h2 className="serif">Frequently asked</h2><div className="grid grid-2"><div className="story-card"><h3>Is this a real payment?</h3><p>No. This is a frontend prototype with no real transactions.</p></div><div className="story-card"><h3>Is the event hosted by Kalighat Temple?</h3><p>The sample venue is The Hindu Mission, Kalighat, adjacent to Kalighat Temple.</p></div></div></div></section>
  </>;
}

function LivePage() {
  const [sent,setSent]=useState(false);
  return <><PageIntro title="Live from Kalighat" intro="A simulated live experience. Future streaming provider connection is not part of this frontend prototype."/><section className="section"><div className="wrap"><div className="grid grid-2"><div className="live-screen"><div><span className="tag"><span className="live-dot"/>LIVE NOW</span><h2 className="serif">DEBI SAKTI Kali Puja</h2><p>Video player placeholder · simulated</p><button className="btn" onClick={()=>setSent(!sent)} data-testid="button-live-play"><Play size={14}/>{sent?'PAUSE PREVIEW':'PLAY PREVIEW'}</button></div></div><div><span className="eyebrow">Programme now</span><h2 className="serif">Evening observance</h2><p>Next programme: Community prayers · 18:30</p><p><strong>1,284</strong> sample participants</p><div className="story-card"><h3>Joining across the world</h3><p>India · United Kingdom · United States · Bangladesh · Singapore · Australia · Canada · UAE</p></div></div></div><div className="grid grid-2" style={{marginTop:36}}><form className="form-card" onSubmit={e=>{e.preventDefault();setSent(true);}}><h3>Send a prayer / message</h3><input className="field" required placeholder="Name"/><input className="field" required placeholder="Country" style={{marginTop:10}}/><textarea className="textarea" required placeholder="Message" style={{marginTop:10}}/><button className="btn" style={{marginTop:10}}>SUBMIT FOR MODERATION</button>{sent&&<p className="toast-note">Pending Moderation · locally saved</p>}</form><div className="story-card"><span className="eyebrow">Announcements</span><h3>Programme update</h3><p>Live schedule and highlights shown here are sample information.</p><Link className="btn-quiet" href={eventPath}>Back to event details <ArrowRight size={14}/></Link></div></div></div></section></>;
}

function SearchPage() {
  const [query,setQuery]=useState('');
  const results=directory.filter(item=>(item.name+' '+item.subtitle+' '+item.type).toLowerCase().includes(query.toLowerCase()));
  return <><PageIntro title="Search DEBI SAKTI" intro="Search across Devi traditions, sacred sites, temples, services, events and stories. Results use local sample data."/><section className="section"><div className="wrap" style={{maxWidth:900}}><div style={{position:'relative'}}><Search style={{position:'absolute',left:15,top:15,color:'#8d174c'}}/><input className="field" style={{paddingLeft:46,fontSize:'1.05rem'}} value={query} onChange={e=>setQuery(e.target.value)} placeholder="What are you looking for?" data-testid="input-global-search"/></div><div className="section-head" style={{marginTop:26}}><span className="eyebrow">{results.length} matching sample results</span><select className="select-field" style={{maxWidth:200}}><option>All categories</option>{categories.map(x=><option key={x}>{x}</option>)}</select></div>{results.length?<Listing items={results}/>:<div className="story-card"><h3>No results yet</h3><p>Try a different phrase or browse the directories.</p><Link className="btn" href="/discover">DISCOVER</Link></div>}</div></section></>;
}

function EventListPage(){ return <DirectoryPage path="/events"/>; }

function AccountPage() {
  const [tab,setTab]=useState('Overview');
  const [name,setName]=useState(localStorage.getItem('debi-account-name')||'Ananya');
  const sections=['Overview','Profile','Saved Devis','Saved Temples','Saved Sacred Sites','Upcoming Puja','Bookings','Events','Orders','Notifications','Participation History','Preferences'];
  const updateName=(value:string)=>{setName(value);localStorage.setItem('debi-account-name',value);};
  return <><PageIntro title="My DEBI SAKTI" intro="A local simulated account experience. Your prototype preferences are stored in this browser only."/><section className="section"><div className="wrap content-layout"><aside className="menu-list">{sections.map(x=><button onClick={()=>setTab(x)} key={x} className="menu-button" style={{color:tab===x?'#8d174c':''}} data-testid={`button-account-${x.toLowerCase().replaceAll(' ','-')}`}>{x}</button>)}</aside><div className="form-card"><span className="tag">Demo account · Simulated</span><h2 className="serif">{tab}</h2>{tab==='Overview'||tab==='Profile'?<><p>Welcome, {name}. Your personal journey is ready to take shape.</p><label>Display name<input className="field" value={name} onChange={e=>updateName(e.target.value)}/></label><p className="data-note">This is not production authentication. Local browser state only.</p></>:tab==='Notifications'?<NotificationCenter/>:<><p>Sample {tab.toLowerCase()} will appear here as this prototype grows.</p><div className="story-card"><h3>No saved records yet</h3><p>Explore the platform to save places, traditions and events.</p><Link className="btn" href="/discover">EXPLORE</Link></div></>}</div></div></section></>;
}

function NotificationCenter() {
  const [read,setRead]=useState<string[]>(JSON.parse(localStorage.getItem('debi-read-notifications')||'[]'));
  const notes=['Your Puja booking is confirmed.','Kali Puja 2026 begins soon.','A temple you saved has a new event.','Your prayer message was approved.'];
  const mark=(note:string)=>{const next=read.includes(note)?read: [...read,note];setRead(next);localStorage.setItem('debi-read-notifications',JSON.stringify(next));};
  return <div>{notes.map((note,i)=><div className="result-row" key={note}><div><span className="tag">{read.includes(note)?'Read':'Unread'}</span><p>{note}</p></div><button className="btn-quiet" onClick={()=>mark(note)} data-testid={`button-mark-read-${i}`}>{read.includes(note)?'Read':'Mark as read'}</button></div>)}</div>;
}

function SimplePage({path}:{path:string}) {
  const [notice,setNotice]=useState('');
  const [cart,setCart]=useState(Number(localStorage.getItem('debi-cart')||0));
  let title='About DEBI SAKTI',intro='A digital cultural platform for discovering, connecting with, participating in, experiencing and preserving living Devi Shakti traditions.';
  if(path==='/about'){title='One Shakti. Many forms. A living connection.';}
  if(path==='/help'){title='Help centre';intro='Find your way through the prototype journeys and understand what is simulated.';}
  if(path==='/contact'){title='Contact';intro='Share a question or prototype feedback. This form demonstrates the future contact experience.';}
  if(path==='/cart'){title='Your cart';intro='A local cart demonstration. No real products are purchased.';}
  if(path==='/checkout'){title='Checkout · Demo';intro='Prototype checkout only. No real payment or order settlement.';}
  if(path==='/admin'){title='Admin prototype';intro='Role-oriented content and operations dashboard · frontend demo, no production authorization.';}
  return <><PageIntro title={title} intro={intro}/><section className="section"><div className="wrap">
    {path==='/contact'||path==='/help'?<div className="grid grid-2"><form className="form-card" onSubmit={e=>{e.preventDefault();setNotice('Thank you. Your demo message is saved locally.');}}><h2 className="serif">{path==='/help'?'Ask for help':'Write to the team'}</h2><label>Name<input required className="field" placeholder="Your name"/></label><label>Email<input required className="field" type="email" placeholder="you@example.com"/></label><label>Message<textarea required className="textarea" placeholder="How can we help?"/></label><button className="btn">SEND MESSAGE</button>{notice&&<p className="toast-note">{notice}</p>}</form><div className="story-card"><span className="eyebrow">Prototype note</span><h3>We're building with care.</h3><p>Content is sample data. Verification badges and booking/payment states are demonstrations only.</p><Link className="btn-quiet" href="/about">Read our approach <ArrowRight size={14}/></Link></div></div>
    :path==='/cart'?<div className="grid grid-2"><div className="form-card"><h2 className="serif">Puja essentials</h2><p>Sample devotional offering · ₹451</p><p>Quantity in cart: {cart}</p><button className="btn" onClick={()=>{const next=cart+1;setCart(next);localStorage.setItem('debi-cart',String(next));setNotice('Added sample item to cart.');}}>ADD SAMPLE ITEM</button><p>{notice}</p></div><div className="form-card"><h3>Cart summary</h3><p>Subtotal: ₹{cart*451}</p><Link className="btn" href="/checkout">CONTINUE TO DEMO CHECKOUT</Link></div></div>
    :path==='/checkout'?<form className="form-card" style={{maxWidth:650}} onSubmit={e=>{e.preventDefault();setNotice('Demo order confirmed · DSK-ORDER-001 · No payment taken.');}}><div className="notice"><strong>DEMO CHECKOUT</strong> · No real payment is collected.</div><label>Name<input className="field" required placeholder="Your name"/></label><label>Email<input className="field" required type="email" placeholder="you@example.com"/></label><label>Delivery address<textarea className="textarea" required placeholder="Address"/></label><button className="btn">PLACE DEMO ORDER</button>{notice&&<p className="toast-note">{notice}</p>}</form>
    :path==='/admin'?<div className="grid grid-2"><aside className="menu-list">{['Overview','Devis','Sacred Sites','Temples','Practitioners','Services','Festivals','Events','Bookings','Payments','Media','Users','Verification','Content','Marketplace','Community','Notifications','Support','Analytics','Settings'].map(x=><button className="menu-button" key={x} onClick={()=>setNotice(`${x} section selected · prototype view`)}>{x}</button>)}</aside><div><div className="grid grid-3">{[['Listings in review','12'],['Demo bookings','08'],['Pending moderation','06']].map(([x,n])=><div className="card" key={x}><div className="card-body"><span className="eyebrow">Sample dashboard</span><h3>{n}</h3><p>{x}</p></div></div>)}</div><div className="form-card" style={{marginTop:20}}><h3>Verification workflow · demonstration</h3><p>Registration → Under Review → More Information Required → Approved / Rejected → Verified → Published</p><div className="grid grid-3">{['VERIFIED','AFFILIATED','PARTNER','FEATURED'].map(x=><span className="tag" key={x}>{x} · separate concept</span>)}</div>{notice&&<p className="toast-note">{notice}</p>}</div></div></div>
    :<div className="grid grid-2"><div className="story-card"><span className="eyebrow">Information discipline</span><h3>Respecting many traditions.</h3><p>We distinguish verified platform information, traditional accounts, source-based information, regional belief, community experience and content under review.</p></div><div className="form-card"><h3>Explore the prototype</h3><div className="menu-list"><Link href="/discover">Discover traditions</Link><Link href="/events">Upcoming events</Link><Link href="/about">About the platform</Link><Link href="/admin">Admin prototype</Link></div></div></div>}
  </div></section></>;
}

function RouteView({path}:{path:string}) {
  if(path==='/') return <Home/>;
  if(path===eventPath) return <EventPage/>;
  if(path===`${eventPath}/live`) return <LivePage/>;
  if(path==='/search') return <SearchPage/>;
  if(path==='/account') return <AccountPage/>;
  if(path==='/events') return <EventListPage/>;
  if(path==='/cart'||path==='/checkout'||path==='/about'||path==='/help'||path==='/contact'||path==='/admin') return <SimplePage path={path}/>;
  if(path.startsWith('/devis/')||path.startsWith('/sacred-sites/')||path.startsWith('/temples/')||path.startsWith('/practitioners/')) return <DetailPage path={path}/>;
  if(path.startsWith('/puja-seva/')) {
    return <BookingPage slug={path.split('/').pop()||'devi-puja'}/>;
  }
  if(path.startsWith('/shop/')) return <ProductDetail/>;
  if(path.startsWith('/events/')) return <PageIntro title={path.split('/').pop()?.replaceAll('-',' ')||'Festival'} intro="Sample event details. Explore our featured Kali Puja gathering or browse festival traditions."/> ;
  if(descriptors[path]) return <DirectoryPage path={path}/>;
  return <NotFound/>;
}

function ProductDetail() {
  const [added,setAdded]=useState(false);
  return <><PageIntro title="A considered offering" intro="Sample product detail · catalogue and fulfilment are not live."/><section className="section"><div className="wrap grid grid-2"><div className="detail-art"><h2>Devotional<br/>essentials</h2></div><div className="form-card"><span className="tag">Sample product</span><h2 className="serif">Puja Essentials</h2><p>A curated sample listing for a future cultural marketplace.</p><strong>Demo price · ₹451</strong><p className="data-note">No purchase or settlement is processed.</p><button className="btn" onClick={()=>{setAdded(true);localStorage.setItem('debi-cart',String(Number(localStorage.getItem('debi-cart')||0)+1));}} data-testid="button-add-to-cart">ADD TO CART</button>{added&&<p className="toast-note">Added to local demo cart. <Link href="/cart">View cart</Link></p>}</div></div></section></>;
}

const routes=['/','/discover','/devis','/devis/durga','/devis/:slug','/sacred-sites','/sacred-sites/kalighat','/sacred-sites/:slug','/temples','/temples/tarakeswar','/temples/:slug','/practitioners','/practitioners/:slug','/puja-seva','/puja-seva/devi-puja','/puja-seva/:slug','/events','/events/debi-sakti-kali-puja-2026','/events/debi-sakti-kali-puja-2026/live','/events/:slug','/gallery','/search','/shop','/shop/:slug','/cart','/checkout','/account','/about','/help','/contact','/admin'];

function Router() {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}><Shell><Switch>{routes.map(path=><Route key={path} path={path}><RouteView path={path}/></Route>)}<Route component={NotFound}/></Switch></Shell></ErrorBoundary>;
}

function App() {
  return <QueryClientProvider client={queryClient}><TooltipProvider><WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}><Router/></WouterRouter><Toaster/></TooltipProvider></QueryClientProvider>;
}

export default App;
