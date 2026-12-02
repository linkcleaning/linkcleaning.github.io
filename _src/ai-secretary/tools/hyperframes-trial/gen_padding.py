import json, os
S=os.path.dirname(os.path.abspath(__file__)); P=S+'/padding'
FONT=open(S+'/bhs.css').read()
FONT+="""@font-face{font-family:'KSans';src:local('Noto Sans CJK KR Bold'),local('NotoSansCJKkr-Bold'),local('Noto Sans CJK KR');font-weight:700}
@font-face{font-family:'Emoji';src:local('Noto Color Emoji')}"""
YEL='#FFD93B'
# scenes: id, start, dur, img, num, lines(head), hl(index of highlighted line), sub
SC=[
 dict(id='hook',s=0,d=2.6,img='g0',num=None,head=['패딩 드라이 맡기면','오히려 덜 따뜻해'],hl=1,sub='용제가 털 속 기름기를 빼 가거든',first=True),
 dict(id='turn',s=2.6,d=1.0,img='g0',num=None,head=['정답은 3가지'],hl=0,sub=None,dark=True),
 dict(id='s1',s=3.6,d=2.2,img='g1',num='1',head=['지퍼 다 잠그기'],hl=None,sub='빨기 전에 지퍼부터 끝까지'),
 dict(id='s2',s=5.8,d=2.2,img='g2',num='2',head=['미지근한 물','+중성세제'],hl=None,sub='뜨거운 물 말고 미온수로 살살'),
 dict(id='s3',s=8.0,d=2.6,img='g3',num='3',head=['손빨래나 울 코스'],hl=None,sub='세게 돌리면 털이 뭉칠 수 있어'),
 dict(id='end',s=10.6,d=2.4,img='g0',num=None,head=['빨기 전엔','라벨 확인!'],hl=1,sub='이 팁 저장해두기 📌'),
]
TOTAL=13.0
def scene(c):
  i=c['id']; lines=''
  for k,t in enumerate(c['head']):
    cls='hl' if c['hl']==k else ''
    lines+=f'<div class="ln"><span id="{i}-l{k}" class="{cls}">{t}</span></div>'
  num=f'<div id="{i}-num" class="num">{c["num"]}</div>' if c['num'] else ''
  sub=f'<div id="{i}-sub" class="sub">{c["sub"].replace("📌","<em>📌</em>")}</div>' if c['sub'] else ''
  dark='.dim{opacity:.72}' if c.get('dark') else '.dim{opacity:0}'
  first=c.get('first')
  # animations: punch-in image then slow drift; text mask reveal
  js=[]
  if first:
    js.append(f'tl.fromTo("#{i}-img",{{scale:1.08}},{{scale:1.16,duration:{c["d"]},ease:"none"}},0);')
    js.append(f'tl.fromTo("#{i}-sub",{{opacity:0,y:20}},{{opacity:1,y:0,duration:.3,ease:"power3.out"}},0.55);')
  else:
    js.append(f'tl.fromTo("#{i}-img",{{scale:1.22}},{{scale:1.1,duration:.35,ease:"expo.out"}},0);')
    js.append(f'tl.fromTo("#{i}-img",{{scale:1.1}},{{scale:1.15,duration:{c["d"]-.35:.2f},ease:"none"}},.35);')
    if c['num']: js.append(f'tl.fromTo("#{i}-num",{{scale:.4,opacity:0}},{{scale:1,opacity:1,duration:.28,ease:"back.out(2.2)"}},.08);')
    for k in range(len(c['head'])):
      js.append(f'tl.fromTo("#{i}-l{k}",{{yPercent:110}},{{yPercent:0,duration:.32,ease:"power4.out"}},{.14+k*.09:.2f});')
    if c['sub']: js.append(f'tl.fromTo("#{i}-sub",{{opacity:0,y:18}},{{opacity:1,y:0,duration:.28,ease:"power3.out"}},.5);')
  if i=='end':
    js.append(f'tl.fromTo("#{i}-l1",{{scale:1}},{{scale:1.06,duration:.18,yoyo:true,repeat:1,ease:"power2.out"}},1.2);')
  top = 720 if c.get('dark') else 410
  html=f'''<template>
<style>
{FONT}
#{i}-root{{position:absolute;inset:0;overflow:hidden;background:#111}}
#{i}-img{{position:absolute;inset:0;background:url(assets/{c["img"]}.png) center/cover;transform-origin:50% 60%}}
#{i}-root .shade{{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.62) 0%,rgba(0,0,0,.35) 34%,rgba(0,0,0,0) 55%)}}
#{i}-root .dim{{position:absolute;inset:0;background:#000}} {dark.replace('.dim','#'+i+'-root .dim')}
#{i}-root .txt{{position:absolute;left:120px;right:150px;top:{top}px}}
#{i}-root .num{{font-family:'Black Han Sans';font-size:200px;line-height:.9;color:{YEL};text-shadow:0 8px 0 rgba(0,0,0,.35);transform-origin:0 80%}}
#{i}-root .ln{{overflow:hidden;padding:6px 0}}
#{i}-root .ln span{{display:inline-block;font-family:'Black Han Sans',KSans;font-size:{98 if c.get('dark') else 86}px;line-height:1.08;color:#fff;letter-spacing:-.02em;text-shadow:0 4px 18px rgba(0,0,0,.55)}}
#{i}-root .ln span.hl{{background:{YEL};color:#141414;padding:2px 18px 6px;border-radius:10px;text-shadow:none}}
#{i}-root .sub{{margin-top:26px;font-family:KSans;font-weight:700;font-size:46px;color:#fff;text-shadow:0 3px 12px rgba(0,0,0,.7)}}
#{i}-root .sub em{{font-style:normal;font-family:Emoji}}
</style>
<div id="{i}-root" data-composition-id="{i}" data-width="1080" data-height="1920">
 <div id="{i}-img" class="clip" data-start="0" data-duration="{c["d"]}"></div>
 <div class="shade"></div><div class="dim"></div>
 <div class="txt">{num}{lines}{sub}</div>
</div>
<script>
const tl=gsap.timeline({{paused:true}});
{chr(10).join(js)}
window.__timelines["{i}"]=tl;
</script>
</template>'''
  open(f'{P}/compositions/{i}.html','w').write(html)
