// 🏠 살림기록소판(12/21): brand 'salim', tagB/tagA(위험/안전), realLabel, warnTint — 원본 ba_maker.cjs 복사
// 디자인실 '현장 전후 릴스' 틀 v1 (2026-12-08 대표님 "쓰레기집 인스타 영상처럼" — 링크클린 인스타 「이게 정말 치워질까요?」 구조를 그대로 틀로)
//  ① 훅(2.8초): 어두운 '전' 사진 위로 큰 질문 두 줄(두 번째 줄 강조색) + 작은 설명 줄
//  ② 전 사진 몰아보기(장당 1.3초): 빨간 BEFORE 딱지 + 큰 자막 + 01/04
//  ③ 강조색 와이프 → "그래서, ○○이 갑니다"
//  ④ (선택) 작업 장면(장당 1.2초, 뒷모습만)
//  ⑤ 구역별 전후(구역당 3.4초): 위 '01 후드' 띠 → 전 사진 → 가운데 손잡이가 밀며 후 사진 드러남 → AFTER 딱지 + 자막
//  ⑥ 마무리(2.8초): 후 사진 넘기며 "다시, ○○○으로" ⑦ 끝 장면(2.4초): 로고·전화
// 사진은 전부 실제 현장(사진함) — 그림 없는 장면 없음. 소리 없음(업로드 때 음악).
// v2 (12/12 대표님 "블로그 안 영상은 끝까지 볼 만큼 임팩트, 훅을 더"):
//  ⓪ 맛보기(1.6초): 가장 심한 구역 BEFORE | 흐린 AFTER '끝까지 보면 공개' — 궁금해서 끝까지 보게
//  · 화면 위 진행 막대 + '마지막이 제일 심해요' 예고, 컷마다 확 밀어 넣는 줌·흰 번쩍, 공개 순간 번쩍·살짝 흔들림
// v3 (12/14 대표님 "남들은 이런 영상까지 만들던데" — 일상Ai 광고 쇼츠 편집 문법, 제미나이 '일부만'):
//  · 결과 먼저: tease.reveal=true 면 첫 1.4초에 위 BEFORE / 아래 AFTER 를 또렷하게 보여 주고 "이게 → 이렇게" (가리지 않음)
//  · 위 고정 제목: spec.title 이 있으면 모든 장면 맨 위 띠에 같은 제목(무슨 영상인지 바로 알게)
//  · 아래 2줄 자막: 자막은 화면 아래 어두운 띠 안에 최대 2줄(사진 가운데를 가리지 않게), 컷 2초 안팎
// 사용: node _src/ai-secretary/tools/ba_maker.cjs spec.json out.mp4   (PREVIEW=1,5,9 → 그 초 화면만 jpg)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');

const [, , specPath, outPath] = process.argv;
if (!specPath || !outPath) { console.error('사용: node ba_maker.cjs spec.json out.mp4'); process.exit(1); }
const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
const FPS = 30, ROOT = path.resolve(__dirname, '../../../ai-secretary/data');
const cache = {};
const img = (f) => { if (!f) return ''; if (cache[f]) return cache[f]; const p = path.isAbsolute(f) ? f : path.join(ROOT, f); return (cache[f] = 'data:image/' + (p.endsWith('.png') ? 'png' : 'jpeg') + ';base64,' + fs.readFileSync(p).toString('base64')); };

const BR = {
  link: { name: '링크클린', en: 'LINK CLEAN', hi: '#2FE0A8', phone: '064-763-4545', logo: 'char/linkclean-3d/logo-3d.png' },
  ek: { name: '이케이클린', en: 'EK CLEAN', hi: '#FFB547', phone: '050-6744-1126', logo: '' },
  salim: { name: '살림기록소', en: 'SALIM RECORDS', hi: '#8FD9B6', phone: '', logo: '' }
}[spec.brand || 'link'];
const HI = spec.hi || BR.hi, BG = spec.bg || '#0F1A2B', BG2 = spec.bg2 || '#1d3350';
if (spec.logo) BR.logo = spec.logo;

