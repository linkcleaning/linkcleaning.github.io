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
  customer:'', work:'', amount:'', vat:'in', incl:'', workDate:'', when:'', memo:'' });
let pq = Object.assign(blank(), LS.get('rc_pq_draft', null) || {});
if(!Array.isArray(pq.dates)) pq.dates = [];
const VAT_TXT = { in:'부가세 포함', out:'부가세 별도', none:'' };
const HONORS = ['사모님', '사장님', '고객님', '선생님'];

/* ---------- 화면 ---------- */
const sec = document.createElement('section'); sec.id = 'tab-personal'; sec.className = 'hidden';
sec.innerHTML = `
  <div class="seg mb" id="p_modeSeg"><button data-v="sched">📅 일정 안내</button><button data-v="quote">💰 견적 (요금)</button></div>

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
      <h2>개인 손님 견적</h2>
      <div class="mb"><label>작업 내용</label><input id="p_work" list="presetList" placeholder="예) 주방 후드 청소"></div>
      <div class="mb"><label>금액</label><input id="p_amount" inputmode="numeric" placeholder="예) 700,000"></div>
      <div class="kor" id="p_kor" style="margin:-4px 0 10px"></div>
      <div class="seg mb" id="p_vatSeg"><button data-v="in">부가세 포함</button><button data-v="out">부가세 별도</button><button data-v="none">표시 안 함</button></div>
      <div class="mb"><label>손님 이름 <small style="color:var(--sub);font-weight:500">(선택)</small></label><input id="p_customer" placeholder="예) 김민지"></div>
    </div>
    <div class="card">
      <h2>더 적을 것 <small style="color:var(--sub);font-weight:500;font-size:12px">(모두 선택 — 비우면 안 나옴)</small></h2>
      <div class="mb"><label>포함 내용 (한 줄에 하나씩)</label><textarea id="p_incl" rows="3" placeholder="필터 분리 세척&#10;후드 안쪽 기름때 제거"></textarea></div>
      <div class="row mb">
        <div><label>작업 날짜</label><input id="p_workDate" type="date"></div>
        <div><label>시간</label><input id="p_when" placeholder="예) 오전 9시"></div>
      </div>
      <div><label>한 줄 메모</label><input id="p_memo" placeholder="예) 추가 비용 없습니다"></div>
    </div>
  </div>

  <div class="card">
    <h2>미리보기 <small style="color:var(--sub);font-weight:500;font-size:12px">(손님에게 가는 사진)</small></h2>
    <div class="pc-wrap" id="p_wrap"><div class="pc" id="p_card"></div></div>
    <p class="hint" style="text-align:center;margin:10px 0 0"><b>보내기</b>를 누르면 이 사진과 글이 함께 갑니다.</p>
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
const whenTxt = () => [mdw(pq.workDate), (pq.when || '').trim()].filter(Boolean).join(' ');
const lines = () => (pq.incl || '').split('\n').map(s => s.trim().replace(/^[-✔·•]\s*/, '')).filter(Boolean);
const ymd = x => `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`;

/* ---------- 입력 연결 ---------- */
function bind(){
  E$('#p_honor').value = pq.honor; E$('#p_stime').value = pq.stime; E$('#p_swork').value = pq.swork; E$('#p_smemo').value = pq.smemo;
  E$('#p_work').value = pq.work; E$('#p_customer').value = pq.customer; E$('#p_incl').value = pq.incl;
  E$('#p_when').value = pq.when; E$('#p_memo').value = pq.memo; E$('#p_workDate').value = pq.workDate || '';
  E$('#p_amount').value = pq.amount ? won(num(pq.amount)) : '';
  if(!E$('#p_dateIn').value) E$('#p_dateIn').value = today();
  changed();
}
[['p_honor','honor'],['p_stime','stime'],['p_swork','swork'],['p_smemo','smemo'],
 ['p_work','work'],['p_customer','customer'],['p_incl','incl'],['p_when','when'],['p_memo','memo'],['p_workDate','workDate']].forEach(([id,k]) =>
  E$('#'+id).addEventListener('input', e => { pq[k] = e.target.value; changed(); }));
E$('#p_amount').addEventListener('input', e => { const n = num(e.target.value); e.target.value = n ? won(n) : ''; pq.amount = n ? String(n) : ''; changed(); });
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
  const sched = pq.mode !== 'quote';
  E$('#p_sched').classList.toggle('hidden', !sched); E$('#p_quote').classList.toggle('hidden', sched);
  document.querySelectorAll('#p_modeSeg button').forEach(b => b.classList.toggle('on', b.dataset.v === (sched ? 'sched' : 'quote')));
  document.querySelectorAll('#p_honorChips button').forEach(b => b.classList.toggle('on', b.dataset.h === pq.honor.trim()));
  document.querySelectorAll('#p_vatSeg button').forEach(b => b.classList.toggle('on', b.dataset.v === pq.vat));
  E$('#p_kor').textContent = num(pq.amount) ? K.korLegal(num(pq.amount)).replace('일금 ', '') : '';
  E$('#p_dateChips').innerHTML = pq.dates.length
    ? pq.dates.map((d, i) => `<span class="dchip">${mdw(d)}<button data-i="${i}" aria-label="빼기">✕</button></span>`).join('')
    : '<span class="hint">아직 고른 날짜가 없습니다 — 날짜를 고르고 ＋ 날짜 추가를 누르세요</span>';
  E$('#p_dateChips').querySelectorAll('button').forEach(b => b.onclick = () => { pq.dates.splice(+b.dataset.i, 1); changed(); });
  LS.set('rc_pq_draft', pq); clearTimeout(t); t = setTimeout(render, 60);
}

/* ---------- 사진 카드 ---------- */
function cardHTML(){
  const p = prof(), issued = pq.date ? pq.date.replace(/-/g, '.') : '';
  const ch = p.id === 'linkclean' ? '<img class="pc-char" src="char-house.png" alt="">' : '';   // 링크클린 집 모양 캐릭터 (링크클린일 때만)
  const foot = `<div class="pc-foot"><div><b>${esc(p.name)}</b>${p.tel ? ` · ${esc(p.tel)}` : ''}</div><span>${issued}</span></div>`;
  if(pq.mode !== 'quote'){
    const ds = pq.dates;
    return `
      <div class="pc-top"><div><div class="pc-co">${esc(p.name)}</div><div class="pc-tag">작업 일정 안내</div></div>${ch}</div>
      ${pq.honor.trim() ? `<div class="pc-to big">${esc(pq.honor.trim())},</div>` : ''}
      <div class="pc-sdates">${ds.length ? ds.map(d => `<div class="pc-sd"><span>📅</span><b>${mdw(d)}</b>${pq.stime.trim() ? `<i>${esc(pq.stime.trim())}</i>` : ''}</div>`).join('')
        : '<div class="pc-sd empty">날짜를 추가해 주세요</div>'}</div>
      <div class="pc-say">${ds.length > 1 ? '위 날짜에' : '이날'} ${pq.swork.trim() ? `<b>${esc(pq.swork.trim())}</b> ` : ''}하려고 합니다.</div>
      ${pq.smemo.trim() ? `<div class="pc-memo">${esc(pq.smemo.trim())}</div>` : ''}
      ${foot}`;
  }
  const vat = VAT_TXT[pq.vat] || '';
  return `
    <div class="pc-top"><div><div class="pc-co">${esc(p.name)}</div><div class="pc-tag">견적 안내</div></div>${ch}</div>
    ${pq.customer.trim() ? `<div class="pc-to">${esc(pq.customer.trim())} 님</div>` : ''}
    <div class="pc-work">${esc(pq.work || '작업 내용')}</div>
    ${whenTxt() ? `<div class="pc-date"><span>📅 작업 날짜</span><b>${esc(whenTxt())}</b></div>` : ''}
    <div class="pc-amt"><small>견적 금액</small><b>${num(pq.amount) ? won(num(pq.amount)) : '0'}<i>원</i></b>${vat ? `<span>${vat}</span>` : ''}</div>
    ${lines().length ? `<ul class="pc-list">${lines().map(s => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
    ${pq.memo.trim() ? `<div class="pc-memo">${esc(pq.memo.trim())}</div>` : ''}
    ${foot}`;
}
function render(){ E$('#p_card').innerHTML = cardHTML(); }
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
  if(pq.mode !== 'quote'){
    // 대표님이 보내던 말투 그대로: "링크클린"입니다 / 사모님 / 9월 14일, 28일에 하려고 합니다
    const L = [`"${p.name}"입니다`];
    if(pq.honor.trim()) L.push(pq.honor.trim());
    L.push(`${datesShort()}${pq.stime.trim() ? ' ' + pq.stime.trim() : ''}에 ${pq.swork.trim() ? pq.swork.trim() + ' ' : ''}하려고 합니다`);
    if(pq.smemo.trim()) L.push(pq.smemo.trim());
    return L.join('\n');
  }
  const vat = VAT_TXT[pq.vat];
  const L = [`안녕하세요, ${p.name}입니다 😊`, `${pq.customer.trim() ? pq.customer.trim() + '님, ' : ''}문의 주신 ${pq.work.trim()} 견적 안내드립니다.`, ''];
  L.push(`■ 작업 : ${pq.work.trim()}`);
  L.push(`■ 금액 : ${won(num(pq.amount))}원${vat ? ` (${vat})` : ''}`);
  if(lines().length){ L.push(''); L.push('✔ 포함 내용'); lines().forEach(s => L.push(`- ${s}`)); }
  if(whenTxt()) L.push('', `■ 작업 날짜 : ${whenTxt()}`);
  if(pq.memo.trim()) L.push(whenTxt() ? pq.memo.trim() : '\n' + pq.memo.trim());
  L.push('', whenTxt() ? '위 날짜로 진행해도 괜찮으신지 확인 부탁드립니다.' : '원하시는 날짜 알려 주시면 일정 바로 잡아 드리겠습니다.', '감사합니다.', `${p.name}${p.tel ? ' ' + p.tel : ''}`);
  return L.join('\n');
}

