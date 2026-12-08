/**
 * sw.js - OFFLINE HELPER (service worker)
 *
 * Tries the network first; if there is no connection it shows the last copy you opened.
 * API calls (/api/...) are never cached, so nobody sees old or another user's data.
 * Only works when the built site is on https.
 */
/* IQC Portal offline cache: network first, falls back to the last copy you opened. */
const CACHE = 'iqc-portal-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET' || !r.url.startsWith(self.location.origin)) return;
  if (new URL(r.url).pathname.includes('/api/')) return; // data from the server must never come from the cache
  e.respondWith(
    fetch(r).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(r, copy)); return res; })
      .catch(() => caches.match(r).then((m) => m || caches.match('./') || caches.match('index.html')))
  );
});
