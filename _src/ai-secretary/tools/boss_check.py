#!/usr/bin/env python3
"""🧑‍⚖️ 대표님 지적 검사기 — 대표님이 한 번이라도 지적한 것을 '기계로' 다시 검사한다.
대표님 12/11 23:05: "매번 내가 점검하듯 무엇이 잘못이네를 말하는 게 짜증 난다."
→ 글을 저장·발행하기 전에 반드시 이 검사를 돌리고, 하나라도 ✗ 이면 고친 뒤 다시 돌린다. ✗ 가 남은 글은 발행 금지.
사용:  python3 boss_check.py --title "제목" --body 본문.txt [--kind salim|linkclean|ek|threads] [--images N] [--cover 표지.png]
       python3 boss_check.py --homepan ai-secretary/data/homepan.json [--id ID]   (살림 대기 글 전부)
🔤 12/16 글부터 kiwipiepy 로 메인 키워드가 본문에 있는지·같은 말 과다 반복을 함께 본다(pip install --break-system-packages kiwipiepy).
새 지적이 생기면 RULES 에 한 줄 추가한다(날짜·대표님 말 그대로)."""
import re, sys, json, argparse, os
sys.path.insert(0, os.path.dirname(__file__))
from one_sentence import split_line
EMO = re.compile('[\U0001F300-\U0001FAFF☀-➿⬀-⯿]')
def check(title, body, kind='salim', images=None, keyword=None, keyword2=None):
    E = []
    if kind == 'salim' and not keyword: E.append('황금 키워드(keyword) 없음 — 자동완성에서 실제 검색어를 확인해 keyword 칸에 넣기(12/11 "제목을 제대로")')
    if kind == 'salim' and not keyword2: E.append('두 번째 검색어(keyword2) 없음 — 쭌쭌맘 틀·CORE 2번 "검색창에 그대로 치는 말 2개" (A와 B)')
    # 12/18 검수실: 앞 낱말 반복 금지와 맞춤 — 두 번째 검색어는 붙어 있지 않아도 낱말이 모두 제목에 있으면 통과("귤 보관온도" → "귤 보관법과 보관온도")
    if keyword2 and keyword2 not in title and not all(w in title for w in keyword2.split()): E.append(f'제목에 두 번째 검색어 "{keyword2}" 없음')
    if keyword and not title.strip().startswith(keyword): E.append(f'제목이 황금 키워드 "{keyword}"로 시작하지 않음 — 12/10 핵심 검색어는 맨 앞')
    t = title.strip(); first = t.split(' ')[0]
    # 제목 (12/8 쉼표 금지, 12/10 황금 키워드 단순·앞, 25자)
    if ',' in t: E.append('제목에 쉼표(,) — 12/8 "키워드 뒤에 쉼표 안 된다"')
    if '!' in t or '！' in t: E.append('제목에 느낌표(!) — 12/14 대표님 제목 규칙')
    if re.search(r'1\s?2\s?년', t): E.append('제목에 "12년" — 12/12 대표님 "본문에는 잠깐 넣지만 제목에는 넣지 말자"')
    if len(t) > 25: E.append(f'제목 {len(t)}자 — 25자 안쪽(12/10 황금 키워드는 단순하게)')
    if re.search(r'폴리셔|추출기|장비|북카페|안내센터', t): E.append('제목에 장비·건물 묘사 — 12/10 "검색창에 그대로 치는 말"')
    L = body.split('\n')
    # 한 문장 한 줄 (12/7, 12/11)
    multi = [l for l in L if len(split_line(l)) > 1]
    if multi: E.append(f'한 줄에 두 문장 {len(multi)}곳 — 12/11 "끝나는 부분을 다음 줄로" (예: {multi[0][:30]}…)')
    if kind in ('salim',):
        h2 = [l for l in L if l.startswith('## ')]; h3 = [l for l in L if l.startswith('### ')]
        if len(h2) < 3: E.append('큰 소제목(##) 3개 미만 — 12/11 큰 글씨')
        noemo = [l for l in h2 if not EMO.search(l)]
        if noemo: E.append(f'이모지 없는 큰 소제목 {len(noemo)}개 — 12/11 "이모티콘도 넣어서" ({noemo[0][:20]})')
        if len(h3) < 2: E.append('중간 소제목(###) 2개 미만 — 12/11 중간 글씨')
        if body.count('!!') < 6 or '==' not in body: E.append('초록 강조(!!)·형광펜(==) 부족 — 문단마다 하나')
        _b = body.split('\n', 1)[1] if body.startswith('(광고)') else body  # 쇼핑커넥트 글은 첫 줄 대가성 문구 다음이 인사(HOMEPAN 12/13)
        if not _b.startswith('안녕하세요. 살림하는 아빠의 살림기록소입니다.'): E.append('고정 인사로 시작 안 함')
        last = [l for l in L if l.strip() and not l.startswith(('#', '(참고', '※'))]
        # (12/18 삭제: '마지막 편 가르기 질문' 요구는 12/14 대표님 '글 끝 유도 질문 금지'와 부딪혀 뺌)
    if re.search(r'저도 (처음|예전|해 ?봤)|제가 해 ?보니|우리 집은 (해|써) ?보니', body): E.append('지어낸 경험담 의심 — 확인된 사실만(11/30)')
    if kind in ('linkclean', 'ek') and re.search(r'청소 ?12년', body) and body.count('현장') < 2: E.append('누구나 아는 팁에 "청소 12년" — 11/30 "오히려 창피"')
    if kind in ('linkclean', 'ek', 'salim'):
        for i, l in enumerate(L):
            if l.startswith(('## ', '### ')) and ('순서' in l or '단계' in l):
                nxt = [x for x in L[i+1:i+8] if x.strip() and not x.startswith('[')]
                if not any(re.match(r'^\s*(\d+[.)]|첫째|①|\|\s*\d)', x) for x in nxt):
                    E.append(f'순서 소제목 아래 번호 순서가 없음 — 12/11 "정확한 내용을 순서대로" ({l[:20]})')
    if kind in ('linkclean', 'ek') and re.search(r'입주청소|이사청소|준공청소', title + body) and re.search(r'어디까지', title + body) and '|' not in body:
        E.append('"어디까지" 글인데 범위 표 없음 — MOVEIN_BANK 2번 표 + 우리 기준 넣기')
    if '[확인 필요' in (body or ''): E.append('[확인 필요] 표시가 본문에 남음 — 대표님 12/17 수호자: 확인 후 지우거나 그 문장을 빼야 발행 가능')
    if re.search(r'\[(명함|스마트플레이스|지도|사진:|이미지)[^\]]*\]', body): E.append('자리표시 문구([명함 이미지 · 스마트플레이스 지도] 같은 대괄호)가 본문에 남음 — 12/14 대표님 캡처: 발행된 글에 그대로 보임. 지울 것(지도는 placeMap:true 로 어사이드가 넣음)')
    _last=[l.strip() for l in body.split('\n') if l.strip() and not l.strip().startswith(('[','※','👉','(광고)','##'))]
    _q=[l for l in _last[-8:] if re.search(r'[?？]\s*[👇👆🙋😊🤔]*\s*$', l) and re.search(r'여러분|너네|너넨|파예요|파인가요|편이에요|어떻게 하세요|하시나요', l)]
    if _q or (_last and re.search(r'[?？]\s*[👇👆🙋😊🤔]*\s*$', _last[-1])): E.append('글 끝 유도 질문 — 12/14 대표님 개편 CHANNELS.md: 끝 질문 금지, 정리 한 줄로 끝내기')
    if re.search(r'(?m)^\s*#[^#\s]', body): E.append('본문에 #해시태그 줄 — 12/14 대표님 "바꿔라": 태그는 tags 칸(네이버 태그 입력란)에만')
    # 🤖 12/18 대표님 "네이버 AI에 최대한 뜰 수 있게" — AI_SEARCH_PLAYBOOK 2-2 + 브랜드 문단(AI 브리핑은 글 전체가 아니라 문단을 인용, 업체 이름이 든 문단이 인용되면 이름도 같이 나옴)
    _hs = [l for l in L if l.startswith(('## ', '### '))]
    _qh = sum(1 for l in _hs if re.search(r'[?？]\s*$', re.sub(r'[\U0001F300-\U0001FAFF\u2600-\u27BF]', '', l).strip()))
    if kind in ('linkclean', 'ek', 'salim') and _hs and 0 < _qh < 2: E.append(f'질문형 소제목 {_qh}개 — STANDARD 2번(2027-06까지 고정): Q&A 소제목 2개 이상')
    if kind in ('linkclean', 'ek', 'salim') and _hs and not _qh:
        E.append('물음표로 끝나는 소제목 0개 — AI 브리핑은 손님 질문에 답하는 문단을 인용(AI_SEARCH_PLAYBOOK 2-2: 소제목 하나는 손님 질문 그대로)')
    if kind in ('linkclean', 'ek'):
        _brand = '링크클린' if kind == 'linkclean' else '이케이클린'
        _head = '\n'.join([l for l in L if l.strip() and not l.startswith('[')][:6])
        if _brand not in _head: E.append(f'첫 6줄 안에 "{_brand}" 없음 — 두 문장 안 답 + 업체 이름이 든 문단이 AI 브리핑에 인용될 때 이름도 함께 나옴(12/18)')
    _tw = [re.sub(r'(과|와|및|랑|이랑)$', '', w) for w in t.split()]
    _dup = [w for w in set(_tw) if w and w not in ('및', '와', '과', '더', '또', '왜', '꼭') and _tw.count(w) > 1]  # 12/18 검수실: '귤'·'패딩'처럼 1~2글자 겹침도 잡는다
    if _dup: E.append(f'제목에 같은 키워드 두 번("{_dup[0]}") — 12/18 어사이드 점검: 살림기록소 검색 누락 글의 공통점')
    if images is not None and images < 1: E.append('사진 0장 — 12/10 "없으면 만들어서라도"')
    return E
