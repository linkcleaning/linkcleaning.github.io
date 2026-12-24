#!/usr/bin/env python3
"""📸 현장 사진 한글 파일명 붙이기 (대표님 12/24 '현장 후기 글 틀' — "[실제 현장 사진 3~5장 + 한글 파일명] 이건 사진을 찾아서라도 해결")

사진함 사진은 20261129-1353-01.jpg 같은 숫자 이름이라 네이버·구글이 사진 내용을 모른다.
초안에 쓴 사진함 사진을 글별 폴더로 복사하면서 내용 단어로 이름을 바꾸고, 초안의 사진 주소도 바꾼다.
  예) photobox/20260707-2124-03.jpg → blogphotos/2026-12-24-blog/02-삼양동-제빙기-청소-얼음통-작업전.jpg
같은 사진을 복사하는 것이라 git 저장 용량은 늘지 않는다(내용이 같으면 한 번만 저장).

사용:  python3 ko_photo_names.py ai-secretary/data/draft-queue.json 글id
  - 사진마다 name 칸이 있으면 그 이름을 쓰고, 없으면 [동]-[서비스]-[사진 설명 앞부분]-[작업전|작업후] 로 만든다.
  - 대표이미지·상담 카드(blogimg/)는 그대로 둔다(이미 내용 이름).
"""
import json, os, re, shutil, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))  # 저장소 맨 위
BASE = 'https://linkcleaning.github.io/'
REGION = r'^(제주시?|서귀포시?|애월|조천|구좌|한림|한경|대정|안덕|남원|표선|성산|중문)\s*'


def clean(s, n):
    s = re.sub(r'\([^)]*\)', '', s or '')
    s = re.sub(r'[^0-9가-힣A-Za-z ]', ' ', s)
    w = [x for x in s.split() if x not in ('작업', '전', '후', '같은', '자리', '사진', '실제', '현장')]
    out = []
    for x in w:  # 낱말 중간에서 자르지 않는다
        if len('-'.join(out + [x])) > n: break
        out.append(x)
    return '-'.join(out)


def stage_of(cap):
    c = cap or ''
    if re.search(r'작업\s*후|청소\s*후|^후\b|After', c): return '작업후'
    if re.search(r'작업\s*전|청소\s*전|^전\b|Before', c): return '작업전'
    return ''


def main(path, pid):
    d = json.load(open(path))
    x = next((i for i in d['items'] if i['id'] == pid), None)
    if not x: sys.exit(f'글 {pid} 없음')
    dong = x.get('dong') or ''
    svc = re.sub(REGION, '', x.get('mainKw') or x.get('keyword') or '').strip()
    svc = re.sub(r'^' + re.escape(dong) + r'\s*', '', svc) if dong else svc
    out_dir = os.path.join('ai-secretary', 'data', 'blogphotos', pid)
    os.makedirs(os.path.join(ROOT, out_dir), exist_ok=True)
    used, changed = set(), 0
    for k, p in enumerate(x.get('photos') or [], 1):
        if not isinstance(p, dict) or 'photobox/' not in p.get('url', ''): continue
        src_rel = p['url'].replace(BASE, '')
        src = os.path.join(ROOT, src_rel)
        if not os.path.exists(src): print('  ✗ 사진 없음', src_rel); continue
        name = p.get('name') or '-'.join(filter(None, [dong, clean(svc, 14), clean(p.get('caption'), 16), stage_of(p.get('caption'))]))
        name = re.sub(r'-+', '-', name).strip('-') or '현장'
        fn = f'{k:02d}-{name}.jpg'
        while fn in used: fn = fn.replace('.jpg', '-2.jpg')
        used.add(fn)
        shutil.copyfile(src, os.path.join(ROOT, out_dir, fn))
        p.setdefault('orig', src_rel)
        p['url'] = BASE + out_dir + '/' + fn
        changed += 1
        print(f'  ✓ 사진 {k}: {os.path.basename(src_rel)} → {fn}')
    x['koNames'] = True
    json.dump(d, open(path, 'w'), ensure_ascii=False, indent=1)
    print(f'한글 파일명 {changed}장 — {pid}')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
