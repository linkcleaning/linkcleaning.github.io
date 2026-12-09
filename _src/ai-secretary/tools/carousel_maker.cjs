// 디자인실 '숫자형 캐러셀' 고정 틀 v1 (2026-12-09 — 대표님 공유 인스타 「클로드에 깔아야 할 42가지」 접목: 표지 숫자 + 분류 탭 + 번호 카드, 모든 장 같은 틀)
//  제작 라인 4층(디자이너). 글은 3층 결과, 사실은 1층 출처 그대로. 남의 캐릭터·배치 복제 금지 — 색·캐릭터는 우리 것.
// 사용: node _src/ai-secretary/tools/carousel_maker.cjs spec.json 출력폴더   → 01.png ~ NN.png (1080×1350)
// spec: {brand:"salim"|"link"|"ek", series, cover:{badge,num?(없으면 숫자 안 박음, kicker·topRight 사용),unit,title,sub,char|photo}, tabs:[..], per:2|1,
//        items:[{tab,title,body,src,img}], end:{title,sub,cta,char}}
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const [, , specPath, outDir] = process.argv;
if (!specPath || !outDir) { console.error('사용: node carousel_maker.cjs spec.json 출력폴더'); process.exit(1); }
const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
const ROOT = path.resolve(__dirname, '../../../ai-secretary/data');
const img = (f) => { if (!f) return ''; const p = path.isAbsolute(f) ? f : path.join(ROOT, f); return 'data:image/' + (p.endsWith('.png') ? 'png' : 'jpeg') + ';base64,' + fs.readFileSync(p).toString('base64'); };
const B = {
  salim: { name: '살림기록소', acc: '#E0703A', acc2: '#FCE3D2', ink: '#2A2420', bg: '#F7F1E6', handle: '@linkdole2026' },
  link: { name: '링크클린', acc: '#0E7C6B', acc2: '#D5EFE8', ink: '#13252B', bg: '#F3F1EA', handle: '064-763-4545' },
  ek: { name: '이케이클린', acc: '#D9822B', acc2: '#FBE6CF', ink: '#2B2219', bg: '#F7F2EA', handle: '050-6744-1126' }
}[spec.brand || 'salim'];
const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
const hl = (s) => esc(s).replace(/\[(.+?)\]/g, `<b style="color:${B.acc}">$1</b>`).replace(/\n/g, '<br>');
const css = `*{margin:0;padding:0;box-sizing:border-box}body{width:1080px;height:1350px;background:${B.bg};font-family:"Noto Sans CJK KR",sans-serif;color:${B.ink};overflow:hidden}
.pg{position:absolute;inset:0;padding:64px 64px 56px}
.top{display:flex;justify-content:space-between;align-items:center;font-size:26px;font-weight:700;color:#8A8278}
.badge{background:${B.acc};color:#fff;padding:8px 20px;border-radius:30px;font-size:26px;font-weight:900}
.series{font-weight:700}
.tabs{display:flex;gap:10px;margin:34px 0 26px}.tab{padding:10px 22px;border-radius:24px;background:#fff;color:#9A9288;font-size:26px;font-weight:700;border:2px solid #E8E0D2}.tab.on{background:${B.ink};color:#fff;border-color:${B.ink}}
.card{background:#fff;border-radius:28px;padding:46px 40px;margin-bottom:28px;box-shadow:0 6px 0 rgba(0,0,0,.05);display:flex;gap:26px}
.no{font-size:64px;font-weight:900;color:${B.acc};line-height:1;min-width:92px}
.ct{flex:1}.ct h3{font-size:52px;font-weight:900;letter-spacing:-1.5px;line-height:1.2}.ct p{font-size:36px;line-height:1.55;margin-top:16px;color:#4A433C}
.src{font-size:22px;color:#A39B90;margin-top:12px}
.foot{position:absolute;left:64px;right:64px;bottom:44px;display:flex;justify-content:space-between;font-size:24px;color:#A39B90;font-weight:700}
.char{position:absolute;right:40px;bottom:100px;width:220px}`;
const items = spec.items || [], per = spec.per || 2, tabs = spec.tabs || [];
const pages = [];
const total = 2 + Math.ceil(items.length / per);
const foot = (i) => `<div class="foot"><span>${B.name} · ${esc(spec.series || '')}</span><span>${i} / ${total}</span></div>`;
// 표지
const C = spec.cover;
pages.push(`<div class="pg"><div class="top"><span class="badge">${esc(C.badge)}</span><span>${esc(B.handle)}</span></div>
 ${C.photo ? `<div style="margin:40px -64px 0;height:560px;background:url('${img(C.photo)}') center/cover"></div>` : ''}
 <div style="margin-top:${C.photo ? 40 : 120}px"><div style="font-size:${C.photo ? 84 : 104}px;font-weight:900;letter-spacing:-4px;line-height:1.08">${hl(C.title)}</div>
 ${C.num ? `<div style="display:flex;align-items:baseline;gap:14px;margin-top:18px"><span style="font-size:${C.photo ? 150 : 220}px;font-weight:900;color:${B.acc};line-height:.9;letter-spacing:-6px">${esc(C.num)}</span><span style="font-size:60px;font-weight:900">${esc(C.unit || '가지')}</span></div>` : (C.kicker ? `<div style="display:inline-block;margin-top:24px;background:${B.acc};color:#fff;font-size:44px;font-weight:900;padding:14px 26px;border-radius:18px">${esc(C.kicker)}</div>` : '')}
 <div style="font-size:32px;color:#6E665C;margin-top:26px;line-height:1.5;max-width:${C.char ? 640 : 950}px">${hl(C.sub)}</div></div>
 ${C.char ? `<img class="char" style="width:360px;right:30px;bottom:60px" src="${img(C.char)}">` : ''}
 ${C.photo ? '' : `<div style="position:absolute;left:64px;bottom:110px;display:flex;gap:10px">${tabs.map((t) => `<span class="tab">${esc(t)}</span>`).join('')}</div>`}${foot(1)}</div>`);
