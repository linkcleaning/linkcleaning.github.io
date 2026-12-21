#!/usr/bin/env python3
"""📷 사진함 앨범 → photobox 가져오기 (12/21 대표님 승인: 200~300장씩 나눠 저장, 묶음마다 중간 저장)

쓰는 법:
  python3 _src/ai-secretary/tools/photo_import.py --staged "/mnt/user-data/uploads/링크클린 사진함/앨범" \
      --listing listing.json [--limit 300]
  listing.json = device_list_dir 결과의 entries(이름·mtimeMs) — 원본 경로·수정 시각 기록용.

하는 일(사진 1장마다):
  1. EXIF 촬영 시각·GPS 읽기 → GPS 로 동 이름(제주 행정동·읍면 경계 models/jeju_dong.geojson). 제주 밖이면 도시 이름.
     GPS 가 없으면 dong 비움(검사기는 이때 시·읍·면 대체 허용).
  2. 촬영 날짜(MM-DD)로 icloud배분 표의 업체·현장을 찾음. 표에 없으면 brand "미정".
  3. 방향 바로잡기 → 긴 변 1600px → 얼굴 자동 흐림(YuNet) → EXIF·위치 전부 지우고 jpg 85 저장.
     ⚠️ 주소·번지·좌표는 어디에도 남기지 않는다(동 이름만).
  4. 같은 현장에서 거의 같은 사진(차이 해시 거리 ≤ 5)은 skipped "비슷한 사진".
  5. 묶음 끝에 photobox.json·photo-index.json 저장(중간 저장).
  6. 확인용 밑그림(contact sheet)을 /tmp/photo_review/ 에 — 얼굴 흐림 자리는 빨간 네모. 사람이 눈으로 보고
     번호판·간판·서류가 보이면 --mask 로 다시 가리거나 --skip 으로 뺀다.
"""
import argparse, json, os, re, sys, datetime, glob
from pathlib import Path
import numpy as np
import cv2
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[3]
DATA = ROOT / 'ai-secretary' / 'data'
PB = DATA / 'photobox.json'
IDX = DATA / 'photo-index.json'
OUT = DATA / 'photobox'
MODELS = Path(__file__).resolve().parent / 'models'
ALBUM = 'C:\\Users\\han08\\Downloads\\링크클린 사진함\\앨범\\'

# icloud배분 표(photobox.json) 를 날짜 → (brand, site) 로
def date_map(pb):
    m = {}
    for brand in ('링크클린', '이케이클린'):
        for r in pb['icloud배분'].get(brand, []):
            for d in re.findall(r'\d\d-\d\d', r['date']):
                m[d] = (brand, r['site'])
            if '~' in r['date'] and '월' in r['date']:  # "08~10월"
                a, b = re.findall(r'(\d\d)', r['date'])[:2]
                for mo in range(int(a), int(b) + 1):
                    m.setdefault(f'{mo:02d}-*', (brand, r['site']))
    return m

def lookup(m, mmdd):
    if mmdd in m: return m[mmdd]
    return m.get(mmdd[:2] + '-*', ('미정', '현장'))

_polys = None
def dong_of(lat, lon):
    global _polys
    from shapely.geometry import shape, Point
    if _polys is None:
        g = json.load(open(MODELS / 'jeju_dong.geojson'))
        _polys = [(f['properties']['adm_nm'].split()[-1], f['properties']['sggnm'], shape(f['geometry'])) for f in g['features']]
    p = Point(lon, lat)
    for nm, sgg, poly in _polys:
        if poly.contains(p): return nm, sgg
    if 33.0 < lat < 33.7 and 126.0 < lon < 127.0: return '', '제주'
    try:
        import reverse_geocoder as rg
        r = rg.search([(lat, lon)], verbose=False)[0]
        return '', {'Tokyo': '도쿄'}.get(r['admin1'], r['name'])
    except Exception:
        return '', ''

