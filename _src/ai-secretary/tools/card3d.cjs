// 링크클린 3D 카드 틀 v1 (대표님 11/30: "이미지가 1차원적, 요즘은 3D까지") — 틀은 고정, 내용만 바꿔 찍는다.
// 사용: node card3d.cjs spec.json out.png
//  spec.kind = "ba"   : 실제 현장 전·후 사진 + 3D 글씨 + 3D 아이콘   {hook:[줄,..], hl:"강조어", sub, before, after, beforeTag, afterTag, icons:{hook,before,after}}
//  spec.kind = "myth" : 반전 카드(사진 없이)                         {top, hook:[..], hl, sub, left:{icon,label}, right:{icon,label}, verdict, bg}
// 3D 아이콘: ai-secretary/data/promo/3d/*.png (Microsoft Fluent Emoji 3D, MIT)
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../../..');
const ICON = (n) => 'file://' + path.join(ROOT, 'ai-secretary/data/promo/3d', n.endsWith('.png') ? n : n + '.png');
const CHAR = (n) => 'file://' + path.join(ROOT, 'ai-secretary/data/char', n.includes('/') ? n : 'linkclean-cut/' + n, n.endsWith('.png') ? '' : '.png').replace(/\/\.png$/, '.png');
const IMG = (p) => (/^(https?|file):/.test(p) ? p : 'file://' + path.join(ROOT, p));
const FONT = path.join(__dirname, 'fonts/node_modules/@fontsource/black-han-sans/files');
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;');

const { fontCss } = require('./style_presets.cjs');
let _fc; const fontFace = () => (_fc ??= fontCss());

// 3D 돌출 글씨: 겹겹 그림자
const extrude = (c, n = 9) => Array.from({ length: n }, (_, i) => `${i + 1}px ${i + 1}px 0 ${c}`).join(',') + `,${n + 4}px ${n + 6}px 18px rgba(0,0,0,.45)`;
const hookHtml = (lines, hl) => lines.map((l) => esc(l).replace(esc(hl || '§§'), `<span class="hl">${esc(hl)}</span>`)).join('<br>');

const BASE = `*{margin:0;box-sizing:border-box}body{width:1080px;height:1350px;overflow:hidden;font-family:'Noto Sans CJK KR',sans-serif;word-break:keep-all}
.hook{font-family:'Black Han Sans','Noto Sans CJK KR';color:#fff;line-height:1.08;letter-spacing:-2px}
.hl{color:#FFE14D}
.pill{display:inline-flex;align-items:center;gap:10px;padding:14px 30px;border-radius:999px;font-weight:900;font-size:38px;color:#fff;
  box-shadow:inset 0 6px 10px rgba(255,255,255,.45),inset 0 -8px 12px rgba(0,0,0,.25),0 10px 24px rgba(0,0,0,.35)}
.ico{position:absolute;filter:drop-shadow(0 18px 22px rgba(0,0,0,.35))}
.src{position:absolute;right:120px;bottom:16px;font-size:20px;color:rgba(255,255,255,.7);text-shadow:0 1px 4px rgba(0,0,0,.6)}
.ver{position:absolute;right:22px;bottom:14px;font-size:18px;color:rgba(255,255,255,.55)}
.brand{position:absolute;left:40px;bottom:30px;display:flex;align-items:center;gap:12px;font-weight:900;font-size:30px;color:#fff;text-shadow:0 2px 8px rgba(0,0,0,.6)}
.brand i{width:16px;height:16px;border-radius:50%;background:#FF8A00;box-shadow:0 0 0 5px rgba(255,138,0,.3)}`;

