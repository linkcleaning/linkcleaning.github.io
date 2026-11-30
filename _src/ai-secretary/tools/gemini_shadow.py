# 제미나이 캐릭터 PNG 발밑의 흰 그림자 → 반투명 회색 그림자(아래 14%만). 사용: python3 gemini_shadow.py a.png b.png
import sys, numpy as np
from collections import deque
from PIL import Image
for f in sys.argv[1:]:
    im=Image.open(f).convert('RGBA'); a=np.array(im).astype(int); h,w,_=a.shape
    light=(a[:,:,:3].min(axis=2)>200)
    seen=np.zeros((h,w),bool); q=deque()
    for y in range(h):
        for x in range(w):
            if a[y,x,3]<20: seen[y,x]=True; q.append((y,x))
    reg=np.zeros((h,w),bool); ymin=int(h*0.86)
    while q:
        y,x=q.popleft()
        for dy,dx in ((1,0),(-1,0),(0,1),(0,-1)):
            ny,nx=y+dy,x+dx
            if ymin<=ny<h and 0<=nx<w and not seen[ny,nx] and light[ny,nx]:
                seen[ny,nx]=True; reg[ny,nx]=True; q.append((ny,nx))
    lum=a[:,:,:3].mean(axis=2)
    alpha=np.clip((250-lum)*2.2,0,160)
    a[reg,0]=a[reg,1]=a[reg,2]=40; a[reg,3]=alpha[reg]
    Image.fromarray(a.astype('uint8')).save(f); print(f, reg.sum())
