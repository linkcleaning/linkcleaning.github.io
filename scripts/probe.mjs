// 시험용: 가상 아이폰에서 소리 11개와 클래식을 차례로 틀어 보고 결과를 화면에 글자로 보여 줌 (앱에는 들어가지 않음)
import { readFileSync, writeFileSync } from 'node:fs';
let h = readFileSync('dist/index.html', 'utf8');
h = h.replace('</body>', '') + `<script>
(async()=>{const W=ms=>new Promise(f=>setTimeout(f,ms)),o=document.createElement('pre');o.style.cssText='position:fixed;inset:60px 0 0 0;z-index:99999;background:#fff;color:#000;font:13px/1.35 monospace;margin:0;padding:8px;white-space:pre-wrap;overflow:auto';document.body.append(o);
const L=t=>{o.textContent+=t+'\\n'};window.addEventListener('error',e=>L('오류 '+e.message));window.addEventListener('unhandledrejection',e=>L('거절 '+e.reason));
await W(5000);L(VERSION+' TAG='+TAG+' iOS='+isIOS+' 세션='+(navigator.audioSession?navigator.audioSession.type+'/'+navigator.audioSession.state:'없음')+' 음성='+speechSynthesis.getVoices().length);
document.querySelector('#ride').click();await W(1500);
for(const k of ['rain','cabin','ocean','train','wind','campfire','singingbowl','stream','birds','crickets','brown','gymnopedie']){
 document.querySelector('#sounds [data-v='+k+']').click();const s=performance.now();let t=0;while(performance.now()-s<12000&&!(bed&&bed.k===k&&T.bed.currentTime>.05&&!T.bed.paused))await W(100);const w=Math.round(performance.now()-s),a=T.bed.currentTime;await W(1500);
 L(k+' '+w+'ms '+a.toFixed(2)+'>'+T.bed.currentTime.toFixed(2)+' 멈춤='+T.bed.paused+' 크기='+T.bed.volume+' 음소거='+T.bed.muted+' 길이='+T.bed.duration.toFixed(0)+' 오류='+(T.bed.error&&T.bed.error.code)+' '+(navigator.audioSession?navigator.audioSession.type+'/'+navigator.audioSession.state:'')+' '+document.querySelector('#sndN').textContent)}
pick.sound='rain';pick.min=25;$('go').click();await W(6000);L('비행 중 '+(bed&&bed.k)+' '+T.bed.currentTime.toFixed(2)+' 멈춤='+T.bed.paused);await W(3000);L('비행 중 '+(bed&&bed.k)+' '+T.bed.currentTime.toFixed(2)+' 멈춤='+T.bed.paused+' fx오류='+(T.fx.error&&T.fx.error.code));L('끝')})();
</script></body>`;
writeFileSync('dist/index.html', h); console.log('시험 글 넣음');
