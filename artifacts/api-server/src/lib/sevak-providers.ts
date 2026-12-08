export type Source = { id: string; title: string; url: string; kind: 'approved' | 'external'; text: string };
export type SevakConfig = { provider: string; model: string; baseUrl: string; key: string; search: string; searchKey: string };
export function loadSevakConfig(): SevakConfig {
  const provider = process.env.SEVAK_AI_PROVIDER || 'replit';
  return { provider, model: process.env.SEVAK_MODEL || 'gpt-5-mini',
    baseUrl: provider === 'openai-compatible' ? process.env.SEVAK_AI_BASE_URL || '' : process.env.AI_INTEGRATIONS_OPENAI_BASE_URL || '',
    key: provider === 'openai-compatible' ? process.env.SEVAK_AI_API_KEY || '' : process.env.AI_INTEGRATIONS_OPENAI_API_KEY || '',
    search: process.env.SEVAK_SEARCH_PROVIDER || 'none', searchKey: process.env.SEVAK_SEARCH_API_KEY || '' };
}
export function configured(c: SevakConfig) {
  // Managed proxy may use an internal HTTP transport. Only trust the
  // provisioned server environment, never a URL supplied by a chat request.
  return ['replit', 'openai-compatible'].includes(c.provider) &&
    (c.provider === 'replit' ? /^https?:\/\//.test(c.baseUrl) : c.baseUrl.startsWith('https://')) && !!c.key;
}
export function researchConfigured(c: SevakConfig) { return c.search === 'tavily' && !!c.searchKey; }
export function safeExternalUrl(value: unknown): value is string {
  if(typeof value !== 'string') return false;
  try { const u = new URL(value); return u.protocol === 'https:' && !u.username && !u.password &&
    !u.hash && !/^(localhost|127\.|0\.|10\.|192\.168\.|169\.254\.|\[|.*\.local$)/i.test(u.hostname) &&
    !/^172\.(1[6-9]|2\d|3[01])\./.test(u.hostname); } catch { return false; }
}
async function boundedJson(response: Response, limit: number) {
  if(!response.ok || !response.body) throw new Error('provider_unavailable');
  const reader = response.body.getReader(); let bytes = 0; const chunks: Uint8Array[] = [];
  try {
    while(true) { const {done,value} = await reader.read(); if(done) break;
      bytes += value.byteLength; if(bytes > limit) throw new Error('provider_size'); chunks.push(value); }
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } finally { await reader.cancel().catch(()=>{}); }
}
export async function searchWeb(c: SevakConfig, query: string, signal: AbortSignal, request = fetch): Promise<Source[]> {
  const response = await request('https://api.tavily.com/search', {method:'POST', signal,
    headers:{'Content-Type':'application/json', Authorization:`Bearer ${c.searchKey}`},
    body:JSON.stringify({query, max_results:4, search_depth:'basic', include_answer:false, include_raw_content:false})});
  const result = await boundedJson(response, 80000);
  if(!Array.isArray(result.results)) throw new Error('search_format');
  return result.results.filter((r: {url?: unknown;content?: unknown}) => safeExternalUrl(r.url) && typeof r.content === 'string')
    .slice(0,4).map((r: {title?: string;url:string;content:string},i:number) => ({
      id:`web-${i+1}`, title:String(r.title || 'External source').slice(0,160), url:r.url,
      text:r.content.slice(0,3500), kind:'external' as const }));
}
export async function complete(c: SevakConfig, system: string, prompt: string, signal: AbortSignal, request = fetch): Promise<unknown> {
  const response = await request(`${c.baseUrl.replace(/\/$/,'')}/chat/completions`, {method:'POST',signal,
    headers:{'Content-Type':'application/json',Authorization:`Bearer ${c.key}`},
    body:JSON.stringify({model:c.model,messages:[{role:'system',content:system},{role:'user',content:prompt}],
      max_completion_tokens:1800, ...(c.model.startsWith('gpt-5') ? {reasoning_effort:'low'} : {}),
      response_format:{type:'json_object'}, store:false})});
  const result = await boundedJson(response, 45000);
  return JSON.parse(result.choices?.[0]?.message?.content || '{}');
}
