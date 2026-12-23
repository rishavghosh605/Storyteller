// Offline app shell. The network always wins when it is there, so a new version
// is never held back by the cache; the cache only answers when the connection is gone.
// Books, places and pictures live in IndexedDB and need nothing from here.
const CACHE = 'grandma-v2';
const FONTS = ['https://fonts.googleapis.com', 'https://fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const res = await fetch('./', { cache: 'no-cache' });
    const html = await res.clone().text();
    await cache.put('./', res);
    // The versioned scripts and stylesheet that this page names.
    const urls = [...new Set(html.match(/(?:\.\/)?(?:js|css)\/[\w.-]+\?v=\w+/g) || [])];
    await Promise.all(urls.map(u => cache.add(u).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => e.waitUntil((async () => {
  await caches.delete('grandma-new-v1'); // the shell from when this app lived at /new
  await self.clients.claim();
})()));

async function keep(request, response) {
  const cache = await caches.open(CACHE);
  const url = new URL(request.url);
  // Only one version of a file is kept.
  if (url.search.startsWith('?v=')) {
    for (const old of await cache.keys()) {
      const o = new URL(old.url);
      if (o.origin === url.origin && o.pathname === url.pathname && o.search !== url.search) await cache.delete(old);
    }
  }
  await cache.put(request, response);
}

self.addEventListener('fetch', e => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== 'GET' || !(url.origin === location.origin || FONTS.includes(url.origin))) return;
  e.respondWith((async () => {
    try {
      const response = await fetch(request);
      if (response.ok && response.status === 200) e.waitUntil(keep(request, response.clone()).catch(() => {}));
      return response;
    } catch (err) {
      const hit = await caches.match(request) || (request.mode === 'navigate' && !url.pathname.includes('/archive/') ? await caches.match('./') : null);
      if (hit) return hit;
      throw err;
    }
  })());
});
