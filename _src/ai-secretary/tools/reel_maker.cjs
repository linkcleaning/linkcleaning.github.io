// v1.4 (12/12 대표님이 보낸 PICKIT 쇼츠 분석 반영): spec.gauge={label,pct} 훅 위 '○○ 50%' 게이지(반만 찬 막대 — 손해 자극), 단계 장면 오른쪽 위 '01·이름 → 02·이름' 단계 표시
// 디자인실 쇼츠·릴스 템플릿 v1.3 (2026-12-01 대표님 "디자인팀이 확인한 거 미치겠다" — 유튜브 채널 격자에서 쇼츠 6개가 전부 빨간 '1' 카드):
//  ① 진행 막대 삭제(인스타 스토리 흉내라 유튜브에선 가짜 화면처럼 보임) ② 모든 장면 맨 위에 주제 띠(spec.topic) — 유튜브가 어느 장면을 썸네일로 잡아도 무슨 얘기인지 보이게
//  ③ 배경색은 영상마다 시작색을 바꿔 돌림(전부 빨강 금지) ④ 이모지 대신 3D 아이콘(steps[].icon3d = promo/3d 파일 이름) ⑤ 3D 캐릭터(spec.char = data/char/... 경로)를 장면 오른쪽 아래에
// 디자인실 쇼츠·릴스 템플릿 v1.2 (2026-11-29: 그림·사진 꽉 찬 배경 bgImage/steps[].img — 대표님 "다른 게시물과 너무 차이")
// 디자인실 쇼츠·릴스 템플릿 v1.1 (2026-11-24: 노란 박스 0.3초 전에 다 보이게) — 클릭하고 싶게 만드는 세로 영상
// 사용: node _src/ai-secretary/tools/reel_maker.cjs spec.json out.mp4
// spec 예시는 DESIGN_PLAYBOOK.md 참고. 소리 없음(업로드 때 유튜브 오디오 라이브러리 음악 권장).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');

const [, , specPath, outPath] = process.argv;
if (!specPath || !outPath) { console.error('사용: node reel_maker.cjs spec.json out.mp4'); process.exit(1); }
const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
const FPS = 30;
// v1.3 잠금: 그림 없는 단색 쇼츠 금지(대표님 12/1) — 단계마다 그림(steps[].img: 제미나이 3D 장면·실제 사진) 또는 bgImage 가 있어야 만든다
if (spec.only !== 'outro' && !spec.allowPlain && !(spec.bgImage || (spec.steps || []).every((s) => s.img))) { console.error('거부: 단계마다 그림(steps[].img) 또는 bgImage 필요 — 단색 카드 쇼츠 금지(DESIGN_PLAYBOOK 「▶️ 쇼츠 격자」)'); process.exit(2); }

// 팔레트: 진한 바탕 + 형광 강조(베이지 금지 — 피드에서 묻힘)
const PAL = {
  salim: { bg: ['#1E2A4A', '#E8505B', '#2F6B4F', '#5B3FA0'], hi: '#FFE14D', ink: '#FFFFFF', tag: '살림기록소' },
  link: { bg: ['#0E3B43', '#D9480F', '#0B5560', '#1F2937'], hi: '#FFD233', ink: '#FFFFFF', tag: '링크클린' },
  ek: { bg: ['#4A3B33', '#A9543F', '#5E6B4E', '#3D4A5C'], hi: '#FFD9A8', ink: '#FFFFFF', tag: '이케이클린' } // 12/20 이케이클린 고정 색 계열(코랄·세이지) — 링크클린 색·로고와 섞지 않음
}[spec.brand || 'salim'];

