import { mahavidyas } from './phase-one/mahavidya-content';

export type DirectoryItem = { name: string; subtitle: string; href: string; type: string; image?: string; tag?: string };

export const devis = ['Durga', 'Dash Mahavidya', 'Neel Saraswati', 'Adya Maa', 'Annapurna', 'Ganga', 'Lakshmi', 'Saraswati', 'Jagaddhatri', 'Manasha'];
export const deviHref = (name: string) => name === 'Dash Mahavidya' ? '/dash-mahavidya' : `/devis/${name.toLowerCase().replaceAll(' ', '-')}`;
export const deviTiles: DirectoryItem[] = devis.map(name => ({ name, subtitle: name === 'Dash Mahavidya' ? 'Ten forms · user-supplied introductions' : 'Devi tradition · editorial verification pending', href: deviHref(name), type: 'Devi' }));
export const categories = ['Discover', 'Pancha Debta', 'Dash Mahavidya', 'Debi Peethas', 'Sacred Temples', 'Significant Temples', 'Practice & Practitioner', 'Daan / Viksha / Sahayata', 'Devis', 'Sacred Sites', 'Puja & Seva', 'Festivals & Events', 'Gallery', 'Shop'];
export const navItems = [
  ['Pancha Debta', '/pancha-debta'], ['Dash Mahavidya', '/dash-mahavidya'], ['Debi Peethas', '/debi-peethas'],
  ['Practice & Practitioner', '/practice-practitioner'], ['Daan / Viksha / Sahayata', '/daan-viksha-sahayata'],
  ['Sacred Temples', '/sacred-temples'], ['Significant Temples', '/significant-temples'], ['Festivals & Events', '/events'], ['Search', '/search'],
];
export const phaseOneDirectory: DirectoryItem[] = [
  { name: 'Pancha Debta', subtitle: 'Ganesha, Shiva, Vishnu, Surya and Debi Shakti', href: '/pancha-debta', type: 'Pancha Debta', tag: 'Explore traditions' },
  { name: 'Debi Peethas', subtitle: 'Maha Shakti Peethas, Shakti Peethas and Upa Peethas · source-aware classifications', href: '/debi-peethas', type: 'Debi Peethas', tag: 'Editorial verification in progress' },
  { name: 'Practice & Practitioner', subtitle: 'Roles, traditions, services and sample profiles · scheduling coming soon', href: '/practice-practitioner', type: 'Practice & Practitioner', tag: 'Profiles are previews' },
  { name: 'Daan / Viksha / Sahayata', subtitle: 'Contribution and assistance information · no payments collected', href: '/daan-viksha-sahayata', type: 'Daan / Viksha / Sahayata', tag: 'Information only' },
  { name: 'Sacred Temples', subtitle: 'Dakshineshwar, Nabagraha Mandir and connected temple records', href: '/sacred-temples', type: 'Sacred Temples', tag: 'Explore places' },
];
export const directory: DirectoryItem[] = [
  { name: 'Durga', subtitle: 'The many traditions of the divine mother', href: '/devis/durga', type: 'Devi', image: '/visuals/hero-temple.jpg' },
  { name: 'Kalighat', subtitle: 'A sacred site in Kolkata, West Bengal', href: '/sacred-sites/kalighat', type: 'Sacred Site', image: '/visuals/temple-corridor.jpg', tag: 'Traditional account' },
  { name: 'Tarakeswar Temple', subtitle: 'Tarakeswar, Hooghly, West Bengal', href: '/temples/tarakeswar', type: 'Temple', image: '/visuals/hero-temple.jpg', tag: 'Sample listing' },
  { name: 'DEBI SAKTI KALI PUJA 2026', subtitle: '8 November 2026 · The Hindu Mission, Kalighat, Kolkata', href: '/events/debi-sakti-kali-puja-2026', type: 'Event', image: '/visuals/event-lights.jpg', tag: 'Approved event facts · programme unconfirmed' },
  { name: 'Puja at Kalighat', subtitle: 'A traditional Devi puja service', href: '/puja-seva/devi-puja', type: 'Service', tag: 'Demo service' },
  { name: 'Stories of Shakti', subtitle: 'Living traditions, told with care', href: '/gallery', type: 'Story', image: '/visuals/temple-corridor.jpg' },
  ...['Kali', 'Tara', 'Chandi', 'Jagaddhatri', 'Annapurna', 'Lakshmi', 'Saraswati', 'Parvati', 'Lalita'].map((name) => ({
    name,
    subtitle: 'A living Devi tradition · sample content',
    href: `/devis/${name.toLowerCase().replaceAll(' ', '-')}`,
    type: 'Devi',
    tag: 'Sample tradition',
  })),
  ...phaseOneDirectory,
  ...deviTiles.filter(item => !['Durga', 'Annapurna', 'Lakshmi', 'Saraswati', 'Jagaddhatri'].includes(item.name)),
  { name: 'Significant Temples', subtitle: 'Content being curated · no confirmed selection yet', href: '/significant-temples', type: 'Significant Temples' },
];