def kiwi_notes(title, body, kws):
    """🔤 kiwipiepy(형태소 분석, 12/15 대표님 채용) — 황금키워드가 본문에 실제로 들어갔는지, 같은 말 과다 반복.
    없으면 조용히 넘어감(pip install --break-system-packages kiwipiepy)."""
    try:
        from kiwipiepy import Kiwi
    except Exception:
        return [], ['ℹ kiwipiepy 없음 — 키워드·반복 검사 건너뜀']
    import collections
    k = Kiwi(); E = []; N = []
    txt = re.sub(r'\[[^\]]*\]', ' ', body or '')
    nouns = [t.form for t in k.tokenize(txt) if t.tag in ('NNG', 'NNP')]
    joined = re.sub(r'\s+', '', txt)
    for i, kw in enumerate([w for w in kws if w][:4]):
        n = joined.count(re.sub(r'\s+', '', kw))
        parts = [p for p in re.split(r'\s+', kw) if len(p) > 1]
        hit = sum(1 for p in parts if p in joined)
        if n: N.append(f'ℹ 키워드 "{kw}" 본문 {n}번')
        elif hit == len(parts): N.append(f'ℹ 키워드 "{kw}" 낱말은 모두 있음(붙은 형태 0번)')
        elif i == 0: E.append(f'메인 키워드 "{kw}" 낱말이 본문에 없음({hit}/{len(parts)}) — 본문에도 자연스럽게 2~4번')
        else: N.append(f'ℹ 세부 키워드 "{kw}" 낱말 {hit}/{len(parts)}만 본문에 있음')
    c = collections.Counter(w for w in nouns if len(w) > 1)
    tot = max(1, sum(c.values()))
    over = [f'{w}({n})' for w, n in c.most_common(5) if n >= 12 and n / tot > 0.06]
    if over: N.append('ℹ 많이 반복된 말: ' + ', '.join(over) + ' — 너무 같은 말만 되풀이하면 AI 글처럼 보임')
    return E, N

