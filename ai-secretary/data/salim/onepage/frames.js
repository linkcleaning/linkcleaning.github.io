const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});await p.goto('file://'+process.argv[2]);await p.waitForTimeout(800);
for(let k=0;k<=6;k++){await p.evaluate(k=>{document.querySelectorAll('.row').forEach((r,i)=>r.style.visibility=i<k?'visible':'hidden');document.querySelector('.src').style.visibility=k==6?'visible':'hidden'},k);await p.screenshot({path:`f${k}.png`})}
await b.close()})();