function ba(s) {
  const ic = s.icons || {};
  return `<style>${fontFace()}${BASE}
.top{position:absolute;inset:0 0 auto 0;height:760px;background:url('${IMG(s.before)}') ${s.beforePos || 'center 40%'}/${s.beforeZoom || 'cover'} no-repeat #222}
.top:after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(10,12,16,.88) 0%,rgba(10,12,16,.55) 42%,rgba(10,12,16,.05) 75%)}
.bot{position:absolute;inset:760px 0 0 0;background:url('${IMG(s.after)}') center/cover}
.bot:after{content:'';position:absolute;inset:0;background:linear-gradient(0deg,rgba(0,40,30,.55),rgba(0,0,0,0) 45%)}
.seam{position:absolute;left:0;right:0;top:748px;height:24px;background:linear-gradient(90deg,#FF8A00,#FFE14D,#2EC4A6);box-shadow:0 6px 20px rgba(0,0,0,.4);z-index:3}
.hook{position:absolute;left:56px;right:60px;top:70px;font-size:${s.size || 118}px;text-shadow:${extrude('#1b1f2a')};z-index:4}
.hook .hl{text-shadow:${extrude('#8a5a00')}}
.sub{position:absolute;left:60px;right:80px;top:${s.subTop || 395}px;font-size:40px;font-weight:700;color:#fff;line-height:1.4;text-shadow:0 3px 12px rgba(0,0,0,.8);z-index:4}
.t1{position:absolute;left:46px;top:660px;z-index:4;background:linear-gradient(180deg,#FF5A4E,#C92A1E)}
.t2{position:absolute;${s.char ? 'left:46px' : 'right:46px'};top:810px;z-index:4;background:linear-gradient(180deg,#34D6B0,#0F9C7C)}
</style>
<div class="top"></div><div class="bot"></div><div class="seam"></div>
<div class="hook">${hookHtml(s.hook, s.hl)}</div>
<div class="sub">${esc(s.sub)}</div>
<div class="pill t1">${esc(s.beforeTag || '청소 전 · 실물')}</div>
<div class="pill t2">${esc(s.afterTag || '세척 후')}</div>
${ic.hook && !s.char ? `<img class="ico" src="${ICON(ic.hook)}" style="right:${s.char ? 300 : 40}px;top:${s.char ? 520 : 40}px;width:210px;transform:rotate(8deg);z-index:5">` : ''}
${ic.before && s.germ ? `<img class="ico" src="${ICON(ic.before)}" style="left:${(s.germ||[600,470])[0]}px;top:${(s.germ||[600,470])[1]}px;width:150px;transform:rotate(-12deg);z-index:5">` : ''}
${ic.before && s.germ ? `<img class="ico" src="${ICON(ic.before)}" style="left:${(s.germ||[600,470])[0]+210}px;top:${(s.germ||[600,470])[1]+90}px;width:95px;transform:rotate(18deg);z-index:5;opacity:.95">` : ''}
${ic.after ? `<img class="ico" src="${ICON(ic.after)}" style="${s.char ? 'right:60px;top:1060px' : 'left:70px;top:900px'};width:170px;z-index:5">` : ''}
${s.char ? `<img class="ico" src="${CHAR(s.char)}" style="right:30px;top:${s.charTop || 470}px;height:${s.charH || 420}px;z-index:6;transform:rotate(-4deg)">` : ''}<div class="brand"><i></i>링크클린 현장 실물</div>${s.srcLine ? `<div class="src">근거: ${esc(s.srcLine)}</div>` : ''}<div class="ver">c3d·v1</div>`;
}

