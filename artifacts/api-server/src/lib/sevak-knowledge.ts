// Small, reviewed help-desk index. Public source registers remain authoritative.
// Keep owner copy separate from independent research; never index private records.
import { editorialSnapshot } from './sevak-editorial.generated';
export type Knowledge = { id: string; title: string; url: string; text: string; aliases: string };
const forms = [
  ['kali', 'Kali', 'Time and transformation; she cuts through ego and illusion.', 'কালী काली'],
  ['tara', 'Tara', 'Guidance and protection; she offers refuge to the distressed.', 'তারা तारा'],
  ['tripura-sundari', 'Tripura Sundari (Shodashi)', 'Supreme beauty and consciousness; she reveals the ultimate truth.', 'ত্রিপুরা ত্রিপুরাসুন্দরী त्रिपुर सुंदरी षोडशी'],
  ['bhuvaneshwari', 'Bhuvaneshwari', 'The vast cosmos; she symbolizes boundless space and universal potential.', 'ভুবনেশ্বরী भुवनेश्वरी'],
  ['tripura-bhairavi', 'Tripura Bhairavi', 'Fierce purification; she burns impurities and fuels intense sadhana.', 'ভৈরবী भैरवी'],
  ['chinnamasta', 'Chinnamasta', 'Self-sacrifice and awakening; she destroys ignorance and reveals enlightenment.', 'ছিন্নমস্তা छिन्नमस्ता'],
  ['dhumavati', 'Dhumavati', 'Emptiness and the void; she teaches detachment and transcendence.', 'ধূমাবতী धूमावती'],
  ['bagalamukhi', 'Bagalamukhi', 'Stillness and control; she silences negativity and neutralizes adversaries.', 'বগলামুখী बगलामुखी'],
  ['matangi', 'Matangi', 'Expression and wisdom; she governs speech, music, and creative power.', 'মাতঙ্গী मातंगी'],
  ['kamala', 'Kamala', 'Abundance and grace; she grants both spiritual and material prosperity.', 'কমলা कमला'],
];
export const knowledge: Knowledge[] = [
  { id: 'event', title: 'Approved Kali Puja 2026 event', url: '/events/debi-sakti-kali-puja-2026',
    aliases: 'event kali puja festival venue date registration কালীপূজা অনুষ্ঠান কবে কোথায় কালী পূজা काली पूजा आयोजन तारीख',
    text: 'OWNER-APPROVED EVENT COPY, not independently verified Panjika: DEBI SAKTI KALI PUJA 2026. A Living Kali Puja Experience from Kalighat, Kolkata. Connecting Devotees Across the World. Date: 8 November 2026. Venue: The Hindu Mission, 32B Harish Chatterjee Street, Kalighat, Kolkata – 700026, adjacent to Kalighat Temple. The two institutions are distinct; endorsement is not established. Schedules, offerings, prices and Panjika/tithi are unconfirmed. Registration work is paused; AI cannot register anyone.' },
  { id: 'identity', title: 'DEBI SAKTI and service boundaries', url: '/about', aliases: 'debi sakti help account profile booking pay donation receipt community identity সেবা অ্যাকাউন্ট সাহায্য सेवा खाता भुगतान',
    text: 'DEBI SAKTI. THE DIVINE WITHIN. One Shakti. Many Forms. A Living Connection. Informational prototype. Profile and Account are informational. No real accounts, transactions, bookings, donations, dispatch, notification sending, private media or community posting are enabled through AI Sevak. Browser demos are not real records.' },
  { id: 'pancha', title: 'Pancha Debta', url: '/pancha-debta', aliases: 'ganesha surya shiva vishnu pancha গণেশ সূর্য শিব বিষ্ণু गणेश सूर्य शिव विष्णु',
    text: 'Owner-selected Pancha Debta: Ganesha, Shiva, Vishnu, Surya, Debi Shakti. Shiva links Tarakeswar; Vishnu links Puri Jagannath as owner-provided context. Ganesha and Surya temple selections remain owner decisions, not yet available.' },
  { id: 'peethas', title: 'Debi Peethas — tradition-specific classifications', url: '/debi-peethas', aliases: 'peetha pitha maha upa kamakhya vimala count পীঠ কামাখ্যা विमला कामाख्या पीठ',
    text: 'Counts and lists of Maha Shakti Peethas, Shakti Peethas and Upa Peethas vary by named textual and regional tradition. Do not present 4, 18, 51 or any count as universal. No unsupported deity/body-part/Bhairava/temple mapping. Public page has scoped source links; unresolved associations remain pending.' },
  { id: 'temples', title: 'Selected temples and location labels', url: '/sacred-temples', aliases: 'temple tarakeswar jagannath dakshineswar dakshineshwar adyapeath navagraha nabagraha মন্দির তারকেশ্বর জগন্নাথ আদ্যাপীঠ নবগ্রহ मंदिर तारकेश्वर जगन्नाथ आद्यापीठ नवग्रह',
    text: 'Selected pages: Tarakeswar, Hooghly, West Bengal; Puri Jagannath Temple, Puri, Odisha; Dakshineswar Kali Temple, West Bengal; Adyapeath (Adya Maa), Dakshineswar, Kolkata, West Bengal; Navagraha/Nabagraha at Chitrachal/Chitrasal Hill, Guwahati, Assam. Adyapeath is distinct from Dakshineswar Kali Temple. Historical/interpretive claims require the individual page source register, not general familiarity. Current opening hours, availability, precise timings and prices are NOT in this index.' },
  { id: 'practitioners', title: 'Practice, Sadhak & Practitioner', url: '/practice-practitioner', aliases: 'practitioner sadhak human coordinator operational coordinator pujari pandit yoga tantra jyotis sebayat সাধক সমন্বয়কারী पुरोहित तंत्र अनুশीलन साधक समन्वयक',
    text: 'Approved terminology: Sevak means the devotee-facing DEBI SAKTI AI agent. Sadhak means a human operational coordinator/executor. Practitioner means a specialist service provider, for example Vedic, Tantrik or Jyotish where the relevant service is approved. One person may eventually hold the Sadhak role and one or more Practitioner roles under one identity; this multi-role identity capability does not exist yet. Informational categories: Puja/Sadhana (Pujari, Pandit, Sebayat, Panda); Japa/Yajna/Homa (Practitioners); Yoga (Yoga Guru); Tantra (Tantrik); Jyotis (Astrologer); Registered devotee service (Sebak/Sebika), distinct from the AI Sevak and operational Sadhak. No completed profile verification, operational assignment, scheduling or service fulfilment is implied. Consent, privacy and safeguarding are essential; no unsafe, unlawful, coercive or non-consensual practices.' },
  ...forms.map(([slug, title, text, aliases]) => ({ id: `form-${slug}`, title, url: `/dash-mahavidya/${slug}`,
    aliases: `${title} mahavidya দশমহাবিদ্যা महाविद्या ${aliases}`,
    text: `OWNER-PROVIDED INTRODUCTORY DEVOTIONAL SUMMARY (not exhaustive doctrine, empirical evidence or an outcome guarantee): ${text} Additional temple associations and galleries require source/permission review. See the linked public page for separately attributed notes.` })),
];
export function retrieveKnowledge(query: string): Knowledge[] {
  const tokens = query.toLocaleLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter(t => t.length > 1);
  const ranked = knowledge.map((entry, index) => ({entry, index, score: tokens.reduce((sum, token) =>
    sum + (`${entry.title} ${entry.aliases}`.toLocaleLowerCase().includes(token) ? 2 : 0), 0)}))
    .filter(row => row.score > 0).sort((a,b) => b.score - a.score || a.index - b.index).slice(0, 5).map(row => row.entry);
  return [knowledge[1], ...ranked.filter(entry => entry.id !== 'identity')].slice(0, 6);
}

