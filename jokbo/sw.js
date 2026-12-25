/* 나의 청주한씨 족보 — 오프라인용 서비스 워커 */
const CACHE='cjhan-jokbo-v3';
const CORE=['./','index.html','manifest.json','icon-192.png','icon-512.png','apple-touch-icon.png','favicon-48.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>Promise.all(CORE.map(u=>c.add(u).catch(()=>{})))));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const r=e.request; if(r.method!=='GET') return;
  // 화면(HTML)은 인터넷 먼저, 안 되면 저장본
  if(r.mode==='navigate'){
    e.respondWith(fetch(r).then(res=>{const cp=res.clone();caches.open(CACHE).then(c=>c.put('./',cp));return res;})
      .catch(()=>caches.match(r).then(m=>m||caches.match('./'))));
    return;
  }
  // 공용 족보 자료와 깃허브 주소는 항상 인터넷에서
  if(r.url.includes('family.json')||r.url.includes('api.github.com')) return;
  // 그 밖(아이콘·글꼴·스타일)은 저장본 먼저, 없으면 받아서 저장
  e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{if(res&&(res.ok||res.type==='opaque')){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp));}return res;})));
});
