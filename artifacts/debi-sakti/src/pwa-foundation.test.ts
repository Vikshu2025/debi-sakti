import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const publicDir = new URL('../public/', import.meta.url);

test('PWA manifest references the approved brand icon sizes and standalone app scope', async () => {
  const manifest = JSON.parse(await readFile(new URL('manifest.webmanifest', publicDir), 'utf8')) as {
    start_url: string;
    scope: string;
    display: string;
    icons: Array<{ src: string; sizes: string; purpose: string }>;
  };
  assert.equal(manifest.start_url, '/');
  assert.equal(manifest.scope, '/');
  assert.equal(manifest.display, 'standalone');
  assert.deepEqual(manifest.icons.map(icon => icon.sizes), ['192x192', '512x512']);
  assert.ok(manifest.icons.every(icon => icon.purpose === 'any' && icon.src.startsWith('/brand/debi-sakti-icon-')));
});

test('service worker excludes API requests and uses a non-forced update lifecycle', async () => {
  const worker = await readFile(new URL('sw.js', publicDir), 'utf8');
  assert.ok(worker.includes("url.pathname.startsWith('/api/')"));
  assert.doesNotMatch(worker, /skipWaiting/);
  assert.ok(worker.includes("cache.match('/')"));
});
