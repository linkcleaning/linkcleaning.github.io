/* 약챙김 오프라인 작동용 — 고칠 때마다 CACHE 숫자를 올리세요 */
const CACHE = 'yakchaenggim-v10';
const CORE = ['./', 'index.html', 'manifest.json?v=3', 'icon-192.png?v=2', 'icon-512.png?v=2',
  'icon-maskable-512.png', 'apple-touch-icon.png?v=2', 'privacy.html', 'ja/', 'ja/privacy.html', 'ja/manifest.json', '/v.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  // 화면(페이지)은 인터넷 먼저, 안 되면 저장본
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { caches.open(CACHE).then(c => c.put(req, r.clone())); return r; })
      .catch(() => caches.match(req).then(r => r || caches.match('index.html'))));
    return;
  }
  // 그림·글꼴 등은 저장본 먼저, 없으면 받아서 저장
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
    if (r && (r.ok || r.type === 'opaque')) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); }
    return r;
  }).catch(() => hit)));
});
