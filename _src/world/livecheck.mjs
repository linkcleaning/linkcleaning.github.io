// 월드뷰 라이브 영상 점검기 — 3시간마다 GitHub Actions가 실행
// index.html의 CAMS에서 영상 ID(videoId·alt)와 채널 자동찾기(find)를 읽어
// 유튜브에서 지금 재생되는지 확인하고 world/live.json에 결과를 적는다.
// 앱은 live.json을 읽어 끊긴 영상은 건너뛰고 살아 있는 예비 영상으로 자동 전환한다.
import fs from "node:fs";

const html = fs.readFileSync("world/index.html", "utf8");
const block = html.slice(html.indexOf("const CAMS = ["), html.indexOf("];", html.indexOf("const CAMS = [")) + 2);
const CAMS = new Function(block.replace("const CAMS =", "return") )();

const H = { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
  "accept-language": "ko-KR,ko;q=0.9,en;q=0.8", cookie: "CONSENT=YES+1; SOCS=CAI" };

const jsonAfter = (s, key) => { const i = s.indexOf(key); if (i < 0) return null; let j = s.indexOf("{", i), d = 0, k = j;
  for (; k < s.length; k++) { const ch = s[k]; if (ch === '"') { k++; while (s[k] !== '"') { if (s[k] === "\\") k++; k++; } continue; }
    if (ch === "{") d++; else if (ch === "}" && --d === 0) break; }
  try { return JSON.parse(s.slice(j, k + 1)); } catch { return null; } };

async function check(id) {
  try {
    const r = await fetch(`https://www.youtube.com/watch?v=${id}&hl=ko`, { headers: H });
    const pr = jsonAfter(await r.text(), "ytInitialPlayerResponse = ");
    if (!pr) return { id, state: "unknown", why: "응답 읽기 실패" };
    const ps = pr.playabilityStatus || {}, vd = pr.videoDetails || {};
    if (ps.status === "LOGIN_REQUIRED") return { id, state: "unknown", why: "유튜브 봇 확인" };
    if (ps.status !== "OK") return { id, state: "dead", why: `${ps.status} ${ps.reason || ""}`.trim() };
    if (ps.playableInEmbed === false) return { id, state: "dead", why: "앱 안 재생 막힘" };
    if (vd.isLiveContent && !vd.isLive) return { id, state: "dead", why: "방송 종료" };
    return { id, state: "ok", title: vd.title };
  } catch (e) { return { id, state: "unknown", why: String(e).slice(0, 80) }; }
}

async function findLive(ch, match) {
  try {
    const r = await fetch(`https://www.youtube.com/channel/${ch}/streams?hl=ko`, { headers: H });
    const d = jsonAfter(await r.text(), "ytInitialData = "); if (!d) return null;
    const out = []; JSON.stringify(d, (k, v) => { if (k === "videoRenderer" && v?.videoId) out.push(v); return v; });
    const live = out.filter(v => JSON.stringify(v.thumbnailOverlays || []).includes('"LIVE"') || JSON.stringify(v.badges || []).includes("LIVE"));
    const hit = live.find(v => (v.title?.runs || []).map(x => x.text).join("").includes(match));
    return hit ? hit.videoId : null;
  } catch { return null; }
}

const prev = fs.existsSync("world/live.json") ? JSON.parse(fs.readFileSync("world/live.json", "utf8")) : {};
const res = { updated: new Date().toISOString(), dead: [], found: {}, src: {}, why: {} };
for (const c of CAMS) {
  for (const f of [].concat(c.find || [])) { const v = await findLive(f.ch, f.match); if (v && v !== c.videoId) { res.found[c.id] = v; res.src[c.id] = f.name; break; } }
  if (c.find && !res.found[c.id] && prev.found?.[c.id]) { res.found[c.id] = prev.found[c.id]; res.src[c.id] = prev.src?.[c.id]; }
  const ids = [...new Set([res.found[c.id], c.videoId, ...(c.alt || [])].filter(Boolean))];
  for (const id of ids) {
    const r = await check(id);
    console.log(c.id, id, r.state, r.why || r.title || "");
    if (r.state === "dead") { res.dead.push(id); res.why[id] = r.why; }
    if (r.state === "unknown" && prev.dead?.includes(id)) { res.dead.push(id); res.why[id] = prev.why?.[id] || "이전 점검에서 끊김"; }
  }
  if (res.found[c.id] && res.dead.includes(res.found[c.id])) { delete res.found[c.id]; delete res.src[c.id]; }
}
res.dead = [...new Set(res.dead)];
const same = JSON.stringify({ ...prev, updated: 0 }) === JSON.stringify({ ...res, updated: 0 });
if (!same || !prev.updated || Date.now() - Date.parse(prev.updated) > 864e5) fs.writeFileSync("world/live.json", JSON.stringify(res, null, 1) + "\n");
console.log("끊긴 영상:", res.dead.length ? res.dead.join(", ") : "없음", "· 자동으로 찾은 영상:", JSON.stringify(res.found));
