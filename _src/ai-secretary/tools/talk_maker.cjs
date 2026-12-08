// 디자인실 '캐릭터 대화형 쇼츠' 틀 v1 (2026-12-08 대표님 "이런식으로 캐릭을 넣어서 쇼츠를 만들면 재미있지 않을까" → "한번해보자")
//  고정 무대: 맨 위 주제 띠 · 가운데 화면 카드(실제 사진·체크 카드) · 아래 무대에 대표 3D 캐릭터(왼쪽)와 링링이(오른쪽) · 말풍선 자막
//  링링이 = 손님이 실제로 하는 질문, 대표 캐릭터 = 12년 현장 답. 사실은 블로그·편집회의를 통과한 내용만.
// 사용: node _src/ai-secretary/tools/talk_maker.cjs spec.json out.mp4   (소리 없음 — 업로드 때 음악)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');

const [, , specPath, outPath] = process.argv;
if (!specPath || !outPath) { console.error('사용: node talk_maker.cjs spec.json out.mp4'); process.exit(1); }
const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
const FPS = 30, ROOT = path.resolve(__dirname, '../../../ai-secretary/data');
const img = (f) => { if (!f) return ''; const p = path.isAbsolute(f) ? f : path.join(ROOT, f); return 'data:image/' + (p.endsWith('.png') ? 'png' : 'jpeg') + ';base64,' + fs.readFileSync(p).toString('base64'); };
const LOGO = img('char/linkclean-3d/logo-3d.png');
const POSES = {}; for (const l of spec.lines) if (l.pose && !POSES[l.pose]) POSES[l.pose] = img('char/linkclean-3d/' + l.pose + '.png');
if (spec.outroPose) POSES[spec.outroPose] = img('char/linkclean-3d/' + spec.outroPose + '.png');
const CARDIMG = spec.lines.map((l) => (l.card && l.card.img ? img(l.card.img) : ''));

// 대사 길이에 맞춰 시간 배분: 기본 1.6초 + 글자당 0.075초 (최소 2.6초)
let acc = 0; const T = spec.lines.map((l) => { const d = Math.max(2.6, 1.6 + [...l.text].length * 0.075); const s = acc; acc += d; return { s, d }; });
const OUTRO = 3.2, TOTAL = acc + OUTRO;

// 링링이: 주황 두건 꼬마 청소부(우리가 그린 원본 캐릭터)
const RING = `<svg viewBox="0 0 300 420" xmlns="http://www.w3.org/2000/svg">
 <ellipse cx="150" cy="405" rx="95" ry="12" fill="rgba(0,0,0,.22)"/>
 <rect x="95" y="250" width="110" height="130" rx="40" fill="#0E5A63"/>
 <rect x="112" y="268" width="76" height="70" rx="14" fill="#F6F1E7"/>
 <circle cx="150" cy="300" r="15" fill="#2E9E52"/><text x="150" y="306" font-size="16" text-anchor="middle" fill="#fff" font-weight="900">L</text>
 <rect x="104" y="372" width="34" height="30" rx="12" fill="#3B3B3B"/><rect x="162" y="372" width="34" height="30" rx="12" fill="#3B3B3B"/>
 <rect x="62" y="262" width="40" height="26" rx="13" fill="#0E5A63" transform="rotate(-25 82 275)"/>
 <g transform="translate(212 236) rotate(18)"><rect x="0" y="0" width="22" height="52" rx="8" fill="#F28C28"/><rect x="-4" y="-14" width="30" height="18" rx="6" fill="#fff"/><rect x="18" y="-12" width="18" height="6" rx="3" fill="#ddd"/></g>
 <circle cx="150" cy="160" r="98" fill="#FFD9B8"/>
 <path d="M52 150 Q60 52 150 50 Q240 52 248 150 Q200 112 150 112 Q100 112 52 150Z" fill="#F28C28"/>
 <circle cx="96" cy="92" r="10" fill="#fff" opacity=".9"/><circle cx="196" cy="80" r="8" fill="#fff" opacity=".9"/><circle cx="148" cy="70" r="7" fill="#fff" opacity=".9"/>
 <path d="M244 132 l34 -14 l-6 30 z" fill="#E2701A"/><path d="M244 140 l30 18 l-26 14 z" fill="#E2701A"/>
 <ellipse cx="114" cy="168" rx="13" ry="17" fill="#2B2B2B"/><ellipse cx="186" cy="168" rx="13" ry="17" fill="#2B2B2B"/>
 <circle cx="118" cy="162" r="5" fill="#fff"/><circle cx="190" cy="162" r="5" fill="#fff"/>
 <ellipse cx="92" cy="200" rx="16" ry="9" fill="#FF9E9E" opacity=".7"/><ellipse cx="208" cy="200" rx="16" ry="9" fill="#FF9E9E" opacity=".7"/>
 <path id="m" d="M132 208 Q150 226 168 208" stroke="#7A3B2E" stroke-width="7" fill="none" stroke-linecap="round"/>
</svg>`;

