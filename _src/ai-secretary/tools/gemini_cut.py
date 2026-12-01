# 제미나이 그림 한 장(흰 배경) → 배경 투명 PNG + 발밑 반투명 그림자 + (선택) 앞치마 가슴에 링크클린 로고
# 사용: python3 gemini_cut.py 입력.png 출력.png [logo]
import sys
from collections import deque
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
from scipy import ndimage
src, out = sys.argv[1], sys.argv[2]; put_logo = len(sys.argv) > 3
c = Image.open(src).convert('RGB'); a = np.array(c).astype(int); h, w, _ = a.shape
white = a.min(axis=2) > 248
mask = np.zeros((h, w), bool); q = deque()
for x in range(w):
    for y in (0, h - 1):
        if white[y, x]: mask[y, x] = True; q.append((y, x))
for y in range(h):
    for x in (0, w - 1):
        if white[y, x] and not mask[y, x]: mask[y, x] = True; q.append((y, x))
while q:
    y, x = q.popleft()
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        ny, nx = y + dy, x + dx
        if 0 <= ny < h and 0 <= nx < w and white[ny, nx] and not mask[ny, nx]: mask[ny, nx] = True; q.append((ny, nx))
alpha = np.where(mask, 0, 255).astype('uint8')
# 발밑 그림자: 아래 18% 안의 밝은 회색(배경과 이어진)을 반투명 회색으로
light = a.min(axis=2) > 200; ymin = int(h * 0.82)
reg = np.zeros((h, w), bool); seen = mask.copy(); q = deque(zip(*np.nonzero(mask)))
while q:
    y, x = q.popleft()
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        ny, nx = y + dy, x + dx
        if ymin <= ny < h and 0 <= nx < w and not seen[ny, nx] and light[ny, nx]:
            seen[ny, nx] = True; reg[ny, nx] = True; q.append((ny, nx))
lum = a.mean(axis=2); rgba = np.dstack([a, alpha]).astype(int)
rgba[reg, :3] = 40; rgba[reg, 3] = np.clip((250 - lum[reg]) * 2.2, 0, 160)
im = Image.fromarray(rgba.astype('uint8'), 'RGBA')
al = im.split()[3].filter(ImageFilter.GaussianBlur(0.8)); im.putalpha(al)
if put_logo:
    import os
    root = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..'))
    logo = Image.open(os.path.join(root, 'ai-secretary/data/char/linkclean/00-logo.jpg')).convert('RGBA')
    lw, lh = logo.size; m = Image.new('L', (lw, lh), 0); ImageDraw.Draw(m).ellipse((30, 30, lw - 30, lh - 30), fill=255)
    logo.putalpha(m); logo = logo.crop((30, 30, lw - 30, lh - 30))
    dark = (a.max(axis=2) < 75); dark[:int(h * 0.45)] = False; dark[int(h * 0.85):] = False
    lab, n = ndimage.label(dark); k = int(np.argmax(ndimage.sum(dark, lab, range(1, n + 1)))) + 1
    ys, xs = np.nonzero(lab == k); top = ys.min(); bot = ys.max()
    y = top + int((bot - top) * 0.28); r = np.nonzero(lab[y] == k)[0]
    cx = int((r.min() + r.max()) / 2); bw = r.max() - r.min()
    size = int(min(w * 0.066, max(w * 0.058, bw * 0.45)))
    if len(sys.argv) > 5: cx, y = int(sys.argv[4]), int(sys.argv[5])
    lg = logo.resize((size, size), Image.LANCZOS)
    sh = Image.new('RGBA', (size + 10, size + 10), (0, 0, 0, 0)); ImageDraw.Draw(sh).ellipse((5, 7, size + 5, size + 7), fill=(0, 0, 0, 110)); sh = sh.filter(ImageFilter.GaussianBlur(2))
    im.alpha_composite(sh, (cx - size // 2 - 5, y - size // 2 - 5)); im.alpha_composite(lg, (cx - size // 2, y - size // 2))
    print('logo at', cx, y, size)
im = im.crop(im.getbbox()); im.save(out); print(out, im.size)