function myth(s) {
  const bg = s.bg || ['#7FD3FF', '#FFE58A'];
  const side = (x, good) => `<div class="side ${good ? 'g' : 'b'}"><img src="${ICON(x.icon)}"><div class="lab">${esc(x.label)}</div></div>`;
  return `<style>${fontFace()}${BASE}
body{background:radial-gradient(120% 80% at 20% 0%,${bg[0]} 0%,${bg[1]} 70%)}
.glow{position:absolute;width:900px;height:900px;border-radius:50%;left:90px;top:330px;background:radial-gradient(circle,rgba(255,255,255,.75),rgba(255,255,255,0) 65%)}
.top{position:absolute;left:56px;top:64px;z-index:4;background:linear-gradient(180deg,#FF9A2E,#E06A00)}
.hook{position:absolute;left:56px;right:56px;top:170px;font-size:${s.size || 124}px;color:#fff;text-shadow:${extrude('#1E3A5F', 11)};z-index:4}
.hook .hl{color:#FFE14D;text-shadow:${extrude('#B04A00', 11)}}
.row{position:absolute;left:0;right:0;top:${s.rowTop || 640}px;display:flex;justify-content:center;align-items:center;gap:26px;z-index:3}
.side{width:330px;height:390px;border-radius:56px;background:linear-gradient(160deg,#ffffff,#e9f1ff);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;
  box-shadow:inset 0 10px 18px rgba(255,255,255,.9),inset 0 -14px 22px rgba(30,58,95,.15),0 26px 40px rgba(30,58,95,.28)}
.side img{width:220px;filter:drop-shadow(0 16px 16px rgba(0,0,0,.25))}
.lab{font-size:42px;font-weight:900;color:#1E3A5F}
.op{font-family:'Black Han Sans';font-size:120px;color:#fff;text-shadow:${extrude('#1E3A5F', 8)}}
.verdict{position:absolute;left:60px;right:60px;top:${(s.rowTop || 640) + 430}px;text-align:center;z-index:4}
.verdict .pill{font-size:46px;padding:20px 40px;background:linear-gradient(180deg,#FF5A4E,#C92A1E)}
.sub{position:absolute;left:70px;right:70px;top:${(s.rowTop || 640) + 560}px;text-align:center;font-size:${s.subSize || 36}px;font-weight:700;color:#1E3A5F;line-height:1.4;white-space:pre-line}
.brand{color:#1E3A5F;text-shadow:none}.ver{color:rgba(30,58,95,.45)}
</style>
<div class="glow"></div>
<div class="pill top">${esc(s.top || '다들 이렇게 하는데')}</div>
<div class="hook">${hookHtml(s.hook, s.hl)}</div>
<div class="row">${side(s.left)}<div class="op">${esc(s.op || '+')}</div>${side(s.right)}</div>
${s.cross ? `<img class="ico" src="${ICON('cross_mark_3d')}" style="left:${540 - 120}px;top:${(s.rowTop || 640) + 70}px;width:240px;z-index:6">` : ''}
<div class="verdict"><span class="pill">${esc(s.verdict)}</span></div>
<div class="sub">${esc(s.sub)}</div>
${s.char ? `<img class="ico" src="${CHAR(s.char)}" style="right:28px;top:${s.charTop || 30}px;height:${s.charH || 330}px;z-index:5;transform:rotate(6deg)">` : s.cornerIcon ? `<img class="ico" src="${ICON(s.cornerIcon)}" style="right:46px;top:40px;width:170px;transform:rotate(10deg);z-index:5">` : ''}
<div class="brand"><i></i>링크클린</div>${s.srcLine ? `<div class="src" style="color:rgba(30,58,95,.6);text-shadow:none">근거: ${esc(s.srcLine)}</div>` : ''}<div class="ver">c3d·v1</div>`;
}