const esc = (t) => String(t || '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const hl = (t) => esc(t).replace(/\[(.+?)\]/g, '<b>$1</b>'); // [강조] → 주황 글씨

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0}
html,body{width:1080px;height:1920px;overflow:hidden;font-family:"Noto Sans CJK KR",sans-serif}
#s{position:absolute;inset:0;overflow:hidden;background:radial-gradient(120% 70% at 50% 18%,#15707A 0%,#0B3D45 62%,#082C33 100%)}
.grid{position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.05) 2px,transparent 2px),linear-gradient(90deg,rgba(255,255,255,.05) 2px,transparent 2px);background-size:90px 90px}
.floor{position:absolute;left:0;right:0;bottom:0;height:430px;background:linear-gradient(180deg,#F2A54A 0%,#E2701A 100%)}
.floor:before{content:"";position:absolute;left:0;right:0;top:0;height:16px;background:#FFD08A}
.topic{position:absolute;top:120px;left:60px;right:60px;background:#FFD233;color:#111;font-weight:900;font-size:58px;line-height:1.12;padding:18px 28px 22px;border-radius:22px;white-space:nowrap;overflow:hidden;letter-spacing:-.03em;box-shadow:0 12px 0 #C99A00;word-break:keep-all}
.tag{position:absolute;top:58px;left:64px;color:#BFF3E9;font-weight:900;font-size:34px;letter-spacing:.02em}
.ver{position:absolute;top:66px;right:70px;color:rgba(255,255,255,.35);font-size:20px}
.card{position:absolute;left:80px;right:80px;top:320px;height:560px;background:#fff;border-radius:34px;box-shadow:0 26px 50px rgba(0,0,0,.35);overflow:hidden}
.card .ph{position:absolute;inset:0;background-size:cover;background-position:center}
.card .lab{position:absolute;left:22px;top:22px;background:rgba(0,0,0,.7);color:#fff;font-weight:900;font-size:36px;padding:10px 22px;border-radius:14px}
.card .lab.ok{background:#2E9E52}
.card .lab.no{background:#D9480F}
.list{padding:46px 48px}
.list h3{font-size:48px;font-weight:900;color:#0B3D45;margin-bottom:26px;letter-spacing:-.02em}
.list div{display:flex;align-items:center;gap:20px;font-size:46px;font-weight:900;color:#1F2937;margin:22px 0;letter-spacing:-.03em;word-break:keep-all}
.list i{flex:none;width:76px;height:76px;border-radius:22px;background:#E2701A;color:#fff;font-style:normal;font-size:44px;display:flex;align-items:center;justify-content:center}
.big{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.big .k{font-size:44px;font-weight:900;color:#0E5A63}
.big .v{font-size:150px;font-weight:900;color:#E2701A;letter-spacing:-.04em;line-height:1.1}
.big .n{font-size:40px;font-weight:700;color:#555;margin-top:14px}
.chr{position:absolute;bottom:70px;transform-origin:50% 100%}
#boss{left:30px;height:720px}
#ring{right:50px;width:380px}
.bub{position:absolute;left:60px;right:60px;top:915px;background:#fff;border-radius:38px;padding:28px 38px 32px;font-size:54px;font-weight:900;line-height:1.3;color:#111;letter-spacing:-.03em;word-break:keep-all;box-shadow:0 14px 0 rgba(0,0,0,.18);border:6px solid #111}
.bub b{color:#E2701A}
.bub .who{position:absolute;top:-34px;font-size:32px;font-weight:900;color:#fff;padding:8px 22px;border-radius:999px}
.bub.boss .who{left:40px;background:#0E5A63}
.bub.ring .who{right:40px;background:#E2701A}
.bub:after{content:"";position:absolute;bottom:-38px;width:0;height:0;border:22px solid transparent;border-top:24px solid #111}
.bub.boss:after{left:220px}.bub.ring:after{right:170px}
.ai{position:absolute;right:26px;bottom:24px;font-size:24px;font-weight:700;color:rgba(255,255,255,.85);background:rgba(0,0,0,.3);padding:6px 14px;border-radius:10px}
.out{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;padding-top:300px}
.out img.logo{width:420px;filter:drop-shadow(0 20px 30px rgba(0,0,0,.35))}
.out .t1{margin-top:30px;font-size:70px;font-weight:900;color:#fff;letter-spacing:-.03em}
.out .ph{margin-top:24px;font-size:96px;font-weight:900;color:#111;background:#FFD233;padding:10px 40px 16px;border-radius:24px;letter-spacing:-.02em}
.out .t2{margin-top:22px;font-size:40px;font-weight:700;color:#BFF3E9}
</style></head><body><div id="s"></div></body></html>`;

function cardHtml(c, i) {
  if (!c) return '';
  if (c.img) return `<div class="ph" style="background-image:url('${CARDIMG[i]}')"></div>${c.label ? `<div class="lab ${c.tone || ''}">${esc(c.label)}</div>` : ''}`;
  if (c.list) return `<div class="list">${c.title ? `<h3>${esc(c.title)}</h3>` : ''}${c.list.map((x, k) => `<div><i>${k + 1}</i>${esc(x)}</div>`).join('')}</div>`;
  if (c.big) return `<div class="big"><div class="k">${esc(c.title || '')}</div><div class="v" style="${[...c.big].length > 6 ? 'font-size:' + Math.floor(880 / [...c.big].length) + 'px' : ''}">${esc(c.big)}</div><div class="n">${esc(c.note || '')}</div></div>`;
  return '';
}
const ease = (x) => 1 - Math.pow(1 - Math.min(Math.max(x, 0), 1), 3);

function frame(t) {
  const top = `<div class="grid"></div><div class="floor"></div><div class="tag">링크클린 · 12년 현장 문답</div><div class="ver">${esc(spec.ver || 'talk v1')}</div><div class="topic">${esc(spec.topic)}</div>`;
  if (t >= acc) { // 끝 장면: 3D 로고 + 대표번호
    const p = (t - acc) / OUTRO;
    return `<div class="grid"></div><div class="floor"></div><div class="out" style="opacity:${ease(p / 0.15)}"><img class="logo" src="${LOGO}" style="transform:scale(${0.85 + 0.15 * ease(p / 0.25)})"><div class="t1">${esc(spec.outro || '막막하면 무료 상담부터')}</div><div class="ph">064-763-4545</div><div class="t2">제주 전 지역 · 방문 견적 후 확정</div></div>
      ${spec.outroPose ? `<img class="chr" id="boss" src="${POSES[spec.outroPose]}" style="height:640px;transform:translateY(${(1 - ease(p / 0.3)) * 200}px)">` : ''}<div class="ai">AI 캐릭터</div>`;
  }
  let i = T.findIndex((x) => t >= x.s && t < x.s + x.d); if (i < 0) i = 0;
  const L = spec.lines[i], loc = t - T[i].s, who = L.who;
  // 카드: 이 줄에 카드가 없으면 직전 카드 유지
  let ci = i; while (ci > 0 && !spec.lines[ci].card) ci--;
  const cIn = ci === i ? ease(loc / 0.3) : 1;
  // 대표 포즈: 이 줄 또는 직전 포즈
  let pi = i; while (pi > 0 && !spec.lines[pi].pose) pi--;
  const pose = POSES[spec.lines[pi].pose];
  const talkB = who === 'boss', talkR = who === 'ring';
  const bob = (on, ph) => on ? Math.abs(Math.sin((loc + ph) * 7)) * -16 : Math.sin((t + ph) * 2) * 4;
  const shown = [...L.text].slice(0, Math.ceil([...L.text].length * ease(loc / 0.7))).join('');
  const open = Math.min(1, loc / 0.18);
  return `${top}
   <div class="card" style="opacity:${cIn};transform:translateY(${(1 - cIn) * 40}px) scale(${0.96 + 0.04 * cIn})">${cardHtml(spec.lines[ci].card, ci)}</div>
   <img class="chr" id="boss" src="${pose}" style="transform:translateY(${bob(talkB, 0)}px) scale(${talkB ? 1.03 : 0.97});filter:${talkB ? 'none' : 'brightness(.82)'} drop-shadow(0 18px 24px rgba(0,0,0,.35))">
   <div class="chr" id="ring" style="transform:translateY(${bob(talkR, 1)}px) scale(${talkR ? 1.05 : 0.97}) rotate(${talkR ? Math.sin(loc * 9) * 3 : 0}deg);filter:${talkR ? 'none' : 'brightness(.82)'} drop-shadow(0 18px 24px rgba(0,0,0,.35))">${RING}</div>
   <div class="bub ${who}" style="transform:scale(${0.9 + 0.1 * open});opacity:${open}"><span class="who">${who === 'boss' ? '링크클린 대표' : '링링이'}</span>${hl(shown)}</div>
   <div class="ai">AI 캐릭터${spec.lines[ci].card && spec.lines[ci].card.img ? ' · 사진은 실제 현장' : ''}</div>`;
}

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'talk-'));
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.setContent(html); await p.evaluate(() => document.fonts.ready);
  if (process.env.PREVIEW) { // 미리보기: PREVIEW=2,9,20 → 그 초의 화면만 jpg로
    for (const sec of process.env.PREVIEW.split(',')) { await p.evaluate((h) => { document.getElementById('s').innerHTML = h; }, frame(+sec)); await p.screenshot({ path: outPath.replace(/\.mp4$/, `_p${sec}.jpg`), type: 'jpeg', quality: 80 }); }
    await b.close(); console.log('미리보기 완료', TOTAL.toFixed(1) + '초'); return;
  }
  const N = Math.round(TOTAL * FPS);
  for (let k = 0; k < N; k++) {
    await p.evaluate((h) => { document.getElementById('s').innerHTML = h; }, frame(k / FPS));
    await p.screenshot({ path: path.join(dir, String(k).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 86 });
  }
  // 썸네일: 첫 줄(질문) 말풍선이 다 보이는 순간
  await p.evaluate((h) => { document.getElementById('s').innerHTML = h; }, frame(Math.min(T[0].d - 0.2, 2.4)));
  await p.screenshot({ path: outPath.replace(/\.mp4$/, '_cover.jpg'), type: 'jpeg', quality: 90 });
  await b.close();
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', path.join(dir, '%04d.jpg'), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', outPath]);
  fs.rmSync(dir, { recursive: true, force: true });
  console.log('완료', outPath, TOTAL.toFixed(1) + '초');
})();