// 시간표
const seg = []; let acc = 0;
const add = (type, d, data) => { seg.push({ type, s: acc, d, data }); acc += d; };
if (spec.tease) add('tease', spec.tease.reveal ? 1.4 : 1.6, spec.tease);
add('hook', 2.6, spec.hook);
(spec.befores || []).forEach((b, i) => add('before', 1.3, { ...b, i, n: spec.befores.length }));
add('bridge', 2.2, spec.bridge || ['그래서,', BR.name + '이 갑니다']);
(spec.work || []).forEach((w, i) => add('work', 1.2, { ...w, i }));
(spec.rooms || []).forEach((r, i) => add('room', spec.title ? 2.6 : 3.0, { ...r, i, n: spec.rooms.length }));
add('finale', 2.8, spec.finale);
add('outro', 2.4, {});
const TOTAL = acc;

const ease = (x) => { x = Math.max(0, Math.min(1, x)); return 1 - Math.pow(1 - x, 3); };
const cover = (u, z = 1, extra = '') => `<div class="ph" style="background-image:url('${img(u)}');transform:scale(${z});${extra}"></div>`;
const type = (s, k) => [...s].slice(0, Math.ceil([...s].length * Math.max(0, Math.min(1, k)))).join('');

const css = `*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1080px;height:1920px;overflow:hidden;background:${BG};font-family:"Noto Sans CJK KR",sans-serif;color:#fff}
#s{position:absolute;inset:0;overflow:hidden}
.ph{position:absolute;inset:0;background-size:cover;background-position:center}
.dim{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.55) 0%,rgba(0,0,0,.15) 40%,rgba(0,0,0,.25) 60%,rgba(0,0,0,.8) 100%)}
.big{font-weight:900;letter-spacing:-3px;line-height:1.12;text-shadow:0 6px 24px rgba(0,0,0,.6)}
.tag{display:inline-block;font-weight:900;font-size:34px;padding:6px 18px;border-radius:10px;letter-spacing:1px}
.bf{background:#E5383B;color:#fff}.af{background:${HI};color:#0F1A2B}
.cap{position:absolute;left:56px;right:56px;font-weight:900;font-size:76px;letter-spacing:-2px;line-height:1.15;text-shadow:0 4px 18px rgba(0,0,0,.8)}
.cnt{font-size:30px;font-weight:700;opacity:.85;margin-top:10px;letter-spacing:2px}
.head{position:absolute;left:0;right:0;top:0;height:300px;background:${BG};display:flex;align-items:flex-end;padding:0 56px 34px;gap:22px}
.head .no{font-size:64px;font-weight:900;color:${HI}}.head .nm{font-size:72px;font-weight:900;letter-spacing:-2px}
.win{position:absolute;left:0;right:0;top:300px;height:1160px;overflow:hidden}
.foot{position:absolute;left:0;right:0;top:1460px;bottom:0;background:${BG};padding:40px 56px}
.handle{position:absolute;top:0;bottom:0;width:8px;background:#fff;box-shadow:0 0 18px rgba(0,0,0,.5)}
.handle b{position:absolute;top:50%;left:50%;width:84px;height:84px;margin:-42px 0 0 -42px;border-radius:50%;background:#fff;color:#0F1A2B;display:flex;align-items:center;justify-content:center;font-size:40px;font-weight:900}
.real{position:absolute;right:28px;bottom:28px;font-size:24px;opacity:.6}
.ttl{position:absolute;left:0;right:0;top:12px;height:150px;background:linear-gradient(180deg,rgba(15,26,43,.92),rgba(15,26,43,.72));display:flex;align-items:center;padding:0 48px;gap:18px;z-index:40}
.ttl b{font-size:58px;font-weight:900;letter-spacing:-2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ttl i{font-style:normal;font-size:30px;font-weight:900;padding:6px 14px;border-radius:8px;background:${HI};color:#0F1A2B}
.band{position:absolute;left:0;right:0;bottom:0;height:430px;background:linear-gradient(180deg,rgba(0,0,0,0),rgba(0,0,0,.82) 35%);}
.cap2{position:absolute;left:56px;right:56px;bottom:120px;font-weight:900;font-size:68px;letter-spacing:-2px;line-height:1.18;text-shadow:0 4px 18px rgba(0,0,0,.8);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}`;

