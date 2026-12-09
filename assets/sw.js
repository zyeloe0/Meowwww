/* HASIB X GLORY — service worker: app shell + offline page. API calls are never cached. */
const V = 'hx-v6';
const SHELL = ['/offline', '/assets/premium.css?v=4', '/assets/premium.js?v=5', '/assets/reviews.js?v=1', '/assets/icons/icon-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL).catch(() => {})).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.startsWith('/api/') || u.pathname.startsWith('/uploads/') || u.pathname === '/logo.svg' || u.pathname === '/manifest.json') return;   // always live
  if (u.pathname.startsWith('/assets/')) {                                   // static files: cache first
    e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); return res; })));
    return;
  }
  if (r.mode === 'navigate') {                                              // pages: network first, offline page as fallback
    e.respondWith(fetch(r).catch(() => caches.match('/offline')));
  }
});
