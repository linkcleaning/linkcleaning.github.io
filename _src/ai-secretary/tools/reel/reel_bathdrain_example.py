import subprocess, math, numpy as np, wave
from PIL import Image, ImageDraw, ImageFont, ImageEnhance, ImageFilter

import os
NOPHONE = os.environ.get('NOPHONE') == '1'
W, H, FPS = 1080, 1920, 30
B = '/home/claude/linkcleaning.github.io/ai-secretary/data/blogimg/2026-11-26-'
FB = '/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc'
FBo = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
def f(sz, bold=False): return ImageFont.truetype(FBo if bold else FB, sz, index=1)
NAVY = (11, 20, 38); GREEN = (43, 214, 138); RED = (229, 72, 77); WHITE = (255, 255, 255); GREY = (190, 198, 210)

CH='/home/claude/linkcleaning.github.io/ai-secretary/data/char/linkclean-cut/'
stick={k:Image.open(CH+k+'.png').convert('RGBA') for k in ['surprised','panic-papers','thumbs-up','laughing']}
def sticker(img,key,x,y,size,t,t0,bubble=None):
    if t<t0: return
    p=ease((t-t0)/0.25); sz=int(size*(0.6+0.4*p)+ (size*0.08*math.sin((t-t0)*12) if t-t0<0.6 else 0))
    st=stick[key].copy(); st.thumbnail((sz,sz))
    img.paste(st,(x+(size-st.size[0])//2,y+(size-st.size[1])//2),st)
    if bubble and t>t0+0.15:
        d=ImageDraw.Draw(img); fo=f(64); w=d.textlength(bubble,font=fo)
        bx,by=min(x-40,W-40-int(w)-60),y-120
        d.rounded_rectangle((bx,by,bx+w+60,by+110),radius=40,fill=WHITE,outline=(20,20,20),width=6)
        d.polygon([(bx+120,by+104),(bx+170,by+104),(bx+150,by+160)],fill=WHITE)
        d.text((bx+30,by+14),bubble,font=fo,fill=(20,20,20))
photos = {k: Image.open(B + k + '.jpg').convert('RGB') for k in ['real-1', 'real-2', 'real-3', 'real-4', 'real-5', 'real-6']}
_cache = {}
def cover(key, w, h, z, dark=0.0):
    im = photos[key]
    ck = (key, w, h)
    if ck not in _cache:
        iw, ih = im.size; s = max(w / iw, h / ih) * 1.12
        _cache[ck] = im.resize((int(iw * s) + 1, int(ih * s) + 1), Image.LANCZOS)
    big = _cache[ck]; bw, bh = big.size
    cw, chh = int(w * 1.12 / z), int(h * 1.12 / z)
    cw, chh = min(cw, bw), min(chh, bh)
    x, y = (bw - cw) // 2, (bh - chh) // 2
    out = big.crop((x, y, x + cw, y + chh)).resize((w, h), Image.BILINEAR)
    if dark: out = ImageEnhance.Brightness(out).enhance(1 - dark)
    return out

def ease(t): return 1 - (1 - max(0, min(1, t))) ** 3
def appear(d, xy, text, font, fill, t, t0, dur=0.35):
    p = ease((t - t0) / dur)
    if p <= 0: return
    x, y = xy; y += int((1 - p) * 40)
    col = tuple(int(c * p + 20 * (1 - p)) for c in fill) if p < 1 else fill
    d.text((x, y), text, font=font, fill=col)

def tag(d, x, y, text, col, t, t0):
    if t < t0: return
    fo = f(34)
    w = d.textlength(text, font=fo)
    d.rounded_rectangle((x, y, x + w + 36, y + 58), radius=29, fill=col)
    d.text((x + 18, y + 6), text, font=fo, fill=WHITE)

def header(d):
    d.ellipse((40, 52, 62, 74), fill=GREEN)
    d.text((76, 40), '링크클린', font=f(38), fill=WHITE)
    s = '제주 전지역 · 무료견적'; fo = f(30, True)
    d.text((W - 40 - d.textlength(s, font=fo), 46), s, font=fo, fill=GREY)

def grad_bottom(img, start, alpha=230):
    g = Image.new('L', (1, H))
    for yy in range(H):
        g.putpixel((0, yy), 0 if yy < start else int(alpha * min(1, (yy - start) / 500)))
    g = g.resize((W, H)); black = Image.new('RGB', (W, H), (5, 8, 16))
    return Image.composite(black, img, g)

def dots(d, n, i, y=1840):
    x0 = 40
    for k in range(n):
        if k == i: d.rounded_rectangle((x0, y, x0 + 44, y + 12), radius=6, fill=GREEN); x0 += 60
        else: d.ellipse((x0, y, x0 + 12, y + 12), fill=(120, 130, 150)); x0 += 28

# ---------- scenes ----------
def s_hook(t, T):
    img = cover('real-1', W, H, 1 + 0.07 * t / T, dark=0.5)
    d = ImageDraw.Draw(img); header(d)
    appear(d, (70, 640), '머리카락 뺐는데', f(112), WHITE, t, 0.15)
    appear(d, (70, 790), '왜 냄새가 날까요?', f(112), GREEN, t, 0.8)
    appear(d, (74, 960), '욕실 배수구 · 실제 현장 BEFORE & AFTER', f(40, True), WHITE, t, 1.4)
    if t > 1.5: d.rectangle((74, 1030, 74 + int(560 * ease((t - 1.5) / 0.6)), 1036), fill=GREEN)
    sticker(img,'panic-papers',600,1180,420,t,1.0,'킁킁… 무슨 냄새?')
    return img

def s_before(key, title, idx, st=None, bub=None):
    def fn(t, T):
        img = cover(key, W, H, 1 + 0.08 * t / T, dark=0.15)
        img = grad_bottom(img, 1050)
        d = ImageDraw.Draw(img); header(d)
        tag(d, 70, 1270, 'BEFORE', RED, t, 0.05)
        appear(d, (70, 1350), title, f(92), WHITE, t, 0.2)
        appear(d, (74, 1480), f'{idx} / 02', f(36, True), GREY, t, 0.35)
        if t > 0.35: d.rectangle((74, 1545, 74 + int(300 * ease((t - 0.35) / 0.8)), 1551), fill=RED)
        if st: sticker(img,st,640,620,380,t,0.3,bub)
        return img
    return fn

def s_pair(no, room, key, label, caption, idx, is_after):
    def fn(t, T):
        img = Image.new('RGB', (W, H), NAVY)
        ph = cover(key, W, 1300, 1 + 0.05 * t / T)
        img.paste(ph, (0, 330))
        d = ImageDraw.Draw(img); header(d)
        d.text((70, 170), no, font=f(64), fill=GREEN)
        d.text((70 + d.textlength(no + ' ', font=f(64)), 170), room, font=f(64), fill=WHITE)
        col = GREEN if is_after else RED
        tw = d.textlength(label, font=f(34))
        tag(d, W - 70 - tw - 36, 360, label, col, t, 0.0)
        appear(d, (70, 1690), caption, f(64), WHITE, t, 0.15)
        dots(d, 3, idx, y=1835)
        return img
    return fn

def s_end(t, T):
    img = cover('real-6', W, H, 1 + 0.06 * t / T, dark=0.05)
    img = grad_bottom(img, 900, 245)
    d = ImageDraw.Draw(img); header(d)
    tag(d, 70, 1150, 'AFTER', GREEN, t, 0.1)
    appear(d, (70, 1230), '이제,', f(120), WHITE, t, 0.3)
    appear(d, (70, 1385), '냄새 걱정 끝', f(120), GREEN, t, 0.8)
    appear(d, (74, 1580), ('트랩만 빼서 닦으면 끝' if NOPHONE else '욕실 배수구 · 입주·이사·특수청소'), f(42, True), GREY, t, 1.4)
    sticker(img,'thumbs-up',660,820,380,t,0.6,('꿀팁 저장해 둬!' if NOPHONE else '이게 프로지!'))
    if t > 1.6 and not NOPHONE:
        p = ease((t - 1.6) / 0.4)
        d.rounded_rectangle((70, 1680, 70 + int(700 * p), 1790), radius=55, fill=GREEN)
        if p > 0.95: d.text((120, 1693), '064-763-4545', font=f(66), fill=NAVY)
    return img

F3D = os.environ.get('F3D', '../reel3d/frames')
def s_3d(t, T):
    i = min(int(round(t * FPS)), len(os.listdir(F3D)) - 1)
    return Image.open(f'{F3D}/f{i:04d}.png').convert('RGB').resize((W, H))

def flash(t, T):
    v = int(255 * (1 - t / T) ** 0.5)
    return Image.new('RGB', (W, H), (v, v, v)) if v > 0 else Image.new('RGB', (W, H), NAVY)

scenes = [
    (s_hook, 3.0),
    (s_3d, 8.0),
    (s_before('real-2', '머리카락 엉킨 트랩', '01'), 2.2),
    (s_before('real-3', '그 아래 숨은 누런 때', '02', 'surprised', '으악!'), 2.2),
    (flash, 0.2),
    (s_pair('01', '트랩', 'real-2', 'BEFORE', '머리카락이 칭칭', 0, False), 1.5),
    (s_pair('01', '트랩', 'real-5', 'AFTER', '빼서 닦으면 새것처럼', 0, True), 1.8),
    (s_pair('02', '배수구 속', 'real-3', 'BEFORE', '누런 때가 냄새의 범인', 1, False), 1.5),
    (s_pair('02', '배수구 속', 'real-4', 'AFTER', '맑은 물 = 냄새 마개', 1, True), 1.8),
    (s_pair('03', '마무리', 'real-1', 'BEFORE', '머리카락만 빼던 그때', 2, False), 1.5),
    (s_pair('03', '마무리', 'real-6', 'AFTER', '30분이면 이렇게', 2, True), 1.8),
    (flash, 0.2),
    (s_end, 3.8),
]

total = sum(T for _, T in scenes)
# ---------- sound: soft beat + whoosh at each cut ----------
SR = 44100; n = int((total + 0.3) * SR); a = np.zeros(n)
bpm = 100; beat = 60 / bpm
tt = np.arange(int(0.25 * SR)) / SR
kick = np.sin(2 * np.pi * (55 + 90 * np.exp(-tt * 30)) * tt) * np.exp(-tt * 14) * 0.5
hat_t = np.arange(int(0.05 * SR)) / SR
rng = np.random.default_rng(1)
hat = rng.standard_normal(len(hat_t)) * np.exp(-hat_t * 90) * 0.08
k = 0.0
while k < total:
    i = int(k * SR); a[i:i + len(kick)] += kick[:max(0, min(len(kick), n - i))]
    j = int((k + beat / 2) * SR); a[j:j + len(hat)] += hat[:max(0, min(len(hat), n - j))]
    k += beat
wl = int(0.35 * SR); wt = np.arange(wl) / wl
noise = rng.standard_normal(wl)
from numpy.fft import rfft, irfft
whoosh = noise * np.sin(np.pi * wt) ** 2 * 0.25
cut = 0.0
for _, T in scenes[:-1]:
    cut += T
    i = int((cut - 0.2) * SR)
    if 0 <= i < n - wl: a[i:i + wl] += whoosh
a = a / max(1e-6, np.abs(a).max()) * 0.6
fade = int(0.8 * SR); a[-fade:] *= np.linspace(1, 0, fade)
with wave.open('sfx.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((a * 32767).astype(np.int16).tobytes())

proc = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                         '-i', 'sfx.wav', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k',
                         '-shortest', '-movflags', '+faststart', os.environ.get('OUT','욕실배수구_릴스_v2.mp4')], stdin=subprocess.PIPE)

for fn, T in scenes:
    for k in range(int(round(T * FPS))):
        proc.stdin.write(fn(k / FPS, T).tobytes())
proc.stdin.close(); proc.wait()
print('done', total)
