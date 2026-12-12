const { chromium } = require('playwright'); const fs=require('fs');
const F=p=>'file:///tmp/cv/node_modules/@fontsource/'+p;
const FONTS=`@font-face{font-family:BH;src:url(${F('black-han-sans/files/black-han-sans-korean-400-normal.woff2')})}*{box-sizing:border-box}body{margin:0;font-family:'Noto Sans CJK KR'}`;
const I=f=>'file:///tmp/bs/'+f;
const T='#0f4c4a', T2='#0b3836', O='#f28c28', IV='#fbf7ef';
const grid=`background:${T};background-image:linear-gradient(rgba(255,255,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.06) 1px,transparent 1px);background-size:40px 40px`;
const head=(t,s)=>`<div style="position:absolute;left:0;top:0;right:0;height:150px;background:${T};padding:30px 56px"><div style="font:400 56px BH;color:#fff">${t}</div><div style="font:500 24px 'Noto Sans CJK KR';color:${O};margin-top:6px">${s}</div></div><div style="position:absolute;left:0;top:150px;right:0;height:10px;background:${O}"></div>`;
const six=(items)=>`<div style="position:absolute;left:48px;right:48px;top:200px;display:grid;grid-template-columns:1fr 1fr;gap:22px">${items.map(([e,t,c,h],i)=>`<div style="background:#fff;border:3px solid ${T};border-radius:14px;padding:20px 22px;min-height:180px"><div style="display:flex;align-items:center;gap:12px"><span style="width:46px;height:46px;border-radius:50%;background:${O};color:#fff;font:400 28px BH;display:flex;align-items:center;justify-content:center">${i+1}</span><span style="font:800 32px 'Noto Sans CJK KR';color:${T2}">${e} ${t}</span></div><div style="margin-top:14px;font:500 25px/1.5 'Noto Sans CJK KR';color:#333"><b style="color:${T}">확인</b> ${c}<br><b style="color:${O}">해결</b> ${h}</div></div>`).join('')}</div>`;
const pages={
a_cover:[1200,675,`<div style="position:absolute;inset:0;${grid}"></div><div style="position:absolute;left:0;top:0;right:0;height:14px;background:${O}"></div>
 <div style="position:absolute;left:60px;top:58px;background:${O};color:#fff;font:700 24px 'Noto Sans CJK KR';padding:7px 18px;border-radius:6px">2027 신구간 · 1/25 ~ 2/1</div>
 <div style="position:absolute;left:60px;top:122px;font:400 92px/1.05 BH;color:#fff;letter-spacing:-2px">제주 신구간</div>
 <div style="position:absolute;left:60px;top:228px;font:400 92px/1.05 BH;color:${O};letter-spacing:-2px">이사청소 범위</div>
 <div style="position:absolute;left:60px;top:362px;width:560px;background:rgba(255,255,255,.08);border-left:6px solid ${O};padding:18px 22px;font:500 28px/1.55 'Noto Sans CJK KR';color:#fff">나가는 집, 어디까지 닦을까?<br>계약서 특약 → 입주 사진 → 문자 확인</div>
 <img src="${I('move-in-keys.png')}" style="position:absolute;right:40px;bottom:-4px;height:560px">
 <div style="position:absolute;right:24px;top:30px;font:700 20px 'Noto Sans CJK KR';color:#fff;letter-spacing:3px">LINK CLEAN</div>`],
a_points:[1080,950,`<div style="position:absolute;inset:0;background:${IV}"></div>${head('짐 빼면 먼저 볼 곳 6군데','나가는 집은 위에서 아래로, 마른 먼지부터')}
 ${six([['🧱','가구 뒤 벽','벽지에 검은 점·물기','마른 걸레로 닦고 창 열어 말리기'],['🧊','냉장고 자리','끈적한 때·먼지 덩어리','미지근한 세제 물로 불린 뒤 닦기'],['🪟','창틀 레일','결로 물기에 엉긴 까만 줄','마른 솔·청소기 먼저, 물걸레는 나중'],['🍳','주방 후드 망','손에 미끈하게 묻는 기름','망 떼어 세제 물에 담가 두기'],['🛁','욕실 실리콘','닦아도 남는 검은 줄','속까지 스민 것 — 재시공 영역'],['🚿','욕실·베란다 배수구','머리카락·물때로 물 빠짐이 느린지','거름망 빼서 털고 솔로 닦기']])}
 <div style="position:absolute;left:48px;right:48px;bottom:40px;background:${T};border-radius:12px;padding:20px 28px;font:700 28px 'Noto Sans CJK KR';color:#fff">🔍 범위는 <span style="color:${O}">계약서·입주 사진</span>으로, 순서는 가구 뒤부터</div>`],
a_compare:[1200,620,`<div style="position:absolute;inset:0;background:${IV}"></div>${head('나가는 집 vs 들어가는 집','퇴실청소와 입주청소, 보는 곳이 달라요')}
 ${[['나가는 집 (퇴실)',T,['범위 확인|계약서 특약·입주 사진','짐 뺀 자리|가구 뒤 벽·냉장고 자리','사진 남기기|방마다 찍고 열쇠 넘기기']],['들어가는 집 (입주)',O,['짐 들이기 전|붙박이장·신발장 안쪽','겨울 빈집|창틀 결로·욕실 배수구 냄새','환기|청소 날 창 조금씩 열기']]].map(([t,c,r],k)=>`<div style="position:absolute;top:200px;left:${48+k*566}px;width:538px;background:#fff;border:4px solid ${c};border-radius:14px;overflow:hidden"><div style="background:${c};color:#fff;font:400 38px BH;padding:14px 24px">${t}</div>${r.map(x=>{const[a,b]=x.split('|');return `<div style="padding:16px 24px;border-bottom:2px dashed #e3e0d6"><div style="font:800 28px 'Noto Sans CJK KR';color:${T2}">${a}</div><div style="font:500 24px 'Noto Sans CJK KR';color:#555;margin-top:4px">${b}</div></div>`}).join('')}</div>`).join('')}
 <div style="position:absolute;left:560px;top:330px;width:80px;height:80px;border-radius:50%;background:${T2};color:#fff;font:400 34px BH;display:flex;align-items:center;justify-content:center;border:5px solid ${IV}">VS</div>`],
b_cover:[1200,675,`<div style="position:absolute;inset:0;background:url(${I('lc_b.jpg')}) center/cover;filter:brightness(.55)"></div>
 <div style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(11,56,54,.94) 0%,rgba(11,56,54,.78) 50%,rgba(11,56,54,0) 78%)"></div><div style="position:absolute;left:0;top:0;right:0;height:14px;background:${O}"></div>
 <div style="position:absolute;left:60px;top:58px;background:${O};color:#fff;font:700 24px 'Noto Sans CJK KR';padding:7px 18px;border-radius:6px">링크클린 현장 노트</div>
 <div style="position:absolute;left:60px;top:122px;font:400 92px/1.05 BH;color:#fff;letter-spacing:-2px">후드 기름때</div>
 <div style="position:absolute;left:60px;top:228px;font:400 92px/1.05 BH;color:${O};letter-spacing:-2px">필터 뒤까지</div>
 <div style="position:absolute;left:60px;top:362px;width:560px;background:rgba(255,255,255,.08);border-left:6px solid ${O};padding:18px 22px;font:500 28px/1.55 'Noto Sans CJK KR';color:#fff">필터만 닦으면 냄새가 남는 이유,<br>기름 김이 올라가는 길에 있어요</div>
 <div style="position:absolute;left:60px;bottom:44px;display:flex;gap:10px;font:700 22px 'Noto Sans CJK KR';color:#fff"><span style="border:2px solid #fff;padding:6px 14px;border-radius:4px">현장 사진</span><span style="border:2px solid ${O};color:${O};padding:6px 14px;border-radius:4px">집 재료로 하는 법</span></div>
 <img src="${I('surprised.png')}" style="position:absolute;right:30px;bottom:-4px;height:520px">`],
b_points:[1080,950,`<div style="position:absolute;inset:0;background:${IV}"></div>${head('후드 냄새, 어디서 날까?','필터 → 안쪽 면 → 팬·덕트 순서로')}
 ${six([['🧽','알루미늄 망 필터','가볍고 은색, 여러 겹 망','세제 물에 20~30분, 소다는 짧게'],['🔩','스테인리스 배플','무겁고 비스듬한 판','뜨거운 세제 물 + 베이킹소다'],['⬛','숯(활성탄) 필터','검은 패드 모양','씻지 말고 교체'],['🔦','필터 뒤 안쪽 면','손전등에 노랗게 번들','세제 물을 걸레에 꼭 짜서'],['💧','기름받이','가장자리로 기름이 똑똑','비우고 세제 물로 닦기'],['🌀','팬·덕트','씻어도 흡입 약함·소음','분해 영역 — 전문 점검']])}
 <div style="position:absolute;left:48px;right:48px;bottom:40px;background:${T};border-radius:12px;padding:20px 28px;font:700 28px 'Noto Sans CJK KR';color:#fff">🔍 필터만이 아니라 <span style="color:${O}">'필터 뒤'</span>까지 닦아야 냄새가 빠져요</div>`],
};
(async()=>{const b=await chromium.launch();const p=await b.newPage();
for(const [k,[w,h,html]] of Object.entries(pages)){await p.setViewportSize({width:w,height:h});fs.writeFileSync('/tmp/bs/p.html',`<html><head><style>${FONTS}</style></head><body><div style="position:relative;width:${w}px;height:${h}px;overflow:hidden">${html}</div></body></html>`);await p.goto('file:///tmp/bs/p.html');await p.waitForTimeout(400);await p.screenshot({path:`/tmp/bs/n_${k}.jpg`,type:'jpeg',quality:90});}
await b.close();})();
