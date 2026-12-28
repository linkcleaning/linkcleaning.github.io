/* 기억사진관 서비스 워커 — 앱 화면과 글꼴·아이콘을 저장해 인터넷 없이도 열리게 함.
   사진·사연은 여기 저장되지 않음(기기 IndexedDB). AI 요청(Gemini·Replicate)은 가로채지 않음. */
const CACHE = 'memory-studio-v68';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './privacy.html', './hero_ba.jpg', './hero_color.jpg', './hero_before.jpg', './hero_after.jpg', './demo_split.jpg', './lens.png', './ic_album.png', './ic_talk.png', './demo_before.jpg', './demo_after.jpg',
  'https://unpkg.com/lucide@0.469.0/dist/umd/lucide.min.js'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(CORE.map(u => c.add(new Request(u, { mode: u.startsWith('http') ? 'no-cors' : 'same-origin' })).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('memory-studio-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const CDN = /(^|\.)(unpkg\.com|fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net)$/;
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  // 컬러 실행기(onnxruntime)와 모델 파일은 가로채지 않음 — 브라우저가 직접 받게
  if (u.pathname.includes('onnxruntime-web') || u.hostname.endsWith('huggingface.co') || u.hostname.endsWith('hf.co')) return;
  if (u.origin === location.origin && (r.mode === 'navigate' || /\/(index\.html)?$/.test(u.pathname))) {
    e.respondWith(fetch(r, { cache: 'no-cache' }).then(res => { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); return res; })
      .catch(() => caches.match(r).then(m => m || caches.match('./index.html'))));
    return;
  }
  if (u.origin === location.origin || CDN.test(u.hostname)) {
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => {
      if (res.ok || res.type === 'opaque') { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); }
      return res;
    })));
  }
});
