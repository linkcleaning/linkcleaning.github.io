#!/usr/bin/env node
/* 🎨 디자인실 블로그 그림 2장 만들기 (대표님 11/26 "블로그 이미지 그럴싸하게 — 디자인팀도 있는데", 기준: 쭌쭌맘 블로그)
   ⓪ 정사각형 썸네일(1080², -thumb.jpg) — 12/18 블로그 대표이미지·목록용, 글 맨 앞
   ① 표지(16:9): 캐릭터 + 큰 제목 + 알약 부제 + 키워드 라벨 — 목록·검색 썸네일이 되는 그림
   ② 비교 인포그래픽(4:3): [제목] 왼쪽 vs 오른쪽 두 칸, 칸마다 아이콘 3개 + 짧은 설명, 맨 아래 결론 한 줄
   사용: NODE_PATH=$(npm root -g) node _src/ai-secretary/tools/blog_images.cjs <설정.json> <출력폴더> <파일앞이름>
   설정.json: {"kind":"linkclean|ek|salim",
     "cover":{"title":"욕실 배수구 냄새","sub":"거름망 말고 트랩","labels":["트랩","거름망"],"sticker":"thumbs-up"},
     "compare":{"title":"[정리] 배수구 냄새, 집에서 vs 전문가",
       "left":{"head":"집에서 (가벼운 냄새)","items":[{"icon":"🪥","label":"트랩 닦기","desc":"한 달에 한 번"}]},
       "right":{"head":"전문가 (계속 날 때)","items":[...]}, "conclusion":"결론: ..."}}
   ③ (선택) 노하우 지도 "points":{"title","sub","items":[{"icon","label","check":"확인하는 법","fix":"해결"}] 최대 6개,"conclusion"} → -points.jpg
   만든 뒤 디자인실은 그림을 직접 열어 글자 잘림·오타·겹침을 확인한다(DESIGN_PLAYBOOK 4-2). 가격·전화번호·지어낸 숫자 금지. */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const [, , cfgFile, outDir = '.', prefix = 'img'] = process.argv;
if (!cfgFile) { console.error('사용: blog_images.cjs <설정.json> <출력폴더> <파일앞이름>'); process.exit(1); }
const cfg = JSON.parse(fs.readFileSync(cfgFile, 'utf8'));
const root = path.resolve(__dirname, '../../..');
const T = {
  linkclean: { brand: '링크클린', main: '#FF6A00', deep: '#C24E00', soft: '#FFF1E4', bg1: '#FFF8EF', bg2: '#FDE7D2', l: '#1F6F78', r: '#E8863A', char: 'ai-secretary/data/char/linkclean-cut/' },
  ek: { brand: '이케이클린', main: '#D77C67', deep: '#A9543F', soft: '#FBEDE8', bg1: '#FAF7EF', bg2: '#F3E6DA', l: '#82946D', r: '#D77C67', char: '' },
  salim: { brand: '살림기록소', main: '#1F9D55', deep: '#167A41', soft: '#E6F5EC', bg1: '#F7FBF3', bg2: '#E3F1DF', l: '#2F7CF6', r: '#1F9D55', char: '' },
}[cfg.kind || 'linkclean'];
const SP = require('./style_presets.cjs');
const BRAND_MAIN = T.deep; // 썸네일 알약은 스타일 팔레트와 상관없이 업체 진한 색(흰 글자가 잘 보이게)
// 🎨 11/29: 스타일 돌려 쓰기 — cfg.cover.style 로 지정(diary·minimal·bold·editorial·collage·jeju·note·soft, 'classic'=옛 표지), 없으면 최근 5장과 겹치지 않게 자동.
//   cfg.size: 'blog'(1200x675, 기본) | 'threads'(1080x1350). cfg.cover.photo: 실제 사진 경로(저장소 기준) — 있으면 사진이 주인공.
const PICK = (cfg.cover && cfg.cover.style === 'classic') ? null : SP.pick(cfg.kind || 'linkclean', cfg.cover && cfg.cover.style, path.resolve(root, 'ai-secretary/data/design-trends.json'));
if (PICK) {
  const P = PICK.P, light = (h) => parseInt(h.slice(1, 3), 16) + parseInt(h.slice(3, 5), 16) + parseInt(h.slice(5, 7), 16) > 600;
  Object.assign(T, { main: P.a, deep: P.ink, l: light(P.ink) ? '#333333' : P.ink, r: P.a, bg1: light(P.paper) ? P.paper : '#FAFAF7' });
}
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const img = (p) => 'file://' + path.resolve(root, p);
const font = `font-family:'Noto Sans CJK KR','Noto Color Emoji',sans-serif;`;

