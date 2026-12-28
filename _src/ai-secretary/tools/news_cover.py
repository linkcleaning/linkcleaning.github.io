#!/usr/bin/env python3
"""카카오 소식 표지 (12/29 대표님 확정: 링크클린=A, 이케이클린=B — 이케이는 캐릭터 대신 물방울 e 마크, 임시)
사용: python3 news_cover.py lc|ek 사진경로 "제목" "부제" 출력.png
- 사진은 반드시 '청소 후' 밝은 사진. 더러운 Before 는 표지에 쓰지 않는다(안쪽 장으로).
- 제목 한 줄(12자 안팎), 부제 한 줄. 사람 얼굴·차 번호판·건물 이름 간판 보이면 쓰지 말 것.
"""
import base64, sys, os, subprocess, tempfile
R = os.path.join(os.path.dirname(__file__), '../../../ai-secretary/data/')
def b64(p):
    ext = 'png' if p.lower().endswith('png') else 'jpeg'
    return f"data:image/{ext};base64," + base64.b64encode(open(p, 'rb').read()).decode()
CSS = "*{margin:0;box-sizing:border-box}body{width:1200px;height:900px;font-family:'Noto Sans CJK KR','Apple SD Gothic Neo',sans-serif;overflow:hidden}.ph{position:absolute;inset:0;background-size:cover;background-position:center}"
def lc_A(p, t, s):  # 링크클린: 사진 크게 + 아래 흰 띠 + 주황 바
    return f"""<div class=ph style="background-image:url({p});bottom:270px"></div>
<div style="position:absolute;left:0;right:0;bottom:0;height:270px;background:#fff;padding:40px 64px">
<div style="width:72px;height:10px;border-radius:5px;background:#E8590C;margin-bottom:22px"></div>
<div style="font-size:88px;font-weight:900;color:#1d1d1f;letter-spacing:-3px;line-height:1">{t}</div>
<div style="font-size:34px;color:#6b6b70;margin-top:20px">{s}</div>
<div style="position:absolute;right:64px;bottom:46px;font-size:30px;font-weight:800;color:#0F5E5A">링크클린</div></div>"""
def ek_B(p, t, s):  # 이케이클린: 크림 바탕 + 둥근 사진 + 물방울 e 마크(12/29 캐릭터 대신, 임시 확정)
    mk = b64(R + 'brand-style/ekclean/ek-mark.svg'.replace('.svg', '.svg')) if False else 'data:image/svg+xml;base64,' + base64.b64encode(open(R + 'brand-style/ekclean/ek-mark.svg', 'rb').read()).decode()
    return f"""<div style="position:absolute;inset:0;background:#F7F4EC"></div>
<img src="{mk}" style="position:absolute;left:64px;top:56px;height:64px">
<div style="position:absolute;left:128px;top:64px;font-size:32px;font-weight:900;color:#5F7F5B">이케이클린<span style="font-size:20px;font-weight:500;color:#9A8F84;margin-left:14px;letter-spacing:1px">서귀포 여성기업</span></div>
<div style="position:absolute;left:64px;top:128px;font-size:78px;font-weight:900;color:#1d1d1f;letter-spacing:-2px">{t}</div>
<div class=ph style="background-image:url({p});left:64px;right:64px;top:262px;bottom:64px;border-radius:36px"></div>
<div style="position:absolute;left:96px;bottom:92px;background:rgba(255,255,255,.92);border-radius:999px;padding:10px 24px;font-size:26px;font-weight:700;color:#4b5a48">{s}</div>"""
if __name__ == '__main__':
    brand, photo, title, sub, out = sys.argv[1:6]
    body = (lc_A if brand == 'lc' else ek_B)(b64(photo), title, sub)
    with tempfile.NamedTemporaryFile('w', suffix='.html', delete=False) as f:
        f.write(f"<html><head><meta charset='utf-8'><style>{CSS}</style></head><body>{body}</body></html>")
    chrome = next((c for c in ['google-chrome', 'chromium', 'chromium-browser'] if subprocess.run(['which', c], capture_output=True).returncode == 0), 'google-chrome')
    subprocess.run([chrome, '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--window-size=1200,900', f'--screenshot={os.path.abspath(out)}', 'file://' + f.name], capture_output=True)
    print(out)