export function retrieveEditorial(query: string) {
  const tokens = query.toLocaleLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter(t=>t.length>1);
  const selectedNames = retrieveKnowledge(query).map(k=>k.title.toLowerCase());
  const rows = editorialSnapshot.records.map((r,index)=>({r,index,score:
    tokens.reduce((n,t)=>n+(`${r.title} ${r.url} ${r.fields.map(f=>`${f.name} ${f.text}`).join(' ')}`.toLocaleLowerCase().includes(t)?2:0),0) +
    (selectedNames.includes(r.title.toLowerCase())?3:0)}))
    .filter(x=>x.score>0).sort((a,b)=>b.score-a.score || a.index-b.index).slice(0,4);
  const sources: {id:string;title:string;url:string;text:string;kind:'approved'|'external'}[] = [];
  for(const {r,index} of rows) {
    sources.push({id:`editorial-${index}`,title:r.title,url:r.url,kind:'approved',
      text:r.fields.map(f=>`${f.name}: [${f.state}; ${f.claimType}] ${f.text}`).join('\n').slice(0,4200)});
    for(const [fi,f] of r.fields.entries()) for(const [ci,c] of f.citations.entries()) {
      sources.push({id:`register-${index}-${fi}-${ci}`, title:c.title,url:c.url,kind:'external',
        text:`PREVIOUSLY EDITORIALLY ATTRIBUTED, NOT LIVE-CHECKED: ${f.claimType}. ${f.text}. Attribution: ${c.attribution}.`});
    }
  }
  return sources.slice(0,18);
}
