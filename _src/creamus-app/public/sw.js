/* 크림어스 서비스 워커 — 앱을 고칠 때마다 VERSION 숫자를 올려요 */
const VERSION = 'creamus-v4';
const SHELL = ['/creamus/', '/creamus/index.html', '/creamus/manifest.webmanifest', '/creamus/icon-192.png', '/creamus/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // 화면(HTML)은 새 버전 우선, 안 되면 저장본
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then((res) => { const copy = res.clone(); caches.open(VERSION).then((c) => c.put('/creamus/index.html', copy)); return res; })
        .catch(() => caches.match('/creamus/index.html'))
    );
    return;
  }
  // 앱 파일·글꼴은 저장본 우선
  if (url.pathname.startsWith('/creamus/') || url.hostname.includes('fonts') || url.hostname.includes('jsdelivr') || url.hostname.includes('kakaocdn')) {
    e.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
        return res;
      }))
    );
  }
});
