// Service worker: offline app shell (network-first for API, cache-first for static assets).
const CACHE = 'bifa-plus-v2';
const SHELL = ['/', '/css/app.css', '/js/app.js', '/js/core.js', '/js/i18n.js', '/js/assistant.js', '/js/shared/scoring.js', '/js/views/scorer.js', '/js/views/match.js', '/js/views/components.js', '/js/views/referee.js', '/manifest.webmanifest', '/img/icon.svg'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/') || u.pathname === '/ws') return;
  if (e.request.mode === 'navigate') { e.respondWith(fetch(e.request).catch(() => caches.match('/'))); return; }
  e.respondWith(fetch(e.request).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});
