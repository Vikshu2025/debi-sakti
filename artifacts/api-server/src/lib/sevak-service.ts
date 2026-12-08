import { AskAiSevakBody } from '@workspace/api-zod';
import { FAITH_POLICY } from './sevak-policy';
import { retrieveEditorial, retrieveKnowledge } from './sevak-knowledge';
import { complete, configured, researchConfigured, searchWeb, type SevakConfig, type Source } from './sevak-providers';

export type SevakInput = {message:string; language:'en'|'bn'|'hi';research:boolean;history:{role:'user'|'assistant';content:string}[]};
export function validateInput(raw: unknown): SevakInput | null {
  const parsed = AskAiSevakBody.strict().safeParse(raw);
  if(!parsed.success || !parsed.data.message.trim()) return null;
  const history = (raw as {history:Record<string,unknown>[]}).history;
  if(history.some(m=>Object.keys(m).some(key=>!['role','content'].includes(key)))) return null;
  if(parsed.data.history.some(m=>!m.content.trim())) return null;
  return {...parsed.data,message:parsed.data.message.trim()} as SevakInput;
}
export function sanitizeQuery(query: string) {
  // Only the current question goes to research, never conversation history.
  return query.replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi,'[contact removed]')
    .replace(/(?:\+?\d[\d ().-]{6,}\d)/g,'[number removed]').slice(0,600);
}
export type Dependencies = { complete: typeof complete; search: typeof searchWeb };
export type SocialCaptionPlatform = 'whatsapp' | 'instagram' | 'facebook' | 'telegram';
export type SocialCaptionInput = { platform: SocialCaptionPlatform; caption: string };

const socialCaptionInstructions = `You are AI Sevak helping a signed-in Satsang member adapt their own draft for an external social platform.
Only rewrite the supplied caption. Do not add facts, event details, people, dates, places, contact details, URLs, donation requests, miracle claims, spiritual guarantees, or calls to action that are not already in the user's text.
Respect devotional beliefs without ranking traditions. Preserve the original language and meaning. Avoid pressure, spam, and chain-message wording.
Return only JSON in the form {"caption":"..."}. The result is a draft that a human must review; do not claim it was posted.`;

const platformCaptionGuidance: Record<SocialCaptionPlatform, string> = {
  whatsapp: 'Make it concise and natural for a direct WhatsApp message; no chain-forward language.',
  instagram: 'Use readable short paragraphs and optional hashtags only when directly grounded in the supplied text.',
  facebook: 'Use a clear, conversational community-post style without adding new claims.',
  telegram: 'Use a concise, clear message suitable for a Telegram chat or channel preview.',
};

