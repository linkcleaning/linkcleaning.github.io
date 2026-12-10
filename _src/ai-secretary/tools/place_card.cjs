// 디자인팀 플레이스 소식 표지 카드 v1 (12/10 대표님 "디자인팀은 머하니") — 사용: node place_card.cjs 사진 출력.jpg link|ek "작은 띠" "큰 제목(\\n 줄바꿈)" → 1080x1080
const {chromium}=require('playwright');const fs=require('fs');
const [,,photo,out,brand,kicker,title]=process.argv;
const B=brand==='ek'?{acc:'#D9822B',name:'이케이클린 · 서귀포 여성기업',tel:'050-6744-1126'}:{acc:'#0E7C6B',name:'링크클린',tel:'064-763-4545'};
const b64='data:image/jpeg;base64,'+fs.readFileSync(photo).toString('base64');
const html=`<html><body style="margin:0;width:1080px;height:1080px;font-family:'Noto Sans CJK KR',sans-serif;position:relative;overflow:hidden">
<img src="${b64}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">
<div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,0) 35%,rgba(0,0,0,.78) 100%)"></div>
<div style="position:absolute;top:48px;left:48px;background:${B.acc};color:#fff;font-size:34px;font-weight:900;padding:12px 26px;border-radius:40px">${kicker}</div>
<div style="position:absolute;left:56px;right:56px;bottom:120px;color:#fff;font-size:84px;font-weight:900;line-height:1.18;letter-spacing:-2px;text-shadow:0 4px 18px rgba(0,0,0,.5)">${title.replace(/\\n/g,'<br>')}</div>
<div style="position:absolute;left:56px;right:56px;bottom:48px;display:flex;justify-content:space-between;color:#fff;font-size:32px;font-weight:700;opacity:.92"><span>${B.name}</span><span>${B.tel}</span></div>
</body></html>`;
(async()=>{const br=await chromium.launch();const p=await br.newPage({viewport:{width:1080,height:1080}});await p.setContent(html);await p.screenshot({path:out,type:'jpeg',quality:88});await br.close();})();
