import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import GlobalFooter from './GlobalFooter';

const renderFooter = () => renderToStaticMarkup(
  createElement(Router, {
    ssrPath: '/',
    children: createElement(GlobalFooter),
  }),
);

test('shared footer retains approved copy and navigation without direct contacts or inactive footer navigation', () => {
  const html = renderFooter();

  assert.match(html, /One Shakti\. Many Forms\. A Living Connection\./);
  assert.match(html, /A digital cultural platform for discovering and preserving living traditions\./);
  assert.doesNotMatch(html, /Prototype · editorial verification pending; not official institutional listings/);
  assert.match(html, /© 2026 DEBI SAKTI · Website preview/);
  assert.match(html, /Operated by Vikshu Foundation, a Section 8 company\./);
  assert.match(html, /Respecting many traditions, sources and Satsang experiences\./);
  for (const [label, href] of [
    ['Our approach', '/about'],
    ['Help centre', '/help'],
    ['Contact', '/contact'],
    ['Services &amp; availability', '/services'],
    ['Privacy Policy · draft', '/privacy-policy'],
    ['Terms &amp; Conditions · draft', '/terms-and-conditions'],
    ['Refund &amp; Cancellation · draft', '/refund-cancellation'],
    ['Internal legal review · draft', '/legal-review-checklist'],
    ['Connect with DEBI SAKTI', '/connect'],
    ['Prototype admin', '/admin'],
  ]) {
    assert.match(html, new RegExp(`href="${href}"[^>]*>${label}<`));
  }
  assert.doesNotMatch(html, /global-footer__quick-links|>Deity<|>Temple<|>Home</);
  assert.doesNotMatch(html, /www\.debisakti\.com|debisakti\.in@gmail\.com|919836533060/);
  assert.doesNotMatch(html, /@debisaktiofficial|@DebiSakti|Debi\.Sakti/);
  assert.match(html, /src="\/brand\/debi-sakti-approved-master\.jpg"/);
  assert.match(html, /width="75"/);
  assert.doesNotMatch(html, /height="75"/);
});

test('shared footer shows one accessible icon per platform and links each to Connect', () => {
  const html = renderFooter();
  const platforms = [
    ['instagram', 'Instagram'],
    ['facebook', 'Facebook'],
    ['telegram', 'Telegram'],
    ['whatsapp', 'WhatsApp'],
  ];

  for (const [id, platform] of platforms) {
    assert.match(
      html,
      new RegExp(`<a(?=[^>]*href="/connect")(?=[^>]*data-testid="footer-social-${id}")[^>]*>`),
      `missing accessible Connect link for ${platform}`,
    );
    assert.ok(html.includes(`aria-label="Open DEBI SAKTI Connect for official ${platform} details"`));
    assert.ok(html.includes(`title="Open DEBI SAKTI Connect for official ${platform} details"`));
  }
  assert.equal((html.match(/href="\/connect"/g) ?? []).length, 5);
  assert.equal((html.match(/class="global-footer__social-icon"/g) ?? []).length, 4);
});
