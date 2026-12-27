// Keeps the app's own files on the phone so it opens without a connection. Raise VERSION to ship an update.
// It never stores balances or trips: the data store looks after those.
const VERSION = 'points-3';
const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/';
const FILES = ['./', 'index.html', 'css/style.css', 'js/app.js', 'js/banners.js', 'js/store.js', 'js/sample.js', 'js/config.js', 'js/cloud.js', 'manifest.webmanifest',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  SDK + 'firebase-app.js', SDK + 'firebase-auth.js', SDK + 'firebase-firestore.js'];

self.addEventListener('install', e => e.waitUntil(
  caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'}))))));

self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(names => Promise.all(names.filter(n => n.startsWith('points-') && n !== VERSION).map(n => caches.delete(n)))).then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !(e.request.url.startsWith(self.registration.scope) || e.request.url.startsWith(SDK))) return;
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request, {ignoreSearch: true})).then(hit => hit || fetch(e.request)));
});
