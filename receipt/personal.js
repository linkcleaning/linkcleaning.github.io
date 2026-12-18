/* =====================================================================
   개인견적 — 개인 손님용 단순 견적 (A4 서류 대신 휴대폰용 카드 한 장 + 문자)
   estimate.js · invoice.js 다음에 불러옵니다. (DocKit 사용)
   ===================================================================== */
(function(){
const E$ = s => document.querySelector(s);
const K = DocKit;

/* ---------- 상태 ---------- */
const blank = () => ({ id:null, date:today(), customer:'', work:'', amount:'', vat:'in', incl:'', workDate:'', when:'', memo:'' });
let pq = LS.get('rc_pq_draft', null) || blank();
const VAT_TXT = { in:'부가세 포함', out:'부가세 별도', none:'' };

/* ---------- 화면 ---------- */
const sec = document.createElement('section'); sec.id = 'tab-personal'; sec.className = 'hidden';
sec.innerHTML = `
  <div class="card">
    <h2>개인 손님 견적</h2>
    <p class="hint" style="margin:-4px 0 12px">꼭 필요한 것만 적으면 휴대폰으로 보기 좋은 견적 카드와 문자가 만들어집니다.</p>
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
  <div class="card">
    <h2>미리보기</h2>
    <div class="pc-wrap" id="p_wrap"><div class="pc" id="p_card"></div></div>
    <p class="hint" style="text-align:center;margin:10px 0 0">아래 <b>보내기</b>는 이 카드 사진을, <b>💬문자</b>는 글로 보냅니다.</p>
  </div>`;
E$('main').appendChild(sec);
const bar = K.makeBar('barPq');
bar.querySelector('[data-a=pdf]').remove();      // 개인 손님용은 PDF 대신 사진 카드

function bind(){
  E$('#p_work').value = pq.work; E$('#p_customer').value = pq.customer; E$('#p_incl').value = pq.incl;
  E$('#p_when').value = pq.when; E$('#p_memo').value = pq.memo; E$('#p_workDate').value = pq.workDate || '';
  E$('#p_amount').value = pq.amount ? won(num(pq.amount)) : '';
  changed();
}
[['p_work','work'],['p_customer','customer'],['p_incl','incl'],['p_when','when'],['p_memo','memo'],['p_workDate','workDate']].forEach(([id,k]) =>
  E$('#'+id).addEventListener('input', e => { pq[k] = e.target.value; changed(); }));
E$('#p_amount').addEventListener('input', e => { const n = num(e.target.value); e.target.value = n ? won(n) : ''; pq.amount = n ? String(n) : ''; changed(); });
document.querySelectorAll('#p_vatSeg button').forEach(b => b.onclick = () => { pq.vat = b.dataset.v; changed(); });

let t;
function changed(){
  document.querySelectorAll('#p_vatSeg button').forEach(b => b.classList.toggle('on', b.dataset.v === pq.vat));
  E$('#p_kor').textContent = num(pq.amount) ? K.korLegal(num(pq.amount)).replace('일금 ', '') : '';
  LS.set('rc_pq_draft', pq); clearTimeout(t); t = setTimeout(render, 60);
}

/* ---------- 견적 카드 (휴대폰 화면용, 4:5) ---------- */
const WD = ['일','월','화','수','목','금','토'];
const mdw = d => { if(!d) return ''; const x = new Date(d + 'T00:00'); return `${x.getMonth()+1}월 ${x.getDate()}일 (${WD[x.getDay()]})`; };
const whenTxt = () => [mdw(pq.workDate), (pq.when || '').trim()].filter(Boolean).join(' ');
const lines = () => (pq.incl || '').split('\n').map(s => s.trim().replace(/^[-✔·•]\s*/, '')).filter(Boolean);
function cardHTML(){
  const p = prof(), vat = VAT_TXT[pq.vat] || '';
  const d = pq.date ? pq.date.replace(/-/g, '.') : '';
  const ch = p.id === 'linkclean' ? '<img class="pc-char" src="char-house.png" alt="">' : '';   // 링크클린 집 모양 캐릭터 (링크클린일 때만)
  return `
    <div class="pc-top"><div><div class="pc-co">${esc(p.name)}</div><div class="pc-tag">견적 안내</div></div>${ch}</div>
    ${pq.customer.trim() ? `<div class="pc-to">${esc(pq.customer.trim())} 님</div>` : ''}
    <div class="pc-work">${esc(pq.work || '작업 내용')}</div>
    ${whenTxt() ? `<div class="pc-date"><span>📅 작업 날짜</span><b>${esc(whenTxt())}</b></div>` : ''}
    <div class="pc-amt"><small>견적 금액</small><b>${num(pq.amount) ? won(num(pq.amount)) : '0'}<i>원</i></b>${vat ? `<span>${vat}</span>` : ''}</div>
    ${lines().length ? `<ul class="pc-list">${lines().map(s => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
    ${pq.memo.trim() ? `<div class="pc-memo">${esc(pq.memo.trim())}</div>` : ''}
    <div class="pc-foot"><div><b>${esc(p.name)}</b>${p.tel ? ` · ${esc(p.tel)}` : ''}</div><span>${d} 발행</span></div>`;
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
  const p = prof(), vat = VAT_TXT[pq.vat];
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
const hist = K.makeHistory({ key:'rc_pq_history', title:'개인견적 기록',
  line: h => ({ t: h.customer || '(손님 이름 없음)', s: `${h.date} · ${h.work}`, m: num(h.amount) }),
  onOpen: d => { pq = Object.assign(blank(), d); bind(); showTab('personal'); } });
const valid = () => { if(!pq.work.trim() || !num(pq.amount)){ toast('작업 내용과 금액을 입력해 주세요'); return false; } return true; };
const file = () => `견적_${(pq.date||'').replace(/-/g,'')}_${K.safeName(pq.customer || pq.work)}.png`;
const q = a => bar.querySelector(`[data-a=${a}]`);
q('png').onclick   = e => valid() && K.busy(e.target, async () => { hist.save(pq); K.dl(await cardPNG(), file()); });
q('share').onclick = e => valid() && K.busy(e.target, async () => { hist.save(pq); await K.share(await cardPNG(), file(), 'image/png', msg()); });   // 사진 + 글 함께
q('msg').onclick   = () => valid() && K.openMsg({ title:'💬 개인 견적 보내기', styles:false, build: msg, image: cardPNG, imageName: file() });
q('new').onclick   = () => { if(confirm('새로 작성할까요?')) { pq = blank(); bind(); window.scrollTo(0,0); } };

K.addTab('personal', sec, bar, () => { pq.date = today(); bind(); });
bind();
})();
