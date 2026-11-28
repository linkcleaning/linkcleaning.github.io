const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const srv=http.createServer((q,s)=>{const f=path.join(__dirname,decodeURIComponent(q.url.split('?')[0]));if(!fs.existsSync(f)){s.writeHead(404);return s.end();}s.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':'text/html'});fs.createReadStream(f).pipe(s);}).listen(8765);
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:540,height:960},deviceScaleFactor:2});
p.on('console',m=>console.log('C',m.text()));p.on('pageerror',e=>console.log('E',e.message));
await p.goto('http://localhost:8765/scene.html');await p.waitForFunction('window.ready===true');await p.waitForTimeout(500);
const mode=process.argv[2];
if(mode==='preview'){for(const t of [1,3.5,6.2,7.8]){await p.evaluate(t=>renderAt(t),t);await p.screenshot({path:`pv_${t}.png`});}}
else{const fps=30,dur=parseFloat(process.argv[3]||8);fs.mkdirSync('frames',{recursive:true});for(let i=0;i<Math.round(fps*dur);i++){await p.evaluate(t=>renderAt(t),i/fps);await p.screenshot({path:`frames/f${String(i).padStart(4,'0')}.png`});}}
await b.close();srv.close();})();
