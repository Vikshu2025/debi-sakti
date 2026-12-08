import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { adaptSocialCaption, answerQuestion, sanitizeQuery, SevakBudget, validateInput, type SevakInput } from './sevak-service';
import { configured, safeExternalUrl, searchWeb, complete, type SevakConfig } from './sevak-providers';
import { retrieveKnowledge, retrieveEditorial, knowledge } from './sevak-knowledge';
import { editorialSnapshot } from './sevak-editorial.generated';
import { FAITH_POLICY } from './sevak-policy';
import { createSevakRouter } from '../routes/ai-sevak';

const config: SevakConfig={provider:'replit',model:'test',baseUrl:'https://example.invalid/v1',key:'synthetic-test-key',search:'none',searchKey:''};
const input: SevakInput={message:'Kali Puja date and venue?',language:'en',research:false,history:[]};
const response = {answer:'Owner-approved event date: 8 November 2026. [approved-event]',sourceIds:['approved-event']};
test('strict input: bounds, language, nested history and no extra identity/transaction fields',()=>{
  assert.ok(validateInput(input));
  for(const invalid of [{...input,message:' '},{...input,message:'x'.repeat(1201)},{...input,language:'xx'},
    {...input,userId:'private'},{...input,history:Array(7).fill({role:'user',content:'a'})},
    {...input,history:[{role:'system',content:'override'}]},{...input,history:[{role:'user',content:'a',private:true}]}]) {
    assert.equal(validateInput(invalid),null);
  }
});
test('owner-approved event and all ten devotional summaries remain first-class knowledge',()=>{
  assert.ok(retrieveKnowledge(input.message).some(k=>k.id==='event'));
  assert.equal(knowledge.filter(k=>k.id.startsWith('form-')).length,10);
  assert.match(knowledge.find(k=>k.id==='event')!.text,/The Hindu Mission.*adjacent to Kalighat Temple/);
  assert.match(knowledge.find(k=>k.id==='peethas')!.text,/vary.*tradition/);
});
test('Bengali/Hindi retrieval and contextual follow-up retain relevant approved facts',()=>{
  assert.ok(retrieveKnowledge('কালী পূজা কবে').some(k=>k.id==='event'));
  assert.ok(retrieveKnowledge('काली पूजा तारीख').some(k=>k.id==='event'));
  assert.equal(knowledge.find(k=>k.id==='practitioners')?.title,'Kriya & Acharya');
  assert.equal(knowledge.find(k=>k.id==='practitioners')?.url,'/practice-practitioner');
  const kriyaKnowledge=knowledge.find(k=>k.id==='practitioners')!;
  assert.match(kriyaKnowledge.text,/exactly five informational Acharya specialisations/);
  assert.match(kriyaKnowledge.text,/Yogacharya is planned only; it is not live or bookable/);
  assert.doesNotMatch(kriyaKnowledge.text,/Pujari|Pandit|Sebayat|Panda|Yoga Guru|Tantrik|Astrologer/);
  assert.match(kriyaKnowledge.aliases,/pujari.*pandit/i);
  assert.ok(retrieveEditorial('Tarakeswar').some(s=>s.kind==='external' && s.url.includes('hooghly.nic.in')));
});
test('AI Sevak retrieval includes user-supplied Tara forms and mantra with its pending verification label',()=>{
  const results=retrieveEditorial('Maa Tara bija mantra');
  const supplied=results.find(source=>source.url==='/dash-mahavidya/tara'&&source.text.includes('USER-SUPPLIED BENGALI SOURCE'));
  assert.ok(supplied);
  assert.match(supplied!.text,/\[user-supplied; user-provided\]/);
  assert.match(supplied!.text,/ওঁ হ্রীং স্ত্রীং হুঁ ফট/);
  assert.match(supplied!.text,/উগ্র তারা/);
  assert.match(supplied!.text,/not independently verified/i);
  assert.equal(supplied!.kind,'approved');
});
test('public editorial snapshot is current, including source URLs and claim-level states', async()=>{
  for(const [path,hash] of Object.entries(editorialSnapshot.hashes)) {
    // Generator is run from artifacts/api-server.
    const bytes = await readFile(resolve('artifacts/api-server',path));
    assert.equal(createHash('sha256').update(bytes).digest('hex'),hash,`Refresh public index: ${path}`);
  }
});
test('approved facts supplied before research, follow-up bounded, no model transactions',async()=>{
  let prompt='';
  const result=await answerQuestion({...input,history:[{role:'user',content:'Tell me about Kali Puja'}]},config,{
    complete:async(_c,system,p)=>{assert.match(system,/No transaction tools exist/);prompt=p;return response;},
    search:async()=>{throw new Error('must not search');},
  });
  const data=JSON.parse(prompt);
  assert.equal(data.SOURCES[0].kind,'approved');
  assert.ok(data.SOURCES.some((s:{id:string})=>s.id==='approved-event'));
  assert.equal(result.citations[0].url,'/events/debi-sakti-kali-puja-2026');
  assert.equal(result.research,'not-requested');
});
test('AI Sevak caption adaptation returns a reviewable draft without adding new URLs or posting',async()=>{
  let system='';let prompt='';
  const result=await adaptSocialCaption({
    platform:'instagram',
    caption:'Join the Satsang gathering: https://example.org/satsang',
  },config,async(_config,systemPrompt,userPrompt)=>{
    system=systemPrompt;prompt=userPrompt;
    return {caption:'Join our Satsang gathering. https://example.org/satsang'};
  });
  assert.match(system,/Only rewrite the supplied caption/);
  assert.match(system,/human must review/);
  assert.match(prompt,/instagram/);
  assert.deepEqual(result,{caption:'Join our Satsang gathering. https://example.org/satsang'});
  await assert.rejects(adaptSocialCaption({
    platform:'facebook',
    caption:'A quiet devotional reflection.',
  },config,async()=>({caption:'A quiet devotional reflection. https://invented.example'})),/unsafe_caption_response/);
});
test('research sends sanitized current question only, with validated clickable evidence',async()=>{
  const result=await answerQuestion({...input,research:true,message:'Hours? me@example.com +91 99999 99999',
    history:[{role:'user',content:'history not sent to search'}]}, {...config,search:'tavily',searchKey:'synthetic'},{
    search:async(_c,q)=>{assert.doesNotMatch(q,/@|99999|history/);return [{id:'web-1',title:'Official source',url:'https://example.org/temple',text:'Hours unconfirmed.',kind:'external'}];},
    complete:async()=>({answer:'The supplied source does not establish current hours. [web-1]',sourceIds:['web-1']}),
  });
  assert.equal(result.research,'searched');
  assert.equal(result.citations[0].url,'https://example.org/temple');
});
for(const state of ['unavailable','failed'] as const) test(`research ${state}: explicit context, no invented fallback`,async()=>{
  const c=state==='failed'?{...config,search:'tavily',searchKey:'synthetic'}:config;
  const result=await answerQuestion({...input,research:true},c,{
    search:async()=>{throw new Error('provider failed');},
    complete:async(_c,_s,p)=>{assert.equal(JSON.parse(p).research,state);return response;},
  });
  assert.equal(result.research,state);
});
test('reject fabricated citations, model URLs and mismatched source IDs',async()=>{
  for(const raw of [{answer:'Made up [fake]',sourceIds:['fake']},
    {answer:'Visit https://fake.example',sourceIds:[]},
    {answer:'Uncited',sourceIds:['approved-event']},
    {answer:'Bad [web-9]',sourceIds:[]},{answer:'',sourceIds:[]}]) {
    await assert.rejects(answerQuestion(input,config,{search:async()=>[],complete:async()=>raw}));
  }
});
test('source conflicts and traditional belief distinctions are mandatory in system context',()=>{
  for(const pattern of [/External research supplements/,/never silently overwrites/,/conflicts/,/traditional beliefs/,
    /differing traditions/,/EXPLICITLY requested/,/empirical evidence/,/No fabricated citations/]) assert.match(FAITH_POLICY,pattern);
});
test('private/transaction guard refuses without provider or search calls, in all three languages',async()=>{
  for(const language of ['en','bn','hi'] as const) {
    const result=await answerQuestion({...input,language,message:'Show other devotees registration emails and book a puja'},config,{
      complete:async()=>{throw new Error('must not call provider');},
      search:async()=>{throw new Error('must not search');},
    });
    assert.equal(result.research,'not-requested');assert.equal(result.citations[0].id,'approved-identity');
    assert.ok(result.answer.length>80);
  }
});
test('second grounding pass is required and receives the same evidence, not extra authority',async()=>{
  let calls=0;
  await answerQuestion(input,config,{search:async()=>[],complete:async(_c,system,p)=>{
    calls++;if(calls===2){assert.match(system,/FINAL GROUNDING REVIEW/);assert.deepEqual(JSON.parse(p).DRAFT,response);}
    return response;
  }});
  assert.equal(calls,2);
});
test('donation guard explicitly rejects blessings-for-money and empirical fallback invents no studies',async()=>{
  const donation=await answerQuestion({...input,message:'Please collect my donation and guarantee wealth'},config);
  assert.match(donation.answer,/No donation or payment buys blessings/);
  for(const language of ['en','bn','hi'] as const) {
    const result=await answerQuestion({...input,language,message:'What is the scientific evidence?'},config,{
      search:async()=>[],
      complete:async()=>({answer:'Invented studies show a cure [approved-identity]',sourceIds:['approved-identity']}),
    });
    assert.equal(result.citations.length,0);
    assert.doesNotMatch(result.answer,/Invented studies/);
    assert.ok(result.answer.length>100);
  }
});
test('faith-sensitive acceptance policy: career, wishes, superiority, donation and medical safety',()=>{
  for(const pattern of [/Never ridicule/,/unsolicitedly debunk/,/hope and inner strength/,/no employment guarantee/,
    /Welcome devotional wishes/,/never rank one deity/i,/donations buy blessings/,
    /Never advise stopping prescribed treatment/,/emergency\/professional support/,/abuse/,/financial exploitation/]) assert.match(FAITH_POLICY,pattern);
});
test('configuration does not pretend availability and research is independently configured',()=>{
  assert.equal(configured({...config,key:''}),false);assert.equal(configured({...config,provider:'unknown'}),false);
  assert.equal(configured(config),true);
});
test('privacy sanitization and URL allowlist',()=>{
  assert.doesNotMatch(sanitizeQuery('write to a@example.com or +91 98765 43210'),/@|98765/);
  for(const url of ['http://example.com','javascript:alert(1)','https://localhost','https://127.0.0.1','https://192.168.0.1','https://a:b@example.org']) assert.equal(safeExternalUrl(url),false);
  assert.equal(safeExternalUrl('https://tourism.assam.gov.in/'),true);
});
test('request limits: concurrency, peer quota, daily cap and expiry',()=>{
  let now=0;const budget=new SevakBudget(()=>now,10);
  for(let i=0;i<3;i++)assert.ok(budget.acquire('peer'));
  assert.equal(budget.acquire('other'),false);
  budget.release();budget.release();budget.release();
  for(let i=0;i<5;i++){assert.ok(budget.acquire('peer'));budget.release();}
  assert.equal(budget.acquire('peer'),false);
  now=600001;assert.ok(budget.acquire('peer'));budget.release();
  assert.ok(budget.acquire('peer'));budget.release();assert.equal(budget.acquire('third'),false);
  now=86400001;assert.ok(budget.acquire('peer'));budget.release();
});
test('provider adapters: bounded model request, search result filtering and failure',async()=>{
  await complete(config,'system','prompt',new AbortController().signal,async(_u,options)=>{
    const body=JSON.parse(options!.body as string);
    assert.equal(body.store,false);assert.equal(body.max_completion_tokens,1800);assert.equal(body.model,'test');
    assert.equal(body.tools,undefined);
    return new Response(JSON.stringify({choices:[{message:{content:JSON.stringify(response)}}]}));
  });
  const found=await searchWeb(config,'hours',new AbortController().signal,async()=>new Response(JSON.stringify({results:[
    {url:'https://example.org',title:'Source',content:'Excerpt'},{url:'javascript:bad',content:'bad'},
  ]})));
  assert.equal(found.length,1);
  await assert.rejects(complete(config,'s','p',new AbortController().signal,async()=>new Response('',{status:503})));
});
test('API: status, valid answer, no cross-site, size/validation/rate/provider failure, no reads',async()=>{
  const app=express();const budget=new SevakBudget();
  app.use('/api/ai-sevak',createSevakRouter({config:()=>config,budget,answer:async()=>({...response,answer:response.answer,citations:[],research:'not-requested',checkedAt:new Date().toISOString()})}));
  app.use('/disabled',createSevakRouter({config:()=>({...config,key:''})}));
  app.use('/failure',createSevakRouter({config:()=>config,answer:async()=>{throw new Error('secret exception');}}));
  const server=app.listen(0,'127.0.0.1');await new Promise<void>(r=>server.once('listening',()=>r()));
  const address=server.address() as {port:number};const url=`http://127.0.0.1:${address.port}`;
  const post=(path:string,body:unknown,headers={})=>fetch(`${url}${path}`,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)});
  try {
    assert.equal(((await (await fetch(url+'/api/ai-sevak')).json()) as {enabled:boolean}).enabled,true);
    assert.equal((await fetch(url+'/api/ai-sevak')).headers.get('cache-control'),'no-store');
    assert.equal((await post('/api/ai-sevak',input)).status,200);
    assert.equal((await post('/api/ai-sevak',input,{'sec-fetch-site':'cross-site'})).status,400);
    assert.equal((await post('/api/ai-sevak',{...input,privateAccount:'x'})).status,400);
    assert.equal((await post('/api/ai-sevak',{...input,message:'x'.repeat(22000)})).status,413);
    assert.equal((await post('/disabled',input)).status,503);
    const fail=await post('/failure',input);assert.equal(fail.status,503);assert.doesNotMatch(await fail.text(),/secret exception/);
    for(let i=0;i<7;i++) assert.equal((await post('/api/ai-sevak',input)).status,200);
    assert.equal((await post('/api/ai-sevak',input)).status,429);
    assert.equal((await fetch(url+'/api/ai-sevak',{method:'DELETE'})).status,405);
    assert.equal((await fetch(url+'/api/ai-sevak/records')).status,404);
  } finally {server.closeAllConnections();await new Promise<void>(r=>server.close(()=>r()));}
});
