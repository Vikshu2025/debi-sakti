export type Mahavidya = { slug: string; name: string; description: string };

export const mahavidyas: Mahavidya[] = [
  { slug: 'kali', name: 'Kali', description: 'Time and transformation; she cuts through ego and illusion.' },
  { slug: 'tara', name: 'Tara', description: 'Guidance and protection; she offers refuge to the distressed.' },
  { slug: 'tripura-sundari', name: 'Tripura Sundari (Shodashi)', description: 'Supreme beauty and consciousness; she reveals the ultimate truth.' },
  { slug: 'bhuvaneshwari', name: 'Bhuvaneshwari', description: 'The vast cosmos; she symbolizes boundless space and universal potential.' },
  { slug: 'tripura-bhairavi', name: 'Tripura Bhairavi', description: 'Fierce purification; she burns impurities and fuels intense sadhana.' },
  { slug: 'chinnamasta', name: 'Chinnamasta', description: 'Self-sacrifice and awakening; she destroys ignorance and reveals enlightenment.' },
  { slug: 'dhumavati', name: 'Dhumavati', description: 'Emptiness and the void; she teaches detachment and transcendence.' },
  { slug: 'bagalamukhi', name: 'Bagalamukhi', description: 'Stillness and control; she silences negativity and neutralizes adversaries.' },
  { slug: 'matangi', name: 'Matangi', description: 'Expression and wisdom; she governs speech, music, and creative power.' },
  { slug: 'kamala', name: 'Kamala', description: 'Abundance and grace; she grants both spiritual and material prosperity.' },
];

export const taraKnowYourDeityPath = '/dash-mahavidya/tara/know-your-deity';
export const mahavidyaPaths: string[] = [
  '/dash-mahavidya',
  ...mahavidyas.map(m => `/dash-mahavidya/${m.slug}`),
  taraKnowYourDeityPath,
];

export const mahavidyaMeta: Record<string, { title: string; desc: string }> = {
  '/dash-mahavidya': { title: 'Dash Mahavidya | DEBI SAKTI', desc: 'The ten Mahavidyas, listed with short introductions. Histories and temples are pending verification.' },
  ...Object.fromEntries(mahavidyas.map(m => [`/dash-mahavidya/${m.slug}`, { title: `${m.name} | Dash Mahavidya | DEBI SAKTI`, desc: `${m.name} — ${m.description}` }])),
  [taraKnowYourDeityPath]: {
    title: 'Maa Tara | Know Your Deity | DEBI SAKTI',
    desc: 'Tara — Guidance and protection; she offers refuge to the distressed.',
  },
};
