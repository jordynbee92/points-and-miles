// Keeps the app's own files on the phone so it opens without a connection. Raise VERSION to ship an update, which shows the next time the app is opened or reloaded.
// It never stores balances or trips: the data store looks after those.
const VERSION = 'points-11';
const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/';
const FILES = ['./', 'index.html', 'css/style.css', 'js/app.js', 'js/banners.js', 'js/share.js', 'js/store.js', 'js/discover.js', 'js/sample.js', 'js/config.js', 'js/cloud.js', 'manifest.webmanifest',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  SDK + 'firebase-app.js', SDK + 'firebase-auth.js', SDK + 'firebase-firestore.js'];

self.addEventListener('install', e => e.waitUntil(
  caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting())));

self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(names => Promise.all(names.filter(n => n.startsWith('points-') && n !== VERSION).map(n => caches.delete(n)))).then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !(e.request.url.startsWith(self.registration.scope) || e.request.url.startsWith(SDK))) return;
  // The card offers change every day, so ask for them first and fall back to the last copy.
  if (new URL(e.request.url).pathname.endsWith('/data/offers.json')) {
    e.respondWith(fetch(e.request).then(r => {
      if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(VERSION).then(c => c.put(e.request, copy))); }
      return r;
    }, async () => await (await caches.open(VERSION)).match(e.request, {ignoreSearch: true}) || Response.error()));
    return;
  }
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request, {ignoreSearch: true})).then(hit => hit || fetch(e.request)));
});
