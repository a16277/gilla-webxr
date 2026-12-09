// Cache dos ficheiros do jogo (como o "data caching" dos jogos Unity no browser).
// - assets/*: vem da cache se já lá estiver; senão descarrega e guarda.
// - assets/map.json?v=X: sempre da rede (com cache só se estiver offline); se X mudar, a cache antiga é apagada.
const ASSETS = 'gilla-assets', VER = 'gilla-ver';
const SHELL = 'gilla-shell', SHELL_FILES = ['./', 'index.html', 'manifest.webmanifest', 'favicon.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable.png', 'icons/apple-touch.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(SHELL).then(c => c.addAll(SHELL_FILES)).catch(() => {})); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

async function checkVersion(v) {
  if (!v) return;
  const vc = await caches.open(VER), old = await vc.match('v');
  const prev = old ? await old.text() : null;
  if (prev !== v) { await caches.delete(ASSETS); await vc.put('v', new Response(v)); }
}

self.addEventListener('fetch', e => {
  const r0 = e.request, u0 = new URL(r0.url);
  if (r0.method === 'GET' && u0.origin === location.origin && !u0.pathname.includes('/assets/')) {
    const path0 = u0.pathname.slice(new URL(self.registration.scope).pathname.length);
    if (path0 === '' || /^(index\.html|manifest\.webmanifest|favicon\.png|icons\/)/.test(path0)) {
      e.respondWith((async () => {
        try { const net = await fetch(r0); if (net.ok) (await caches.open(SHELL)).put(r0, net.clone()).catch(() => {}); return net; }
        catch (err) { const c = await caches.match(r0); if (c) return c; const idx = await caches.match('index.html'); if (idx && r0.mode === 'navigate') return idx; throw err; }
      })());
      return;
    }
  }
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || req.headers.has('range')) return;
  const path = url.pathname.slice(new URL(self.registration.scope).pathname.length);
  if (!path.startsWith('assets/') || path.startsWith('assets/video/')) return;   // (the video streams by itself)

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