def title_plan(x, made):
    """12/14 대표님: 황금키워드 3개(문제 상황+해결 방법+대상) → 제목 후보 3개 → 1번으로 임시저장. 12/15 이후 새 글만 검사."""
    if (made or '') < '2026-12-15': return []
    E = []; g = x.get('golden3') or []; ts = x.get('titles') or []
    if len(g) != 3: E.append('golden3(세부 황금키워드 3개: 문제 상황+해결 방법+대상) 없음 — 12/14 제목 규칙')
    if len(ts) != 3: E.append('titles(제목 후보 3개) 없음 — 12/14 제목 규칙')
    if not x.get('mainKw'): E.append('mainKw(메인 키워드) 없음 — 12/14 보고 맨 위 표시용')
    v = x.get('video') or {}
    if v:
        c = v.get('conti') if isinstance(v, dict) else None
        if not c or c.get('format') not in ('A','B','C','D') or not c.get('hook') or len(c.get('cuts') or []) < 3: E.append('영상 conti(format A~D·첫 1.5초 hook·cuts 3~4) 없음 — 12/14 숏폼 기획 규칙(CHANNELS.md)')
    if (made or '') >= '2026-12-16':
        ac = x.get('aiCheck') or {}
        if not (ac.get('gemini') or ac.get('chatgpt') or ac.get('skip')): E.append('aiCheck(쓰기 전 제미나이·챗GPT 제목·키워드·방향 점검) 없음 — 12/15 대표님')
    if ts and x.get('title') != ts[0]: E.append('title 이 후보 1번(titles[0])과 다름 — 1번으로 임시저장')
    for t in ts:
        if re.search(r'[,!！]|1\s?2\s?년', t): E.append(f'제목 후보에 쉼표·느낌표·12년: {t}')
    if (x.get('id') or '')[:10] >= '2026-12-19' and ts and not any(re.search(r'[?？]\s*$', t) for t in ts): E.append('제목 후보에 [AI] 질문형(물음표로 끝남) 없음 — STANDARD 2번: 홈판 1 + 질문 1 + 검색 1')
    return E

