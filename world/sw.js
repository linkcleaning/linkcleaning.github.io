/* 월드뷰 서비스워커 — 앱 화면은 오프라인에서도 열리고, 유튜브 영상은 캐시하지 않음 */
const VER = "worldview-v32";
const SHELL = ["./", "index.html", "manifest.json", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "i18n.js?v=5"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VER).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("worldview-") && k !== VER).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // 유튜브 영상·API는 항상 네트워크로 (캐시 안 함)
  if (/youtube|googlevideo|ytimg/.test(url.hostname)) return;
  // 영상 점검 결과(live.json)는 항상 새로
  if (url.pathname.endsWith("/live.json")) return;
  // 화면(HTML): 네트워크 먼저 → 안 되면 저장본
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).then(r => { caches.open(VER).then(c => c.put("index.html", r.clone())); return r; })
      .catch(() => caches.match("index.html")));
    return;
  }
  // 글꼴·아이콘 등: 저장본 먼저 → 없으면 받아서 저장
  if (url.origin === location.origin || /fonts\.(googleapis|gstatic)\.com|cdnjs\.cloudflare\.com/.test(url.hostname)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
      if (r.ok || r.type === "opaque") { const cp = r.clone(); caches.open(VER).then(c => c.put(req, cp)); }
      return r;
    })));
  }
});
