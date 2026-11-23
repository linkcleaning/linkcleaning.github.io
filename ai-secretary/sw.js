// 비서실 앱 오프라인 대비 (대표님 11/23 "회사 거 이러면 되겠니")
// GitHub(앱이 올라가 있는 곳)이 잠깐 멈춰도 마지막으로 받은 화면·기록으로 앱이 열리게 한다.
// 화면(html)·기록(data/*.json): 인터넷 먼저 → 4초 안에 안 오거나 오류 화면이면 저장해 둔 것
// 그림·스크립트: 저장해 둔 것 먼저 보여 주고 뒤에서 새로 받아 둠
const CACHE = 'linkoffice-v1';
const SHELL = ['./', './index.html', './office.html', './assets/lux.css', './manifest.webmanifest', './icon-192.png', '/v.js'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(SHELL.map((u) => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('linkoffice-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

function timeout(ms) { return new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms)); }
async function netFirst(req, key) {
  const c = await caches.open(CACHE);
  try {
    const res = await Promise.race([fetch(req), timeout(4000)]);
    if (res && res.ok) { c.put(key || req, res.clone()); return res; }
    throw new Error('bad ' + (res && res.status));
  } catch (e) {
    const hit = (await c.match(key || req, { ignoreSearch: true })) || (req.mode === 'navigate' ? await c.match('./index.html') : null);
    if (hit) return hit;
    throw e;
  }
}
async function cacheFirst(req) {
  const c = await caches.open(CACHE);
  const hit = await c.match(req, { ignoreSearch: false });
  const net = fetch(req).then((res) => { if (res && res.ok) c.put(req, res.clone()); return res; }).catch(() => null);
  if (hit) { net; return hit; }
  const res = await net;
  if (res) return res;
  const loose = await c.match(req, { ignoreSearch: true });
  if (loose) return loose;
  return Response.error();
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // 허브·날씨 등 다른 곳은 그대로
  if (req.mode === 'navigate' || url.pathname.endsWith('.html')) {
    const key = new Request(url.origin + url.pathname);
    e.respondWith(netFirst(req, key));
    return;
  }
  if (url.pathname.includes('/ai-secretary/data/') || url.pathname === '/v.js') {
    const key = new Request(url.origin + url.pathname);
    e.respondWith(netFirst(req, key));
    return;
  }
  if (url.pathname.startsWith('/ai-secretary/')) e.respondWith(cacheFirst(req));
});
