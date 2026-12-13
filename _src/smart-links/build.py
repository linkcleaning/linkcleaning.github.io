# 스토어 앱 '한 번에 보내기' 주소 만들기: linkcleaning.github.io/a/<이름>/
# 아이폰이면 App Store, 안드로이드면 Google Play로 자동 이동. PC면 두 버튼.
# 실행: python3 _src/smart-links/build.py  (저장소 맨 위에서)
import json, os, html
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
G = "https://linkcleaning.github.io/"
APPS = [
  dict(slug="jangsil", name="장실 · 전국 공중화장실", short="장실", desc="급할 때 가장 가까운 공중화장실 찾기 · 길안내",
       ios="6822303047", play="com.linkdole.ddong", og=G+"bbaegi/img/og.jpg", c1="#1f3a5f", c2="#ff7a59"),
  dict(slug="memorial", name="기억지도 · 장례식장 안내", short="기억지도", desc="전국 장례식장·화장시설 위치와 연락처",
       ios="6828444470", play="com.linkclean.memorialmap", c1="#2f3b45", c2="#c9a86a"),
  dict(slug="linkclean", name="링크클린 · 제주 청소", short="링크클린", desc="제주 입주·이사·사무실 청소 방문 견적",
       ios="6814692486", play="com.swing2app.v3.de40e4b35d93e45df848ead117f936856", c1="#0d4f57", c2="#e8792b"),
  dict(slug="saju", name="사주뽑기 · 오늘의 운세", short="사주뽑기", desc="로또 추첨기처럼 뽑는 오늘의 운세",
       ios="6830185828", play=None, web="https://ttiring.han0829.workers.dev", c1="#3b2559", c2="#f2b84b"),
]
FB = "/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc"
FR = "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc"

def og(a, path):
    W, H = 1200, 630
    im = Image.new("RGB", (W, H), a["c1"]); d = ImageDraw.Draw(im)
    d.ellipse((820, -160, 1380, 400), fill=a["c2"])
    d.rounded_rectangle((80, 150, 260, 330), 40, fill=a["c2"])
    d.text((170, 240), a["short"][0], font=ImageFont.truetype(FB, 120), fill=a["c1"], anchor="mm")
    d.text((80, 380), a["short"], font=ImageFont.truetype(FB, 96), fill="white")
    d.text((84, 500), "아이폰 · 갤럭시 어디서 눌러도 바로 설치", font=ImageFont.truetype(FR, 38), fill="#ffffffcc")
    im.save(path, quality=88)

PAGE = """<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{name} 설치</title>
<meta property="og:type" content="website">
<meta property="og:title" content="{name}">
<meta property="og:description" content="{desc} · 눌러서 바로 설치">
<meta property="og:image" content="{ogimg}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="theme-color" content="{c1}">
<style>
body{{margin:0;min-height:100vh;display:grid;place-items:center;background:{c1};color:#fff;font-family:-apple-system,"Apple SD Gothic Neo","Noto Sans KR",sans-serif}}
main{{width:min(360px,90vw);display:grid;gap:12px;text-align:center}}
h1{{font-size:24px;margin:0}} p{{margin:0 0 8px;opacity:.8;font-size:15px}}
a{{display:block;padding:15px;border-radius:14px;background:#fff;color:{c1};font-weight:700;text-decoration:none;font-size:17px}}
a.alt{{background:{c2};color:#fff}} small{{opacity:.6;font-size:12px}}
</style></head><body><main>
<h1>{name}</h1><p>{desc}</p>
<a id="ios" href="{iosurl}">아이폰 · App Store에서 받기</a>
<a id="and" class="alt" href="{andurl}">{andlabel}</a>
<small id="msg">휴대폰에 맞는 스토어로 이동하고 있어요…</small>
</main>
<script>
(function(){{
  var ua = navigator.userAgent || "";
  var ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var and = /Android/i.test(ua);
  var msg = document.getElementById("msg");
  if (ios) {{ location.replace("{iosurl}"); }}
  else if (and) {{ {andjs} }}
  else {{ msg.textContent = "휴대폰에서 열면 자동으로 맞는 스토어로 이동해요"; }}
  setTimeout(function(){{ if (ios||and) msg.textContent = "안 넘어가면 위 버튼을 눌러 주세요"; }}, 1800);
}})();
</script></body></html>
"""

out = {}
for a in APPS:
    d = os.path.join(ROOT, "a", a["slug"]); os.makedirs(d, exist_ok=True)
    if not a.get("og"):
        og(a, os.path.join(d, "og.jpg")); a["og"] = G + "a/" + a["slug"] + "/og.jpg"
    iosurl = "https://apps.apple.com/kr/app/id" + a["ios"]
    if a["play"]:
        andurl = "https://play.google.com/store/apps/details?id=" + a["play"]
        andlabel = "안드로이드 · Google Play에서 받기"
        fb = andurl.replace(":", "%3A").replace("/", "%2F").replace("?", "%3F").replace("=", "%3D")
        andjs = ('location.replace("intent://details?id=%s#Intent;scheme=market;package=com.android.vending;S.browser_fallback_url=%s;end");' % (a["play"], fb))
    else:
        andurl = a["web"]; andlabel = "안드로이드 · 웹으로 바로 쓰기"
        andjs = 'location.replace("%s");' % andurl
    e = lambda s: html.escape(s, quote=True)
    with open(os.path.join(d, "index.html"), "w", encoding="utf-8") as f:
        f.write(PAGE.format(name=e(a["name"]), desc=e(a["desc"]), ogimg=a["og"], c1=a["c1"], c2=a["c2"],
                            iosurl=iosurl, andurl=andurl, andlabel=andlabel, andjs=andjs))
    out[a["slug"]] = G + "a/" + a["slug"] + "/"
print(json.dumps(out, ensure_ascii=False, indent=1))
