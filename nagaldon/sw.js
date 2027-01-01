// 나갈돈: 인터넷이 없어도 열리게 하는 파일 (index.html과 같은 폴더에 두세요)
const C = 'nagaldon-v12';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('nagaldon-') && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())
));
self.addEventListener('fetch', e => {
  if (e.request.mode !== 'navigate') return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(C).then(x => x.put('./', c))); }
    return r;
  }).catch(() => caches.open(C).then(x => x.match('./')).then(r => r || Response.error())));
});
