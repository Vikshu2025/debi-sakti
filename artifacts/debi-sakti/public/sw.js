const CACHE_PREFIX = 'debi-sakti-app-shell-';
const CACHE_NAME = `${CACHE_PREFIX}v1`;
const DEVELOPMENT_MODE = new URL(self.location.href).searchParams.get('mode') === 'development';
const APP_SHELL = [
  '/',
  '/manifest.webmanifest',
  '/brand/debi-sakti-icon-192.png',
  '/brand/debi-sakti-icon-512.png',
];

self.addEventListener('install', event => {
  if (DEVELOPMENT_MODE) return;
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)));
});

self.addEventListener('activate', event => {
  if (DEVELOPMENT_MODE) return;
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys
        .filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
        .map(key => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', event => {
  if (DEVELOPMENT_MODE || event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).catch(async () => {
        const cache = await caches.open(CACHE_NAME);
        return (await cache.match('/')) || Response.error();
      }),
    );
    return;
  }

  const isStaticAsset = url.pathname.startsWith('/assets/')
    || url.pathname.startsWith('/brand/')
    || url.pathname.startsWith('/visuals/');
  if (!isStaticAsset) return;

  event.respondWith(
    caches.open(CACHE_NAME).then(async cache => {
      const cached = await cache.match(event.request);
      if (cached) return cached;
      const response = await fetch(event.request);
      if (response.ok && response.type === 'basic') {
        await cache.put(event.request, response.clone());
      }
      return response;
    }),
  );
});