/* ---------- 버튼 · 기록 ---------- */
const hist = K.makeHistory({ key:'rc_pq_history', title:'손님안내 기록 (일정·개인견적)',
  line: h => h.mode !== 'quote'
    ? ({ t: `[일정] ${h.honor || ''}`, s: `${h.date} · ${(h.dates || []).map(mdw).join(', ')}`, m: 0 })
    : ({ t: h.customer || '(손님 이름 없음)', s: `${h.date} · ${h.work}`, m: num(h.amount) }),
  onOpen: d => { pq = Object.assign(blank(), d); bind(); showTab('personal'); } });
const valid = () => {
  if(pq.mode !== 'quote'){ if(!pq.dates.length){ toast('작업 날짜를 하나 이상 추가해 주세요'); return false; } return true; }
  if(!pq.work.trim() || !num(pq.amount)){ toast('작업 내용과 금액을 입력해 주세요'); return false; } return true;
};
const file = () => pq.mode !== 'quote'
  ? `일정안내_${(pq.dates[0]||'').replace(/-/g,'')}.png`
  : `견적_${(pq.date||'').replace(/-/g,'')}_${K.safeName(pq.customer || pq.work)}.png`;
const q = a => bar.querySelector(`[data-a=${a}]`);
q('png').onclick   = e => valid() && K.busy(e.target, async () => { hist.save(pq); K.dl(await cardPNG(), file()); });
q('share').onclick = e => valid() && K.busy(e.target, async () => { hist.save(pq); await K.share(await cardPNG(), file(), 'image/png', msg()); });   // 사진 + 글 함께
q('msg').onclick   = () => valid() && K.openMsg({ title: pq.mode !== 'quote' ? '📅 일정 안내 보내기' : '💬 개인 견적 보내기', styles:false, build: msg, image: cardPNG, imageName: file() });
q('new').onclick   = () => { if(confirm('새로 작성할까요?')) { const m = pq.mode, h = pq.honor; pq = blank(); pq.mode = m; pq.honor = h; bind(); window.scrollTo(0,0); } };

K.addTab('personal', sec, bar, () => { pq.date = today(); bind(); });
bind();
})();
