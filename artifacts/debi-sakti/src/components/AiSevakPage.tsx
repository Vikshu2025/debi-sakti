import { useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { askAiSevak, useAskAiSevak, useGetAiSevakStatus } from "@workspace/api-client-react";
import type { SevakAnswer } from "@workspace/api-client-react";
import "./ai-sevak.css";

type Lang = "en" | "bn" | "hi";
type Turn = { role: "user" | "assistant"; content: string; answer?: SevakAnswer };

const T: Record<Lang, Record<string, string>> = {
  en: { title: "AI Sevak", lead: "An informational help desk for questions about DEBI SAKTI and Devi Shakti traditions.", lang: "Language", research: "Search current sources (optional)", resOff: "Research is off. Answers are not verified against current information.", resUnavail: "Current research was unavailable. This answer is not verified against current information.", resFail: "Current research failed. This answer is not verified against current information.", resOn: "Current sources were searched at", consent: "I agree that my messages are shared with the configured AI provider. If research is on, a sanitized version of my current question is sent to a search provider.", q: "Your question", send: "Ask", sending: "Thinking", clear: "Clear conversation", retry: "Retry", sources: "Sources", you: "You", bot: "AI Sevak", limit: "This session has reached 12 turns. Please clear the conversation to continue.", err: "The answer could not be fetched. Please try again.", unconf: "AI Sevak is not configured or is currently unavailable.", stat: "Availability could not be checked.", needConsent: "Tick the consent box to enable Ask." },
  bn: { title: "এআই সেবক", lead: "দেবী শক্তি ঐতিহ্য ও DEBI SAKTI সম্পর্কে তথ্যভিত্তিক সহায়তা কেন্দ্র।", lang: "ভাষা", research: "বর্তমান উৎসে অনুসন্ধান (ঐচ্ছিক)", resOff: "অনুসন্ধান বন্ধ। উত্তর বর্তমান তথ্যের সঙ্গে যাচাই করা হয়নি।", resUnavail: "অনুসন্ধান পাওয়া যায়নি। উত্তর বর্তমান তথ্যের সঙ্গে যাচাই করা হয়নি।", resFail: "অনুসন্ধান ব্যর্থ। উত্তর বর্তমান তথ্যের সঙ্গে যাচাই করা হয়নি।", resOn: "বর্তমান উৎসে অনুসন্ধান করা হয়েছে:", consent: "আমি সম্মত যে আমার বার্তা নির্ধারিত এআই সরবরাহকারীর সঙ্গে ভাগ হবে। অনুসন্ধান চালু থাকলে প্রশ্নের পরিশোধিত রূপ অনুসন্ধান সরবরাহকারীকে যাবে।", q: "আপনার প্রশ্ন", send: "জিজ্ঞাসা করুন", sending: "ভাবছি", clear: "কথোপকথন মুছুন", retry: "আবার চেষ্টা", sources: "উৎস", you: "আপনি", bot: "এআই সেবক", limit: "এই সেশনে ১২টি পালা পূর্ণ। চালিয়ে যেতে কথোপকথন মুছুন।", err: "উত্তর আনা যায়নি। আবার চেষ্টা করুন।", unconf: "এআই সেবক কনফিগার করা নেই বা এখন অনুপলব্ধ।", stat: "উপলব্ধতা যাচাই করা যায়নি।", needConsent: "জিজ্ঞাসা করতে সম্মতি দিন।" },
  hi: { title: "एआई सेवक", lead: "देवी शक्ति परंपराओं और DEBI SAKTI के बारे में जानकारी देने वाला सहायता केंद्र।", lang: "भाषा", research: "वर्तमान स्रोत खोजें (वैकल्पिक)", resOff: "खोज बंद है। उत्तर वर्तमान जानकारी से सत्यापित नहीं हैं।", resUnavail: "खोज उपलब्ध नहीं थी। उत्तर वर्तमान जानकारी से सत्यापित नहीं है।", resFail: "खोज विफल रही। उत्तर वर्तमान जानकारी से सत्यापित नहीं है।", resOn: "वर्तमान स्रोत खोजे गए:", consent: "मैं सहमत हूँ कि मेरे संदेश कॉन्फ़िगर किए गए एआई प्रदाता को भेजे जाएंगे। खोज चालू होने पर प्रश्न का साफ़ किया हुआ रूप खोज प्रदाता को जाएगा।", q: "आपका प्रश्न", send: "पूछें", sending: "सोच रहे हैं", clear: "बातचीत साफ़ करें", retry: "पुनः प्रयास", sources: "स्रोत", you: "आप", bot: "एआई सेवक", limit: "इस सत्र में 12 बारी पूरी हुईं। जारी रखने के लिए बातचीत साफ़ करें।", err: "उत्तर नहीं मिल सका। कृपया फिर प्रयास करें।", unconf: "एआई सेवक कॉन्फ़िगर नहीं है या अभी उपलब्ध नहीं।", stat: "उपलब्धता जाँची नहीं जा सकी।", needConsent: "पूछने के लिए सहमति दें।" },
};

const safeUrl = (u: string) => (/^https:\/\/[^\s]+$/i.test(u) ? "ext" : /^\/(?!\/)[^\s\\]*$/.test(u) ? "int" : null);

export default function AiSevakPage() {
  const [lang, setLang] = useState<Lang>("en");
  const [research, setResearch] = useState(false);
  const [consent, setConsent] = useState(false);
  const [text, setText] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [lastQ, setLastQ] = useState<string | null>(null);
  const gen = useRef(0);
  const controller = useRef<AbortController | null>(null);
  const t = T[lang];
  const status = useGetAiSevakStatus();
  const ask = useAskAiSevak({mutation:{gcTime:0,retry:false,mutationFn:({data})=>{
    controller.current?.abort();
    controller.current = new AbortController();
    return askAiSevak(data,{signal:AbortSignal.any([controller.current.signal,AbortSignal.timeout(35000)])});
  }}});
  useEffect(()=>()=>{gen.current++;controller.current?.abort();},[]);
  const { mutate, reset } = ask;
  const used = turns.filter((x) => x.role === "user").length;
  const full = used >= 12;
  const unavailable = status.data ? !status.data.enabled : false;
  const pending = ask.isPending;
  const canSend = consent && !pending && !full && !unavailable && text.trim().length > 0;
  const lastAns = [...turns].reverse().find((x) => x.answer)?.answer;

  const submit = (q: string, base: Turn[]) => {
    const history = base.slice(-6).map((x) => ({ role: x.role, content: x.content.slice(0, 2400) }));
    const id = ++gen.current;
    setError(null);
    setLastQ(q);
    mutate({ data: { message: q, language: lang, research: research && !!status.data?.researchEnabled, history } }, {
      onSuccess: (a) => {
        if (id !== gen.current) return;
        setTurns((p) => [...p, { role: "assistant", content: a.answer, answer: a }]);
        setLastQ(null);
      },
      onError: (e) => {
        if (id !== gen.current) return;
        const s = (e as { status?: number }).status;
        setError(s === 503 || s === 501 ? t.unconf : t.err);
      },
    });
  };
  const send = () => {
    if (!canSend) return;
    const q = text.trim().slice(0, 1200);
    const next: Turn[] = [...turns, { role: "user", content: q }];
    setTurns(next);
    setText("");
    submit(q, turns);
  };
  const retry = () => { if (lastQ && consent && !pending) submit(lastQ, turns.slice(0, -1)); };
  const clear = () => { gen.current++; controller.current?.abort(); reset(); setTurns([]); setError(null); setLastQ(null); setText(""); };
  const resNote = !research || !lastAns ? (research ? "" : t.resOff) : lastAns.research === "searched" ? `${t.resOn} ${new Date(lastAns.checkedAt).toLocaleString()}` : lastAns.research === "unavailable" ? t.resUnavail : lastAns.research === "failed" ? t.resFail : t.resOff;

  return (
    <section className="sevak" data-testid="page-ai-sevak" lang={lang}>
      <h1>{t.title}</h1>
      <p>{t.lead}</p>
      <div className="sevak__notice" data-testid="notice-ai-sevak">
        Sevak is DEBI SAKTI's devotee-facing AI agent. AI Sevak is not a priest and not a temple authority, nor is it the human operational Sadhak or a specialist Practitioner. A Sadhak coordinates or executes human operations; a Practitioner provides an approved specialist service such as Vedic, Tantrik or Jyotish. One person may eventually hold Sadhak and one or more Practitioner roles under one identity, but that capability does not exist yet. AI Sevak cannot make bookings, take payments or give guarantees. Do not enter personal, contact, financial or medical details.
        <ul>
          <li>This conversation is kept only in this page and disappears when you navigate away.</li>
          <li>Messages go to the configured AI provider; provider retention is pending owner review.</li>
          <li>Search removes obvious email addresses and phone numbers only; it is not guaranteed anonymisation. Keep questions general.</li>
        </ul>
      </div>
      {status.isLoading && <div className="sevak__load" aria-hidden="true" />}
      {status.isError && <div className="sevak__err" role="status" data-testid="text-status-error">{t.stat} <button type="button" className="sevak__ghost" onClick={() => status.refetch()}>{t.retry}</button></div>}
      {unavailable && <div className="sevak__err" role="status" data-testid="text-unconfigured">{t.unconf} {status.data?.message}</div>}

      <div className="sevak__panel">
        <label htmlFor="sevak-lang">{t.lang}</label>
        <select id="sevak-lang" data-testid="select-sevak-language" value={lang} onChange={(e) => setLang(e.target.value as Lang)}>
          <option value="en">English</option><option value="bn">বাংলা</option><option value="hi">हिन्दी</option>
        </select>
        <label className="sevak__check" htmlFor="sevak-research" style={{ marginTop: 14 }}>
          <input id="sevak-research" type="checkbox" data-testid="toggle-research" checked={research} onChange={(e) => setResearch(e.target.checked)} disabled={status.data ? !status.data.researchEnabled : false} />
          <span>{t.research}</span>
        </label>
        <p className="sevak__count" data-testid="text-research-note">{research && status.data?.researchEnabled === false ? t.resUnavail : research ? "" : t.resOff}</p>
        <label className="sevak__check" htmlFor="sevak-consent">
          <input id="sevak-consent" type="checkbox" data-testid="checkbox-consent" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>{t.consent}</span>
        </label>
        <form onSubmit={(e) => { e.preventDefault(); send(); }}>
          <label htmlFor="sevak-q">{t.q}</label>
          <textarea id="sevak-q" data-testid="input-question" maxLength={1200} value={text} onChange={(e) => setText(e.target.value)} disabled={full} />
          <div className="sevak__row">
            <span className="sevak__count">{text.length}/1200 · {used}/12</span>
            {!consent && <span className="sevak__count">{t.needConsent}</span>}
          </div>
          <div className="sevak__actions">
            <button type="submit" data-testid="button-send" disabled={!canSend}>{pending ? t.sending : t.send}</button>
            <button type="button" className="sevak__ghost" data-testid="button-clear" onClick={clear} disabled={!turns.length && !pending && !error}>{t.clear}</button>
          </div>
        </form>
      </div>

      <div aria-live="polite" data-testid="region-answers">
        {turns.map((x, i) => (
          <div key={i} className={`sevak__msg ${x.role === "user" ? "sevak__msg--user" : "sevak__msg--bot"}`} data-testid={`message-${i}`}>
            <span className="sevak__who">{x.role === "user" ? t.you : t.bot}</span>
            {x.answer ? x.content.split(/(\[[a-z][a-z0-9-]*\])/gi).map((part,pi)=>{
              const citation = x.answer?.citations.find(c=>`[${c.id}]`===part);
              const kind = citation ? safeUrl(citation.url) : null;
              return citation && kind ? kind==='int' ? <Link key={pi} href={citation.url} title={citation.title}>{part}</Link>
                : <a key={pi} href={citation.url} title={citation.title} target="_blank" rel="noopener noreferrer">{part}</a> : part;
            }) : x.content}
            {x.answer && x.answer.citations.length > 0 && (
              <>
                <span className="sevak__who" style={{ marginTop: 10 }}>{t.sources}</span>
                <ol className="sevak__sources">
                  {x.answer.citations.map((c) => {
                    const k = safeUrl(c.url);
                    return <li key={c.id}>{k === "int" ? <Link href={c.url}>{c.title}</Link> : k === "ext" ? <a href={c.url} target="_blank" rel="noopener noreferrer">{c.title}</a> : <span>{c.title}</span>}</li>;
                  })}
                </ol>
              </>
            )}
          </div>
        ))}
        {pending && <div className="sevak__load" data-testid="status-loading"><span className="sr-only" style={{ position: "absolute", left: -9999 }}>{t.sending}</span></div>}
        {resNote && turns.length > 0 && <p className="sevak__count" data-testid="text-research-result">{resNote}</p>}
        {full && <div className="sevak__notice">{t.limit}</div>}
        {error && <div className="sevak__err" role="alert" data-testid="text-error">{error} {lastQ && <button type="button" className="sevak__ghost" data-testid="button-retry" onClick={retry} disabled={!consent || pending}>{t.retry}</button>}</div>}
      </div>
    </section>
  );
}
