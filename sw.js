// GTRY Web - service worker sederhana: biar bisa di-install dan cepat dibuka.
// Data dari Supabase TIDAK disimpan di cache, selalu ambil yang terbaru.
const CACHE = 'gtry-glass-v8';
const SHELL = ['./', 'index.html', 'app.js', 'api.js', 'config.js', 'coin.png', 'logo.jpg', 'kv.jpg', 'icon-192.png'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // Supabase, Discord, dll: langsung ke internet
  // file web: ambil terbaru dulu, kalau offline pakai cache
  e.respondWith(
    fetch(e.request).then((r) => {
      const copy = r.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
      return r;
    }).catch(() => caches.match(e.request).then((r) => r || caches.match('index.html')))
  );
});
