import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { RemedyPage } from './RemedyPage';
import { SevaDanPage } from './SevaDanPage';

test('Remedy page contains exactly the three approved selectable topics and no details', () => {
  const html = renderToStaticMarkup(createElement(RemedyPage));
  const topics = [...html.matchAll(/class="card remedy-topic"[^>]*>([^<]+)<\/button>/g)].map((match) => match[1]);

  assert.deepEqual(topics, ['Vedic', 'Tantrik', 'Jyotish']);
  assert.equal((html.match(/<button\b/g) ?? []).length, 3);
  assert.match(html, /aria-pressed="false"/);
  assert.doesNotMatch(html, /details|subsection|booking|service/i);
});

test('Seva/Dan has a separate empty content state without Remedy topics or transaction actions', () => {
  const html = renderToStaticMarkup(createElement(SevaDanPage));

  assert.match(html, /<h1>Seva\/Dan<\/h1>/);
  assert.match(html, /Content not yet provided/);
  assert.doesNotMatch(html, />Vedic<|>Tantrik<|>Jyotish<|booking|payment|donation/i);
});