// 배경 그림: spec.bgImage(훅·마무리), steps[i].img(단계) — 파일 경로/URL. 없으면 단색(옛 방식, 가급적 쓰지 말 것)
const toUrl = (f) => !f ? '' : /^(https?:|data:)/.test(f) ? f : 'data:image/' + (f.endsWith('.png') ? 'png' : 'jpeg') + ';base64,' + fs.readFileSync(f).toString('base64');
const BG0 = toUrl(spec.bgImage), STEPIMG = (spec.steps || []).map((s) => toUrl(s.img) || BG0);
const layer = (u, t) => u ? (spec.fit === 'contain' ? `<div style="position:absolute;inset:-40px;background:url('${u}') center/cover;filter:blur(28px) brightness(.55)"></div><div style="position:absolute;left:0;right:0;top:${spec.textPos === 'top' ? 900 : 560}px;height:820px;background:url('${u}') center/contain no-repeat;transform:scale(${1 + t * 0.03})"></div>` : `<div style="position:absolute;inset:0;background:url('${u}') center/cover;transform:scale(${1.04 + t * 0.03})"></div>`) + `<div style="position:absolute;inset:0;background:${spec.textPos === 'top' ? 'linear-gradient(180deg,rgba(0,0,0,.72) 0%,rgba(0,0,0,.55) 38%,rgba(0,0,0,.05) 62%,rgba(0,0,0,.15) 100%)' : 'linear-gradient(180deg,rgba(0,0,0,.25) 0%,rgba(0,0,0,.05) 30%,rgba(0,0,0,.55) 62%,rgba(0,0,0,.8) 100%)'}"></div>${spec.aiImage ? '<div class="ai">AI 이미지</div>' : ''}` : '';
// spec.only = 'outro': 링크클린 끝 장면(3D 로고+전화)만 3초 — 현장 실제 영상 뒤에 이어 붙일 때
const ONLY_OUTRO = spec.only === 'outro';
const HOOK = ONLY_OUTRO ? 0 : 2.4, PUNCH = ONLY_OUTRO ? 0 : 1.0, STEP = 2.6, OUTRO = ONLY_OUTRO ? 3.0 : 2.0;
const steps = spec.only === 'outro' ? [] : (spec.steps || []);
const OFF = [...JSON.stringify(spec.hook || '')].reduce((a, c) => a + c.charCodeAt(0), 0) % PAL.bg.length;
const TOPIC = spec.topic || [].concat(spec.hook || []).join(' ');
const ICON3D = (n) => n ? toUrl(path.resolve(__dirname, '../../../ai-secretary/data/promo/3d', n.endsWith('.png') ? n : n + '.png')) : '';
const LOGO3D = toUrl(path.resolve(__dirname, '../../../ai-secretary/data/char/linkclean-3d/logo-3d.png'));
const CHR = spec.char ? toUrl(path.resolve(__dirname, '../../../ai-secretary/data/char', spec.char.endsWith('.png') ? spec.char : spec.char + '.png')) : '';
const TOTAL = HOOK + PUNCH + steps.length * STEP + OUTRO;

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0}
html,body{width:1080px;height:1920px;overflow:hidden;font-family:"Noto Sans CJK KR","Noto Color Emoji",sans-serif}
#s{position:absolute;inset:0;overflow:hidden}
.tag{position:absolute;top:150px;left:50%;transform:translateX(-50%);background:rgba(0,0,0,.35);color:#fff;font-weight:900;font-size:34px;padding:12px 28px;border-radius:999px;letter-spacing:.02em}
.topic{position:absolute;top:230px;left:70px;right:70px;font-weight:900;font-size:64px;line-height:1.15;color:#111;background:${PAL.hi};padding:14px 26px 18px;border-radius:18px;letter-spacing:-.02em;word-break:keep-all;box-shadow:0 10px 30px rgba(0,0,0,.35)}
.i3d{position:absolute;right:80px;top:470px;width:260px;filter:drop-shadow(0 20px 24px rgba(0,0,0,.35))}
.chr{position:absolute;right:20px;bottom:0;height:720px;filter:drop-shadow(0 20px 30px rgba(0,0,0,.4))}
.c{position:absolute;left:70px;right:70px;top:380px;bottom:480px;display:flex;flex-direction:column;justify-content:center;align-items:flex-start}
.emo{font-size:230px;line-height:1;margin-bottom:30px}
.l1{font-weight:900;font-size:108px;line-height:1.12;color:#fff;letter-spacing:-.03em;word-break:keep-all}
.l2{display:inline-block;font-weight:900;font-size:104px;line-height:1.12;color:#111;background:${PAL.hi};padding:6px 22px 12px;margin-top:14px;border-radius:14px;letter-spacing:-.03em;word-break:keep-all}
.sub{margin-top:34px;font-weight:700;font-size:48px;color:rgba(255,255,255,.88);line-height:1.35;word-break:keep-all}
.num{font-weight:900;font-size:300px;line-height:.9;color:${PAL.hi};letter-spacing:-.05em}
.st{font-weight:900;font-size:112px;line-height:1.14;color:#fff;letter-spacing:-.03em;margin-top:18px;word-break:keep-all}
.sd{white-space:pre-line;margin-top:28px;font-weight:700;font-size:58px;line-height:1.38;color:rgba(255,255,255,.9);word-break:keep-all}
.c[data-img]{top:auto;bottom:230px}
.c[data-img][data-top]{top:400px;bottom:auto}
.ai{position:absolute;right:30px;bottom:30px;font-size:26px;font-weight:700;color:rgba(255,255,255,.75);background:rgba(0,0,0,.35);padding:6px 14px;border-radius:10px}
[hidden]{display:none!important}
.icon{position:absolute;right:90px;top:430px;font-size:200px}
.punch{font-weight:900;font-size:130px;color:#fff;line-height:1.15;text-align:left}
.punch em{white-space:nowrap;font-style:normal;color:${PAL.hi}}
</style></head><body><div id="s"></div></body></html>`;

const esc = (t) => String(t || '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const ease = (x) => 1 - Math.pow(1 - Math.min(Math.max(x, 0), 1), 3);
const pop = (x) => { x = Math.min(Math.max(x, 0), 1); return x < .7 ? 1.18 * ease(x / .7) : 1.18 - .18 * ease((x - .7) / .3); };

function frame(t) {
  const segs = 1 + steps.length; // 진행 막대: 훅 + 단계들
  let seg = 0, inner = '', bg = PAL.bg[OFF], local = t, img = BG0;
  const barFill = (k, p) => Array.from({ length: segs }, (_, i) => `<i><b style="width:${i < k ? 100 : i === k ? Math.round(p * 100) : 0}%"></b></i>`).join('');
  if (t < HOOK) {
    const p = t / HOOK;
    const shake = t < 0.5 ? Math.sin(t * 60) * 6 * (1 - t / 0.5) : 0;
    inner = `<div class="c" style="transform:translateX(${shake}px)">
      <div class="emo" style="transform:scale(${pop(t / 0.35)}) rotate(${Math.sin(t * 7) * 6}deg)">${spec.emoji || '😮'}</div>
      <div class="l1" style="opacity:${ease(t / 0.15)};transform:translateY(${(1 - ease(t / 0.25)) * 40}px)">${esc(spec.hook[0])}</div>
      <div class="l2" style="transform:scale(${pop((t - 0.05) / 0.22)});transform-origin:left center">${esc(spec.hook[1])}</div>
      ${spec.hookSub ? `<div class="sub" style="opacity:${ease((t - 0.9) / 0.3)}">${esc(spec.hookSub)}</div>` : ''}
    </div>${spec.gauge ? `<div style="position:absolute;left:70px;right:70px;top:250px;z-index:5"><div style="font:900 44px sans-serif;color:#fff;margin-bottom:14px">${esc(spec.gauge.label)} <span style="color:${PAL.hi}">${Math.round(spec.gauge.pct * Math.min(1, ease(t / 0.8)))}%</span></div><div style="height:34px;border-radius:17px;background:rgba(255,255,255,.18);overflow:hidden"><div style="height:100%;width:${spec.gauge.pct * Math.min(1, ease(t / 0.8))}%;background:${PAL.hi}"></div></div></div>` : ''}`;
  } else if (t < HOOK + PUNCH) {
    local = t - HOOK; bg = '#111'; img = '';
    inner = `<div class="c"><div class="punch" style="transform:scale(${pop(local / 0.3)});transform-origin:left center">${spec.punch || '정답은 <em>' + steps.length + '가지</em> 👇'}</div></div>`;
  } else if (t < HOOK + PUNCH + steps.length * STEP) {
    const i = Math.floor((t - HOOK - PUNCH) / STEP), s = steps[i]; local = t - HOOK - PUNCH - i * STEP;
    bg = PAL.bg[(OFF + i + 1) % PAL.bg.length]; seg = i + 1; img = STEPIMG[i];
    const slide = (1 - ease(local / 0.22)) * 1080;
    inner = `
      <div class="c" style="transform:translateX(${slide}px)">
        <div class="num" style="transform:scale(${pop(local / 0.3)});transform-origin:left bottom">${i + 1}</div>
        <div class="st">${esc(s.title)}</div>
        ${s.desc ? `<div class="sd" style="opacity:${ease((local - 0.35) / 0.3)}">${esc(s.desc)}</div>` : ''}
      </div>
      <div style="position:absolute;right:40px;top:370px;z-index:6;display:flex;flex-direction:column;gap:8px;align-items:flex-end">${steps.map((x, j) => `<span style="font:800 28px sans-serif;padding:6px 14px;border-radius:10px;background:${j === i ? PAL.hi : 'rgba(0,0,0,.45)'};color:${j === i ? '#111' : 'rgba(255,255,255,.75)'}">${String(j + 1).padStart(2, '0')}·${esc(x.short || x.title)}</span>`).join('')}</div>
      ${s.icon3d ? `<img class="i3d" src="${ICON3D(s.icon3d)}" style="transform:translateY(${Math.sin(local * 5) * 14}px) scale(${pop((local - .15) / .3)})">` : s.icon ? `<div class="icon" style="transform:translateY(${Math.sin(local * 5) * 18}px) scale(${pop((local - .15) / .3)})">${s.icon}</div>` : ''}`;
  } else if (spec.brand === 'link') {
    // 링크클린 끝 장면(대표님 11/29·12/1): 3D 로고 + 링크클린 + 전화번호(다른 색)
    local = t - (TOTAL - OUTRO); bg = '#F6F1E7'; img = '';
    inner = `<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px">
      <img src="${LOGO3D}" style="width:620px;transform:scale(${pop(local / .35)})">
      <div style="font-weight:900;font-size:120px;color:#0E3B43;letter-spacing:-.03em">링크클린</div>
      <div style="font-weight:900;font-size:84px;color:#fff;background:#FF8A00;padding:14px 44px 20px;border-radius:999px;opacity:${ease((local - .3) / .3)}">064-763-4545</div>
      <div style="font-weight:700;font-size:44px;color:#0E3B43;opacity:${ease((local - .5) / .3)}">${esc(spec.follow || '제주 전 지역 무료 상담')}</div></div>`;
    return `<div id="s" style="background:${bg}">${inner}</div>`;
  } else {
    local = t - (TOTAL - OUTRO); bg = PAL.bg[OFF];
    inner = `<div class="c">
      <div class="emo" style="transform:scale(${pop(local / .3)})">📌</div>
      <div class="l1">${esc(spec.outro || '까먹기 전에')}</div>
      <div class="l2" style="transform:scale(${pop((local - .2) / .3)});transform-origin:left center">${esc(spec.outro2 || '저장해두기')}</div>
      <div class="sub" style="opacity:${ease((local - .6) / .3)}">${esc(spec.follow || (spec.brand === 'link' ? '팔로우하면 청소 꿀팁 하나씩' : '팔로우하면 매일 살림 꿀팁 하나씩'))}</div></div>`;
  }
  if (img) inner = inner.replace(/class="emo"/g, 'class="emo" hidden').replace(/class="c"/g, 'class="c" data-img="1"' + (spec.textPos === 'top' ? ' data-top="1"' : ''));
  const topic = t >= HOOK ? `<div class="topic">${esc(TOPIC)}</div>` : '';
  const chr = CHR && !img ? `<img class="chr" src="${CHR}" style="transform:translateY(${(1 - ease((t % 100) / .4)) * 60}px)">` : '';
  return `<div id="s" style="background:${bg}">${layer(img, t / TOTAL)}<div class="tag">${PAL.tag}</div>${chr}${topic}${inner}</div>`;
}

(async () => {
  const dir = fs.mkdtempSync('/tmp/reel-');
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.setContent(html); await p.waitForTimeout(300);
  const n = Math.round(TOTAL * FPS);
  for (let k = 0; k < n; k++) {
    await p.evaluate((h) => { document.getElementById('s').outerHTML = h; }, frame(k / FPS));
    await p.screenshot({ path: path.join(dir, String(k).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 88 });
  }
  // 표지(썸네일)용: 훅이 다 보이는 순간
  await p.evaluate((h) => { document.getElementById('s').outerHTML = h; }, frame(1.6));
  await p.screenshot({ path: outPath.replace(/\.mp4$/, '_cover.jpg'), type: 'jpeg', quality: 90 });
  await b.close();
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', path.join(dir, '%04d.jpg'), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', outPath]);
  fs.rmSync(dir, { recursive: true, force: true });
  console.log('완료', outPath, TOTAL.toFixed(1) + '초');
})();