import re as _re_mod

# ── 12/21 대표님 승인 점검 ②③: 현장·주제·틀 돌려쓰기 금지 + 동 이름 ──────────────────
_PLACE = r'(제주시|서귀포시?|애월|조천|구좌|한림|한경|대정|안덕|남원|표선|성산|우도|추자|[가-힣]{1,4}(동|읍|면)|도쿄|오사카|후쿠오카)'
FORMATS = {'A': '현장 전후 일지', 'B': '비용·견적 기준', 'C': '체크리스트', 'D': "'왜' 질문(AI 브리핑)"}

def _heads(b):
    return [_re_mod.sub(r'^#+\s*|^\d+\.\s*|[^\w가-힣 ?]', '', l).strip() for l in (b or '').split('\n') if l.startswith('#')]

def _sites_of(x, pb):
    """글의 사진이 나온 현장들 — photobox 사진 경로 → site/group·dong·area·private"""
    ph = {str(p.get('url', p) if isinstance(p, dict) else p).split('photobox/')[-1] for p in (x.get('photos') or [])}
    out = {}
    for it in pb.get('items', []):
        if it.get('skipped') or not it.get('src'): continue
        if it['src'].split('photobox/')[-1] in ph:
            k = it.get('site') or it.get('group') or ''
            if k: out[k] = it
    return out

