/* 💰 오늘 장부 — 총무부 경리과 (대표님 11/23)
   통합 현장 관리 앱에 붙는 덧붙임: 현장별 금액·평수·인원 + 점심·기름·기타 비용 → 하루 남는 돈.
   - 기기 안(localStorage)에 저장하고, 허브(비밀번호 필요한 비공개 저장소)로 보내 비서실 경리과가 저녁 보고에 정리.
   - 카드·계좌는 별칭과 끝 4자리만. 전체 번호는 저장하지 않음(유출 사고 방지). */
(function () {
  if (window.__daybook) return; window.__daybook = 1;
  var KEY = 'daybook-v1', PINK = 'daybook-pin', HUB = 'https://linkclean-promo.han0829.workers.dev/api/hub';
  var VER = 'v1';
  var COMP = ['링크클린 제주시점', '링크클린 서귀포점', '이케이클린'];
  var KIND = ['입주청소', '이사청소', '거주청소', '상가·사무실', '준공청소', '특수청소', '정기관리', '외벽·유리', '기타'];
  var PAY = ['계좌이체', '카드', '현금', '미수(아직 못 받음)'];
  var EXP = ['점심·식대', '기름값', '자재·약품', '주차·통행료', '장비·수리', '인건비', '기타'];
  function load() { try { var d = JSON.parse(localStorage.getItem(KEY) || '{}'); d.days = d.days || {}; d.means = d.means || []; return d; } catch (e) { return { days: {}, means: [] }; } }
  var D = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) {} queueSync(); }
  function today() { var t = new Date(Date.now() + 9 * 3600e3); return t.toISOString().slice(0, 10); }
  var cur = today();
  function day(d) { return D.days[d] || (D.days[d] = { jobs: [], exp: [] }); }
  function won(n) { n = Math.round(+n || 0); return n.toLocaleString('ko-KR') + '원'; }
  function num(v) { return +String(v || '').replace(/[^\d.]/g, '') || 0; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  // ── 허브로 보내기 (2초 모아서 한 번) ──
  var syncT = null, syncMsg = '';
  function queueSync() { clearTimeout(syncT); syncT = setTimeout(sync, 2000); }
  function sync() {
    var keep = {}, ks = Object.keys(D.days).sort().slice(-400); ks.forEach(function (k) { keep[k] = D.days[k]; });
    fetch(HUB + '/daybook', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ data: { days: keep, means: D.means, at: new Date().toISOString() } }) })
      .then(function (r) { syncMsg = r.ok ? '비서실로 보냄 ✓' : '보내기 실패 — 다음에 다시'; paintSync(); })
      .catch(function () { syncMsg = '인터넷 연결 후 자동으로 보냄'; paintSync(); });
  }
  function paintSync() { var e = document.getElementById('db-sync'); if (e) e.textContent = syncMsg; }

  // ── 차계부 기름값 (허브에서, 비밀번호 필요) ──
  var car = null;
  function loadCar() {
    var pin = localStorage.getItem(PINK); if (!pin) return;
    fetch(HUB + '?hpin=' + encodeURIComponent(pin) + '&t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) { car = (j && j.car && j.car.data) || null; render(); }).catch(function () {});
  }
  function carFuel(d) {
    var s = 0, n = 0; ((car && car.fuel) || []).forEach(function (f) { if (f.date === d) { s += +f.price || 0; n++; } }); return { sum: s, n: n };
  }

  // ── 스타일 ──
  var css = document.createElement('style');
  css.textContent = '#db-fab{position:fixed;left:14px;bottom:calc(env(safe-area-inset-bottom,0px) + 84px);z-index:9998;border:0;border-radius:999px;padding:12px 16px;background:#E8590C;color:#fff;font:800 15px/1 Pretendard,system-ui,sans-serif;box-shadow:0 6px 18px rgba(232,89,12,.35)}' +
    '#db{position:fixed;inset:0;z-index:9999;background:#F4F6F5;overflow:auto;font-family:Pretendard,system-ui,sans-serif;color:#13201E;display:none;-webkit-overflow-scrolling:touch}#db.on{display:block}' +
    '#db .hd{position:sticky;top:0;z-index:2;background:#0F5E5A;color:#fff;padding:calc(env(safe-area-inset-top,0px) + 10px) 16px 12px;display:flex;align-items:center;gap:8px}#db .hd b{font-size:18px;flex:1}#db .hd button{border:0;background:rgba(255,255,255,.16);color:#fff;border-radius:999px;padding:8px 12px;font:700 14px inherit}' +
    '#db .wrap{max-width:560px;margin:0 auto;padding:12px 14px 120px}#db .dt{display:flex;gap:6px;align-items:center;margin:4px 0 10px}#db .dt input{flex:1}' +
    '#db .sum{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:10px}#db .sum div{background:#fff;border-radius:14px;padding:10px 8px;text-align:center}#db .sum small{display:block;font-size:12px;color:#5B6866;font-weight:700}#db .sum b{display:block;font-size:16px;margin-top:2px}#db .sum .net b{color:#0F5E5A}' +
    '#db .card{background:#fff;border-radius:16px;padding:12px;margin-bottom:10px}#db h3{margin:2px 0 8px;font-size:16px;display:flex;align-items:center;gap:6px}#db h3 small{margin-left:auto;font-size:13px;color:#5B6866}' +
    '#db .row{border-top:1px solid #E6ECEA;padding:8px 0;display:flex;gap:8px;align-items:flex-start}#db .row:first-of-type{border-top:0}#db .row .t{flex:1;font-size:14px;line-height:1.45}#db .row .t i{font-style:normal;color:#5B6866;font-size:12.5px;display:block}#db .row .a{font-weight:800;white-space:nowrap}#db .x{border:0;background:#F1F3F2;border-radius:999px;width:28px;height:28px;font-weight:800;color:#5B6866}' +
    '#db .f{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:8px}#db .f .w{grid-column:1/-1}#db input,#db select{width:100%;box-sizing:border-box;border:1.5px solid #D7DFDC;border-radius:12px;padding:10px;font:16px inherit;background:#fff;color:#13201E}' +
    '#db .add{width:100%;margin-top:8px;border:0;border-radius:12px;padding:12px;background:#0F5E5A;color:#fff;font:800 15px inherit}#db .add.o{background:#E8590C}#db .ghost{border:1.5px dashed #9FB3AE;background:none;color:#0F5E5A;border-radius:12px;padding:10px;width:100%;font:700 14px inherit;margin-top:6px}' +
    '#db .note{font-size:12.5px;color:#5B6866;line-height:1.5;margin:6px 2px}#db .fuel{background:#FFF4E6;border-radius:12px;padding:10px;font-size:14px;margin-top:8px;display:flex;gap:8px;align-items:center}#db .fuel button{margin-left:auto;border:0;border-radius:999px;background:#E8590C;color:#fff;padding:8px 12px;font:700 13px inherit}#db .ver{font-size:10px;color:#9AA;text-align:right}';
  document.head.appendChild(css);

  var fab = document.createElement('button'); fab.id = 'db-fab'; fab.type = 'button'; fab.textContent = '💰 오늘 장부';
  var box = document.createElement('div'); box.id = 'db'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', '오늘 장부');
  document.body.appendChild(fab); document.body.appendChild(box);
  fab.onclick = function () { box.classList.add('on'); cur = cur || today(); loadCar(); render(); };

  function opts(list, v) { return list.map(function (x) { return '<option' + (x === v ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join(''); }
  function meansOpts() { return '<option value="">결제수단(선택)</option>' + D.means.map(function (m) { return '<option value="' + m.id + '">' + esc(m.name + ' ·' + m.last4) + '</option>'; }).join(''); }
  function meanName(id) { var m = D.means.filter(function (x) { return x.id === id; })[0]; return m ? m.name + '·' + m.last4 : ''; }
  function monthSum(ym) { var inc = 0, out = 0, py = 0; Object.keys(D.days).forEach(function (k) { if (k.slice(0, 7) !== ym) return; var d = D.days[k]; d.jobs.forEach(function (j) { inc += +j.amount || 0; py += +j.pyeong || 0; }); d.exp.forEach(function (e) { out += +e.amount || 0; }); }); return { inc: inc, out: out, py: py }; }

  function render() {
    if (!box.classList.contains('on')) return;
    var d = day(cur), inc = 0, out = 0, py = 0;
    d.jobs.forEach(function (j) { inc += +j.amount || 0; py += +j.pyeong || 0; });
    d.exp.forEach(function (e) { out += +e.amount || 0; });
    var ms = monthSum(cur.slice(0, 7)), cf = carFuel(cur), fuelIn = d.exp.some(function (e) { return e.fromCar; });
    var h = '<div class="hd"><b>💰 오늘 장부</b><button type="button" id="db-means">카드·계좌</button><button type="button" id="db-close">닫기</button></div><div class="wrap">' +
      '<div class="dt"><button type="button" class="x" id="db-prev" aria-label="전날">‹</button><input type="date" id="db-date" value="' + cur + '"><button type="button" class="x" id="db-next" aria-label="다음날">›</button></div>' +
      '<div class="sum"><div><small>매출</small><b>' + won(inc) + '</b></div><div><small>비용</small><b>' + won(out) + '</b></div><div class="net"><small>남는 돈</small><b>' + won(inc - out) + '</b></div></div>' +
      '<p class="note">이번 달: 매출 ' + won(ms.inc) + ' · 비용 ' + won(ms.out) + ' · 남는 돈 ' + won(ms.inc - ms.out) + ' · ' + ms.py + '평</p>' +
      '<div class="card"><h3>🧹 현장 <small>' + d.jobs.length + '곳 · ' + py + '평</small></h3>' +
      d.jobs.map(function (j) { return '<div class="row"><div class="t"><b>' + esc(j.place || '현장') + '</b> · ' + esc(j.kind) + (j.pyeong ? ' ' + j.pyeong + '평' : '') + '<i>' + esc(j.comp) + ' · ' + esc(j.pay) + (j.crew ? ' · ' + j.crew + '명' : '') + (j.memo ? ' · ' + esc(j.memo) : '') + '</i></div><div class="a">' + won(j.amount) + '</div><button type="button" class="x" data-dj="' + j.id + '" aria-label="지우기">×</button></div>'; }).join('') +
      '<div class="f"><select id="j-comp">' + opts(COMP, (d.jobs[d.jobs.length - 1] || {}).comp) + '</select><select id="j-kind">' + opts(KIND) + '</select>' +
      '<input id="j-place" class="w" placeholder="현장 (예: 노형동 ○○아파트)"><input id="j-py" inputmode="decimal" placeholder="평수"><input id="j-amt" inputmode="numeric" placeholder="금액(원)">' +
      '<select id="j-pay">' + opts(PAY) + '</select><input id="j-crew" inputmode="numeric" placeholder="인원(명)"><input id="j-memo" class="w" placeholder="메모 (선택)"></div>' +
      '<button type="button" class="add" id="j-add">현장 넣기</button></div>' +
      '<div class="card"><h3>🧾 비용 <small>' + d.exp.length + '건</small></h3>' +
      d.exp.map(function (e) { return '<div class="row"><div class="t"><b>' + esc(e.kind) + '</b>' + (e.people ? ' · ' + e.people + '명' : '') + '<i>' + esc([meanName(e.mean), e.memo, e.fromCar ? '차계부에서' : ''].filter(Boolean).join(' · ')) + '</i></div><div class="a">' + won(e.amount) + '</div><button type="button" class="x" data-de="' + e.id + '" aria-label="지우기">×</button></div>'; }).join('') +
      (cf.n && !fuelIn ? '<div class="fuel">⛽ 차계부에 오늘 주유 ' + cf.n + '번 · ' + won(cf.sum) + '<button type="button" id="db-fuel">비용에 넣기</button></div>' : '') +
      (!localStorage.getItem(PINK) ? '<button type="button" class="ghost" id="db-pin">⛽ 차계부 기름값 자동으로 가져오기 (허브 비밀번호 한 번만)</button>' : '') +
      '<div class="f"><select id="e-kind">' + opts(EXP) + '</select><input id="e-amt" inputmode="numeric" placeholder="금액(원)"><input id="e-ppl" inputmode="numeric" placeholder="인원(점심일 때)"><select id="e-mean">' + meansOpts() + '</select><input id="e-memo" class="w" placeholder="어디서·무엇 (선택)"></div>' +
      '<button type="button" class="add o" id="e-add">비용 넣기</button></div>' +
      '<p class="note" id="db-sync">' + esc(syncMsg) + '</p><p class="note">이 기록은 이 폰과 비서실 비공개 저장소에만 있어요. 비서실 경리과가 저녁 보고에 오늘 매출·비용을 한 줄로 정리하고, 세무 신고 때 씁니다.</p><div class="ver">오늘 장부 ' + VER + '</div></div>';
    box.innerHTML = h;
    var $ = function (id) { return document.getElementById(id); };
    $('db-close').onclick = function () { box.classList.remove('on'); };
    $('db-date').onchange = function () { cur = this.value || today(); render(); };
    $('db-prev').onclick = function () { var t = new Date(cur); t.setDate(t.getDate() - 1); cur = t.toISOString().slice(0, 10); render(); };
    $('db-next').onclick = function () { var t = new Date(cur); t.setDate(t.getDate() + 1); cur = t.toISOString().slice(0, 10); render(); };
    $('j-add').onclick = function () {
      var amt = num($('j-amt').value); if (!amt && !$('j-place').value.trim()) { $('j-place').focus(); return; }
      day(cur).jobs.push({ id: uid(), comp: $('j-comp').value, kind: $('j-kind').value, place: $('j-place').value.trim().slice(0, 60), pyeong: num($('j-py').value), amount: amt, pay: $('j-pay').value, crew: num($('j-crew').value), memo: $('j-memo').value.trim().slice(0, 80) });
      save(); render();
    };
    $('e-add').onclick = function () {
      var amt = num($('e-amt').value); if (!amt) { $('e-amt').focus(); return; }
      day(cur).exp.push({ id: uid(), kind: $('e-kind').value, amount: amt, people: num($('e-ppl').value), mean: $('e-mean').value, memo: $('e-memo').value.trim().slice(0, 80) });
      save(); render();
    };
    box.querySelectorAll('[data-dj]').forEach(function (b) { b.onclick = function () { var d = day(cur); d.jobs = d.jobs.filter(function (x) { return x.id !== b.dataset.dj; }); save(); render(); }; });
    box.querySelectorAll('[data-de]').forEach(function (b) { b.onclick = function () { var d = day(cur); d.exp = d.exp.filter(function (x) { return x.id !== b.dataset.de; }); save(); render(); }; });
    if ($('db-fuel')) $('db-fuel').onclick = function () { day(cur).exp.push({ id: uid(), kind: '기름값', amount: cf.sum, people: 0, mean: '', memo: '주유 ' + cf.n + '번', fromCar: true }); save(); render(); };
    if ($('db-pin')) $('db-pin').onclick = function () { var p = prompt('허브 비밀번호(비서실 앱과 같은 6자리)'); if (p) { localStorage.setItem(PINK, p.trim()); loadCar(); } };
    $('db-means').onclick = renderMeans;
  }

  function renderMeans() {
    var h = '<div class="hd"><b>💳 카드·계좌</b><button type="button" id="m-back">장부로</button></div><div class="wrap">' +
      '<div class="card"><p class="note" style="margin-top:0">🔒 <b>별칭과 끝 4자리만</b> 적어요. 전체 카드번호·계좌번호·비밀번호는 저장하지 않아요 — 폰을 잃어버리거나 기록이 새어 나가도 돈이 빠져나갈 수 없게. 전체 번호는 은행·카드사 앱에서 보세요.</p>' +
      D.means.map(function (m) { return '<div class="row"><div class="t"><b>' + esc(m.name) + '</b> ·' + esc(m.last4) + '<i>' + esc([m.type, m.comp, m.use].filter(Boolean).join(' · ')) + '</i></div><button type="button" class="x" data-dm="' + m.id + '" aria-label="지우기">×</button></div>'; }).join('') +
      '<div class="f"><select id="m-type"><option>카드</option><option>계좌</option></select><select id="m-comp">' + opts(COMP.concat(['크림어스', '개인·가족'])) + '</select>' +
      '<input id="m-name" class="w" placeholder="별칭 (예: 사업자 신한카드, 농협 사업 통장)"><input id="m-last4" inputmode="numeric" maxlength="4" placeholder="끝 4자리"><input id="m-use" placeholder="용도 (예: 기름·자재)"></div>' +
      '<button type="button" class="add" id="m-add">넣기</button></div></div>';
    box.innerHTML = h;
    var $ = function (id) { return document.getElementById(id); };
    $('m-back').onclick = render;
    $('m-last4').oninput = function () { this.value = this.value.replace(/\D/g, '').slice(0, 4); };
    $('m-add').onclick = function () {
      var name = $('m-name').value.trim(), l4 = $('m-last4').value.replace(/\D/g, '');
      if (!name) { $('m-name').focus(); return; } if (l4.length !== 4) { $('m-last4').focus(); return; }
      D.means.push({ id: uid(), type: $('m-type').value, comp: $('m-comp').value, name: name.replace(/\d{5,}/g, '').slice(0, 30), last4: l4, use: $('m-use').value.trim().slice(0, 30) }); save(); renderMeans();
    };
    box.querySelectorAll('[data-dm]').forEach(function (b) { b.onclick = function () { D.means = D.means.filter(function (x) { return x.id !== b.dataset.dm; }); save(); renderMeans(); }; });
  }
})();
