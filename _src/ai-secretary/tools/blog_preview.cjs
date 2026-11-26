#!/usr/bin/env node
/* 블로그 초안 → 휴대폰 화면 미리보기 PNG (대표님 11/26 "쭌쭌맘처럼 단순하면서 시인성 좋은 블로그")
   사용: NODE_PATH=$(npm root -g) node _src/ai-secretary/tools/blog_preview.cjs <글.json> <blog: linkclean|ek|salim> <출력.png> [json 안 경로, 기본 blog]
   글 JSON 의 {title, body, cover{title,sub,labels}, stickers[], photos[]} 를 네이버 모바일 글처럼 그려서 PNG 로 저장.
   검토자는 승인 전에 이 그림을 꼭 직접 열어 본다(QUALITY.md 3-4). */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const [, , file, kind = 'linkclean', out = 'preview.png', key = 'blog'] = process.argv;
if (!file) { console.error('사용: blog_preview.cjs <글.json> <linkclean|ek|salim> <출력.png> [경로]'); process.exit(1); }
const root = path.resolve(__dirname, '../../..');
let data = JSON.parse(fs.readFileSync(file, 'utf8'));
for (const k of key.split('.').filter(Boolean)) if (data && data[k] !== undefined) data = data[k];
const post = data;

const THEME = {
  linkclean: { name: '링크클린', color: '#FF6A00', soft: '#FDEEE3', bar: '#7ccf8d', th: '#EAF7EE', char: 'ai-secretary/data/char/linkclean-ref.jpg' },
  ek: { name: '이케이클린', color: '#D77C67', soft: '#F8E6E1', bar: '#82946d', th: '#EEF1E8', char: '' },
  salim: { name: '살림기록소', color: '#1F9D55', soft: '#E3F4EA', bar: '#1F9D55', th: '#E8F5EC', char: '' },
}[kind] || {};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = (s) => esc(s)
  .replace(/!!(.+?)!!/g, '<b class="o">$1</b>')
  .replace(/==(.+?)==/g, '<b class="h">$1</b>')
  .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const fileUrl = (p) => { p = typeof p === 'object' ? p.url : p; if (/^https:\/\/linkcleaning\.github\.io\//.test(p)) p = p.replace(/^https:\/\/linkcleaning\.github\.io\//, ''); if (/^https?:/.test(p)) return p; p = p.replace(/^\//, ''); if (/^data\//.test(p)) p = 'ai-secretary/' + p; return 'file://' + path.resolve(root, p); };

const photos = (post.photos || []).slice();
const lines = String(post.body || '').split('\n');
let html = '';
let i = 0;
while (i < lines.length) {
  const l = lines[i].trim();
  if (!l) { html += '<div class="gap"></div>'; i++; continue; }
  if (/^#{2,3}\s/.test(l)) { html += `<div class="q">${inline(l.replace(/^#{2,3}\s*/, ''))}</div>`; i++; continue; }
  if (l.startsWith('|')) {
    const rows = [];
    while (i < lines.length && lines[i].trim().startsWith('|')) { rows.push(lines[i].trim()); i++; }
    const cells = rows.filter((r) => !/^\|\s*-/.test(r)).map((r) => r.replace(/^\||\|$/g, '').split('|').map((c) => c.trim()));
    html += '<table>' + cells.map((r, k) => '<tr>' + r.map((c) => (k ? `<td>${inline(c)}</td>` : `<th>${inline(c)}</th>`)).join('') + '</tr>').join('') + '</table>';
    continue;
  }
  const ph = /^\[사진\s*(\d+)[^\]]*\]/.exec(l);
  if (ph) {
    const p = photos[Number(ph[1]) - 1];
    html += p ? `<div class="fig"><img src="${fileUrl(p)}"></div>` : `<div class="fig miss">[사진 ${ph[1]} — 파일 없음: 발행 전 확인]</div>`;
    i++; continue;
  }
  if (l.startsWith('> ')) { html += `<div class="quote">${inline(l.slice(2))}</div>`; i++; continue; }
  if (/^Q\d*\./.test(l)) { html += `<p class="faq"><b class="o">${esc(l.match(/^Q\d*\./)[0])}</b> <b>${inline(l.replace(/^Q\d*\.\s*/, ''))}</b></p>`; i++; continue; }
  html += `<p>${inline(l)}</p>`;
  i++;
}

// 대표 그림 자리: 도입부(첫 빈 줄 2개 뒤) 다음에 cover 카드
const cover = post.cover || {};
const charImg = THEME.char && fs.existsSync(path.resolve(root, THEME.char)) ? fileUrl(THEME.char) : '';
const coverHtml = cover.title && !photos.length
  ? `<div class="cover"><div class="ct">${esc(cover.title)}</div>${cover.sub ? `<div class="cs">${esc(cover.sub)}</div>` : ''}${charImg ? `<img src="${charImg}">` : ''}<div class="cl">${(cover.labels || []).map((x) => `<span>${esc(x)}</span>`).join('')}</div><div class="cn">대표 그림 자리 (실제 그림은 올릴 때 만듦)</div></div>`
  : '';
let parts = html.split('<div class="gap"></div>');
if (coverHtml && parts.length > 2) parts.splice(2, 0, coverHtml);
html = parts.join('<div class="gap"></div>');

const page = `<!doctype html><html><head><meta charset="utf-8"><style>
body{margin:0;background:#fff;font-family:'Noto Sans CJK KR','Apple SD Gothic Neo',sans-serif;color:#222;width:430px}
.top{display:flex;align-items:center;gap:12px;padding:14px 18px;border-bottom:1px solid #ddd;font-weight:800}
.top .b{font-size:20px;color:#03C75A}.top .n{font-size:14px;flex:1;text-align:center}
.wrap{padding:18px 20px 40px}
h1{font-size:24px;font-weight:600;line-height:1.4;margin:6px 0 14px}
.who{border-bottom:1px solid #e5e5e5;padding-bottom:12px;margin-bottom:18px;font-size:13px;color:#999}.who b{color:#222;font-size:14px}
p{font-size:15.5px;line-height:1.85;margin:0 0 2px}
.o{color:${THEME.color};font-weight:800}.h{background:${THEME.soft};font-weight:800}
.gap{height:16px}
.q{border-left:5px solid ${THEME.bar};padding:4px 0 4px 14px;margin:22px 0 12px;font-size:19px;font-weight:800;line-height:1.45}
table{width:100%;border-collapse:collapse;margin:14px 0;font-size:13.5px;text-align:center}
th{background:${THEME.th};border:1px solid #cfe5d6;padding:10px 4px}td{border:1px solid #dde9e1;padding:10px 4px;line-height:1.5}
.quote{border-left:3px solid #bbb;padding:6px 12px;color:#555;margin:8px 0}
.faq{margin-top:6px}
.fig img{width:100%;border-radius:6px;display:block;margin:10px 0}
.fig.miss{border:2px dashed #e33;color:#e33;padding:30px;text-align:center;margin:10px 0;font-weight:700}
.cover{position:relative;margin:14px 0;border-radius:10px;background:linear-gradient(160deg,#fff7ec,#fde9d6);padding:18px 16px 12px;text-align:center;border:1px solid #f1dcc4}
.cover .ct{font-size:24px;font-weight:900}.cover .cs{display:inline-block;margin-top:6px;background:${THEME.color};color:#fff;border-radius:99px;padding:4px 14px;font-weight:800;font-size:14px}
.cover img{width:150px;height:150px;object-fit:cover;border-radius:50%;margin:12px auto 6px;display:block;border:3px solid #fff}
.cover .cl span{display:inline-block;margin:3px;background:#fff;border:1px solid #e8d2b5;border-radius:6px;padding:2px 8px;font-size:12px;font-weight:700}
.cover .cn{margin-top:8px;font-size:11px;color:#a08a70}
</style></head><body>
<div class="top"><span class="b">blog</span><span class="n">${esc(THEME.name || '')}</span><span>🔍</span></div>
<div class="wrap"><h1>${esc(post.title || '')}</h1><div class="who"><b>${esc(THEME.name || '')}</b> · 미리보기</div>${html}</div></body></html>`;

(async () => {
  const tmp = path.join(require('os').tmpdir(), 'blog_preview_' + Date.now() + '.html');
  fs.writeFileSync(tmp, page);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 430, height: 900 }, deviceScaleFactor: 2 });
  await p.goto('file://' + tmp);
  await p.waitForTimeout(300);
  await p.screenshot({ path: out, fullPage: true });
  await b.close();
  fs.unlinkSync(tmp);
  console.log('미리보기 저장:', out);
})();
