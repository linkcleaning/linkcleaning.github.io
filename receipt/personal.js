/* =====================================================================
   손님안내 — 개인 손님에게 보내는 사진 카드 + 문자
   ① 📅 일정 안내 (기본, 요금 없음)  "링크클린입니다 / 사모님 / 9월 14일, 28일에 하려고 합니다"
   ② 💰 견적 (요금 있음)
   estimate.js · invoice.js 다음에 불러옵니다. (DocKit 사용)
   ===================================================================== */
(function(){
const E$ = s => document.querySelector(s);
const K = DocKit;

/* ---------- 상태 ---------- */
const blank = () => ({ id:null, mode:'sched', date:today(),
  // 일정 안내
  honor:'사모님', dates:[], stime:'', swork:'', smemo:'',
  // 견적
  customer:'', work:'', amount:'', vat:'none', incl:'', workDate:'', when:'', memo:'',
  greet:'인연을 맺어주셔서 감사드립니다',
  // 비용 안내
  costs:[{ name:'폐기물 처리비용', amt:'' }], cvat:'none', cAcct:false, cmemo:'', deposit:'100000', acctId:'', arrive:'8시30분경', askAddr:true });
let pq = Object.assign(blank(), LS.get('rc_pq_draft', null) || {});
if(!Array.isArray(pq.dates)) pq.dates = [];
if(!Array.isArray(pq.costs) || !pq.costs.length) pq.costs = [{ name:'폐기물 처리비용', amt:'' }];
const COST_PRESETS = ['폐기물 처리비용', '청소 비용', '출장비', '추가 작업비', '장비 사용료'];
// 받침 있으면 '은', 없으면 '는'
const eunNeun = w => { const c = (w || '').trim().slice(-1).charCodeAt(0); return (c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28) ? '은' : '는'; };
const VAT_TXT = { in:'부가세 포함', out:'부가세 별도', none:'' };
const HONORS = ['사모님', '사장님', '고객님', '선생님'];

/* 계약금 받는 토스뱅크 계좌 — 링크클린 계좌 목록에 한 번만 넣어 둠 (설정에서 지우면 다시 안 생김) */
(function(){
  const lc = profiles.find(p => p.id === 'linkclean');
  if(!lc || LS.get('rc_toss_added', false)) return;
  lc.accounts = lc.accounts || [];
  if(!lc.accounts.some(a => (a.account || '').replace(/\D/g,'') === '100016263066'))
    lc.accounts.unshift({ id:'a_toss', bank:'토스뱅크', account:'1000-1626-3066', holder:'한승우' });
  LS.set('rc_profiles', profiles); LS.set('rc_toss_added', true);
})();
const accts = () => prof().accounts || [];
const curAcct = () => accts().find(a => a.id === pq.acctId) || accts().find(a => /토스/.test(a.bank)) || accts()[0] || null;

/* ---------- 화면 ---------- */
const sec = document.createElement('section'); sec.id = 'tab-personal'; sec.className = 'hidden';
sec.innerHTML = `
  <div class="seg mb" id="p_modeSeg"><button data-v="sched">📅 일정 안내</button><button data-v="quote">💰 견적</button><button data-v="cost">💵 비용 안내</button></div>

  <!-- ① 일정 안내 -->
  <div id="p_sched">
    <div class="card">
      <h2>작업 일정 안내</h2>
      <p class="hint" style="margin:-4px 0 12px">날짜만 고르면 "○월 ○일에 하려고 합니다" 사진과 문자가 만들어집니다. 요금은 안 들어갑니다.</p>
      <label>부르는 말</label>
      <div class="chips mb" id="p_honorChips">${HONORS.map(h => `<button data-h="${h}">${h}</button>`).join('')}</div>
      <div class="mb"><input id="p_honor" placeholder="직접 입력 (예: 김민지 님, 사장님)"></div>
      <label>작업 날짜 <small style="color:var(--sub);font-weight:500">(여러 날짜 가능)</small></label>
      <div class="row mb" style="align-items:stretch">
        <div style="flex:2"><input id="p_dateIn" type="date"></div>
        <div style="flex:1"><button class="btn pri" id="p_dateAdd" style="height:100%">＋ 날짜 추가</button></div>
      </div>
      <div class="date-chips mb" id="p_dateChips"></div>
      <div class="row mb">
        <div><label>시간 <small style="color:var(--sub);font-weight:500">(선택)</small></label><input id="p_stime" placeholder="예) 오전 9시"></div>
        <div><label>작업 <small style="color:var(--sub);font-weight:500">(선택)</small></label><input id="p_swork" list="presetList" placeholder="예) 계단청소"></div>
      </div>
      <div><label>한 줄 더 <small style="color:var(--sub);font-weight:500">(선택)</small></label><input id="p_smemo" placeholder="예) 비 오면 다음 날로 미루겠습니다"></div>
    </div>
  </div>

  <!-- ② 견적 -->
  <div id="p_quote">
    <div class="card">
      <h2>견적 · 계약 안내</h2>
      <p class="hint" style="margin:-4px 0 12px">대표님이 보내시던 문자 그대로 — 날짜·비용·계약금·계좌·도착 시간이 들어갑니다.</p>
      <div class="mb"><label>현장 이름 <small style="color:var(--sub);font-weight:500">(사진에 크게, 선택)</small></label><input id="p_work" placeholder="예) 아라아이파크"></div>
      <div class="row mb">
        <div><label>청소하는 날</label><input id="p_workDate" type="date"></div>
        <div><label>도착 시간</label><input id="p_arrive" placeholder="예) 8시30분경"></div>
      </div>
      <div class="mb"><label>청소 비용</label><input id="p_amount" inputmode="numeric" placeholder="예) 700,000"></div>
      <div class="kor" id="p_kor" style="margin:-4px 0 10px"></div>
      <div class="seg mb" id="p_vatSeg"><button data-v="none">부가세 표시 안 함</button><button data-v="in">부가세 포함</button><button data-v="out">부가세 별도</button></div>
      <div class="mb"><label>계약금 <small style="color:var(--sub);font-weight:500">(비우면 계약금·계좌 안 나옴)</small></label><input id="p_deposit" inputmode="numeric" placeholder="예) 100,000"></div>
      <div class="mb"><label>입금 계좌 <small style="color:var(--sub);font-weight:500">(설정에서 추가·삭제)</small></label><select id="p_acct"></select></div>
      <label class="chk mb" style="display:flex;gap:8px;align-items:center;font-weight:600"><input type="checkbox" id="p_askAddr" style="width:auto"> "정확한 주소를 남겨주세요" 넣기</label>
    </div>
    <div class="card">
      <h2>더 적을 것 <small style="color:var(--sub);font-weight:500;font-size:12px">(모두 선택 — 비우면 안 나옴)</small></h2>
      <div class="mb"><label>인사말</label><input id="p_greet" placeholder="인연을 맺어주셔서 감사드립니다"></div>
      <div class="mb"><label>청소 내용 (한 줄에 하나씩)</label><textarea id="p_incl" rows="2" placeholder="이사청소"></textarea></div>
      <div class="mb"><label>손님 이름</label><input id="p_customer" placeholder="예) 김민지"></div>
      <div><label>한 줄 메모</label><input id="p_memo" placeholder="예) 추가 비용 없습니다"></div>
    </div>
  </div>

  <!-- ③ 비용 안내 -->
  <div id="p_cost">
    <div class="card">
      <h2>비용 안내</h2>
      <p class="hint" style="margin:-4px 0 12px">"저희는 폐기물 처리비용은 3,000,000원입니다"처럼 금액만 간단히 보냅니다. 항목을 여러 개 넣으면 합계도 나옵니다.</p>
      <div id="p_costRows"></div>
      <button class="btn mb" id="p_costAdd" style="width:100%">＋ 항목 추가</button>
      <datalist id="costList">${COST_PRESETS.map(c => `<option value="${c}">`).join('')}</datalist>
      <div class="seg mb" id="p_cvatSeg"><button data-v="none">부가세 표시 안 함</button><button data-v="in">부가세 포함</button><button data-v="out">부가세 별도</button></div>
      <label class="chk mb" style="display:flex;gap:8px;align-items:center;font-weight:600"><input type="checkbox" id="p_cAcct" style="width:auto"> 입금 계좌도 넣기 <small style="color:var(--sub);font-weight:500">(견적 탭에서 고른 계좌)</small></label>
      <div><label>한 줄 더 <small style="color:var(--sub);font-weight:500">(선택)</small></label><input id="p_cmemo" placeholder="예) 차량 2대 분량 기준입니다"></div>
    </div>
  </div>

  <div class="card">
    <h2>미리보기 <small style="color:var(--sub);font-weight:500;font-size:12px">(손님에게 가는 사진)</small></h2>
    <div class="pc-wrap" id="p_wrap"><div class="pc" id="p_card"></div></div>
    <p class="hint" style="text-align:center;margin:10px 0 0"><b>보내기</b>를 누르면 이 사진만 갑니다. 글만 보낼 때는 <b>💬문자</b>를 누르세요.</p>
  </div>`;
E$('main').appendChild(sec);
const bar = K.makeBar('barPq');
bar.querySelector('[data-a=pdf]').remove();      // 개인 손님용은 PDF 대신 사진 카드

/* ---------- 날짜 글자 ---------- */
const WD = ['일','월','화','수','목','금','토'];
const mdw = d => { if(!d) return ''; const x = new Date(d + 'T00:00'); return `${x.getMonth()+1}월 ${x.getDate()}일 (${WD[x.getDay()]})`; };
// 문자용: 같은 달은 묶어서 "9월 14일, 28일"
function datesShort(){
  let prevM = null;
  return pq.dates.map(d => { const x = new Date(d + 'T00:00'), m = x.getMonth()+1; const s = (m === prevM ? '' : `${m}월 `) + `${x.getDate()}일`; prevM = m; return s; }).join(', ');
}
// 사진용: 한 줄로 "12월 17일(목), 28일(월)" — 같은 달은 월 생략, 날짜마다 끊기지 않게
function datesCard(){
  let prevM = null;
  return pq.dates.map(d => { const x = new Date(d + 'T00:00'), m = x.getMonth()+1; const t = (m === prevM ? '' : `${m}월 `) + `${x.getDate()}일(${WD[x.getDay()]})`; prevM = m; return `<span class="nw">${t}</span>`; }).join(', ');
}
const whenTxt = () => mdw(pq.workDate);
// 문자용 날짜: "26년 8월10일/월" (대표님 문자 그대로)
const ymdw = d => { if(!d) return ''; const x = new Date(d + 'T00:00'); return `${String(x.getFullYear()).slice(2)}년 ${x.getMonth()+1}월${x.getDate()}일/${WD[x.getDay()]}`; };
const acctLine = a => a ? `${a.account} ${a.bank}` : '';
const lines = () => (pq.incl || '').split('\n').map(s => s.trim().replace(/^[-✔·•]\s*/, '')).filter(Boolean);
const ymd = x => `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`;

/* ---------- 입력 연결 ---------- */
function bind(){
  E$('#p_honor').value = pq.honor; E$('#p_stime').value = pq.stime; E$('#p_swork').value = pq.swork; E$('#p_smemo').value = pq.smemo;
  E$('#p_work').value = pq.work; E$('#p_customer').value = pq.customer; E$('#p_incl').value = pq.incl;
  E$('#p_arrive').value = pq.arrive || ''; E$('#p_greet').value = pq.greet || ''; E$('#p_askAddr').checked = pq.askAddr !== false;
  E$('#p_deposit').value = num(pq.deposit) ? won(num(pq.deposit)) : ''; E$('#p_memo').value = pq.memo; E$('#p_workDate').value = pq.workDate || '';
  E$('#p_amount').value = pq.amount ? won(num(pq.amount)) : '';
  if(!E$('#p_dateIn').value) E$('#p_dateIn').value = today();
  E$('#p_cAcct').checked = !!pq.cAcct; E$('#p_cmemo').value = pq.cmemo || '';
  costRows();
  changed();
}
[['p_honor','honor'],['p_stime','stime'],['p_swork','swork'],['p_smemo','smemo'],
 ['p_work','work'],['p_customer','customer'],['p_incl','incl'],['p_arrive','arrive'],['p_greet','greet'],['p_memo','memo'],['p_workDate','workDate']].forEach(([id,k]) =>
  E$('#'+id).addEventListener('input', e => { pq[k] = e.target.value; changed(); }));
E$('#p_amount').addEventListener('input', e => { const n = num(e.target.value); e.target.value = n ? won(n) : ''; pq.amount = n ? String(n) : ''; changed(); });
E$('#p_deposit').addEventListener('input', e => { const n = num(e.target.value); e.target.value = n ? won(n) : ''; pq.deposit = n ? String(n) : ''; changed(); });
E$('#p_acct').addEventListener('change', e => { pq.acctId = e.target.value; changed(); });
E$('#p_askAddr').addEventListener('change', e => { pq.askAddr = e.target.checked; changed(); });
function costRows(){
  E$('#p_costRows').innerHTML = pq.costs.map((c, i) => `
    <div class="row mb" style="align-items:flex-end">
      <div style="flex:1.4"><label>항목</label><input data-cn="${i}" list="costList" value="${esc(c.name)}" placeholder="예) 폐기물 처리비용"></div>
      <div style="flex:1"><label>금액</label><input data-ca="${i}" inputmode="numeric" value="${num(c.amt) ? won(num(c.amt)) : ''}" placeholder="3,000,000"></div>
      ${pq.costs.length > 1 ? `<button class="btn" data-cx="${i}" style="flex:0 0 44px;padding:10px 0" aria-label="빼기">✕</button>` : ''}
    </div>`).join('');
  E$('#p_costRows').querySelectorAll('[data-cn]').forEach(el => el.oninput = e => { pq.costs[+el.dataset.cn].name = e.target.value; changed(); });
  E$('#p_costRows').querySelectorAll('[data-ca]').forEach(el => el.oninput = e => { const n = num(e.target.value); e.target.value = n ? won(n) : ''; pq.costs[+el.dataset.ca].amt = n ? String(n) : ''; changed(); });
  E$('#p_costRows').querySelectorAll('[data-cx]').forEach(el => el.onclick = () => { pq.costs.splice(+el.dataset.cx, 1); costRows(); changed(); });
}
E$('#p_costAdd').onclick = () => { pq.costs.push({ name:'', amt:'' }); costRows(); changed(); };
E$('#p_cAcct').addEventListener('change', e => { pq.cAcct = e.target.checked; changed(); });
E$('#p_cmemo').addEventListener('input', e => { pq.cmemo = e.target.value; changed(); });
document.querySelectorAll('#p_cvatSeg button').forEach(b => b.onclick = () => { pq.cvat = b.dataset.v; changed(); });
document.querySelectorAll('#p_vatSeg button').forEach(b => b.onclick = () => { pq.vat = b.dataset.v; changed(); });
document.querySelectorAll('#p_modeSeg button').forEach(b => b.onclick = () => { pq.mode = b.dataset.v; changed(); window.scrollTo(0,0); });
document.querySelectorAll('#p_honorChips button').forEach(b => b.onclick = () => { pq.honor = b.dataset.h; E$('#p_honor').value = pq.honor; changed(); });
// 날짜 추가: 고른 날짜를 목록에 넣고, 다음 날짜를 고르기 쉽게 2주 뒤로 미리 맞춰 둠
E$('#p_dateAdd').onclick = () => {
  const d = E$('#p_dateIn').value; if(!d) return;
  if(!pq.dates.includes(d)){ pq.dates.push(d); pq.dates.sort(); }
  const x = new Date(d + 'T00:00'); x.setDate(x.getDate() + 14); E$('#p_dateIn').value = ymd(x);
  changed();
};

let t;
function changed(){
  const mode = ['sched','quote','cost'].includes(pq.mode) ? pq.mode : 'sched';
  E$('#p_sched').classList.toggle('hidden', mode !== 'sched'); E$('#p_quote').classList.toggle('hidden', mode !== 'quote'); E$('#p_cost').classList.toggle('hidden', mode !== 'cost');
  document.querySelectorAll('#p_modeSeg button').forEach(b => b.classList.toggle('on', b.dataset.v === mode));
  document.querySelectorAll('#p_cvatSeg button').forEach(b => b.classList.toggle('on', b.dataset.v === pq.cvat));
  document.querySelectorAll('#p_honorChips button').forEach(b => b.classList.toggle('on', b.dataset.h === pq.honor.trim()));
  document.querySelectorAll('#p_vatSeg button').forEach(b => b.classList.toggle('on', b.dataset.v === pq.vat));
  E$('#p_kor').textContent = num(pq.amount) ? K.korLegal(num(pq.amount)).replace('일금 ', '') : '';
  E$('#p_dateChips').innerHTML = pq.dates.length
    ? pq.dates.map((d, i) => `<span class="dchip">${mdw(d)}<button data-i="${i}" aria-label="빼기">✕</button></span>`).join('')
    : '<span class="hint">아직 고른 날짜가 없습니다 — 날짜를 고르고 ＋ 날짜 추가를 누르세요</span>';
  E$('#p_dateChips').querySelectorAll('button').forEach(b => b.onclick = () => { pq.dates.splice(+b.dataset.i, 1); changed(); });
  LS.set('rc_pq_draft', pq); clearTimeout(t); t = setTimeout(render, 60);
}

/* ---------- 비용 안내 계산 ---------- */
const costList = () => pq.costs.filter(c => c.name.trim() || num(c.amt));
const costTotal = () => costList().reduce((a, c) => a + num(c.amt), 0);

/* ---------- 사진 카드 ---------- */
function cardHTML(){
  const p = prof(), issued = pq.date ? pq.date.replace(/-/g, '.') : '';
  const ch = p.id === 'linkclean' ? '<img class="pc-char" src="char-house.png" alt="">' : '';   // 링크클린 집 모양 캐릭터 (링크클린일 때만)
  const foot = `<div class="pc-foot"><div><b>${esc(p.name)}</b>${p.tel ? ` · ${esc(p.tel)}` : ''}</div><span>${issued}</span></div>`;
  if(pq.mode === 'cost'){
    const cl = costList(), vat = VAT_TXT[pq.cvat] || '', ac = curAcct();
    const one = cl.length <= 1, c0 = cl[0] || { name:'', amt:'' };
    return `
      <div class="pc-top"><div><div class="pc-co">${esc(p.name)}</div><div class="pc-tag">비용 안내</div></div>${ch}</div>
      ${one ? '' : `<div class="pc-costs">${cl.map(c => `<div><span>${esc(c.name.trim() || '항목')}</span><b>${won(num(c.amt))}<i>원</i></b></div>`).join('')}</div>`}
      <div class="pc-amt"><small>${one ? esc(c0.name.trim() || '비용') : '합계'}</small><b>${won(costTotal())}<i>원</i></b>${vat ? `<span>${vat}</span>` : ''}</div>
      ${pq.cAcct && ac ? `<div class="pc-dep"><p>${esc(ac.bank)} <b>${esc(ac.account)}</b><br>예금주 ${esc(ac.holder)}</p></div>` : ''}
      ${(pq.cmemo || '').trim() ? `<div class="pc-memo">${esc(pq.cmemo.trim())}</div>` : ''}
      ${foot}`;
  }
  if(pq.mode !== 'quote'){
    const ds = pq.dates;
    return `
      <div class="pc-top"><div><div class="pc-co">${esc(p.name)}</div><div class="pc-tag">작업 일정 안내</div></div>${ch}</div>
      ${pq.honor.trim() ? `<div class="pc-to big">${esc(pq.honor.trim())},</div>` : ''}
      <div class="pc-sdates">${ds.length ? `<div class="pc-sd one"><span>📅</span><div><b>${datesCard()}</b>${pq.stime.trim() ? `<i>${esc(pq.stime.trim())}</i>` : ''}</div></div>`
        : '<div class="pc-sd empty">날짜를 추가해 주세요</div>'}</div>
      <div class="pc-say">${ds.length > 1 ? '위 날짜에' : '이날'} ${pq.swork.trim() ? `<b>${esc(pq.swork.trim())}</b> ` : ''}하려고 합니다.</div>
      ${pq.smemo.trim() ? `<div class="pc-memo">${esc(pq.smemo.trim())}</div>` : ''}
      ${foot}`;
  }
  const vat = VAT_TXT[pq.vat] || '', dep = num(pq.deposit), ac = curAcct(), arr = (pq.arrive || '').trim();
  return `
    <div class="pc-top"><div><div class="pc-co">${esc(p.name)}</div><div class="pc-tag">견적 안내</div></div>${ch}</div>
    ${pq.customer.trim() ? `<div class="pc-to">${esc(pq.customer.trim())} 님</div>` : ''}
    ${pq.work.trim() ? `<div class="pc-work">${esc(pq.work.trim())}</div>` : ''}
    ${pq.workDate ? `<div class="pc-date"><span>📅 청소하는 날</span><b>${mdw(pq.workDate)}${arr ? `<br><small>${esc(arr)} 도착</small>` : ''}</b></div>` : ''}
    <div class="pc-amt"><small>청소 비용</small><b>${num(pq.amount) ? won(num(pq.amount)) : '0'}<i>원</i></b>${vat ? `<span>${vat}</span>` : ''}</div>
    ${dep ? `<div class="pc-dep"><div><small>계약금</small><b>${won(dep)}<i>원</i></b></div>${ac ? `<p>${esc(ac.bank)} <b>${esc(ac.account)}</b><br>예금주 ${esc(ac.holder)}</p>` : ''}</div>` : ''}
    ${lines().length ? `<ul class="pc-list">${lines().map(s => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
    ${pq.memo.trim() ? `<div class="pc-memo">${esc(pq.memo.trim())}</div>` : ''}
    ${pq.askAddr !== false ? `<div class="pc-memo">📍 정확한 주소를 남겨주세요</div>` : ''}
    ${foot}`;
}
function render(){
  const sel = E$('#p_acct'), c = curAcct();
  sel.innerHTML = accts().length ? accts().map(a => `<option value="${a.id}">${esc(a.bank)} ${esc(a.account)} (${esc(a.holder)})</option>`).join('') : '<option value="">설정에서 계좌를 추가해 주세요</option>';
  if(c) sel.value = c.id;
  E$('#p_card').innerHTML = cardHTML();
  fitCard();
}
// 화면 폭에 맞춰 540px 카드를 통째로 줄여 보여 줌 (글자가 다음 줄로 안 넘어가게)
function fitCard(){
  const w = E$('#p_wrap').clientWidth; if(!w) return;
  E$('#p_card').style.zoom = Math.min(1, w / 540);
}
addEventListener('resize', fitCard);
K.onRerender(render);

async function cardPNG(){
  await fontsReady;
  const box = document.createElement('div'); box.style.cssText = 'position:fixed;left:-10000px;top:0;width:540px';
  box.innerHTML = `<div class="pc">${cardHTML()}</div>`; document.body.appendChild(box);
  await Promise.all([...box.querySelectorAll('img')].map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; })));
  const cv = await html2canvas(box.firstChild, { scale:2, backgroundColor:'#fff', useCORS:true, logging:false });
  box.remove();
  return new Promise(r => cv.toBlob(r, 'image/png'));
}

/* ---------- 문자 ---------- */
function msg(){
  const p = prof();
  if(pq.mode === 'cost'){
    // "링크클린" 입니다. / 저희는 폐기물 처리비용은 3,000,000원입니다.
    const cl = costList(), vat = VAT_TXT[pq.cvat], ac = curAcct(), v = vat ? ` (${vat})` : '';
    const L = [`"${p.name}" 입니다.`];
    if(cl.length <= 1){ const n = (cl[0] && cl[0].name.trim()) || '비용'; L.push(`저희는 ${n}${eunNeun(n)} ${won(costTotal())}원입니다.${v}`); }
    else { cl.forEach(c => L.push(`${c.name.trim() || '항목'} : ${won(num(c.amt))}원`)); L.push(`합계 : ${won(costTotal())}원입니다.${v}`); }
    if((pq.cmemo || '').trim()) L.push(pq.cmemo.trim());
    if(pq.cAcct && ac){ L.push(`${ac.account} ${ac.bank}`); L.push(`예금주 ${ac.holder}입니다`); }
    return L.join('\n');
  }
  if(pq.mode !== 'quote'){
    // 대표님이 보내던 말투 그대로: "링크클린"입니다 / 사모님 / 9월 14일, 28일에 하려고 합니다
    const L = [`"${p.name}"입니다`];
    if(pq.honor.trim()) L.push(pq.honor.trim());
    L.push(`${datesShort()}${pq.stime.trim() ? ' ' + pq.stime.trim() : ''}에 ${pq.swork.trim() ? pq.swork.trim() + ' ' : ''}하려고 합니다`);
    if(pq.smemo.trim()) L.push(pq.smemo.trim());
    return L.join('\n');
  }
  // 대표님이 보내던 계약 안내 문자 그대로
  const vat = VAT_TXT[pq.vat], dep = num(pq.deposit), ac = curAcct(), arr = (pq.arrive || '').trim();
  const L = [`"${p.name}" 입니다.`];
  if((pq.greet || '').trim()) L.push(pq.greet.trim());
  if(pq.customer.trim()) L.push(`${pq.customer.trim()}님`);
  if(pq.workDate) L.push(`청소하는 날 : ${ymdw(pq.workDate)}`);
  if(lines().length) L.push(`청소 내용 : ${lines().join(', ')}`);
  L.push(`청소 비용 : ${won(num(pq.amount))}원${vat ? ` (${vat})` : ''}`);
  if(dep){
    L.push(`계약금 : ${won(dep)}원`);
    if(ac){ L.push(acctLine(ac)); L.push(`예금주 ${ac.holder}입니다`); }
  }
  if(arr) L.push(`당일날 ${arr}에 도착합니다`);
  if(pq.memo.trim()) L.push(pq.memo.trim());
  if(pq.askAddr !== false) L.push('정확한 주소를 남겨주세요');
  return L.join('\n');
}

/* ---------- 버튼 · 기록 ---------- */
const hist = K.makeHistory({ key:'rc_pq_history', title:'손님안내 기록 (일정·개인견적)',
  line: h => h.mode === 'cost'
    ? ({ t: `[비용] ${((h.costs || [])[0] || {}).name || ''}${(h.costs || []).length > 1 ? ' 외' : ''}`, s: h.date, m: (h.costs || []).reduce((a, c) => a + num(c.amt), 0) })
    : h.mode !== 'quote'
    ? ({ t: `[일정] ${h.honor || ''}`, s: `${h.date} · ${(h.dates || []).map(mdw).join(', ')}`, m: 0 })
    : ({ t: h.customer || '(손님 이름 없음)', s: `${h.date} · ${h.work || ''} ${h.workDate ? mdw(h.workDate) : ''}`, m: num(h.amount) }),
  onOpen: d => { pq = Object.assign(blank(), d); bind(); showTab('personal'); } });
const valid = () => {
  if(pq.mode === 'cost'){ if(!costTotal()){ toast('금액을 입력해 주세요'); return false; } return true; }
  if(pq.mode !== 'quote'){ if(!pq.dates.length){ toast('작업 날짜를 하나 이상 추가해 주세요'); return false; } return true; }
  if(!num(pq.amount)){ toast('청소 비용을 입력해 주세요'); return false; } return true;
};
const file = () => pq.mode === 'cost' ? `비용안내_${(pq.date||'').replace(/-/g,'')}.png` : pq.mode !== 'quote'
  ? `일정안내_${(pq.dates[0]||'').replace(/-/g,'')}.png`
  : `견적_${(pq.workDate||pq.date||'').replace(/-/g,'')}_${K.safeName(pq.work || pq.customer || '손님')}.png`;
const q = a => bar.querySelector(`[data-a=${a}]`);
q('png').onclick   = e => valid() && K.busy(e.target, async () => { hist.save(pq); K.dl(await cardPNG(), file()); });
q('share').onclick = e => valid() && K.busy(e.target, async () => { hist.save(pq); await K.share(await cardPNG(), file(), 'image/png'); });   // 사진만 (내용은 사진에 다 있음)
q('msg').onclick   = () => valid() && K.openMsg({ title: pq.mode === 'cost' ? '💵 비용 안내 보내기' : pq.mode !== 'quote' ? '📅 일정 안내 보내기' : '💰 견적·계약 안내 보내기', styles:false, build: msg, image: cardPNG, imageName: file() });
q('new').onclick   = () => { if(confirm('새로 작성할까요?')) { const m = pq.mode, h = pq.honor; pq = blank(); pq.mode = m; pq.honor = h; bind(); window.scrollTo(0,0); } };

K.addTab('personal', sec, bar, () => { pq.date = today(); bind(); setTimeout(fitCard, 0); });
bind();
})();
