// Big art and sound are kept after the first visit; game code is fetched fresh when there is a connection.
const V = 'pit-9e84253d5d', BIG = /\/(heads|bodies|art|stages|voice)\/|\/sfx\.js|cdn\.jsdelivr\.net|fonts\.g/;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('pit-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return; const keep = r => { if (r.ok || r.type === 'opaque') { const c = r.clone(); caches.open(V).then(h => h.put(e.request, c)).catch(() => { }); } return r; };
  e.respondWith(BIG.test(e.request.url) ? caches.match(e.request).then(r => r || fetch(e.request).then(keep)) : fetch(e.request, { cache: 'no-cache' }).then(keep).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error())));
});