function coverHtml(c) {
  const st = c.sticker && T.char ? T.char + c.sticker + '.png' : '';
  const hasSt = st && fs.existsSync(path.resolve(root, st));
  const labels = (c.labels || []).slice(0, 5);
  const pos = [[70, 470], [250, 545], [440, 480], [70, 400], [600, 560]];
  return `<div style="width:1200px;height:675px;position:relative;overflow:hidden;${font}background:radial-gradient(circle at 70% 60%,${T.bg2},${T.bg1} 70%)">
  <div style="position:absolute;left:0;right:0;bottom:0;height:150px;background:linear-gradient(#e9d3b5,#d9b98f)"></div>
  <div style="position:absolute;left:0;right:0;bottom:150px;height:10px;background:#c9a273;opacity:.5"></div>
  ${hasSt ? `<img src="${img(st)}" style="position:absolute;left:640px;top:150px;width:420px;height:420px;object-fit:contain;filter:drop-shadow(0 10px 8px rgba(0,0,0,.18))">` : `<div style="position:absolute;left:720px;top:190px;font-size:260px">🧹</div>`}
  <div style="position:absolute;left:70px;top:70px;width:640px">
    <div style="font-size:30px;font-weight:800;color:${T.deep};transform:rotate(-3deg);margin-bottom:6px">✔ ${esc(c.kicker || T.brand + ' 생활 정보')}</div>
    <div style="font-size:${String(c.title).length > 10 ? 74 : 88}px;font-weight:900;line-height:1.12;color:#222;letter-spacing:-3px;text-shadow:4px 4px 0 #fff">${esc(c.title)}</div>
    ${c.sub ? `<div style="display:inline-block;margin-top:22px;background:${T.main};color:#fff;border-radius:999px;padding:12px 30px;font-size:36px;font-weight:900;box-shadow:0 6px 0 ${T.deep}">${esc(c.sub)}</div>` : ''}
  </div>
  ${labels.map((x, i) => `<div style="position:absolute;left:${pos[i][0]}px;top:${pos[i][1]}px;background:#fffdf7;border:3px solid #8a6a45;border-radius:10px;padding:8px 18px;font-size:28px;font-weight:800;color:#5a4128;transform:rotate(${i % 2 ? 3 : -4}deg);box-shadow:0 4px 0 #b89468">${esc(x)}</div>`).join('')}
  <div style="position:absolute;right:26px;bottom:18px;font-size:22px;font-weight:800;color:#8a6a45">${esc(T.brand)}</div>
</div>`;
}

