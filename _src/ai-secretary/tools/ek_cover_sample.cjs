// 이케이클린 블로그 표지 시안 틀 (12/10 대표님 "인팩트가 없다") — 왼쪽 큰 훅 제목(오해·실수를 찌르는 말), 오른쪽 3D 캐릭터(mix-blend multiply), 아래 한 줄 요약. 1200x675
const {chromium}=require('playwright');const fs=require('fs');
const ch='data:image/jpeg;base64,'+fs.readFileSync('ai-secretary/data/char/ekclean-3d/ek3d-clean.jpg').toString('base64');
const html=`<html><body style="margin:0;width:1200px;height:675px;font-family:'Noto Sans CJK KR',sans-serif;background:linear-gradient(135deg,#FFF4E6,#FBE0C4);position:relative;overflow:hidden">
<div style="position:absolute;left:60px;top:52px;background:#D9822B;color:#fff;font-size:30px;font-weight:900;padding:10px 24px;border-radius:30px">연말 손님 오기 전 3분</div>
<div style="position:absolute;left:60px;top:140px;font-size:92px;font-weight:900;line-height:1.12;letter-spacing:-3px;color:#2B2219">블라인드 먼지,<br><span style="color:#D9822B">물티슈부터</span><br>대면 번져요</div>
<div style="position:absolute;left:60px;top:490px;background:#fff;border-radius:22px;padding:18px 26px;font-size:34px;font-weight:800;color:#2B2219;box-shadow:0 6px 0 rgba(0,0,0,.06)">✔ 내리고 → 거의 닫고 → <b style="color:#D9822B">마른 먼지 먼저</b></div>
<img src="${ch}" style="position:absolute;right:20px;bottom:0;height:640px;mix-blend-mode:multiply">
<div style="position:absolute;left:60px;bottom:26px;font-size:24px;color:#8A7A68;font-weight:700">이케이클린 · 서귀포 여성기업 &nbsp; | &nbsp; 캐릭터는 AI 그림</div>
</body></html>`;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1200,height:675}});await p.setContent(html);await p.screenshot({path:'/home/claude/up/ek-blind-cover-new.jpg',type:'jpeg',quality:90});await b.close();})();