def history_check(x, items, pb):
    """새 글(2026-12-22~)을 같은 블로그의 지난 글과 비교한다. 오류 문장 목록을 돌려준다."""
    E = []
    if x['id'][:10] < '2026-12-22': return E
    blog = x.get('blog') or ''
    # 12/21 대표님 최종 지시 4번: 비교 대상은 '발행 완료' + '발행 대기(승인됨)' 글만 — 초안·서랍·보류(hold)는 세지 않는다
    def _counted(y):
        if y.get('status') == 'published': return True
        if y.get('status') in ('hold', 'dropped', 'replaced', 'failed', 'drawer'): return False
        return bool(y.get('status') == 'approved' or ((y.get('approval') or {}).get('bossOk') and y.get('publish')))
    past = sorted([y for y in items if y is not x and (y.get('blog') or '') == blog and y['id'] < x['id'] and _counted(y)], key=lambda y: y['id'])
    import datetime as _dt
    d0 = _dt.date.fromisoformat(x['id'][:10])
    recent30 = [y for y in past if (d0 - _dt.date.fromisoformat(y['id'][:10])).days <= 30]
    recent14 = [y for y in past if (d0 - _dt.date.fromisoformat(y['id'][:10])).days <= 14]
    # ② 같은 현장 30일 2편까지
    mine = _sites_of(x, pb)
    for site in mine:
        n = sum(site in _sites_of(y, pb) for y in recent30)
        if n >= 2: E.append(f'같은 현장 "{site}" 글이 최근 30일에 이미 {n}편 — 30일 2편까지(12/21 점검 ②). photo-index.json 에서 안 쓴 현장을 고르기')
    # ② 같은 핵심어 14일 금지
    kw = (x.get('mainKw') or '').replace('제주', '').replace('서귀포', '').split()
    for y in recent14:
        yk = (y.get('mainKw') or y.get('title') or '').replace('제주', '').replace('서귀포', '').split()
        same = [w for w in kw if len(w) >= 2 and w in yk and w not in ('청소', '업체')]
        if same: E.append(f'핵심어 "{same[0]}" 가 14일 안 글({y["id"]})과 겹침 — 12/21 점검 ②'); break
    # ② 소제목 40% 넘게 겹치면 반려
    h = set(_heads(x.get('body')))
    for y in past[-10:]:
        yh = set(_heads(y.get('body')))
        if h and yh and len(h & yh) / len(h) >= 0.4: E.append(f'소제목이 {y["id"]} 글과 {round(len(h & yh) / len(h) * 100)}% 겹침 — 40% 이상이면 차단(12/21 최종 지시 4번)'); break
    # ③ 틀 4가지 돌려쓰기
    f = (x.get('format') or '').upper()[:1]
    if f not in FORMATS: E.append('format 칸 없음 — A 현장 전후 / B 비용·견적 / C 체크리스트 / D 왜 질문 중 하나(12/21 점검 ③)')
    elif past and (past[-1].get('format') or '').upper()[:1] == f: E.append(f'바로 앞 글({past[-1]["id"]})과 같은 틀 {f} — 틀을 돌려쓰기(12/21 점검 ③)')
    body = x.get('body') or ''
    if past:
        pb_ = past[-1].get('body') or ''
        if '자주 묻는 질문' in body and '자주 묻는 질문' in pb_: E.append('"자주 묻는 질문"이 앞 글에도 있음 — 2편에 1번만(12/21 점검 ③)')
        if '한눈에' in body and '한눈에' in pb_: E.append('"한눈에 보는~"이 앞 글에도 있음 — 2편에 1번만(12/21 점검 ③)')
    # ③ 동 이름(위치 없음·비공개 현장은 시·읍·면·도시 허용)
    if (x.get('kind') or 'site') == 'site' and mine:
        top = x.get('title', '') + '\n' + '\n'.join([l for l in body.split('\n') if l.strip()][:6])
        need = []
        for it in mine.values():
            if it.get('dong') and not it.get('private'): need.append(it['dong'])
        if need:
            if not any(d in top or d[:-1] in top for d in need): E.append(f'동 이름({", ".join(sorted(set(need)))})이 제목·첫 문단에 없음 — 일반 현장은 동 이름 필수(12/21 대표님)')
        elif not _re_mod.search(_PLACE, top): E.append('지역 이름이 제목·첫 문단에 없음 — 위치 없음·비공개 현장은 시·읍·면(서귀포·애월·도쿄 등)으로(12/21 대표님)')
    return E