// ba2: 같은 자리 전·후 사진을 위아래로 '전체가 보이게' (대표님 11/30 21:20 "이렇게 사진을 넣어야 보이지") — 글씨는 사진 밖 띠에만
function ba2(s) {
  const ic = s.icons || {};
  const ph = s.photoH || 455, top = s.bandH || 290, y2 = top + ph + 14;
  const bg = (src, y) => `url('${IMG(src)}') center ${y ?? 'center'}/100% auto no-repeat #111`;
  return `<style>${fontFace()}${BASE}
body{background:linear-gradient(180deg,#12202F,#0B1520)}
.band{position:absolute;left:0;right:0;top:0;height:${top}px}
.hook{position:absolute;left:50px;right:${s.char ? 300 : 60}px;top:46px;font-size:${s.size || 100}px;text-shadow:${extrude('#05080c')};z-index:4}
.hook .hl{text-shadow:${extrude('#8a5a00')}}
.ph{position:absolute;left:0;right:0;height:${ph}px}
.p1{top:${top}px;background:${bg(s.before, s.beforeY)}}
.p2{top:${y2}px;background:${bg(s.after, s.afterY)}}
.seam{position:absolute;left:0;right:0;top:${top + ph}px;height:14px;background:linear-gradient(90deg,#FF8A00,#FFE14D,#2EC4A6);z-index:3}
.t1{position:absolute;left:34px;top:${top + 22}px;z-index:4;background:linear-gradient(180deg,#FF5A4E,#C92A1E)}
.t2{position:absolute;left:34px;top:${y2 + 22}px;z-index:4;background:linear-gradient(180deg,#34D6B0,#0F9C7C)}
.foot{position:absolute;left:0;right:0;top:${y2 + ph}px;bottom:0;padding:22px 40px 0}
.sub{font-size:34px;font-weight:800;color:#fff;line-height:1.38}
.sub b{color:#FFE14D}
.brand{bottom:22px;font-size:26px}
</style>
<div class="band"></div>
<div class="hook">${hookHtml(s.hook, s.hl)}</div>
${s.char ? `<img class="ico" src="${CHAR(s.char)}" style="right:26px;top:${s.charTop ?? 16}px;height:${s.charH || 330}px;z-index:6;transform:rotate(5deg)">` : ''}
<div class="ph p1"></div><div class="ph p2"></div><div class="seam"></div>
<div class="pill t1">${esc(s.beforeTag || '청소 전')}</div>
<div class="pill t2">${esc(s.afterTag || '세척 후')}</div>
${ic.after ? `<img class="ico" src="${ICON(ic.after)}" style="right:40px;top:${y2 + ph - 190}px;width:160px;z-index:5">` : ''}
${ic.before ? `<img class="ico" src="${ICON(ic.before)}" style="right:40px;top:${top + ph - 180}px;width:150px;z-index:5">` : ''}
<div class="foot"><div class="sub">${s.subHtml || esc(s.sub)}</div></div>
<div class="brand"><i></i>링크클린 현장 실물</div>${s.srcLine ? `<div class="src">근거: ${esc(s.srcLine)}</div>` : ''}<div class="ver">c3d·v2</div>`;
}

(async () => {
  const [specPath, out] = process.argv.slice(2);
  const s = JSON.parse(fs.readFileSync(specPath, 'utf8'));
  // 🔎 정확성 잠금(대표님 11/30 "이미지에 정확한 정보"): 카드에 들어가는 주장마다 근거가 있어야 찍힌다.
  //  facts:[{claim, source}] source = 공식·전문 자료 URL 또는 "photobox:<파일>"(그 사진 note 와 일치해야)
  if (!Array.isArray(s.facts) || !s.facts.length || s.facts.some((f) => !f.claim || !f.source)) {
    console.error('거부: facts(주장·근거) 없음 — 근거 없는 정보는 이미지에 넣지 않는다'); process.exit(2);
  }
  for (const f of s.facts) if (String(f.source).startsWith('photobox:')) {
    const pb = JSON.parse(fs.readFileSync(path.join(ROOT, 'ai-secretary/data/photobox.json'), 'utf8'));
    const items = pb.items || pb; const src = f.source.slice(9);
    if (!items.some((x) => x.src.endsWith(src))) { console.error('거부: 사진함에 없는 사진 ' + src); process.exit(2); }
  }
  s.srcLine = s.srcLine ?? [...new Set(s.facts.filter((f) => /^https?:/.test(f.source)).map((f) => new URL(f.source).hostname.replace(/^www\./, '')))].join(' · ');
  const html = `<!doctype html><meta charset="utf-8"><body>${s.kind === 'myth' ? myth(s) : s.kind === 'ba2' ? ba2(s) : ba(s)}</body>`;
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
  const tmp = path.join(require('os').tmpdir(), 'card3d-' + process.pid + '.html');
  fs.writeFileSync(tmp, html);
  await p.goto('file://' + tmp, { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(300);
  await p.screenshot({ path: out });
  await b.close();
  fs.unlinkSync(tmp);
  console.log('saved', out);
})();