export const entities = {
  temples: [
    { name: 'Tarakeswar Temple', subtitle: 'Tarakeswar, Hooghly, West Bengal', href: '/temples/tarakeswar', type: 'Temple', image: '/visuals/hero-temple.jpg', tag: 'Sample listing' },
    { name: 'Kalighat Temple', subtitle: 'Kalighat, Kolkata, West Bengal', href: '/temples/kalighat-temple', type: 'Temple', image: '/visuals/temple-corridor.jpg', tag: 'Sample listing' },
  ],
  practitioners: [
    { name: 'Sample Pujari', subtitle: 'Bengali · Kolkata, West Bengal', href: '/practitioners/sample-pujari', type: 'Pujari', tag: 'Demo profile' },
    { name: 'Sample Sebayet', subtitle: 'Temple service · West Bengal', href: '/practitioners/sample-sebayet', type: 'Sebayet', tag: 'Demo profile' },
    { name: 'Sample Devi Upasak', subtitle: 'Regional tradition · Bengali, Hindi', href: '/practitioners/sample-devi-upasak', type: 'Devi Upasak', tag: 'Demo profile' },
  ],
  services: [
    { name: 'Devi Puja', subtitle: 'Traditional puja · At temple · 45 minutes', href: '/puja-seva/devi-puja', type: 'Service', tag: 'Demo price ₹1,501' },
    { name: 'Sankalp & Archana', subtitle: 'A personal devotional practice · 30 minutes', href: '/puja-seva/sankalp-archana', type: 'Service', tag: 'Demo price ₹751' },
    { name: 'Havan / Yagya', subtitle: 'Traditional fire ritual · Enquire for details', href: '/puja-seva/havan-yagya', type: 'Service', tag: 'Demo price ₹2,501' },
  ],
  products: [
    { name: 'Puja Essentials', subtitle: 'Sample devotional offering · ₹451', href: '/shop/puja-essentials', type: 'Puja Essentials', tag: 'Sample catalogue' },
    { name: 'Books & Knowledge', subtitle: 'Reading and cultural knowledge · ₹651', href: '/shop/books-knowledge', type: 'Books & Knowledge', tag: 'Sample catalogue' },
    { name: 'Traditional & Cultural', subtitle: 'Festival objects and keepsakes · ₹851', href: '/shop/traditional-cultural', type: 'Traditional & Cultural', tag: 'Sample catalogue' },
  ],
  stories: [
    { name: 'The Many Forms of Devi', subtitle: 'Tradition and regional experience', href: '/devis', type: 'Reading' },
    { name: 'Understanding Shakti Peethas', subtitle: 'Accounts and sources may differ', href: '/sacred-sites', type: 'Reading' },
    { name: 'Durga Across Bengal', subtitle: 'A living cultural tradition', href: '/gallery', type: 'Reading' },
  ],
};

export const galleryItems: DirectoryItem[] = [
  { name: 'Devi traditions', subtitle: 'A visual introduction to living practices', href: '/devis', type: 'Devis', image: '/visuals/temple-corridor.jpg', tag: 'Editorial selection' },
  { name: 'Temple spaces', subtitle: 'Architecture and places of worship', href: '/temples', type: 'Temples', image: '/visuals/hero-temple.jpg', tag: 'Sample image' },
  { name: 'Sacred geographies', subtitle: 'Places held in regional accounts', href: '/sacred-sites/kalighat', type: 'Sacred Sites', image: '/visuals/temple-corridor.jpg', tag: 'Traditional account' },
  { name: 'Festival preparations', subtitle: 'A cultural moment before the gathering', href: '/events', type: 'Festivals', image: '/visuals/event-lights.jpg', tag: 'Sample image' },
  { name: 'DEBI SAKTI KALI PUJA 2026', subtitle: '8 November 2026 · The Hindu Mission, Kalighat', href: '/events/debi-sakti-kali-puja-2026', type: 'Events', image: '/visuals/event-lights.jpg', tag: 'Programme unconfirmed · illustrative image' },
  { name: 'Practices in community', subtitle: 'People and traditions, presented with care', href: '/practice-practitioner', type: 'Practice & Practitioner', image: '/visuals/temple-corridor.jpg', tag: 'Editorial selection' },
];

export const searchIndex: DirectoryItem[] = [
  ...mahavidyas.map(m => ({ name: m.name, subtitle: m.description, href: `/dash-mahavidya/${m.slug}`, type: 'Dash Mahavidya' })),
  ...directory,
  ...entities.practitioners,
  ...entities.services,
  ...entities.products,
  ...['Ganesha', 'Shiva', 'Vishnu', 'Surya', 'Debi Shakti'].map(name => ({ name, subtitle: 'Pancha Debta · source-aware introduction', href: `/pancha-debta/${name.toLowerCase().replaceAll(' ', '-')}`, type: 'Pancha Debta' })),
  { name: 'Kamakhya', subtitle: 'Guwahati, Assam · classification awaiting source verification', href: '/debi-peethas/kamakhya', type: 'Debi Peethas' },
  { name: 'Vimala', subtitle: 'Puri, Odisha · classification awaiting source verification', href: '/debi-peethas/vimala', type: 'Debi Peethas' },
  { name: 'Dakshineshwar Temple', subtitle: 'West Bengal · editorial verification in progress', href: '/temples/dakshineshwar', type: 'Sacred Temples' },
  { name: 'Nabagraha Mandir', subtitle: 'Chitrachal / Chitrasal Hill, Guwahati, Assam', href: '/temples/nabagraha', type: 'Sacred Temples' },
  { name: 'Puri Jagannath Temple', subtitle: 'Puri, Odisha · editorial verification in progress', href: '/temples/puri-jagannath', type: 'Sacred Temples' },
  { name: 'Adyapeath', subtitle: 'Adya Maa · a divine form of Maa Kali · Dakshineswar, Kolkata, West Bengal', href: '/temples/adyapeath', type: 'Sacred Temples' },
  { name: 'Durga Puja', subtitle: 'Festival tradition · sample listing', href: '/events', type: 'Festival' },
  { name: 'Navaratri', subtitle: 'Festival tradition · sample listing', href: '/events', type: 'Festival' },
].filter((item,index,items)=>items.findIndex(other=>other.href===item.href&&other.name===item.name)===index);
