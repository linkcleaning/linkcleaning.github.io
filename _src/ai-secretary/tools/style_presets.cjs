/* 🎨 디자인실 스타일 묶음 (대표님 11/29 "너무 같은 색과 일괄적인 디자인으로만 하지 말고 검색도 좀 하고 요즘 트렌드를 알아보고")
   - 표지(블로그 16:9 1200x675 / 스레드 4:5 1080x1350)를 스타일 8가지로 돌려 쓴다. 같은 채널에서 최근 5장과 같은 스타일 금지.
   - 색은 스타일마다 팔레트 여러 벌 중 하나 — 브랜드색은 작은 이름표에만(전체를 브랜드색으로 칠하지 않는다).
   - 실제 사진(photo)이 있으면 사진이 주인공. 없으면 글씨·도형으로만(그럴듯하게 꾸민 AI 그림 금지 — QUALITY 3-6).
   - 트렌드 근거: Adobe Express 「Graphic design trends 2026」(유기적·불완전 손맛, 콜라주·레이어, 따뜻한 개인적 스타일, 지역·문화 특색, 과장된 대형 글씨, 고에너지 채도),
     고구마팜 「다음 장으로 넘기게 만드는 썸네일 기획」(흰 배경 자유 배치·무심한 고딕·궁금증 남기는 문구). 매주 정찰 근무가 design-trends.json 에 새 흐름을 보탠다. */
const path = require('path');
const fs = require('fs');

const FONTS = { hand: 'Gaegu', pen: 'Nanum Pen Script', heavy: 'Black Han Sans', serif: 'Gowun Batang', round: 'Jua', block: 'Do Hyeon' };
const SANS = "'Noto Sans CJK KR','Noto Color Emoji',sans-serif";

