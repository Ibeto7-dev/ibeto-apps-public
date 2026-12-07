// Only the offline notice is stored. Cache names include the registration scope
// because multiple project sites can share one GitHub Pages origin.
const scope = new URL(self.registration.scope);
const notice = new URL('offline.html', scope).href;
const prefix = `ibeto-notice:${scope.pathname}:`;
const cacheName = prefix + '2';

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.add(new Request(notice, { cache: 'reload' }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(prefix) && name !== cacheName) await caches.delete(name);
      if (name === 'ibeto-offline-v1') {
        const legacy = await caches.open(name);
        await legacy.delete(notice);
      }
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || request.mode !== 'navigate' ||
      url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname) ||
      /\.apk$/i.test(url.pathname)) return;

  event.respondWith((async () => {
    try {
      return await fetch(request, { cache: 'no-store' });
    } catch {
      const cache = await caches.open(cacheName);
      const page = await cache.match(notice);
      if (!page) return Response.error();
      return new Response(page.body, {
        status: 503,
        headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }
      });
    }
  })());
});
