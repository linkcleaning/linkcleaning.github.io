// 릴스·쇼츠 링크 → 영상 속 16장면 보기 (다운로드 없이). 2026-12-09
// 사용: 크롬(로그인)에서 릴스 주소를 연 뒤 javascript_tool 로 이 파일 내용을 실행 →
//       화면 왼쪽 위에 16장면 판이 뜸 → zoom [0,0,1100,275] 로 캡처해서 본다 → 다 보면 document.getElementById('clsheet').remove()
// 설명·좋아요·댓글 수는 main.innerText 에서 같이 읽는다. 소리는 못 듣는다(화면 자막으로 대신).
const v = document.querySelector('video'); v.muted = true; v.play().catch(()=>{}); await new Promise(r=>setTimeout(r,3000)); v.pause();
const D = v.duration, N = 16, W = 180, H = 320;
const c = document.createElement('canvas'); c.width = W*8; c.height = H*2; const g = c.getContext('2d');
g.fillStyle = '#000'; g.fillRect(0,0,c.width,c.height);
for (let i=0;i<N;i++){ const t=D*(i+0.5)/N; v.currentTime=t;
  await Promise.race([new Promise(r=>v.addEventListener('seeked',r,{once:true})), new Promise(r=>setTimeout(r,4000))]);
  await new Promise(r=>setTimeout(r,250));
  g.drawImage(v,(i%8)*W,Math.floor(i/8)*H,W,H); g.fillStyle='#ff0'; g.font='bold 20px sans-serif'; g.fillText(t.toFixed(1)+'s',(i%8)*W+6,Math.floor(i/8)*H+24); }
c.id='clsheet'; Object.assign(c.style,{position:'fixed',left:'0',top:'0',zIndex:999999,width:'1100px',height:'275px',background:'#000'});
document.body.appendChild(c); ({길이:D})