def homepan_title_check(x, items):
    """살림기록소: "○○법과 ○○" 두 키워드 이은 제목은 최근 4편에 1번만(12/21 점검 ③)"""
    if (x.get('date') or '') < '2026-12-22': return []
    pat = r'(법|방법|효과|온도|대상|요령)[과와]\s|[가-힣]+[과와]\s[가-힣]+\s?(방법|법|효과|온도|대상)$'
    if not _re_mod.search(pat, x.get('title', '')): return []
    prev = sorted([y for y in items if (y.get('date') or '') < x['date']], key=lambda y: y.get('date', ''))[-3:]
    if any(_re_mod.search(pat, y.get('title', '')) for y in prev):
        return ['"○○법과 ○○" 모양 제목이 최근 4편에 또 — 질문형·숫자형·상황형·비교형·흔한 실수형으로 바꾸기(12/21 점검 ③, 요일표 HOMEPAN.md)']
    return []

def check_queue(path, ids=None):
    """링크클린·이케이클린 초안: 그림 스타일·영상 검사 (대표님 12/12 "이미지나 영상은 어제 말한 대로")"""
    d = json.load(open(path)); bad = 0
    try: _pb = json.load(open(os.path.join(os.path.dirname(os.path.abspath(path)), 'photobox.json')))
    except Exception: _pb = {'items': []}
    for x in d['items']:
        if x.get('status') in ('published', 'dropped', 'failed') or (ids and x['id'] not in ids): continue
        E = check(x.get('title', ''), x.get('body', ''), kind='ek' if 'ekclean' in (x.get('blog') or '') else 'linkclean', keyword=x.get('keyword'))
        ph = [p.get('url', p) if isinstance(p, dict) else p for p in (x.get('photos') or [])]
        if not ph: E.append('그림 없음')
        # 🧾 대표님 12/24 '현장 후기 글 틀'(STANDARD 2-1): 12/25 글부터 링크클린·이케이클린 현장 글
        _tpl = x['id'][:10] >= '2026-12-25' and (x.get('kind') or 'site') == 'site' and ('linkcleaning' in (x.get('blog') or '') or 'ekclean' in (x.get('blog') or ''))
        if _tpl:
            _t = x.get('title', '').strip()
            E = [e for e in E if not (e.startswith('제목 ') and '25자 안쪽' in e and len(_t) <= 40)]  # 이 틀은 40자까지
            if '실제 작업 후기' not in _t or not _re_mod.search(r'\([^)]*·[^)]*\)\s*$', _t):
                E.append('제목이 현장 후기 틀이 아님 — "[동] [서비스] [평수/대상] 실제 작업 후기 (소요시간·범위)" (대표님 12/24, STANDARD 2-1)')
            _h = [l for l in (x.get('body') or '').split('\n') if l.startswith(('## ', '### '))][:2]
            if len(_h) < 2 or not all(_re_mod.search(r'Q\.\s*\S.*[?？]\s*$', h) for h in _h):
                E.append('첫 소제목 2개가 "Q. 손님 질문?" 이 아님 — 대표님 12/24 현장 후기 틀(바로 아래 첫 줄에 핵심 답 1~2줄)')
            _num = [p for p in ph if 'photobox/' in str(p)]
            if _num: E.append(f'숫자 파일명 사진 {len(_num)}장 — tools/ko_photo_names.py 로 한글 파일명 붙이기(대표님 12/24 "한글 파일명")')
            if len([p for p in ph if 'blogphotos/' in str(p)]) < 3: E.append('한글 파일명 현장 실사진 3장 미만 — 대표님 12/24 "사진을 찾아서라도 해결"(STANDARD 2-1 찾는 순서)')
        if x['id'][:10] >= '2026-12-19':  # 📐 STANDARD 2·3번(2027-06까지 고정)
            _real = [p for p in ph if not _re_mod.search(r'thumb|card|brand_style|endcard|cover', str(p))]
            _ek = 'ekclean' in (x.get('blog') or '')
            _site = [p for p in _real if 'photobox/' in str(p) or 'blogphotos/' in str(p)]  # 12/24 한글 파일명 사본도 현장 실사진
            _minp, _minc, _maxc = (10, 1500, 2000) if _ek else (15, 1800, 2500)
            _chars = len(_re_mod.sub(r'\s', '', _re_mod.sub(r'\[[^\]]*\]|[#|!=✔📞💬📋😮🤔🧽✨-]', '', x.get('body', ''))))
            if (x.get('kind') or 'site') == 'site' and len(_site) < _minp: E.append(f'현장 실사진 {len(_site)}장 — 네이버 상위 70편 기준 {"이케이클린 10~20장" if _ek else "링크클린 15~25장"}(naver-patterns.json, 대표님 12/19)')
            if _chars < _minc: E.append(f'본문 {_chars}자 — 네이버 상위 70편 기준 {_minc:,}~{_maxc:,}자(공백·사진 자리 빼고, 대표님 12/19)')
            if not _re_mod.search(r'\d+\s*(시간|분|평|명)', x.get('body', '')): E.append('현장 수치(소요 시간·평수·인원) 없음 — STANDARD 3~5F 본문 구조')
            _top = [l for l in (x.get('body') or '').split('\n') if l.strip() and not l.startswith('[')][:2]
            if not _top: E.append('첫 2줄 결론 없음')
        if not x.get('imagesV2') and not x.get('style'): E.append('그림이 12/11 블로그별 고정 스타일인지 표시 없음(imagesV2/style) — 예전 베이지 2D 카드 금지')
        import re as _re
        if _re.search(r'이사청소|입주청소|준공청소|퇴실청소', x.get('title','') + x.get('body','')) and _re.search(r'순서|범위|확인|군데|단계', x.get('title','') + x.get('body','')):
            cc = x.get('crossCheck') or {}
            if not (cc.get('gemini') and cc.get('chatgpt') and len(cc.get('sources') or []) >= 2):
                E.append('이사·입주·준공 순서·범위 글인데 crossCheck(제미나이·챗GPT 협의 + 다른 사이트 2곳) 없음 — 12/12 20:23')
        if x['id'][:10] >= '2026-12-25' and ('linkcleaning' in (x.get('blog') or '') or 'ekclean' in (x.get('blog') or '')):
            # 🤖 12/25 대표님 "네이버도 AI에 잡히게": AI 브리핑은 문단만 떼어 인용 → Q 바로 아래 첫 줄(답)에 업체 이름
            _brand = '이케이클린' if 'ekclean' in (x.get('blog') or '') else '링크클린'
            _L = (x.get('body') or '').split('\n')
            for _i, _l in enumerate(_L):
                if _l.startswith(('## ', '### ')) and _re_mod.search(r'Q\.', _l):
                    _ans = next((a for a in _L[_i+1:_i+8] if a.strip() and not a.startswith(('[', '#'))), '')
                    if _brand not in _ans: E.append(f'Q 아래 첫 줄 답에 "{_brand}" 이름 없음 — 12/25 네이버 AI 브리핑은 그 문단만 인용({_l[:24]})')
        E += title_plan(x, x['id'][:10])
        E += history_check(x, d['items'], _pb)
        if x.get('status') == 'hold' and x.get('publish'): E.append('보류(hold) 글인데 publish:true — 보류 글은 발행기가 집어 가면 안 됨(12/21 대표님)')
        if 'linkcleaning' in (x.get('blog') or '') and x['id'][:10] >= '2026-12-15':
            tb = x.get('title', '') + '\n' + x.get('body', '')
            if not _re.match(r'\s*(제주|서귀포|애월|조천|구좌|한림|한경|대정|안덕|남원|표선|성산|중문|\S+[동읍면리]\s)', x.get('title', '')): E.append('링크클린 제목이 지역(제주·서귀포 등)으로 시작하지 않음 — 12/14 지역+업종 키워드')
            if '064-763-4545' not in tb or '톡톡' not in tb or '견적' not in tb: E.append('링크클린 유도형 ④(견적 기준 + 064-763-4545 + 톡톡 상담) 빠짐 — 12/14')
            if _re.search(r'셀프', x.get('title', '')): E.append('링크클린 블로그에 셀프 청소법 제목 — 12/14부터 유도형만')
            if _re.search(r'관공서|공공기관|급식실|청사|주민센터|기업\s?사무실', x.get('title', '')): E.append('관공서·공공기관·기업 건은 이케이클린 블로그로 — 12/14 채널 분리')
        _e, _n = kiwi_notes(x.get('title',''), x.get('body',''), [x.get('mainKw')] + list(x.get('golden3') or [])[:2]) if x['id'][:10] >= '2026-12-16' else ([], [])
        E += _e
        if not x.get('video'): E.append('영상 없음 — 12/12 21:53 모든 정보 글에 영상(현장 사진 있으면 ba_maker v2, 없으면 reel_maker)')
        print(('✓ ' if not E else '✗ ') + x['id'] + ' ' + x.get('title', '')); [print('   - ' + e) for e in E]; [print('   ' + n) for n in (_n if x['id'][:10] >= '2026-12-16' else [])]
        bad += bool(E)
    return bad

