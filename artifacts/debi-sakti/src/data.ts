export type DirectoryItem = { name: string; subtitle: string; href: string; type: string; image?: string; tag?: string };

export const devis = ['Durga', 'Kali', 'Tara', 'Chandi', 'Jagaddhatri', 'Annapurna', 'Lakshmi', 'Saraswati', 'Parvati', 'Lalita'];
export const categories = ['Discover', 'Devis', 'Sacred Sites', 'Temples', 'Puja & Seva', 'Practitioners', 'Festivals & Events', 'Gallery', 'Shop'];
export const navItems = [
  ['Discover', '/discover'], ['Temples', '/temples'], ['Puja & Seva', '/puja-seva'],
  ['Practitioners', '/practitioners'], ['Festivals & Events', '/events'], ['Gallery', '/gallery'], ['Search', '/search'],
];
export const directory: DirectoryItem[] = [
  { name: 'Durga', subtitle: 'The many traditions of the divine mother', href: '/devis/durga', type: 'Devi', image: '/visuals/hero-temple.jpg' },
  { name: 'Kalighat', subtitle: 'A sacred site in Kolkata, West Bengal', href: '/sacred-sites/kalighat', type: 'Sacred Site', image: '/visuals/temple-corridor.jpg', tag: 'Traditional account' },
  { name: 'Tarakeswar Temple', subtitle: 'Tarakeswar, Hooghly, West Bengal', href: '/temples/tarakeswar', type: 'Temple', image: '/visuals/hero-temple.jpg', tag: 'Sample listing' },
  { name: 'Kali Puja 2026', subtitle: 'The Hindu Mission, Kalighat, Kolkata', href: '/events/debi-sakti-kali-puja-2026', type: 'Event', image: '/visuals/event-lights.jpg', tag: 'Demo event' },
  { name: 'Puja at Kalighat', subtitle: 'A traditional Devi puja service', href: '/puja-seva/devi-puja', type: 'Service', tag: 'Demo service' },
  { name: 'Stories of Shakti', subtitle: 'Living traditions, told with care', href: '/gallery', type: 'Story', image: '/visuals/temple-corridor.jpg' },
  ...devis.filter((name) => name !== 'Durga').map((name) => ({
    name,
    subtitle: 'A living Devi tradition · sample content',
    href: `/devis/${name.toLowerCase().replaceAll(' ', '-')}`,
    type: 'Devi',
    tag: 'Sample tradition',
  })),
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
  { name: 'Kali Puja 2026', subtitle: 'A sample event experience from Kalighat', href: '/events/debi-sakti-kali-puja-2026', type: 'Events', image: '/visuals/event-lights.jpg', tag: 'Demo event' },
  { name: 'Practices in community', subtitle: 'People and traditions, presented with care', href: '/practitioners', type: 'Practitioners', image: '/visuals/temple-corridor.jpg', tag: 'Editorial selection' },
];

export const searchIndex: DirectoryItem[] = [
  ...directory,
  ...entities.practitioners,
  ...entities.services,
  ...entities.products,
  { name: 'Durga Puja', subtitle: 'Festival tradition · sample listing', href: '/events', type: 'Festival' },
  { name: 'Navaratri', subtitle: 'Festival tradition · sample listing', href: '/events', type: 'Festival' },
].filter((item,index,items)=>items.findIndex(other=>other.href===item.href&&other.name===item.name)===index);
