// Build-time snapshot of PUBLIC editorial records only. No database or credentials.
// Run after source-register edits; a freshness test guards against stale snapshots.
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const root = new URL('../../../', import.meta.url);
const result = await build({
  stdin: {contents: `export { editorialRecords } from './artifacts/debi-sakti/src/phase-one/editorial.ts';
    export { traditionClaims, traditionSources } from './artifacts/debi-sakti/src/phase-one/tradition-sources.ts';
    export { taraOwnerSource } from './artifacts/debi-sakti/src/phase-one/tara-source-content.ts';`,
    resolveDir:fileURLToPath(root),loader:'ts'},
  bundle:true,platform:'node',format:'esm',write:false,metafile:true,
});
const {editorialRecords,traditionClaims,traditionSources,taraOwnerSource} =
  await import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`);
const records = Object.entries(editorialRecords).map(([url,record])=>({
  title:record.title,url, fields:Object.entries(record.fields).map(([name,f])=>({
    name,state:f.state,text:f.text,claimType:f.claimType || 'editorial',
    citations:f.citations || [],
  })),
}));
const context = traditionClaims.filter(c=>c.field==='context').map(c=>({
  title:c.path,url:c.path,fields:[{name:'context',state:'verified',text:c.text,claimType:c.kind,
    citations:traditionSources.filter(s=>s.id===c.sourceId).map(s=>({title:s.title,url:s.url,attribution:`${s.publisher}. ${s.limitations}`}))}],
}));
const ownerProvided = [{
  title:taraOwnerSource.title,url:'/dash-mahavidya/tara',
  fields:[{name:'user-provided source text',state:'user-supplied',text:taraOwnerSource.retrievalText,
    claimType:'user-provided',citations:[]}],
}];
const hashes = {};
for(const input of Object.keys(result.metafile.inputs).sort()) {
  if(input==='<stdin>') continue;
  const absolute = new URL(input,import.meta.url);
  // Metafile paths are relative to the process CWD, not this script.
  const content = await readFile(input);
  hashes[input]=createHash('sha256').update(content).digest('hex');
}
await writeFile(new URL('../src/lib/sevak-editorial.generated.ts',import.meta.url),
  '// Generated from public editorial records. Refresh: node scripts/refresh-sevak-editorial.mjs\n'+
  'export const editorialSnapshot = '+JSON.stringify({records:[...records,...context,...ownerProvided],hashes},null,2)+';\n');
console.log(`Indexed ${records.length+context.length+ownerProvided.length} public records; no private data.`);