if __name__ == '__main__':
    a = argparse.ArgumentParser(); a.add_argument('--title'); a.add_argument('--body'); a.add_argument('--kind', default='salim')
    a.add_argument('--images', type=int); a.add_argument('--homepan'); a.add_argument('--id'); a.add_argument('--queue'); o = a.parse_args(); bad = 0
    if o.queue: sys.exit(1 if check_queue(o.queue, [o.id] if o.id else None) else 0)
    if o.homepan:
        d = json.load(open(o.homepan))
        for x in d['items']:
            if o.id and x['id'] != o.id: continue
            for lab, t, b, im, kw, kw2 in [('대기', x['title'], x['body'], len(x.get('images', [])), x.get('keyword'), x.get('keyword2'))] + ([('수정본', x['revise']['title'], x['revise']['body'], len(x['revise'].get('images', [1])), x['revise'].get('keyword'), x['revise'].get('keyword2'))] if 'revise' in x else []):
                if not o.id and lab == '대기' and 'origDate' not in x and x['date'] < '2026-12-12': continue
                _ke, _kn = kiwi_notes(t, b, [x.get('mainKw')] + list(x.get('golden3') or [])[:2]) if (lab == '대기' and x.get('date','') >= '2026-12-16') else ([], [])
                e = check(t, b, 'salim', im, kw, kw2) + (title_plan(x, x.get('date')) if lab == '대기' else []) + _ke + (homepan_title_check(x, d['items']) if lab == '대기' else []); bad += bool(e)
                print(('✗ ' if e else '✓ ') + f"{x['date']} [{lab}] {t}"); [print('   - ' + s) for s in e]; [print('   ' + n) for n in _kn]
    else:
        e = check(o.title, open(o.body).read(), o.kind, o.images); bad = bool(e)
        print('✓ 통과' if not e else '✗ 고칠 것:'); [print(' - ' + s) for s in e]
    sys.exit(1 if bad else 0)
