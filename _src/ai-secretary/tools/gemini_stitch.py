# 제미나이 그림 조각 4장(476x666, 952px 덮개 기준: 왼위·오른위·왼아래·오른아래) → 흰 배경 투명 PNG
# 사용: python3 gemini_stitch.py 출력.png 조각1 조각2 조각3 조각4
import sys
from collections import deque
import numpy as np
from PIL import Image, ImageFilter
out, *tiles = sys.argv[1:]
t = [Image.open(p).convert('RGB').resize((476, 666), Image.LANCZOS) for p in tiles]
c = Image.new('RGB', (952, 952), 'white')
c.paste(t[0], (0, 0)); c.paste(t[1], (476, 0))
c.paste(t[2].crop((0, 0, 476, 286)), (0, 666)); c.paste(t[3].crop((0, 0, 476, 286)), (476, 666))
a = np.array(c).astype(int); h, w, _ = a.shape
white = a.min(axis=2) > 248  # 셔츠(흰색 230~245)가 지워지지 않게 배경(255)만
mask = np.zeros((h, w), bool); q = deque()
for x in range(w):
    for y in (0, h - 1):
        if white[y, x] and not mask[y, x]: mask[y, x] = True; q.append((y, x))
for y in range(h):
    for x in (0, w - 1):
        if white[y, x] and not mask[y, x]: mask[y, x] = True; q.append((y, x))
while q:
    y, x = q.popleft()
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        ny, nx = y + dy, x + dx
        if 0 <= ny < h and 0 <= nx < w and white[ny, nx] and not mask[ny, nx]:
            mask[ny, nx] = True; q.append((ny, nx))
alpha = Image.fromarray(np.where(mask, 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2))
rgba = c.convert('RGBA'); rgba.putalpha(alpha)
rgba = rgba.crop(rgba.getbbox()); rgba.save(out); print(out, rgba.size)
