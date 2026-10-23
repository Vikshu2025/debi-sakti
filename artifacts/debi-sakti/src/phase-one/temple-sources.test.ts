import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { templeClaims, templeSources, selectedTempleSlugs, sourceFieldsForTemple } from './temple-sources';
import { editorialRecords } from './editorial';
import { PhaseOnePage } from './PhaseOnePage';
import { SourceStatus } from './EditorialFields';
import { editorialVerificationMatrix } from './editorial-review';
import { debtas } from './content';
import { traditionClaims } from './tradition-sources';

test('claim register is limited to five existing routes, with direct evidence for every checked field', () => {
  assert.equal(templeClaims.length,20);
  assert.equal(new Set(templeClaims.map(claim=>claim.id)).size,20);
  assert.equal(new Set(templeSources.map(source=>source.id)).size,templeSources.length);
  for(const slug of selectedTempleSlugs){
    const claims=templeClaims.filter(claim=>claim.slug===slug);
    assert.deepEqual(claims.map(claim=>claim.field).sort(),['association','history','location','significance']);
    for(const claim of claims){
      const source=templeSources.find(source=>source.id===claim.sourceId);
      assert.ok(source);
      assert.ok(claim.evidence.length&&claim.evidence.every(text=>text.trim().length>5));
      assert.ok(claim.locator&&source.retrieval&&source.limitations);
      assert.equal(source.reviewedAt,'2026-10-21');
      assert.equal(new URL(source.url).protocol,'https:');
      const field=editorialRecords[`/temples/${slug}`].fields[claim.field];
      assert.equal(field.text,claim.text);
      assert.equal(field.citations?.[0].url,source.url);
      assert.equal(field.citations?.[0].claimId,claim.id);
      assert.equal(field.claimType,claim.kind);
    }
  }
  assert.deepEqual(sourceFieldsForTemple('not-selected'),{});
});

test('public temple pages show claim-level links, dates, pending galleries and attributed beliefs', () => {
  for(const slug of selectedTempleSlugs){
    const path=`/temples/${slug}`;
    const html=renderToStaticMarkup(createElement(Router,{ssrPath:path},createElement(PhaseOnePage,{path})));
    assert.equal((html.match(/data-source-state="verified"/g)??[]).length,4,path);
    assert.match(html,/Source-backed description — citation checked/);
    assert.match(html,/source checked 2026-10-21/);
    assert.match(html,/No verified or licensed images are approved for this gallery/);
    assert.match(html,/Visiting|visiting/);
    assert.doesNotMatch(html,/<img/);
    for(const claim of templeClaims.filter(claim=>claim.slug===slug)){
      assert.ok(html.includes(`claim ${claim.id}`),claim.id);
      assert.ok(html.includes(templeSources.find(source=>source.id===claim.sourceId)!.url),claim.id);
    }
    if(slug!=='puri-jagannath'){
      assert.match(html,/Traditional belief — source attributed/);
      assert.match(html,/not proof that the belief or spiritual event is historical fact/);
    }
  }
});

test('traditional narratives are not labelled verified historical events', () => {
  assert.equal(templeClaims.filter(claim=>claim.kind==='traditional-belief').length,4);
  for(const claim of templeClaims.filter(claim=>claim.kind==='traditional-belief')){
    const field=editorialRecords[`/temples/${claim.slug}`].fields[claim.field];
    const html=renderToStaticMarkup(createElement(SourceStatus,{field}));
    assert.match(html,/Traditional belief — source attributed/);
    assert.doesNotMatch(html,/Verified \/ source cited/);
  }
});

test('source copy preserves existing internal deity navigation without promoting the Vishnu association', () => {
  for(const [slug,href] of [
    ['tarakeswar','/pancha-debta/shiva'],
    ['puri-jagannath','/pancha-debta/vishnu'],
    ['adyapeath','/devis/adya-maa'],
  ]){
    assert.equal(editorialRecords[`/temples/${slug}`].fields.association.href,href);
    const path=`/temples/${slug}`;
    const html=renderToStaticMarkup(createElement(Router,{ssrPath:path},createElement(PhaseOnePage,{path})));
    assert.ok(html.includes(`href="${href}"`));
  }
  assert.match(editorialRecords['/temples/puri-jagannath'].fields.association.text,/not a theological conclusion verified by this source/);
});

test('no source status leaks into other pages, owner selections or image verification', () => {
  const allowed=new Set([...selectedTempleSlugs.map(slug=>`/temples/${slug}`),...traditionClaims.filter(claim=>claim.field!=='context').map(claim=>claim.path)]);
  for(const [path,record] of Object.entries(editorialRecords)){
    if(!allowed.has(path))for(const field of Object.values(record.fields)) assert.notEqual(field.state,'verified',path);
    assert.equal(record.fields.gallery.state,'unavailable',path);
  }
  for(const slug of ['ganesha','surya']) assert.equal(debtas.find(debta=>debta.slug===slug)?.href,'');
  assert.equal(editorialRecords['/devis/adya-maa'].fields.location.state,'user-supplied');
  assert.equal(editorialRecords['/pancha-debta/vishnu'].fields.association.state,'user-supplied');
});

test('review matrix reflects checked claims and honest source limitations rather than all-pending copy', () => {
  for(const claim of templeClaims){
    const row=editorialVerificationMatrix.find(row=>row.page===`/temples/${claim.slug}`&&row.claim===claim.text);
    assert.ok(row);
    assert.equal(row.citations.length,1);
    assert.match(row.currentOrigin,/citation checked/);
    assert.doesNotMatch(row.pending,/No independent review recorded/);
  }
  assert.match(editorialRecords['/temples/nabagraha'].fields.location.text,/alternative Chitrachal spelling still needs/);
  assert.match(editorialRecords['/temples/adyapeath'].fields.history.text,/not independent archival corroboration/);
  assert.match(editorialRecords['/temples/puri-jagannath'].fields.association.text,/Vishnu remains user-provided/);
});