// 안쪽
for (let k = 0; k < items.length; k += per) {
  const grp = items.slice(k, k + per), tab = grp[0].tab;
  const body = grp.map((it, j) => {
    const n = String(k + j + 1).padStart(2, '0');
    if (it.img) return `<div style="border-radius:28px;overflow:hidden;height:740px;background:url('${img(it.img)}') ${it.pos || 'center'}/cover;margin-bottom:26px;position:relative"><span class="badge" style="position:absolute;left:24px;top:24px">${n}</span></div>
      <div class="ct"><h3 style="font-size:64px">${hl(it.title)}</h3><p style="font-size:38px">${hl(it.body)}</p>${it.src ? `<div class="src">${esc(it.src)}</div>` : ''}</div>`;
    return `<div class="card"><div class="no">${n}</div><div class="ct"><h3>${hl(it.title)}</h3><p>${hl(it.body)}</p>${it.src ? `<div class="src">출처 · ${esc(it.src)}</div>` : ''}</div></div>`;
  }).join('');
  pages.push(`<div class="pg"><div class="top"><span class="series">${esc(spec.series || '')}</span><span>${C.num ? esc(C.num) + esc(C.unit || '가지') : esc(C.topRight || '')}</span></div>
   <div class="tabs">${tabs.map((t) => `<span class="tab${t === tab ? ' on' : ''}">${esc(t)}</span>`).join('')}</div>${body}
   ${spec.innerChar && !grp[0].img ? `<img class="char" src="${img(spec.innerChar)}">` : ''}${foot(pages.length + 1)}</div>`);
}
// 끝
const E = spec.end || {};
pages.push(`<div class="pg" style="background:${B.ink};color:#fff"><div class="top" style="color:#BFB6A8"><span class="badge">${esc(E.badge || '저장')}</span><span>${esc(B.handle)}</span></div>
 <div style="margin-top:150px;font-size:88px;font-weight:900;letter-spacing:-3px;line-height:1.15">${hl(E.title)}</div>
 <div style="font-size:34px;margin-top:30px;line-height:1.6;color:#E6DED0;max-width:${E.char ? 620 : 950}px">${hl(E.sub)}</div>
 ${E.cta ? `<div style="position:absolute;left:64px;bottom:140px;background:${B.acc};color:#fff;font-size:36px;font-weight:900;padding:22px 34px;border-radius:22px">${esc(E.cta)}</div>` : ''}
 ${E.char ? `<img class="char" style="width:380px;bottom:110px" src="${img(E.char)}">` : ''}
 <div class="foot" style="color:#8C8478"><span>${B.name} · ${esc(spec.series || '')}</span><span>${total} / ${total}</span></div></div>`);
(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1350 } });
  for (let i = 0; i < pages.length; i++) {
    await p.setContent(`<!doctype html><meta charset="utf-8"><style>${css}</style><body>${pages[i]}</body>`);
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(outDir, String(i + 1).padStart(2, '0') + '.png') });
  }
  await b.close(); console.log('완료', pages.length + '장', outDir);
})();
