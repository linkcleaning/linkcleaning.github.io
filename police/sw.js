const CACHE = 'police-v5';
const ASSETS = ['./', './index.html', './data-const.js', './data-crim.js', './data-police.js', './detail-const.js', './detail-crim.js', './detail-police.js', './data-notes.js','./gichul-const.js','./gichul-crim.js','./gichul-police.js','./study-const2.js','./study-crim2.js','./study-police2.js','./update-2026.js','./study-3.js','./detail-3.js','./study-4.js', './icon-192.png', '/v.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('police-') && k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok && (req.url.startsWith(self.location.origin) || /jsdelivr/.test(req.url))) {
        const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy));
      }
      return res;
    }).catch(() => caches.match(req).then(r => r || caches.match('./index.html')))
  );
});
