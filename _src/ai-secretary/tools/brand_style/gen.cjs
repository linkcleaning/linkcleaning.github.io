const { chromium } = require('playwright'); const fs=require('fs');
const F=p=>'file:///tmp/cv/node_modules/@fontsource/'+p;
const FONTS=`@font-face{font-family:BH;src:url(${F('black-han-sans/files/black-han-sans-korean-400-normal.woff2')})}
@font-face{font-family:JUA;src:url(${F('jua/files/jua-korean-400-normal.woff2')})}
@font-face{font-family:GD;src:url(${F('gowun-dodum/files/gowun-dodum-korean-400-normal.woff2')})}
@font-face{font-family:DH;src:url(${F('do-hyeon/files/do-hyeon-korean-400-normal.woff2')})}
*{box-sizing:border-box}body{margin:0;font-family:'Noto Sans CJK KR'}`;
const I=f=>'file:///tmp/bs/'+f;
const T='#0f4c4a', T2='#0b3836', O='#f28c28', IV='#fbf7ef';
const B='#faf7ef', CO='#d77c67', SG='#82946d', CH='#3b3532';
const pages={
// ───────── 링크클린 ─────────
lc_cover_photo:[1200,675,`<div style="position:absolute;inset:0;background:url(${I('lc_bg.jpg')}) center/cover;filter:brightness(.55) saturate(.9)"></div>
 <div style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(11,56,54,.92) 0%,rgba(11,56,54,.75) 48%,rgba(11,56,54,0) 75%)"></div>
 <div style="position:absolute;left:0;top:0;right:0;height:14px;background:${O}"></div>
 <div style="position:absolute;left:60px;top:58px;background:${O};color:#fff;font:700 24px 'Noto Sans CJK KR';padding:7px 18px;border-radius:6px">제주 현장 기록 · 2016년부터</div>
 <div style="position:absolute;left:60px;top:122px;font:400 92px/1.05 BH;color:#fff;letter-spacing:-2px">업소 주방 청소</div>
 <div style="position:absolute;left:60px;top:230px;font:400 76px/1.05 BH;color:${O};letter-spacing:-2px">후드 필터 기름때</div>
 <div style="position:absolute;left:62px;top:345px;font:500 30px/1.5 'Noto Sans CJK KR';color:#e8f1ef">빼서 불리고, 덕트 입구까지<br>12년 현장 순서 그대로</div>
 <div style="position:absolute;left:60px;bottom:44px;display:flex;gap:10px;font:700 22px 'Noto Sans CJK KR';color:#fff"><span style="border:2px solid #fff;padding:6px 14px;border-radius:4px">BEFORE → AFTER</span><span style="border:2px solid ${O};color:${O};padding:6px 14px;border-radius:4px">현장 사진 그대로</span></div>
 <img src="${I('thumbs-up-spray.png')}" style="position:absolute;right:26px;bottom:-6px;height:430px">
 <div style="position:absolute;right:24px;top:30px;font:700 20px 'Noto Sans CJK KR';color:#fff;letter-spacing:3px">LINK CLEAN</div>`],
lc_cover_nophoto:[1200,675,`<div style="position:absolute;inset:0;background:${T};background-image:linear-gradient(rgba(255,255,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.06) 1px,transparent 1px);background-size:40px 40px"></div>
 <div style="position:absolute;left:0;top:0;right:0;height:14px;background:${O}"></div>
 <div style="position:absolute;left:60px;top:58px;background:${O};color:#fff;font:700 24px 'Noto Sans CJK KR';padding:7px 18px;border-radius:6px">링크클린 현장 노트</div>
 <div style="position:absolute;left:60px;top:122px;font:400 88px/1.05 BH;color:#fff;letter-spacing:-2px">에어컨 필터</div>
 <div style="position:absolute;left:60px;top:226px;font:400 88px/1.05 BH;color:${O};letter-spacing:-2px">물로만 씻으면?</div>
 <div style="position:absolute;left:60px;top:350px;width:560px;background:rgba(255,255,255,.08);border-left:6px solid ${O};padding:18px 22px;font:500 28px/1.5 'Noto Sans CJK KR';color:#fff">기름 섞인 주방 먼지는<br>주방세제로 먼저 풀어야 빠져요</div>
 <img src="${I('surprised.png')}" style="position:absolute;right:60px;bottom:-4px;height:540px">
 <div style="position:absolute;right:24px;top:30px;font:700 20px 'Noto Sans CJK KR';color:#fff;letter-spacing:3px">LINK CLEAN</div>`],
lc_ba:[1080,1350,`<div style="position:absolute;inset:0;background:${T2}"></div>
 <div style="position:absolute;left:0;top:0;width:1080px;height:640px;background:url(${I('lc_b.jpg')}) center/cover"></div>
 <div style="position:absolute;left:0;top:710px;width:1080px;height:640px;background:url(${I('lc_a.jpg')}) center/cover"></div>
 <div style="position:absolute;left:28px;top:28px;background:${T};color:#fff;font:400 40px BH;padding:6px 20px;border-radius:6px">BEFORE</div>
 <div style="position:absolute;left:28px;top:738px;background:${O};color:#fff;font:400 40px BH;padding:6px 20px;border-radius:6px">AFTER</div>
 <div style="position:absolute;left:0;right:0;top:640px;height:70px;background:${T};display:flex;align-items:center;justify-content:center;gap:16px;color:#fff;font:700 30px 'Noto Sans CJK KR'"><span style="width:56px;height:56px;border-radius:50%;background:${O};display:flex;align-items:center;justify-content:center;font-size:30px">▼</span>같은 필터 · 같은 자리</div>`],
lc_card:[1080,1080,`<div style="position:absolute;inset:0;background:${IV}"></div>
 <div style="position:absolute;left:50px;right:50px;top:50px;bottom:50px;border:6px solid ${T};border-radius:10px;background:#fff"></div>
 <div style="position:absolute;left:50px;right:50px;top:50px;height:130px;background:${T};border-radius:6px 6px 0 0;display:flex;align-items:center;padding:0 40px;justify-content:space-between"><span style="font:400 52px BH;color:#fff">후드 필터 현장 기준표</span><span style="font:700 24px 'Noto Sans CJK KR';color:${O}">12년 현장</span></div>
 <div style="position:absolute;left:100px;top:230px;width:640px">${[['01','필터는 빼서 따로 불린다'],['02','알루미늄은 강한 알칼리 ✕'],['03','덕트 입구 기름까지 본다'],['04','완전히 말린 뒤 다시 끼운다']].map(([n,t])=>`<div style="display:flex;gap:24px;align-items:center;padding:22px 0;border-bottom:2px dashed #cfdedc"><span style="font:400 56px BH;color:${O};width:80px">${n}</span><span style="font:700 38px 'Noto Sans CJK KR';color:${T2}">${t}</span></div>`).join('')}</div>
 <img src="${I('thinking.png')}" style="position:absolute;right:80px;bottom:60px;height:400px">
 <div style="position:absolute;left:100px;bottom:90px;font:500 22px 'Noto Sans CJK KR';color:#6b8582">링크클린 · 제주 업소 주방 현장</div>`],
// ───────── 이케이클린 ─────────
ek_cover_photo:[1200,675,`<div style="position:absolute;inset:0;background:url(${I('ek_bg.jpg')}) center/cover;filter:brightness(1.06) saturate(.9)"></div>
 <div style="position:absolute;left:56px;top:70px;width:640px;height:520px;background:rgba(250,247,239,.94);border-radius:36px;box-shadow:0 10px 30px rgba(0,0,0,.12)"></div>
 <div style="position:absolute;left:100px;top:108px;background:${SG};color:#fff;font:400 26px JUA;padding:8px 20px;border-radius:999px">서귀포 여성기업 · 준공청소</div>
 <div style="position:absolute;left:100px;top:172px;font:400 74px/1.15 JUA;color:${CH}">서귀포 준공청소</div>
 <div style="position:absolute;left:100px;top:262px;font:400 64px/1.15 JUA;color:${CO}">마감까지 꼼꼼히</div>
 <div style="position:absolute;left:102px;top:362px;font:400 30px/1.6 GD;color:#5b524d;width:420px">공사 먼지 남기 쉬운 곳,<br>하나씩 같이 볼게요 🌿</div>
 <div style="position:absolute;left:100px;top:500px;font:400 22px GD;color:#8a807a">이케이클린 현장 일기</div>
 <div style="position:absolute;left:470px;top:300px;width:250px;height:330px;border-radius:0 0 36px 0;overflow:hidden"><img src="${I('ek3d-greet.png')}" style="height:330px"></div>`],
ek_cover_nophoto:[1200,675,`<div style="position:absolute;inset:0;background:${B}"></div>
 <svg style="position:absolute;left:0;bottom:0" width="1200" height="240"><path d="M0,90 C250,10 450,170 700,80 C900,10 1050,60 1200,30 L1200,240 L0,240 Z" fill="${SG}" opacity=".85"/><path d="M0,150 C300,90 500,210 800,140 C1000,100 1100,130 1200,110 L1200,240 L0,240 Z" fill="#a9b597" opacity=".7"/></svg>
 <div style="position:absolute;left:80px;top:70px;background:#fff;border:2px solid ${CO};color:${CO};font:400 26px JUA;padding:8px 20px;border-radius:999px">입주청소 받기 전에</div>
 <div style="position:absolute;left:80px;top:140px;font:400 80px/1.15 JUA;color:${CH}">입주청소 순서</div>
 <div style="position:absolute;left:80px;top:236px;font:400 70px/1.15 JUA;color:${CO}">위에서 아래로 6단계</div>
 <div style="position:absolute;left:82px;top:340px;font:400 32px/1.6 GD;color:#5b524d">천장 먼지부터 현관 바닥까지,<br>빠지는 곳 없는 순서를 알려 드려요</div>
 <img src="${I('ek3d-consult.png')}" style="position:absolute;right:90px;bottom:20px;height:560px">`],
ek_ba:[1080,1080,`<div style="position:absolute;inset:0;background:${B}"></div>
 <div style="position:absolute;left:50px;top:60px;font:400 54px JUA;color:${CH}">작업 중 → 마감</div>
 <div style="position:absolute;left:52px;top:130px;font:400 28px GD;color:#8a807a">서귀포 신축 공공건물 준공청소</div>
 <div style="position:absolute;left:50px;top:200px;width:480px;height:640px;border-radius:28px;background:url(${I('ek_b.jpg')}) center/cover"></div>
 <div style="position:absolute;left:550px;top:200px;width:480px;height:640px;border-radius:28px;background:url(${I('ek_a.jpg')}) center/cover"></div>
 <div style="position:absolute;left:70px;top:220px;background:${SG};color:#fff;font:400 30px JUA;padding:6px 18px;border-radius:999px">작업 중</div>
 <div style="position:absolute;left:570px;top:220px;background:${CO};color:#fff;font:400 30px JUA;padding:6px 18px;border-radius:999px">마감</div>
 <div style="position:absolute;left:50px;top:870px;width:980px;background:#fff;border-radius:24px;padding:26px 34px;font:400 32px/1.6 GD;color:${CH}">🌿 상판에 굳은 공사 자국은 스크래퍼로 먼저,<br>그다음 닦아서 마감해요.</div>`],
ek_card:[1080,1080,`<div style="position:absolute;inset:0;background:#f3eee4"></div>
 <div style="position:absolute;left:50px;top:50px;right:50px;bottom:50px;background:${B};border-radius:44px"></div>
 <div style="position:absolute;left:96px;top:92px;background:${SG};color:#fff;font:400 28px JUA;padding:8px 22px;border-radius:999px">위에서 아래로 · 마른 먼지 먼저</div>
 <div style="position:absolute;left:96px;top:158px;font:400 60px/1.15 JUA;color:${CH}">입주청소 <span style="color:${CO}">순서</span></div>
 <div style="position:absolute;left:96px;top:260px;width:620px">${['천장·몰딩·조명 먼지','벽·문틀·스위치 주변','창틀 레일 → 유리·방충망','수납장·붙박이장 안쪽','주방 → 욕실','베란다 → 바닥은 맨 마지막'].map((t,i)=>`<div style="display:flex;align-items:center;gap:18px;margin:0 0 18px"><span style="flex:none;width:52px;height:52px;border-radius:50%;background:${i==5?CO:SG};color:#fff;display:flex;align-items:center;justify-content:center;font:400 30px JUA">${i+1}</span><span style="font:400 36px GD;color:${CH}">${t}</span></div>`).join('')}</div>
 <div style="position:absolute;left:96px;bottom:150px;width:600px;font:400 28px/1.5 GD;color:#6b625c">🌿 위를 나중에 털면 닦은 바닥에<br>먼지가 다시 내려앉아요</div>
 <img src="${I('ek3d-consult.png')}" style="position:absolute;right:80px;bottom:70px;height:470px">
 <div style="position:absolute;left:96px;bottom:92px;font:400 24px GD;color:#8a807a">이케이클린 · 서귀포 여성기업</div>`]
};
(async()=>{const b=await chromium.launch();
for(const [k,[w,h,html]] of Object.entries(pages)){const pg=await b.newPage({viewport:{width:w,height:h}});
fs.writeFileSync('/tmp/bs/t.html',`<html><head><style>${FONTS}</style></head><body style="width:${w}px;height:${h}px;position:relative;overflow:hidden">${html}</body></html>`);
await pg.goto('file:///tmp/bs/t.html',{waitUntil:'networkidle'});await pg.evaluate(()=>document.fonts.ready);await pg.screenshot({path:`/tmp/bs/${k}.png`});await pg.close();console.log(k)}
await b.close()})();