function compareHtml(c) {
  const col = (side, color) => `<div style="flex:1;border:4px solid #2b2b2b;border-radius:18px;background:#fff;overflow:hidden;display:flex;flex-direction:column">
    <div style="background:${color};color:#fff;text-align:center;font-size:34px;font-weight:900;padding:14px 8px">${esc(side.head)}</div>
    <div style="display:flex;gap:12px;padding:18px 14px">
    ${(side.items || []).slice(0, 3).map((it) => `<div style="flex:1;background:${color}1f;border-radius:14px;text-align:center;padding:18px 8px">
      <div style="font-size:76px;line-height:1.1">${esc(it.icon || '✔')}</div>
      <div style="margin-top:10px;font-size:25px;font-weight:900;color:#222;line-height:1.3;word-break:keep-all">${esc(it.label)}</div>
      <div style="margin-top:8px;font-size:21px;font-weight:600;color:#555;line-height:1.35;word-break:keep-all">${esc(it.desc || '')}</div></div>`).join('')}
    </div></div>`;
  return `<div style="width:1200px;${font}background:${T.bg1};padding:34px 36px;box-sizing:border-box;display:flex;flex-direction:column">
  <div style="text-align:center;font-size:42px;font-weight:900;color:#222;letter-spacing:-1px;margin-bottom:24px;${PICK ? `font-family:'${SP.FONTS[{diary:'hand',note:'hand',bold:'heavy',editorial:'serif',soft:'round',collage:'block'}[PICK.style]||'block']}',sans-serif;font-weight:400;font-size:48px` : ''}">${esc(c.title)}</div>
  <div style="display:flex;gap:64px;align-items:stretch;position:relative">
    ${col(c.left, T.l)}
    <div style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:#fff;border:4px solid #2b2b2b;border-radius:50%;width:76px;height:76px;z-index:2;display:flex;align-items:center;justify-content:center;font-size:32px;font-weight:900;color:${T.main};font-style:italic">VS</div>
    ${col(c.right, T.r)}
  </div>
  ${c.conclusion ? `<div style="margin-top:24px;text-align:center"><span style="background:#fff;border:4px solid #2b2b2b;border-radius:999px;padding:12px 34px;font-size:32px;font-weight:900">🔍 ${esc(c.conclusion)}</span></div>` : ''}
</div>`;
}

function pointsHtml(c) {
  const items = (c.items || []).slice(0, 6);
  return `<div style="width:1200px;${font}background:${T.bg1};padding:34px 36px;box-sizing:border-box">
  <div style="text-align:center;font-size:42px;font-weight:900;color:#222;letter-spacing:-1px;${PICK ? `font-family:'${SP.FONTS[{diary:'hand',note:'hand',bold:'heavy',editorial:'serif',soft:'round',collage:'block'}[PICK.style]||'block']}',sans-serif;font-weight:400;font-size:50px` : ''}">${esc(c.title)}</div>
  ${c.sub ? `<div style="text-align:center;margin-top:8px;font-size:26px;font-weight:700;color:#666">${esc(c.sub)}</div>` : ''}
  <div style="display:grid;grid-template-columns:repeat(${items.length === 3 ? 3 : 2},1fr);gap:18px;margin-top:26px">
  ${items.map((it, i) => `<div style="display:flex;gap:16px;align-items:flex-start;background:#fff;border:4px solid #2b2b2b;border-radius:18px;padding:18px 18px 16px">
    <div style="flex:none;width:58px;height:58px;border-radius:50%;background:${T.main};color:#fff;font-size:32px;font-weight:900;display:flex;align-items:center;justify-content:center">${i + 1}</div>
    <div style="min-width:0">
      <div style="font-size:30px;font-weight:900;color:#222;line-height:1.25;word-break:keep-all">${esc(it.icon || '')} ${esc(it.label)}</div>
      ${it.check ? `<div style="margin-top:8px;font-size:23px;font-weight:700;color:#444;line-height:1.4;word-break:keep-all"><span style="color:${T.l}">확인</span> ${esc(it.check)}</div>` : ''}
      ${it.fix ? `<div style="margin-top:4px;font-size:23px;font-weight:700;color:#444;line-height:1.4;word-break:keep-all"><span style="color:${T.main}">해결</span> ${esc(it.fix)}</div>` : ''}
    </div></div>`).join('')}
  </div>
  ${c.conclusion ? `<div style="margin-top:24px;text-align:center"><span style="display:inline-block;background:#fff;border:4px solid #2b2b2b;border-radius:999px;padding:12px 34px;font-size:30px;font-weight:900">🔍 ${esc(c.conclusion)}</span></div>` : ''}
</div>`;
}