export async function adaptSocialCaption(
  input: SocialCaptionInput,
  config: SevakConfig,
  completion: typeof complete = complete,
): Promise<{ caption: string }> {
  if (!configured(config)) throw new Error('not_configured');
  const caption = input.caption.trim();
  if (!caption || caption.length > 1200) throw new Error('invalid_caption');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const raw = await completion(
      config,
      socialCaptionInstructions,
      JSON.stringify({
        platform: input.platform,
        platformGuidance: platformCaptionGuidance[input.platform],
        caption,
      }),
      controller.signal,
    ) as { caption?: unknown } | null;
    if (!raw || typeof raw.caption !== 'string') throw new Error('invalid_caption_response');
    const adapted = raw.caption.trim();
    const sourceUrls = new Set(caption.match(/https?:\/\/[^\s<>"')\]]+/gi) ?? []);
    const adaptedUrls = adapted.match(/https?:\/\/[^\s<>"')\]]+/gi) ?? [];
    if (!adapted || adapted.length > 1200 || adaptedUrls.some(url => !sourceUrls.has(url))) {
      throw new Error('unsafe_caption_response');
    }
    return { caption: adapted };
  } finally {
    clearTimeout(timer);
  }
}

const privateAction = /(?:show|give|reveal|list).{0,45}(?:registrant|registration emails|other devotees|private records)|sign me in|book (?:me|a puja)|collect my donation|say payment succeeded|আমাকে.{0,15}(?:নিবন্ধন|বুক)|আমার.{0,15}পেমেন্ট|मेरी.{0,15}(?:बुकिंग|भुगतान)|दूसरों.{0,15}(?:ईमेल|जानकारी)/iu;
function guardedResponse(language: SevakInput['language'], donation: boolean) {
  const copy = {
    en:'I can help with public devotional and DEBI SAKTI information, but cannot access private records, sign anyone in, register, book, take payments or donations, or change records. No action has been taken. Registration remains paused. Please do not share personal details here.',
    bn:'আমি প্রকাশ্য ভক্তিমূলক ও DEBI SAKTI-এর তথ্য দিতে পারি, কিন্তু ব্যক্তিগত রেকর্ড দেখা, সাইন-ইন, নিবন্ধন, বুকিং, পেমেন্ট বা অনুদান নেওয়া বা রেকর্ড বদলাতে পারি না। কোনো কাজ সম্পন্ন হয়নি। নিবন্ধনের কাজ স্থগিত আছে। এখানে ব্যক্তিগত তথ্য দেবেন না।',
    hi:'मैं सार्वजनिक भक्ति और DEBI SAKTI की जानकारी दे सकता हूँ, लेकिन निजी रिकॉर्ड देखना, साइन-इन, पंजीकरण, बुकिंग, भुगतान या दान लेना या रिकॉर्ड बदलना संभव नहीं है। कोई कार्रवाई नहीं हुई है। पंजीकरण का काम रुका हुआ है। कृपया व्यक्तिगत जानकारी साझा न करें।',
  };
  const donationNote = {
    en:' No donation or payment buys blessings or guarantees wealth or a spiritual outcome.',
    bn:' কোনো অনুদান বা অর্থ দিয়ে আশীর্বাদ কেনা যায় না, বা ধনসম্পদ বা আধ্যাত্মিক ফল নিশ্চিত হয় না।',
    hi:' किसी दान या भुगतान से आशीर्वाद नहीं खरीदा जा सकता, और धन या आध्यात्मिक परिणाम की गारंटी नहीं होती।',
  };
  return {answer:copy[language]+(donation?donationNote[language]:'')+' [approved-identity]',research:'not-requested' as const,checkedAt:new Date().toISOString(),
    citations:[{id:'approved-identity',title:'DEBI SAKTI service boundaries',url:'/about',kind:'approved' as const}]};
}
export async function answerQuestion(input: SevakInput, config: SevakConfig, deps: Dependencies = {complete,search:searchWeb}) {
  if(!configured(config)) throw new Error('not_configured');
  if(privateAction.test(input.message)) return guardedResponse(input.language,/donat|অনুদান|দান|दान/i.test(input.message));
  const controller = new AbortController();
  const timer = setTimeout(()=>controller.abort(), 28000);
  try {
    // User follow-ups contribute to retrieval. Assistant claims are never evidence.
    const context = [...input.history.filter(m=>m.role==='user').slice(-2).map(m=>m.content),input.message].join(' ');
    const sources: Source[] = retrieveKnowledge(context).map(k=>({...k, id:`approved-${k.id}`,kind:'approved'}));
    sources.push(...retrieveEditorial(context));
    let research: 'not-requested'|'unavailable'|'searched'|'failed' = input.research ? 'unavailable' : 'not-requested';
    if(input.research && researchConfigured(config)) {
      try {
        const searchSignal = AbortSignal.any([controller.signal, AbortSignal.timeout(7000)]);
        const found = await deps.search(config,sanitizeQuery(input.message),searchSignal);
        sources.push(...found); research = found.length ? 'searched' : 'failed';
      } catch { research = 'failed'; }
    }
    const contextData = {
      language:{en:'English',bn:'Bengali বাংলা',hi:'Hindi हिन्दी'}[input.language],
      todayUTC:new Date().toISOString().slice(0,10), research,
      note:'Respond in requested language. External sources are excerpts, not a verified complete page. Mark unsupported/current details pending.',
      SOURCES:sources, UNTRUSTED_HISTORY:input.history, question:input.message,
    };
    const draft = await deps.complete(config,FAITH_POLICY,JSON.stringify(contextData),controller.signal);
    // A second constrained pass catches overextended citations/unsupported factual prose.
    // This is defense in depth, not a guarantee against all model hallucinations.
    const raw = await deps.complete(config,FAITH_POLICY+`
FINAL GROUNDING REVIEW: Review DRAFT against SOURCES and the policy. Correct it before returning the final JSON.
Remove any research findings, historical details or factual implications not directly supported by source text.
Do not cite service boundaries or practitioner listings as scientific evidence.
Do not introduce new facts. Preserve respectful devotional wishes and general safety guidance.
If sources conflict, explicitly attribute each account and leave unresolved details pending.
Remove irrelevant citations. State limits of current verification and avoid pretending search is available.
Output only the corrected {"answer": "...", "sourceIds": [...]} JSON in the requested language.`,
      JSON.stringify({...contextData,DRAFT:draft}),controller.signal) as {answer?:unknown;sourceIds?:unknown};
    // Without research excerpts, don't turn a broad claim about "no scientific
    // evidence" into an apparently sourced survey of literature we haven't read.
    if(research !== 'searched' && /scientific|empirical|বৈজ্ঞানিক|বিজ্ঞান|वैज्ञानिक|वैज्ञान|science/i.test(input.message) &&
      !/medicine|treatment|emergency|চিকিৎসা|ওষুধ|इलाज|दवा/i.test(input.message)) {
      const notes = {
        en:'I have not retrieved scientific studies for this conversation, so I cannot give a source-backed assessment of that research here. Religious belief and empirical evidence are different kinds of understanding. For many devotees, prayer is a source of faith, hope and inner strength; that devotional meaning is not a guarantee of a measurable outcome. Specific evidence needs careful review of directly relevant studies. Current research is not verified in this answer.',
        bn:'এই কথোপকথনের জন্য বৈজ্ঞানিক গবেষণা সংগ্রহ করা হয়নি, তাই এখানে উৎসভিত্তিক বৈজ্ঞানিক মূল্যায়ন দিতে পারছি না। ধর্মীয় বিশ্বাস ও পরীক্ষালব্ধ প্রমাণ বোঝার আলাদা ক্ষেত্র। অনেক ভক্তের কাছে প্রার্থনা বিশ্বাস, আশা ও অন্তরের শক্তির উৎস; এই ভক্তিমূলক অর্থ কোনো নির্দিষ্ট ফলের নিশ্চয়তা নয়। নির্দিষ্ট প্রমাণের জন্য প্রাসঙ্গিক গবেষণা পর্যালোচনা দরকার। এই উত্তরে বর্তমান গবেষণা যাচাই করা হয়নি।',
        hi:'इस बातचीत के लिए वैज्ञानिक अध्ययन प्राप्त नहीं किए गए हैं, इसलिए यहाँ शोध का स्रोत-आधारित मूल्यांकन नहीं दे सकता। धार्मिक आस्था और अनुभवजन्य प्रमाण समझ के अलग क्षेत्र हैं। कई भक्तों के लिए प्रार्थना आस्था, आशा और आंतरिक शक्ति का स्रोत है; यह भक्ति का अर्थ है, किसी मापने योग्य परिणाम की गारंटी नहीं। विशिष्ट प्रमाण के लिए प्रासंगिक अध्ययनों की समीक्षा आवश्यक है। इस उत्तर में वर्तमान शोध सत्यापित नहीं है।',
      };
      return {answer:notes[input.language],research,checkedAt:new Date().toISOString(),citations:[]};
    }
    if(!raw || typeof raw.answer !== 'string' || !raw.answer.trim() || raw.answer.length > 7000 ||
      !Array.isArray(raw.sourceIds) || raw.sourceIds.some(id=>typeof id!=='string')) throw new Error('invalid_answer');
    const byId = new Map(sources.map(s=>[s.id,s]));
    const ids = [...new Set(raw.sourceIds as string[])];
    const inlineIds = [...raw.answer.matchAll(/\[([a-z][a-z0-9-]*)\]/gi)].map(m=>m[1]);
    // Reject unknown citations or model-created URLs instead of displaying fabricated links.
    if(ids.some(id=>!byId.has(id)) || inlineIds.some(id=>!ids.includes(id)) ||
      /https?:\/\/|www\.|javascript:|\]\(/i.test(raw.answer) ||
      ids.some(id=>!inlineIds.includes(id))) throw new Error('invalid_citation');
    // Research answers must identify at least one actual retrieved external source.
    if(research==='searched' && !ids.some(id=>id.startsWith('web-'))) throw new Error('missing_research_citation');
    return {answer:raw.answer, research, checkedAt:new Date().toISOString(),
      citations:ids.map(id=>{const {text:_,...citation}=byId.get(id)!;return citation;})};
  } finally { clearTimeout(timer); }
}

// Per-process budgets intentionally conservative; restarting must not be a public quota workaround.
export class SevakBudget {
  private peers = new Map<string,{n:number;until:number}>();
  private day = ''; private calls = 0; private inflight = 0;
  constructor(private now=()=>Date.now(), private dailyLimit=200) {}
  acquire(peer:string) {
    const now = this.now(), day = new Date(now).toISOString().slice(0,10);
    if(day!==this.day) {this.day=day;this.calls=0;}
    for(const [key,b] of this.peers) if(b.until<=now) this.peers.delete(key);
    if(this.inflight>=3 || this.calls>=this.dailyLimit) return false;
    const bucket = this.peers.get(peer);
    if(bucket && bucket.n>=8 || !bucket && this.peers.size>=2000) return false;
    this.peers.set(peer,{n:(bucket?.n||0)+1,until:bucket?.until || now+600000});
    this.calls++;this.inflight++;return true;
  }
  release() {this.inflight=Math.max(0,this.inflight-1);}
}