def gps(ex):
    g = ex.get_ifd(0x8825)
    if not g or 2 not in g or 4 not in g: return None
    f = lambda t: float(t[0]) + float(t[1]) / 60 + float(t[2]) / 3600
    lat, lon = f(g[2]), f(g[4])
    if g.get(1) == 'S': lat = -lat
    if g.get(3) == 'W': lon = -lon
    return lat, lon

def dhash(img):
    s = cv2.resize(cv2.cvtColor(img, cv2.COLOR_BGR2GRAY), (9, 8))
    return int(''.join('1' if b else '0' for b in (s[:, 1:] > s[:, :-1]).flatten()), 2)

_det = None
def faces(img):
    global _det
    h, w = img.shape[:2]
    if _det is None:
        _det = cv2.FaceDetectorYN.create(str(MODELS / 'face_yunet_2023mar.onnx'), '', (w, h), 0.6, 0.3, 5000)
    _det.setInputSize((w, h))
    _, f = _det.detect(img)
    return [] if f is None else [tuple(int(v) for v in r[:4]) for r in f]

def blur_boxes(img, boxes, pad=0.35):
    h, w = img.shape[:2]
    for x, y, bw, bh in boxes:
        px, py = int(bw * pad), int(bh * pad)
        x0, y0, x1, y1 = max(0, x - px), max(0, y - py), min(w, x + bw + px), min(h, y + bh + py)
        roi = img[y0:y1, x0:x1]
        if roi.size:
            k = max(31, (max(x1 - x0, y1 - y0) // 2) | 1)
            img[y0:y1, x0:x1] = cv2.GaussianBlur(cv2.resize(cv2.resize(roi, (8, 8)), (x1 - x0, y1 - y0), interpolation=cv2.INTER_NEAREST), (k, k), 0)
    return img

def build_index(pb):
    idx = {}
    for it in pb['items']:
        if it.get('skipped') or it.get('kind', 'site') != 'site': continue
        sid = it.get('site') or it.get('group') or '기타'
        r = idx.setdefault(sid, {'site': sid, 'brand': it.get('brand', '미정'), 'group': it.get('group', ''),
                                 'dong': it.get('dong', ''), 'area': it.get('area', ''), 'shot': it.get('shot', it.get('at', ''))[:10],
                                 'total': 0, 'left': 0, 'posts': []})
        r['total'] += 1
        u = it.get('usedBy') or []
        if not u: r['left'] += 1
        for p in u:
            p = p.split('(')[0]
            if p not in r['posts']: r['posts'].append(p)
    rows = sorted(idx.values(), key=lambda r: (-r['left'], r['shot']))
    for r in rows:
        r['posts'].sort(); r['lastPost'] = r['posts'][-1] if r['posts'] else ''
    return {'_설명': '현장별 사진 요약 — 블로그 근무는 left(안 쓴 사진)가 10장 이상이고 lastPost 가 가장 오래된(없으면 먼저) 현장부터 고른다. 같은 현장 글은 30일에 2편까지(BLOG_DRAFT.md). photo_import.py·블로그 근무가 매번 다시 만든다.',
            'updated': datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).strftime('%Y-%m-%d %H:%M'),
            'sites': rows}

def save(pb):
    json.dump(pb, open(PB, 'w'), ensure_ascii=False, indent=1)
    json.dump(build_index(pb), open(IDX, 'w'), ensure_ascii=False, indent=1)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--staged', required=True)
    ap.add_argument('--listing')
    ap.add_argument('--limit', type=int, default=300)
    ap.add_argument('--index-only', action='store_true')
    a = ap.parse_args()
    pb = json.load(open(PB))
    if a.index_only:
        save(pb); print('photo-index.json 다시 만듦'); return
    mt = {}
    if a.listing:
        for e in json.load(open(a.listing)): mt[e['name']] = e.get('mtimeMs')
    done = {it.get('orig') or it['src'] for it in pb['items']}
    dm = date_map(pb)
    hashes = {}
    for it in pb['items']:
        if it.get('hash') and it.get('site'): hashes.setdefault(it['site'], []).append(int(it['hash'], 16))
    OUT.mkdir(exist_ok=True)
    rv = Path('/tmp/photo_review'); rv.mkdir(exist_ok=True)
    files = sorted(f for f in glob.glob(os.path.join(a.staged, '*')) if f.lower().endswith(('.jpg', '.jpeg', '.png', '.heic', '.webp')))
    n = added = skipped = 0
    for f in files:
        name = os.path.basename(f); src = ALBUM + name
        if src in done: continue
        if n >= a.limit: break
        n += 1
        try:
            im = Image.open(f); ex = im.getexif()
            shot = (ex.get_ifd(0x8769).get(36867) or ex.get(306) or '')
            if not shot:
                m = re.match(r'(\d{4})-(\d\d)-(\d\d)_(\d\d)(\d\d)(\d\d)', name)
                shot = f'{m[1]}:{m[2]}:{m[3]} {m[4]}:{m[5]}:{m[6]}' if m else ''
            g = gps(ex)
            im = ImageOps.exif_transpose(im).convert('RGB')
        except Exception as e:
            pb['items'].append({'src': '', 'orig': src, 'mtimeMs': mt.get(name), 'skipped': f'못 읽음: {e}'}); skipped += 1; continue
        dt = shot[:10].replace(':', '-') if shot else ''
        if dt[5:] in ('07-12', '11-27'):  # 12/18 에 icloud-*.jpg 로 이미 가져온 현장
            pb['items'].append({'src': '', 'orig': src, 'mtimeMs': mt.get(name), 'skipped': '이미 가져온 현장(12/18 icloud 7/12·11/27)'}); skipped += 1; continue
        brand, sitename = lookup(dm, dt[5:]) if dt else ('미정', '현장')
        dong, area = dong_of(*g) if g else ('', '')
        if dt[5:] == '11-19': area = area or '도쿄'
        sid = f"{dt} {dong or area or '위치없음'}"
        im.thumbnail((1600, 1600))
        img = cv2.cvtColor(np.array(im), cv2.COLOR_RGB2BGR)
        h = dhash(img)
        if any(bin(h ^ o).count('1') <= 5 for o in hashes.get(sid, [])):
            pb['items'].append({'src': '', 'orig': src, 'mtimeMs': mt.get(name), 'skipped': '비슷한 사진'}); skipped += 1; continue
        hashes.setdefault(sid, []).append(h)
        fb = faces(img)
        if fb: img = blur_boxes(img, fb)
        hm = (shot[11:16].replace(':', '') if len(shot) >= 16 else '0000')
        base = f"{dt.replace('-', '')}-{hm}"
        k = 1
        while (OUT / f'{base}-{k:02d}.jpg').exists(): k += 1
        out = OUT / f'{base}-{k:02d}.jpg'
        cv2.imwrite(str(out), img, [cv2.IMWRITE_JPEG_QUALITY, 85])  # EXIF 없이 새로 씀
        prev = img.copy()
        for x, y, bw, bh in fb: cv2.rectangle(prev, (x, y), (x + bw, y + bh), (0, 0, 255), 6)
        cv2.imwrite(str(rv / out.name), cv2.resize(prev, (prev.shape[1] * 300 // max(prev.shape[:2]), prev.shape[0] * 300 // max(prev.shape[:2]))))
        item = {'src': f'ai-secretary/data/photobox/{out.name}', 'orig': src, 'mtimeMs': mt.get(name), 'kind': 'site',
                'brand': brand, 'group': f"{sitename}({int(dt[5:7])}/{int(dt[8:10])})" if dt else sitename,
                'site': sid, 'dong': dong, 'area': area, 'stage': '', 'note': '', 'shot': dt, 'hash': f'{h:016x}',
                'at': datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).strftime('%Y-%m-%d %H:%M'),
                'from': 'iCloud 앨범', 'usedBy': []}
        if fb: item['masked'] = f'얼굴 {len(fb)}'
        pb['items'].append(item); added += 1
    save(pb)
    print(f'처리 {n} · 추가 {added} · 건너뜀 {skipped}')

if __name__ == '__main__':
    main()
