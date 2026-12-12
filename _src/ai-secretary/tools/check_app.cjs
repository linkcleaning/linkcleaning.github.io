// 비서실 앱 점검: push 전에 실행. 데이터 JSON 형식 + 앱이 실제로 화면을 그리는지 확인.
// 사용: (저장소 맨 위에서) node _src/ai-secretary/tools/check_app.cjs   → 마지막 줄 "앱 점검 통과" 가 나와야 push
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.resolve(__dirname, '../../..');
const dataDir = path.join(root, 'ai-secretary/data');
let bad = [];
for (const f of fs.readdirSync(dataDir).filter((f) => f.endsWith('.json'))) {
  try { JSON.parse(fs.readFileSync(path.join(dataDir, f), 'utf8')); } catch (e) { bad.push(f + ' — JSON 깨짐: ' + e.message); }
}
// 🧹 12/13 규칙 크기 상한(대표님 "다람쥐 쳇바퀴" 점검): 규칙을 덧붙이지 말고 고쳐 쓰게 한다 — CORE.md 1번
{ const sd = path.join(root, '_src/ai-secretary'); const cap = { 'CORE.md': 9000, 'NOTICE.md': 7000 };
  for (const [f, n] of Object.entries(cap)) { try { const z = fs.statSync(path.join(sd, f)).size; if (z > n) bad.push(f + ' — 규칙 크기 ' + z + 'B > ' + n + 'B: 덧붙이지 말고 줄을 고쳐 써서 줄일 것'); } catch (e) {} }
  try { for (const f of fs.readdirSync(path.join(sd, 'shifts')).filter((x) => x.endsWith('.md'))) { const z = fs.statSync(path.join(sd, 'shifts', f)).size; if (z > 9000) bad.push('shifts/' + f + ' — 근무 파일 ' + z + 'B > 9000B: 덧붙이지 말고 줄을 고쳐 써서 줄일 것'); } } catch (e) {}
  for (const w of ['최우선', '최최우선']) { for (const f of ['CORE.md', 'NOTICE.md']) { try { if (fs.readFileSync(path.join(sd, f), 'utf8').split('\n').some((l) => l.includes('**' + w))) bad.push(f + ' — \'' + w + '\' 블록 금지'); } catch (e) {} } } }
const LIST = ['tags', 'todo', 'fieldMemo', 'actions', 'lines', 'images', 'focus', 'done', 'tomorrow', 'approvals', 'discussion'];
function walk(o, p, f) { if (!o || typeof o !== 'object') return; if (Array.isArray(o)) return o.forEach((v, i) => walk(v, p + '[' + i + ']', f));
  for (const k of Object.keys(o)) { if (LIST.includes(k) && typeof o[k] === 'string') bad.push(f + ' ' + p + '.' + k + ' — 목록이어야 하는데 글자: "' + o[k].slice(0, 20) + '" → ["…"] 로'); walk(o[k], p + '.' + k, f); } }
for (const f of ['today.json', 'status.json', 'day-report.json', 'meetings.json']) { try { walk(JSON.parse(fs.readFileSync(path.join(dataDir, f), 'utf8')), '', f); } catch (e) {} }
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; const fp = path.join(root, u);
  fs.readFile(fp, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(fp)] || 'application/octet-stream' }); r.end(b); }); }).listen(0, async () => {
  const port = srv.address().port; let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('(playwright 없음 — 화면 점검 건너뜀)'); return done(); }
  const b = await chromium.launch(); 
  for (const u of ['ai-secretary/', 'ai-secretary/office.html']) {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto('http://localhost:' + port + '/' + u).catch(() => {}); await p.waitForTimeout(2500);
    const txt = await p.evaluate(() => document.body.innerText || '').catch(() => '');
    if (txt.length < 200 || /화면을 그리다 문제가 생겼어요/.test(txt)) bad.push(u + ' — 화면이 비었거나 오류 안내가 뜸: ' + errs.slice(0, 2).join(' / '));
    await p.close();
  }
  await b.close(); done();
});
function done() { srv.close(); if (bad.length) { console.log('❌ 앱 점검 실패 — push 하지 말고 고칠 것:\n' + bad.join('\n')); process.exit(1); } console.log('✅ 앱 점검 통과'); }
