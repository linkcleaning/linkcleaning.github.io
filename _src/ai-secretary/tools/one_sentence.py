#!/usr/bin/env python3
"""살림 블로그 본문 '한 문장 한 줄' 맞추기 (대표님 12/11 "글이 끝나는 부분을 다음 줄로 가는 것도 안 되어 있고").
사용: python3 one_sentence.py ai-secretary/data/homepan.json [id ...]  — id 없으면 아직 발행일이 안 된 글 + revise 본문 전부.
표(|), 소제목(#), 그림([그림), 목록(-, ✔, 숫자.) 줄의 '머리'는 그대로 두고, 일반 문장 줄만 문장 끝(. ? ! 다음 공백)에서 나눈다."""
import json, re, sys, datetime
SKIP = ('|', '#', '[그림', '(참고', '> ')
GREET = '안녕하세요. 살림하는 아빠의 살림기록소입니다.'
def split_line(l):
    s = l.strip()
    if not s or s.startswith(SKIP) or s == GREET: return [l]
    parts, cur, i, bang, hl = [], '', 0, False, False
    while i < len(s):
        if s.startswith('!!', i): bang = not bang; cur += '!!'; i += 2; continue
        if s.startswith('==', i): hl = not hl; cur += '=='; i += 2; continue
        ch = s[i]; cur += ch; i += 1
        if ch in '.?!' and not bang and not hl:
            j = i
            quoted = False
            while j < len(s) and s[j] in '"”’)]': cur += s[j]; j += 1; quoted = True
            nxt = s[j+1:].split(' ')[0] if j + 1 < len(s) else ''
            emoji_only = nxt and not re.search(r'[가-힣A-Za-z0-9=!*\[(“"‘]', nxt)
            if quoted or emoji_only:
                i = j; continue
            label = re.fullmatch(r'(?:[-•✔]\s*)?(?:\d+|Q\d*|A)\.', cur.strip())
            if not label and j < len(s) and s[j] == ' ' and j + 1 < len(s) and not s[j+1].isdigit():
                parts.append(cur.strip()); cur = ''; i = j + 1; continue
            i = j
    if cur.strip(): parts.append(cur.strip())
    return parts if len(parts) > 1 else [l]
def fix(body):
    out = []
    for l in body.split('\n'): out += split_line(l)
    return '\n'.join(out)
if __name__ == '__main__':
    p = sys.argv[1]; ids = set(sys.argv[2:]); d = json.load(open(p))
    today = datetime.date.today().isoformat(); n = 0
    for x in d['items']:
        targets = []
        if (ids and x['id'] in ids) or (not ids and x['date'] >= today): targets.append(x)
        for t in targets:
            nb = fix(t['body']);  n += nb != t['body']; t['body'] = nb
        if 'revise' in x:
            nb = fix(x['revise']['body']); n += nb != x['revise']['body']; x['revise']['body'] = nb
    json.dump(d, open(p, 'w'), ensure_ascii=False, indent=1); print('고친 글', n)