for c in SC: scene(c)
# overlay: brand label, topic band (after hook), AI label
ov=f'''<template>
<style>
{FONT}
#chrome-root{{position:absolute;inset:0;pointer-events:none}}
#chrome-root .brand{{position:absolute;top:300px;left:0;right:0;text-align:center;font-family:KSans;font-weight:700;font-size:30px;color:rgba(255,255,255,.85);letter-spacing:.04em}}
#chrome-band{{position:absolute;top:296px;left:120px;padding:8px 22px;background:{YEL};border-radius:8px;font-family:KSans;font-weight:700;font-size:36px;color:#141414}}
#chrome-root .ai{{position:absolute;right:200px;top:304px;font-family:KSans;font-weight:700;font-size:28px;color:rgba(255,255,255,.8);background:rgba(0,0,0,.35);padding:4px 12px;border-radius:6px}}
</style>
<div id="chrome-root" data-composition-id="chrome" data-width="1080" data-height="1920">
 <div id="chrome-band" class="clip" data-start="2.6" data-duration="10.4">패딩 집에서 빠는 법</div>
 <div class="ai">AI 이미지</div>
</div>
<script>
const tl=gsap.timeline({{paused:true}});
tl.fromTo("#chrome-band",{{xPercent:-120}},{{xPercent:0,duration:.3,ease:"power4.out"}},2.6);
window.__timelines["chrome"]=tl;
</script>
</template>'''
open(f'{P}/compositions/chrome.html','w').write(ov)
hosts=''.join(f'<div id="{c["id"]}" data-composition-id="{c["id"]}" data-composition-src="compositions/{c["id"]}.html" data-start="{c["s"]}" data-duration="{c["d"]}" data-track-index="1" data-track-kind="graphics" data-width="1080" data-height="1920"></div>\n' for c in SC)
hosts+=f'<div id="chrome" data-composition-id="chrome" data-composition-src="compositions/chrome.html" data-start="0" data-duration="{TOTAL}" data-track-index="2" data-track-kind="graphics" data-width="1080" data-height="1920" style="z-index:5"></div>\n'
idx=f'''<!doctype html>
<html lang="ko" data-resolution="portrait">
<head><meta charset="UTF-8"/><meta name="viewport" content="width=1080, height=1920"/>
<script src="assets/gsap.min.js"></script>
<style>*{{margin:0;padding:0;box-sizing:border-box}}html,body{{width:1080px;height:1920px;overflow:hidden;background:#111}}#root{{position:relative;width:100%;height:100%}}#root>div{{position:absolute;inset:0}}</style>
</head><body>
<div id="root" data-composition-id="main" data-start="0" data-duration="{TOTAL}" data-width="1080" data-height="1920">
{hosts}</div>
<script>const tl=gsap.timeline({{paused:true}});window.__timelines["main"]=tl;</script>
</body></html>'''
open(f'{P}/index.html','w').write(idx)
print('ok')