function fontCss() {
  const dir = path.join(__dirname, 'fonts');
  const pk = ['gaegu', 'nanum-pen-script', 'black-han-sans', 'gowun-batang', 'jua', 'do-hyeon'];
  const nm = path.join(dir, 'node_modules', '@fontsource');
  if (!pk.every((p) => fs.existsSync(path.join(nm, p)))) {
    fs.mkdirSync(dir, { recursive: true });
    require('child_process').execSync(`npm i --silent --prefix "${dir}" ${pk.map((p) => '@fontsource/' + p).join(' ')}`, { stdio: 'inherit' });
  }
  const css = [];
  for (const p of pk) {
    for (const f of ['400.css', '700.css']) {
      const fp = path.join(nm, p, f);
      if (!fs.existsSync(fp)) continue;
      css.push(fs.readFileSync(fp, 'utf8').replace(/url\(\.\/files\//g, `url(file://${path.join(nm, p, 'files')}/`));
    }
  }
  return css.join('\n');
}

// 팔레트: paper(바탕) ink(글씨) a(강조1) b(강조2)
const PRESETS = {
  diary:     { name: '손글씨 다이어리', trend: '유기적·불완전한 손맛', pal: [{ paper: '#EFE4CF', ink: '#3B2F25', a: '#F7D84A', b: '#D9654B' }, { paper: '#F3EBDD', ink: '#2E3A3F', a: '#A7D3C6', b: '#E58F65' }] },
  minimal:   { name: '흰 배경 무심 고딕', trend: '흰 배경 자유 배치·궁금증 문구', pal: [{ paper: '#FFFFFF', ink: '#111111', a: '#FF4D2E', b: '#E9E9E9' }, { paper: '#FAFAF7', ink: '#1A1A1A', a: '#2F5BFF', b: '#EDEDE8' }] },
  bold:      { name: '대형 글씨 고에너지', trend: '과장된 대형 글씨·고채도', pal: [{ paper: '#2340FF', ink: '#FFFFFF', a: '#D7FF3A', b: '#0E1A66' }, { paper: '#FF5A36', ink: '#FFFFFF', a: '#FFE14D', b: '#7A1A0A' }, { paper: '#111111', ink: '#FFFFFF', a: '#7CFFB2', b: '#333333' }] },
  editorial: { name: '잡지 에디토리얼', trend: '세리프 제목·큰 숫자·여백', pal: [{ paper: '#F4EFE6', ink: '#1E2433', a: '#B4483A', b: '#C9BFAE' }, { paper: '#EEF1EC', ink: '#1F2B24', a: '#3E6B4F', b: '#C7CFC4' }] },
  collage:   { name: '콜라주·스크랩', trend: '콜라주·레이어·스탬프', pal: [{ paper: '#F6F1E7', ink: '#222222', a: '#FF7AA8', b: '#3D7BFF' }, { paper: '#EDE6F5', ink: '#1E1A2B', a: '#FFB800', b: '#00A884' }] },
  jeju:      { name: '제주 현장 다큐', trend: '지역·문화 특색·다큐 사진', pal: [{ paper: '#2C2F33', ink: '#FFFFFF', a: '#FF9A1F', b: '#3FB8AF' }, { paper: '#E8E4DC', ink: '#22262A', a: '#FF8A00', b: '#2E8C9A' }] },
  note:      { name: '줄노트 체크리스트', trend: '손글씨 체크·개인적 기록', pal: [{ paper: '#FFFEF8', ink: '#24303A', a: '#E84855', b: '#9AC1E0' }, { paper: '#FFFDF4', ink: '#2B2B2B', a: '#2E9E6A', b: '#F2C14E' }] },
  soft:      { name: '따뜻한 파스텔', trend: '따뜻하고 개인적인 부드러움', pal: [{ paper: '#FFE9DE', ink: '#4A2C2A', a: '#FF8B6A', b: '#FFF6C9' }, { paper: '#E5F1FF', ink: '#20324A', a: '#6E8BFF', b: '#FFF1D6' }, { paper: '#EAF6E3', ink: '#24391F', a: '#7BBF5E', b: '#FFF3D9' }] },
};

const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function pick(kind, want, histFile) {
  let hist = { history: [] };
  try { hist = JSON.parse(fs.readFileSync(histFile, 'utf8')); } catch (e) {}
  const recent = (hist.history || []).filter((h) => h.kind === kind).slice(-5).map((h) => h.style);
  let style = want && PRESETS[want] ? want : null;
  if (!style) {
    const ok = Object.keys(PRESETS).filter((k) => !recent.includes(k));
    style = ok[Math.floor(Math.random() * ok.length)] || 'minimal';
  }
  const lastPal = (hist.history || []).filter((h) => h.style === style).slice(-1)[0];
  const pals = PRESETS[style].pal;
  let pi = Math.floor(Math.random() * pals.length);
  if (lastPal && pals.length > 1 && lastPal.pal === pi) pi = (pi + 1) % pals.length;
  return { style, pi, P: pals[pi], save: (extra) => {
    hist.history = (hist.history || []).concat([{ date: new Date().toISOString().slice(0, 10), kind, style, pal: pi, ...extra }]).slice(-60);
    hist.presets = Object.fromEntries(Object.entries(PRESETS).map(([k, v]) => [k, { name: v.name, trend: v.trend }]));
    fs.writeFileSync(histFile, JSON.stringify(hist, null, 1));
  } };
}

// c: {title, sub, kicker, labels[], photo(파일 경로)} / W,H / brand
function cover(style, P, c, W, H, brand, imgUrl) {
  const tall = H > W;
  const t = esc(c.title), s = esc(c.sub || ''), k = esc(c.kicker || '');
  const L = (c.labels || []).slice(0, 4).map(esc);
  const ph = c.photo ? imgUrl(c.photo) : '';
  const tsz = (base) => Math.round(base * (String(c.title).length > 12 ? 0.8 : 1) * (tall ? 1.45 : 1));
  const tag = `<div style="position:absolute;right:${tall ? 40 : 28}px;bottom:${tall ? 36 : 20}px;font:700 ${tall ? 26 : 20}px ${SANS};color:${P.ink};opacity:.55">${esc(brand)}</div>`;
  const box = (inner, bg) => `<div style="width:${W}px;height:${H}px;position:relative;overflow:hidden;background:${bg || P.paper};font-family:${SANS};word-break:keep-all">${inner}${tag}</div>`;
  const grain = `<div style="position:absolute;inset:0;opacity:.18;background-image:radial-gradient(${P.ink}22 1px,transparent 1.4px);background-size:7px 7px"></div>`;

  if (style === 'diary') {
    const pw = tall ? 760 : 520, phH = tall ? 640 : 400;
    return box(`${grain}
      ${ph ? `<div style="position:absolute;${tall ? `left:${(W - pw) / 2}px;top:500px` : 'right:70px;top:90px'};width:${pw}px;background:#fff;padding:18px 18px 60px;box-shadow:0 14px 26px #0003;transform:rotate(${tall ? -2 : 3}deg)">
        <div style="height:${phH}px;background:url('${ph}') center/cover"></div>
        <div style="position:absolute;bottom:14px;left:22px;font:400 34px '${FONTS.pen}';color:${P.ink}">${L[0] || ''}</div></div>
        <div style="position:absolute;${tall ? `left:${W / 2 - 90}px;top:470px` : 'right:290px;top:70px'};width:180px;height:44px;background:${P.a}cc;transform:rotate(-6deg)"></div>` : ''}
      <div style="position:absolute;left:${tall ? 70 : 80}px;top:${tall ? 110 : 120}px;width:${tall ? W - 140 : 560}px">
        ${k ? `<div style="font:400 ${tall ? 44 : 36}px '${FONTS.pen}';color:${P.b};transform:rotate(-2deg)">${k}</div>` : ''}
        <div style="font:700 ${tsz(96)}px/1.05 '${FONTS.hand}';color:${P.ink};letter-spacing:-2px">${t}</div>
        <svg width="${tall ? 520 : 420}" height="26" style="margin-top:6px"><path d="M4 16 Q 60 2 120 14 T 240 14 T 360 12 T ${tall ? 516 : 416} 10" stroke="${P.a}" stroke-width="12" fill="none" stroke-linecap="round"/></svg>
        ${s ? `<div style="margin-top:14px;font:400 ${tall ? 52 : 42}px '${FONTS.pen}';color:${P.ink}">→ ${s}</div>` : ''}
      </div>`);
  }
  if (style === 'minimal') {
    return box(`
      ${ph ? `<div style="position:absolute;${tall ? 'left:90px;right:90px;top:420px;height:760px' : 'right:0;top:0;bottom:0;width:560px'};background:url('${ph}') center/cover"></div>` : `<div style="position:absolute;${tall ? 'right:90px;top:560px' : 'right:120px;top:150px'};width:${tall ? 420 : 340}px;height:${tall ? 420 : 340}px;border-radius:50%;background:${P.b}"></div>`}
      <div style="position:absolute;left:${tall ? 90 : 80}px;top:${tall ? 120 : 110}px;width:${tall ? W - 180 : 520}px">
        <div style="font:700 ${tall ? 28 : 22}px ${SANS};color:${P.a};letter-spacing:4px">${k || 'TIP'}</div>
        <div style="margin-top:18px;font:700 ${tsz(64)}px/1.18 ${SANS};color:${P.ink};letter-spacing:-2px">${t}</div>
        ${s ? `<div style="margin-top:22px;font:400 ${tall ? 32 : 26}px/1.4 ${SANS};color:${P.ink};opacity:.7">${s}</div>` : ''}
      </div>`);
  }
  if (style === 'bold') {
    return box(`
      ${ph ? `<div style="position:absolute;${tall ? 'left:140px;top:640px;width:800px;height:620px' : 'right:60px;top:70px;width:460px;height:535px'};border-radius:46% 54% 42% 58%/55% 45% 55% 45%;background:url('${ph}') center/cover;border:10px solid ${P.a}"></div>` : ''}
      <div style="position:absolute;left:${tall ? 70 : 70}px;top:${tall ? 90 : 80}px;width:${tall ? W - 140 : 640}px">
        <div style="display:inline-block;background:${P.a};color:${P.b};font:400 ${tall ? 40 : 32}px '${FONTS.heavy}';padding:6px 18px;transform:rotate(-3deg)">${k || '이거 알아?'}</div>
        <div style="margin-top:20px;font:400 ${tsz(112)}px/1.02 '${FONTS.heavy}';color:${P.ink};letter-spacing:-3px;text-shadow:6px 6px 0 ${P.b}">${t}</div>
        ${s ? `<div style="margin-top:20px;font:700 ${tall ? 40 : 32}px ${SANS};color:${P.a}">${s}</div>` : ''}
      </div>`);
  }
  if (style === 'editorial') {
    const n = (String(c.title).match(/\d+/) || [''])[0];
    return box(`
      ${ph ? `<div style="position:absolute;${tall ? 'left:0;right:0;top:0;height:620px' : 'left:0;top:0;bottom:0;width:520px'};background:url('${ph}') center/cover;filter:saturate(.85)"></div>` : `<div style="position:absolute;${tall ? 'left:70px;top:120px' : 'left:60px;top:40px'};font:400 ${tall ? 380 : 420}px/1 '${FONTS.serif}';color:${P.b}">${n || '№'}</div>`}
      <div style="position:absolute;${tall ? 'left:80px;right:80px;top:680px' : 'left:580px;right:70px;top:90px'}">
        <div style="border-top:2px solid ${P.ink};border-bottom:1px solid ${P.ink};padding:8px 0;font:700 ${tall ? 24 : 18}px ${SANS};color:${P.ink};letter-spacing:3px">${k || 'LIVING NOTE'}</div>
        <div style="margin-top:26px;font:700 ${tsz(62)}px/1.22 '${FONTS.serif}';color:${P.ink};letter-spacing:-1px">${t}</div>
        ${s ? `<div style="margin-top:22px;font:400 ${tall ? 30 : 24}px/1.5 '${FONTS.serif}';color:${P.a}">${s}</div>` : ''}
      </div>`);
  }
  if (style === 'collage') {
    const torn = 'clip-path:polygon(0 3%,8% 0,22% 4%,40% 0,61% 3%,80% 0,100% 4%,98% 30%,100% 55%,97% 80%,100% 97%,78% 100%,55% 96%,33% 100%,12% 97%,0 100%,3% 70%,0 45%,2% 20%)';
    return box(`${grain}
      ${ph ? `<div style="position:absolute;${tall ? 'left:110px;top:560px;width:860px;height:600px' : 'right:70px;top:80px;width:520px;height:460px'};background:url('${ph}') center/cover;${torn};transform:rotate(-2deg);box-shadow:0 10px 20px #0002"></div>` : ''}
      <div style="position:absolute;${tall ? 'right:80px;top:470px' : 'right:470px;top:430px'};width:150px;height:150px;border:5px solid ${P.b};border-radius:50%;display:flex;align-items:center;justify-content:center;transform:rotate(-14deg);font:400 30px/1.1 '${FONTS.block}';color:${P.b};text-align:center">${(L.find((x) => x.length <= 4)) || '꿀팁'}</div>
      <div style="position:absolute;left:${tall ? 70 : 70}px;top:${tall ? 100 : 90}px;width:${tall ? W - 140 : 560}px">
        <span style="background:${P.a};color:#fff;font:400 ${tall ? 34 : 28}px '${FONTS.block}';padding:4px 14px">${k || '오늘의 스크랩'}</span>
        <div style="margin-top:18px;font:400 ${tsz(84)}px/1.08 '${FONTS.block}';color:${P.ink}"><span style="background:linear-gradient(transparent 60%,${P.a}66 60%)">${t}</span></div>
        ${s ? `<div style="margin-top:14px;font:700 ${tall ? 46 : 38}px '${FONTS.hand}';color:${P.b}">${s} ✎</div>` : ''}
      </div>`);
  }
  if (style === 'jeju') {
    return box(`
      ${ph ? `<div style="position:absolute;inset:0;background:url('${ph}') center/cover"></div><div style="position:absolute;inset:0;background:linear-gradient(${tall ? '180deg' : '90deg'},${P.paper}f2 0%,${P.paper}cc ${tall ? 35 : 45}%,${P.paper}00 ${tall ? 60 : 75}%)"></div>` : `<div style="position:absolute;inset:0;background-image:radial-gradient(#0003 2px,transparent 2.5px),radial-gradient(#fff1 1.5px,transparent 2px);background-size:22px 22px,13px 13px"></div>`}
      <div style="position:absolute;left:${tall ? 70 : 70}px;top:${tall ? 110 : 100}px;width:${tall ? W - 140 : 600}px">
        <div style="display:flex;gap:10px;align-items:center;font:700 ${tall ? 28 : 22}px ${SANS};color:${P.a}"><span style="width:14px;height:14px;border-radius:50%;background:${P.a};display:inline-block"></span>${k || '제주 현장 기록'}</div>
        <div style="margin-top:18px;font:900 ${tsz(72)}px/1.12 ${SANS};color:${P.ink};letter-spacing:-2px">${t}</div>
        ${s ? `<div style="margin-top:18px;display:inline-block;border:3px solid ${P.b};color:${P.ink};font:700 ${tall ? 34 : 28}px ${SANS};padding:8px 18px">${s}</div>` : ''}
      </div>`);
  }
  if (style === 'note') {
    const items = L.length ? L : (s ? [s] : []);
    return box(`
      <div style="position:absolute;inset:0;background-image:repeating-linear-gradient(transparent 0 ${tall ? 63 : 53}px,${P.b} ${tall ? 63 : 53}px ${tall ? 65 : 55}px)"></div>
      <div style="position:absolute;left:${tall ? 110 : 120}px;top:0;bottom:0;width:3px;background:${P.a}88"></div>
      ${ph ? `<div style="position:absolute;${tall ? 'right:70px;bottom:120px;width:420px;height:420px' : 'right:70px;top:120px;width:360px;height:360px'};background:url('${ph}') center/cover;border:10px solid #fff;box-shadow:0 8px 16px #0002;transform:rotate(4deg)"></div>` : ''}
      <div style="position:absolute;left:${tall ? 150 : 160}px;top:50%;transform:translateY(-50%);width:${ph ? (tall ? W - 230 : 620) : W - (tall ? 230 : 240)}px">
        <div style="font:700 ${tsz(ph ? 74 : 92)}px/1.1 '${FONTS.hand}';color:${P.ink}">${t}</div>
        <div style="margin-top:${tall ? 48 : 30}px">${items.map((x) => `<div style="font:400 ${ph ? (tall ? 54 : 44) : (tall ? 66 : 58)}px/1.25 '${FONTS.pen}';color:${P.ink};margin:${ph ? 6 : 10}px 0"><span style="color:${P.a};font-weight:700">☑</span> ${x}</div>`).join('')}</div>
      </div>`);
  }
  // soft
  return box(`
    <div style="position:absolute;${tall ? 'right:-120px;top:-80px' : 'right:-80px;top:-120px'};width:${tall ? 620 : 520}px;height:${tall ? 620 : 520}px;border-radius:50%;background:${P.b}"></div>
    <div style="position:absolute;${tall ? 'left:-160px;bottom:-140px' : 'left:-120px;bottom:-160px'};width:${tall ? 520 : 420}px;height:${tall ? 520 : 420}px;border-radius:50%;background:${P.a}33"></div>
    ${ph ? `<div style="position:absolute;${tall ? 'left:130px;top:620px;width:820px;height:560px' : 'right:80px;top:110px;width:440px;height:455px'};border-radius:40px;background:url('${ph}') center/cover;box-shadow:0 18px 30px ${P.ink}22"></div>` : ''}
    <div style="position:absolute;left:${tall ? 80 : 80}px;top:${tall ? 120 : 120}px;width:${tall ? W - 160 : 560}px">
      ${k ? `<div style="display:inline-block;background:#fff;border-radius:999px;padding:6px 20px;font:400 ${tall ? 32 : 26}px '${FONTS.round}';color:${P.a}">${k}</div>` : ''}
      <div style="margin-top:16px;font:400 ${tsz(80)}px/1.15 '${FONTS.round}';color:${P.ink}">${t}</div>
      ${s ? `<div style="margin-top:16px;font:400 ${tall ? 40 : 32}px '${FONTS.round}';color:${P.a}">${s}</div>` : ''}
    </div>`);
}

module.exports = { PRESETS, FONTS, fontCss, pick, cover };
