/* NOTISELF Koç Kokpiti — çevrimdışı kabuk. API istekleri önbelleğe alınmaz. */
var SURUM = 'kokpit-1.6';
var KABUK = ['./', 'index.html', 'css/app.css', 'config.js', 'js/karar.js', 'js/qr.js', 'js/api.js', 'js/app.js', 'js/portal.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'img/kahraman.jpg'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(SURUM).then(function (c) { return c.addAll(KABUK); })); self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x !== SURUM; }).map(function (x) { return caches.delete(x); })); }));
  self.clients.claim();
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // API ve yazı tipleri ağdan
  e.respondWith(fetch(e.request).then(function (r) {
    var kopya = r.clone(); caches.open(SURUM).then(function (c) { c.put(e.request, kopya); }); return r;
  }).catch(function () { return caches.match(e.request).then(function (r) { return r || caches.match('index.html'); }); }));
});
