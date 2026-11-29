const {chromium}=require('playwright');const fs=require('fs');const SP=require('../style_presets.cjs');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1200,height:675},deviceScaleFactor:1.5});
const html=fs.readFileSync(process.argv[2],'utf8');fs.writeFileSync('/tmp/fun.html',`<!doctype html><meta charset=utf-8><style>${SP.fontCss()}body{margin:0}</style>${html}`);
await p.goto('file:///tmp/fun.html');await p.waitForTimeout(500);await p.locator('#art').screenshot({path:process.argv[3],type:'jpeg',quality:90});await b.close();})();
