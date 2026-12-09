// Cache dos ficheiros do jogo (como o "data caching" dos jogos Unity no browser).
// - assets/*: vem da cache se já lá estiver; senão descarrega e guarda.
// - assets/map.json?v=X: sempre da rede (com cache só se estiver offline); se X mudar, a cache antiga é apagada.
const ASSETS = 'gilla-assets', VER = 'gilla-ver';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

async function checkVersion(v) {
  if (!v) return;
  const vc = await caches.open(VER), old = await vc.match('v');
  const prev = old ? await old.text() : null;
  if (prev !== v) { await caches.delete(ASSETS); await vc.put('v', new Response(v)); }
}

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || req.headers.has('range')) return;
  const path = url.pathname.slice(new URL(self.registration.scope).pathname.length);
  if (!path.startsWith('assets/')) return;

  if (path === 'assets/map.json') {
    e.respondWith((async () => {
      try {
        const r = await fetch(req);
        if (r.ok) { await checkVersion(url.searchParams.get('v')); (await caches.open(ASSETS)).put(req, r.clone()).catch(() => { }); }
        return r;
      } catch (err) { const c = await caches.match(req); if (c) return c; throw err; }
    })());
    return;
  }

  e.respondWith((async () => {
    const cache = await caches.open(ASSETS);
    const hit = await cache.match(req);
    if (hit) return hit;
    const r = await fetch(req);
    if (r.status === 200) cache.put(req, r.clone()).catch(() => { });   // cheio/sem espaço: continua a funcionar sem guardar
    return r;
  })());
});
