#!/usr/bin/env python3
"""네이버 검색광고 키워드도구로 월 검색수 조회 (12/15 연결).

키는 대표님 PC C:\\Users\\han08\\salim-blog\\naver-keys.txt 에만 있다.
근무 때 device_stage_files 로 받아 /mnt/user-data/uploads/salim-blog/naver-keys.txt 를 읽는다.
⚠️ 키 값을 화면·보고·저장소에 절대 쓰지 않는다. 이 파일에도 키를 넣지 않는다.

사용: python3 kw_volume.py 제주입주청소 제주후드청소 [--keys 경로] [--n 15]
출력: 키워드 / PC / 모바일 / 합계 / 경쟁  (합계 큰 순)
"""
import sys, time, hmac, hashlib, base64, json, urllib.request, urllib.parse, argparse

DEFAULT_KEYS = '/mnt/user-data/uploads/salim-blog/naver-keys.txt'


def load_keys(path):
    kv = {}
    for line in open(path, encoding='utf-8-sig'):
        if '=' in line:
            a, b = line.split('=', 1)
            kv[a.strip()] = b.strip()
    return kv


def num(v):
    return 5 if isinstance(v, str) else int(v)  # '< 10' 은 5로 본다


def query(kv, hints):
    path = '/keywordstool'
    ts = str(int(time.time() * 1000))
    sig = base64.b64encode(hmac.new(kv['SECRET_KEY'].encode(), f'{ts}.GET.{path}'.encode(), hashlib.sha256).digest()).decode()
    url = 'https://api.searchad.naver.com' + path + '?' + urllib.parse.urlencode(
        {'hintKeywords': ','.join(h.replace(' ', '') for h in hints[:5]), 'showDetail': '1'})
    req = urllib.request.Request(url, headers={'X-Timestamp': ts, 'X-API-KEY': kv['ACCESS_LICENSE'],
                                               'X-Customer': kv['CUSTOMER_ID'], 'X-Signature': sig})
    return json.load(urllib.request.urlopen(req, timeout=20))['keywordList']


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('hints', nargs='+')
    ap.add_argument('--keys', default=DEFAULT_KEYS)
    ap.add_argument('--n', type=int, default=15)
    a = ap.parse_args()
    rows = query(load_keys(a.keys), a.hints)
    rows.sort(key=lambda x: -(num(x['monthlyPcQcCnt']) + num(x['monthlyMobileQcCnt'])))
    print('키워드\tPC\t모바일\t합계\t경쟁')
    for x in rows[:a.n]:
        t = num(x['monthlyPcQcCnt']) + num(x['monthlyMobileQcCnt'])
        print(f"{x['relKeyword']}\t{x['monthlyPcQcCnt']}\t{x['monthlyMobileQcCnt']}\t{t}\t{x.get('compIdx','')}")


if __name__ == '__main__':
    main()
