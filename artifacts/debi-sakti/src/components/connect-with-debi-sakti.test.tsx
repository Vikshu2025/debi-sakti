import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ConnectWithDebiSaktiPage from './ConnectWithDebiSaktiPage';
import { officialSocialAccounts, officialSocialAccountsPath } from '../official-social-accounts';

test('official account registry contains the five founder-supplied account details', () => {
  assert.equal(officialSocialAccountsPath, '/connect');
  assert.deepEqual(officialSocialAccounts.map(account => [
    account.id,
    account.platform,
    account.displayName,
    account.username,
    account.url,
  ]), [
    ['instagram', 'Instagram', 'DEBI SAKTI', '@debisaktiofficial', 'https://www.instagram.com/debisaktiofficial/'],
    ['facebook-page', 'Facebook', 'DEBI SAKTI', '@DebiSakti', 'https://www.facebook.com/share/1QwGnED9HV/'],
    ['telegram-channel', 'Telegram', 'DEBI SAKTI – Official', '@DebiSaktiOfficial', 'https://t.me/DebiSaktiOfficial'],
    ['telegram-bot', 'Telegram', 'DEBI SAKTI', '@DebiSaktiBot', 'https://t.me/DebiSaktiBot'],
    ['whatsapp-business', 'WhatsApp', 'Debi Sakti', 'Debi.Sakti', 'https://wa.me/919836533060'],
  ]);
});

test('Connect page distinguishes Telegram channel and bot and uses safe external links', () => {
  const html = renderToStaticMarkup(createElement(ConnectWithDebiSaktiPage));
  assert.match(html, /Connect with DEBI SAKTI/);
  for (const account of officialSocialAccounts) {
    assert.ok(html.includes(`href="${account.url}"`), `missing ${account.id} link`);
    assert.ok(html.includes(`data-testid="card-account-${account.id}"`), `missing ${account.id} card`);
  }
  assert.equal((html.match(/target="_blank" rel="noopener noreferrer"/g) ?? []).length, 5);
  assert.match(html, /Broadcast channel/);
  assert.match(html, /Interactive bot/);
  assert.match(html, /Message on WhatsApp/);
  assert.equal((html.match(/\(opens in a new tab\)/g) ?? []).length, 5);
  assert.doesNotMatch(html, /data:image|qr-code|<canvas/);
});

test('official Connect page is reachable from the main menu, footer and Contact page', () => {
  const menu = readFileSync('artifacts/debi-sakti/src/launch-menu.ts', 'utf8');
  const nav = readFileSync('artifacts/debi-sakti/src/data.ts', 'utf8');
  const app = readFileSync('artifacts/debi-sakti/src/App.tsx', 'utf8');
  const footer = readFileSync('artifacts/debi-sakti/src/components/GlobalFooter.tsx', 'utf8');
  const metadata = readFileSync('artifacts/debi-sakti/src/components/PageMetadata.tsx', 'utf8');
  const businessPages = readFileSync('artifacts/debi-sakti/src/components/BusinessInformationPages.tsx', 'utf8');
  assert.match(menu, /label: 'Connect', href: officialSocialAccountsPath/);
  assert.match(nav, /\['Connect', officialSocialAccountsPath\]/);
  assert.match(app, /<GlobalFooter\/>/);
  assert.match(footer, /Connect with DEBI SAKTI/);
  assert.match(app, /officialSocialAccountsPath\) return <ConnectWithDebiSaktiPage/);
  assert.match(app, /businessInformationPaths\.contact\) return <ContactPage\/>/);
  assert.match(businessPages, /data-testid="contact-email-link"/);
  assert.match(businessPages, /data-testid="contact-whatsapp-link"/);
  assert.match(businessPages, /href=\{`mailto:\$\{CONTACT_EMAIL\}`\}/);
  assert.match(metadata, /Connect with DEBI SAKTI — Official Social Accounts/);
});