// 🟩 12/18 대표님 "새 글 사진이 안 예쁘게 뜬다": 네이버 블로그 첫 화면·목록은 대표이미지를 정사각형 가운데로 잘라 보여 줌
//   → 가로 표지(1200x675)는 왼쪽 제목이 잘림. 그래서 정사각형 썸네일(1080x1080)을 따로 만들어 글 맨 위 첫 그림 + 대표이미지로 쓴다.
//   글자는 가운데 80% 안에만(어느 쪽으로 잘려도 안 보이는 글자 없음).
function thumbHtml(c) {
  const st = c.sticker && T.char ? T.char + c.sticker + '.png' : '';
  const hasSt = st && fs.existsSync(path.resolve(root, st));
  const ph = c.photo && fs.existsSync(path.resolve(root, c.photo)) ? img(c.photo) : '';
  const t = String(c.title || ''); const tz = t.length > 14 ? 84 : t.length > 9 ? 100 : 118;
  const bg = ph ? `<img src="${ph}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover"><div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.05) 30%,rgba(0,0,0,.72) 100%)"></div>`
    : `<div style="position:absolute;inset:0;background:radial-gradient(circle at 50% 35%,${T.bg2},${T.bg1} 70%)"></div>` + (hasSt ? `<img src="${img(st)}" style="position:absolute;left:340px;top:90px;width:400px;height:400px;object-fit:contain;filter:drop-shadow(0 12px 10px rgba(0,0,0,.18))">` : '');
  const ink = ph ? '#fff' : '#1d1d1d';
  return `<div style="width:1080px;height:1080px;position:relative;overflow:hidden;${font}">${bg}
  <div style="position:absolute;left:108px;right:108px;top:${ph ? 560 : 540}px;text-align:center">
    <div style="font-size:${tz}px;font-weight:900;line-height:1.12;letter-spacing:-3px;color:${ink};word-break:keep-all;${ph ? 'text-shadow:0 4px 14px rgba(0,0,0,.5)' : 'text-shadow:4px 4px 0 #fff'}">${esc(t)}</div>
    ${c.sub ? `<div style="display:inline-block;margin-top:30px;padding:14px 34px;border-radius:999px;background:${BRAND_MAIN};color:#fff;font-size:44px;font-weight:800;word-break:keep-all">${esc(c.sub)}</div>` : ''}
  </div>
  <div style="position:absolute;left:0;right:0;bottom:120px;text-align:center;font-size:30px;font-weight:800;color:${ink};opacity:.8">${esc(T.brand)}</div></div>`;
}
(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const FONTCSS = PICK ? SP.fontCss() : '';
  const b = await chromium.launch();
  const out = [];
  const shots = [];
  const [CW, CH] = cfg.size === 'threads' ? [1080, 1350] : [1200, 675];
  if (cfg.cover) shots.push(['cover', PICK ? SP.cover(PICK.style, PICK.P, cfg.cover, CW, CH, T.brand, img) : coverHtml(cfg.cover), CW, CH]);
  if (cfg.cover && cfg.size !== 'threads') shots.push(['thumb', thumbHtml(cfg.cover), 1080, 1080]);
  if (cfg.compare) shots.push(['compare', compareHtml(cfg.compare), 1200, 900]);
  if (cfg.points) shots.push(['points', pointsHtml(cfg.points), 1200, 900]);
  for (const [name, html, w, h] of shots) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1.5 });
    const tmp = path.join(require('os').tmpdir(), `blogimg_${Date.now()}_${name}.html`);
    fs.writeFileSync(tmp, `<!doctype html><html><head><meta charset="utf-8"><style>${FONTCSS}body{margin:0;width:${w}px}</style></head><body><div id="art" style="display:inline-block">${html}</div></body></html>`);
    await p.goto('file://' + tmp);
    await p.waitForTimeout(400);
    const f = path.join(outDir, `${prefix}-${name}.jpg`);
    await p.locator('#art').screenshot({ path: f, type: 'jpeg', quality: 88 });
    fs.unlinkSync(tmp);
    out.push(f);
    await p.close();
  }
  await b.close();
  if (PICK) { PICK.save({ title: cfg.cover && cfg.cover.title, size: cfg.size || 'blog' }); console.error(`🎨 스타일: ${SP.PRESETS[PICK.style].name} (팔레트 ${PICK.pi + 1})`); }
  console.log(out.join('\n'));
})();
