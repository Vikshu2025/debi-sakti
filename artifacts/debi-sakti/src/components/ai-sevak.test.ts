import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Router } from 'wouter';
import AiSevakPage from './AiSevakPage';

test('AI help desk renders identity, consent, language, bounded input and accessible pending UI',()=>{
  const client=new QueryClient({defaultOptions:{queries:{retry:false}}});
  const html=renderToStaticMarkup(createElement(QueryClientProvider,{client},
    createElement(Router,{ssrPath:'/ai-sevak'},createElement(AiSevakPage))));
  for(const term of ['AI Sevak','not a priest','not a priest or temple authority','checkbox-consent','toggle-research',
    'value="en"','value="bn"','value="hi"','maxLength="1200"','aria-live="polite"','button-clear']) {
    assert.ok(html.includes(term),term);
  }
  assert.match(html,/<button[^>]*data-testid="button-send"[^>]*disabled/);
  assert.doesNotMatch(html,/<input[^>]*type="(?:email|file|password)"/);
  client.clear();
});
test('conversation is ephemeral, bounded, cancellable, consent-controlled and safe text',()=>{
  const source=readFileSync('artifacts/debi-sakti/src/components/AiSevakPage.tsx','utf8');
  assert.doesNotMatch(source,/localStorage|sessionStorage|dangerouslySetInnerHTML/);
  assert.match(source,/slice\(-6\)/);assert.match(source,/used >= 12/);
  assert.match(source,/gcTime:0/);assert.match(source,/AbortSignal.timeout\(35000\)/);
  assert.match(source,/controller.current\?\.abort/);assert.match(source,/id !== gen.current/);
  assert.match(source,/consent && !pending/);assert.match(source,/rel="noopener noreferrer"/);
});
test('AI Sevak uses the existing route in compact header and remains in the landing header only there',()=>{
  const app=readFileSync('artifacts/debi-sakti/src/App.tsx','utf8');
  const bottom=readFileSync('artifacts/debi-sakti/src/components/BottomNavigation.tsx','utf8');
  assert.match(app,/<nav className="identity-controls"[\s\S]*?!isLandingPage && !isCommunityPage && !isDashboardPage && <Link className="nav-ai-sevak" href="\/ai-sevak"[\s\S]*?<ProfileControl/);
  assert.match(app,/<div className="nav-utility">[\s\S]*?isLandingPage && <Link className="nav-ai-sevak" href="\/ai-sevak"[\s\S]*?className="mobile-toggle"/);
  assert.doesNotMatch(app,/A living cultural platform for Devi Shakti traditions/);
  assert.doesNotMatch(app,/className="sevak-entry"/);
  assert.match(app,/if\(path==='\/ai-sevak'\) return <AiSevakPage\/>/);
  assert.doesNotMatch(bottom,/ai-sevak|AI Sevak/);
  const shellCss=readFileSync('artifacts/debi-sakti/src/index.css','utf8');
  const landingCss=readFileSync('artifacts/debi-sakti/src/components/devotional-home.css','utf8');
  assert.match(shellCss,/nav-ai-sevak:focus-visible/);
  assert.ok(shellCss.includes('.nav-utility { grid-column:2; grid-row:2; justify-self:end; }'));
  assert.match(landingCss,/body\[data-debi-welcome="true"\] \.header \.nav-utility/);
});