function frame(t) {
  let i0 = seg.findIndex((x) => t >= x.s && t < x.s + x.d); if (i0 < 0) i0 = seg.length - 1;
  const S0 = seg[i0], L0 = t - S0.s;
  let fx = '';
  // 컷 바뀔 때 흰 번쩍(0.12초)
  if (L0 < 0.12 && i0 > 0 && ['before','room','work'].includes(S0.type)) fx += `<div style="position:absolute;inset:0;background:#fff;opacity:${(1 - L0 / 0.12) * 0.55}"></div>`;
  // 공개 순간 번쩍
  if (S0.type === 'room' && L0 > 1.75 && L0 < 2.0) fx += `<div style="position:absolute;inset:0;background:#fff;opacity:${(1 - (L0 - 1.75) / 0.25) * 0.45}"></div>`;
  // 진행 막대(끝 장면 전까지)
  if (spec.title && !['outro','room','bridge','hook'].includes(S0.type)) fx += `<div class="ttl"><i>${spec.titleTag || '실제 현장'}</i><b>${spec.title}</b></div>`;
  if (S0.type !== 'outro') fx += `<div style="position:absolute;left:0;top:0;height:12px;width:${1080 * t / TOTAL}px;background:${HI};z-index:50"></div>`;
  const shake = S0.type === 'room' && L0 > 1.75 && L0 < 2.05 ? `transform:translate(${Math.sin(L0 * 90) * 8}px,${Math.cos(L0 * 70) * 6}px)` : '';
  return `<div style="position:absolute;inset:0;${shake}">${frame0(t)}</div>` + fx;
}
function frame0(t) {
  let i = seg.findIndex((x) => t >= x.s && t < x.s + x.d); if (i < 0) i = seg.length - 1;
  const S = seg[i], L = t - S.s, D = S.data, k = L / S.d;
  if (S.type === 'tease' && D.reveal) {
    const p = ease(L / 0.3), q = ease((L - 0.35) / 0.3);
    return `<div style="position:absolute;left:0;right:0;top:0;height:960px;overflow:hidden">${cover(D.before, 1.15 - 0.1 * p)}<div style="position:absolute;left:36px;bottom:30px"><span class="tag bf">${spec.tagB || 'BEFORE'}</span></div><div class="big" style="position:absolute;right:48px;bottom:24px;font-size:84px">이게</div></div>
      <div style="position:absolute;left:0;right:0;top:960px;bottom:0;overflow:hidden">${cover(D.after, 1.1 - 0.08 * q)}<div style="position:absolute;left:36px;top:30px;opacity:${q}"><span class="tag af">${spec.tagA || 'AFTER'}</span></div><div class="big" style="position:absolute;right:48px;bottom:60px;font-size:96px;color:${HI};opacity:${q}">이렇게!</div></div>
      <div style="position:absolute;left:0;right:0;top:952px;height:16px;background:${HI}"></div>`;
  }
  if (S.type === 'tease') {
    const p = ease(L / 0.35), q = ease((L - 0.5) / 0.3);
    return `<div style="position:absolute;left:0;right:0;top:0;height:960px;overflow:hidden">${cover(D.before, 1.25 - 0.15 * p)}<div style="position:absolute;left:36px;bottom:30px"><span class="tag bf">${spec.tagB || 'BEFORE'}</span></div></div>
      <div style="position:absolute;left:0;right:0;top:960px;bottom:0;overflow:hidden">${cover(D.after, 1.1, 'filter:blur(28px) brightness(.8)')}
       <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;opacity:${q};transform:scale(${0.85 + 0.15 * q})">
        <div style="font-size:150px;font-weight:900;color:${HI};text-shadow:0 6px 30px rgba(0,0,0,.6)">?</div>
        <div class="big" style="font-size:72px">${D.l1 || '끝까지 보면 공개'}</div></div></div>
      <div style="position:absolute;left:0;right:0;top:952px;height:16px;background:${HI}"></div>`;
  }
  if (S.type === 'hook') {
    const a = type(D.l1, L / 0.6), b = type(D.l2, (L - 0.7) / 0.6), sub = ease((L - 1.5) / 0.4);
    return cover(D.img, 1.04 + 0.08 * k, 'filter:brightness(.55)') + `<div class="dim"></div>
      <div style="position:absolute;left:56px;right:56px;top:520px">
       <div class="big" style="font-size:118px">${a}</div>
       <div class="big" style="font-size:132px;color:${HI}">${b}</div>
       <div style="opacity:${sub};margin-top:34px;font-size:38px;font-weight:700">${D.sub || ''}</div>
       <div style="opacity:${sub};margin-top:16px;height:6px;width:${360 * sub}px;background:${HI}"></div>
      </div>`;
  }
  if (S.type === 'before') {
    const c = ease(L / 0.25);
    const warn = spec.warnTint ? `<div style="position:absolute;inset:0;background:radial-gradient(circle,rgba(229,56,59,0) 45%,rgba(229,56,59,${0.35 + 0.15 * Math.sin(L * 12)}) 100%)"></div><div style="position:absolute;right:48px;top:200px;font-size:120px;opacity:${0.6 + 0.4 * Math.sin(L * 12)}">⚠️</div>` : '';
    if (spec.warnTint) return cover(D.img, 1.0 + 0.06 * k + 0.18 * (1 - ease(L / 0.3))) + warn + `<div class="band"></div>
      <div style="position:absolute;left:56px;bottom:290px;opacity:${c}"><span class="tag bf">${spec.tagB || 'BEFORE'}</span> <span class="cnt">${String(D.i + 1).padStart(2, '0')} / ${String(D.n).padStart(2, '0')}</span></div>
      <div class="cap2" style="opacity:${c};transform:translateY(${(1 - c) * 30}px)">${D.cap}</div>`;
    if (spec.title) return cover(D.img, 1.0 + 0.06 * k + 0.18 * (1 - ease(L / 0.3))) + `<div class="band"></div>
      <div style="position:absolute;left:56px;bottom:290px;opacity:${c}"><span class="tag bf">${spec.tagB || 'BEFORE'}</span> <span class="cnt">${String(D.i + 1).padStart(2, '0')} / ${String(D.n).padStart(2, '0')}</span></div>
      <div class="cap2" style="opacity:${c};transform:translateY(${(1 - c) * 30}px)">${D.cap}</div>`;
    return cover(D.img, 1.0 + 0.06 * k + 0.18 * (1 - ease(L / 0.3))) + `<div class="dim"></div>
      <div class="cap" style="bottom:300px;opacity:${c};transform:translateY(${(1 - c) * 30}px)"><span class="tag bf">${spec.tagB || 'BEFORE'}</span><div style="margin-top:18px">${D.cap}</div><div class="cnt">${String(D.i + 1).padStart(2, '0')} / ${String(D.n).padStart(2, '0')}</div></div>`;
  }
  if (S.type === 'bridge') {
    const w = ease(L / 0.45), tx = ease((L - 0.45) / 0.4);
    const prev = seg[i - 1].data.img;
    return (w < 1 ? cover(prev, 1.06, 'filter:brightness(.6)') : '') +
      `<div style="position:absolute;top:-200px;bottom:-200px;left:${-1400 + 2600 * w}px;width:1400px;background:${HI};transform:skewX(-12deg)"></div>
       <div style="position:absolute;inset:0;background:${BG};opacity:${w >= 1 ? 1 : 0}"></div>
       <div style="position:absolute;left:0;right:0;top:780px;text-align:center;opacity:${tx}">
        <div style="font-size:50px;font-weight:700;opacity:.85">${D[0]}</div>
        <div class="big" style="font-size:100px;margin-top:14px">${D[1]}</div>
        <div style="margin:26px auto 0;height:8px;width:${200 * tx}px;background:${HI}"></div>${spec.bridgeSub ? `<div style="margin-top:40px;font-size:44px;font-weight:700;opacity:${ease((L - 1.0) / 0.4)}">${spec.bridgeSub}</div>` : ''}</div>`;
  }
  if (S.type === 'work') {
    const c = ease(L / 0.25);
    if (spec.title) return cover(D.img, 1.02 + 0.05 * k) + `<div class="band"></div><div style="position:absolute;left:56px;bottom:290px;opacity:${c}"><span class="tag af">작업 중</span></div><div class="cap2" style="opacity:${c}">${D.cap}</div>`;
    return cover(D.img, 1.02 + 0.05 * k) + `<div class="dim"></div>
      <div class="cap" style="bottom:300px;opacity:${c}"><span class="tag af">작업 중</span><div style="margin-top:18px">${D.cap}</div></div>`;
  }
  if (S.type === 'room') {
    // 0~1.1 전, 1.1~2.3 손잡이가 오른쪽→왼쪽으로 밀며 후 공개, 2.3~ 후
    const sw = ease((L - 0.8) / 1.0), x = 1080 * (1 - sw), after = L > 1.8;
    const capIn = ease(L / 0.3);
    return `<div class="win">${cover(D.before, 1.0 + 0.03 * k)}
        <div style="position:absolute;top:0;bottom:0;right:0;width:${1080 - x}px;overflow:hidden"><div style="position:absolute;top:0;bottom:0;right:0;width:1080px">${cover(D.after, 1.0 + 0.03 * k)}</div></div>
        ${sw > 0 && sw < 1 ? `<div class="handle" style="left:${x - 4}px"><b>‹›</b></div>` : ''}
        <div style="position:absolute;left:36px;top:30px"><span class="tag bf" style="opacity:${after ? 0 : 1}">${spec.tagB || 'BEFORE'}</span></div>
        <div style="position:absolute;right:36px;top:30px"><span class="tag af" style="opacity:${sw > 0.5 ? 1 : 0}">${spec.tagA || 'AFTER'}</span></div>
        ${spec.realLabel === "" ? "" : `<div class="real">${spec.realLabel || "실제 현장 사진"}</div>`}</div>
      ${spec.title ? `<div style="position:absolute;left:56px;top:40px;font-size:34px;font-weight:700;opacity:.75;z-index:2">${spec.title}</div>` : ''}<div class="head"><span class="no">${String(D.i + 1).padStart(2, '0')}</span><span class="nm">${D.name}</span>${D.n >= 3 && D.i === D.n - 2 ? `<span style="margin-left:auto;font-size:34px;font-weight:700;color:${HI}">다음이 제일 심해요 ↓</span>` : D.n >= 3 && D.i === D.n - 1 ? `<span style="margin-left:auto;font-size:34px;font-weight:700;color:#E5383B">🔥 가장 심했던 곳</span>` : ''}</div>
      <div class="foot"><div style="font-size:66px;font-weight:900;letter-spacing:-2px;opacity:${capIn}">${after && D.capAfter ? D.capAfter : D.cap}</div></div>`;
  }
  if (S.type === 'finale') {
    const n = D.imgs.length, j = Math.min(n - 1, Math.floor(k * n)), c = ease((L - 0.2) / 0.5);
    return cover(D.imgs[j], 1.0 + 0.05 * ((k * n) % 1)) + `<div class="dim"></div>
      <div style="position:absolute;left:56px;right:56px;bottom:330px;opacity:${c}">
       <span class="tag af">${spec.tagA || 'AFTER'}</span>
       <div class="big" style="font-size:96px;margin-top:18px">${D.l1}</div>
       <div class="big" style="font-size:104px;color:${HI}">${D.l2}</div></div>`;
  }
  // outro
  const c = ease(L / 0.5);
  const logo = BR.logo ? `<img src="${img(BR.logo)}" style="width:360px;height:360px;object-fit:contain;filter:drop-shadow(0 20px 40px rgba(0,0,0,.5))">` : `<div style="width:150px;height:150px;border-radius:36px;background:${HI};margin:0 auto"></div>`;
  return `<div style="position:absolute;inset:0;background:radial-gradient(circle at 50% 35%,${BG2},${BG})"></div>
    <div style="position:absolute;left:0;right:0;top:470px;text-align:center;opacity:${c};transform:scale(${0.94 + 0.06 * c})">
     ${logo}
     <div class="big" style="font-size:120px;margin-top:30px">${BR.name}</div>
     <div style="font-size:34px;letter-spacing:12px;color:${HI};font-weight:700;margin-top:6px">${BR.en}</div>
     ${BR.phone ? `<div style="margin-top:80px;font-size:64px;font-weight:900">📞 ${BR.phone}</div>` : ''}
     <div style="margin-top:18px;font-size:38px;opacity:.8">${spec.outroSub || '제주 전 지역 · 무료 상담'}</div></div>`;
}

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ba-'));
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body><div id="s"></div></body></html>`);
  await p.evaluate(() => document.fonts.ready);
  const draw = async (t) => { await p.evaluate((h) => { document.getElementById('s').innerHTML = h; }, frame(t)); await p.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {})))); };
  if (process.env.PREVIEW) {
    for (const sec of process.env.PREVIEW.split(',')) { await draw(+sec); await p.screenshot({ path: outPath.replace(/\.mp4$/, `_p${sec}.jpg`), type: 'jpeg', quality: 80 }); }
    await b.close(); console.log('미리보기 완료', TOTAL.toFixed(1) + '초'); return;
  }
  const N = Math.round(TOTAL * FPS);
  for (let k = 0; k < N; k++) { await draw(k / FPS); await p.screenshot({ path: path.join(dir, String(k).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 86 }); }
  await draw(2.6); await p.screenshot({ path: outPath.replace(/\.mp4$/, '_cover.jpg'), type: 'jpeg', quality: 90 });
  await b.close();
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', path.join(dir, '%04d.jpg'), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', outPath]);
  fs.rmSync(dir, { recursive: true, force: true });
  console.log('완료', outPath, TOTAL.toFixed(1) + '초');
})();
