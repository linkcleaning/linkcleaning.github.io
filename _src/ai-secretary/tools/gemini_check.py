"""AI 친구(제미나이) 점검 — 기록만 (12/26 대표님 '2번으로').
GitHub 서버에서 허브의 제미나이 대리 호출(/api/gemini)로, PC가 꺼져 있어도
살림 예약 대기 글(needAi)과 AI 점검이 비어 있는 블로그 대기 글에 제목·키워드 투표와 본문 검수 결과를 aiCheck.geminiAuto 에 남긴다.
제목을 바꾸거나 needAi 를 지우거나 발행·예약하지 않는다 — 그 결정은 비서실 근무가 이 기록을 보고 한다."""
import json, re, urllib.request, urllib.error, datetime
D = 'ai-secretary/data/'; HUB = 'https://linkclean-promo.han0829.workers.dev/api/gemini'
now = (datetime.datetime.utcnow() + datetime.timedelta(hours=9)).strftime('%Y-%m-%d %H:%M')

def ask(prompt):
    import time
    last = None
    for model in ('gemini-3.8-flash', 'gemini-3.8-flash', 'gemini-3.5-flash', 'gemini-2.5-flash'):
        try: return ask1(prompt, model)
        except RuntimeError as e: last = e; time.sleep(8)
    raise last


def ask1(prompt, model):
    body = json.dumps({'model': model, 'contents': [{'role': 'user', 'parts': [{'text': prompt}]}], 'generationConfig': {'temperature': 0.3, 'responseMimeType': 'application/json'}}).encode()
    try: resp = urllib.request.urlopen(urllib.request.Request(HUB, body, {'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0 (linkclean-secretary)', 'Origin': 'https://linkclean-promo.han0829.workers.dev'}), timeout=120)
    except urllib.error.HTTPError as e: raise RuntimeError(f'{e.code} {e.read()[:200]!r}')
    r = json.load(resp)
    t = r['candidates'][0]['content']['parts'][0]['text']; return json.loads(re.search(r'\{.*\}', t, re.S).group(0))

def check(it, blog):
    titles = [t for t in (it.get('titles') or [it.get('title')]) if t][:3]; kws = [k for k in list(it.get('golden3') or it.get('golden') or [it.get('mainKw') or it.get('keyword')]) if k][:3]
    body = re.sub(r'\n{3,}', '\n\n', str(it.get('body') or ''))[:7000]
    p = f"""너는 네이버 블로그 발행 전 최종 검수자다. 블로그: {blog}.
제목 후보: {json.dumps(titles, ensure_ascii=False)}
세부 키워드 후보: {json.dumps(kws, ensure_ascii=False)}
본문:
{body}

할 일: (1) 실제 사람이 네이버 검색창에 칠 말 기준으로 가장 좋은 제목 번호 1개(1부터) (2) 가장 좋은 키워드 번호 1개 (3) 본문 검수 — 틀린 정보·과장·순서 오류·빠진 핵심·키워드 뒤 쉼표·질문형 끝맺음·대가성 문구 누락이 있으면 '수정 필요', 없으면 'OK'. 고칠 곳은 최대 3개, 어디를 어떻게 고칠지 한 줄씩.
JSON 하나만: {{"title": 번호, "kw": 번호, "verdict": "OK" 또는 "수정 필요", "fixes": ["..."], "why": "한 줄"}}"""
    g = ask(p); tp = max(1, min(len(titles), int(g.get('title', 1)))); kp = max(1, min(len(kws), int(g.get('kw', 1)))) if kws else 0
    a = it.get('aiCheck') if isinstance(it.get('aiCheck'), dict) else {}
    a['geminiAuto'] = {'at': now, 'by': 'GitHub 자동 점검(제미나이 API, PC 없이) — 기록만', 'title': f"{tp} — {titles[tp-1]}" if titles else '', 'kw': kws[kp-1] if kws else '',
                       'verdict': g.get('verdict'), 'fixes': g.get('fixes') or [], 'why': g.get('why', '')}
    it['aiCheck'] = a; return g.get('verdict')

done = []
p = D+'homepan.json'; hp = json.load(open(p))
for it in hp['items']:
    if it.get('needAi') and it.get('status') != 'published' and not (it.get('aiCheck') or {}).get('geminiAuto'):
        try: done.append(('살림', it['id'], check(it, '살림기록소(생활 정보)')))
        except Exception as e: done.append(('살림', it['id'], 'ERR '+str(e)[:80]))
json.dump(hp, open(p, 'w'), ensure_ascii=False, indent=1)
p = D+'draft-queue.json'; dq = json.load(open(p))
for it in dq['items']:
    a = it.get('aiCheck') if isinstance(it.get('aiCheck'), dict) else {}
    if it.get('status') in ('pending', 'drawer', 'saved') and not a.get('vote') and not a.get('geminiAuto'):
        try: done.append(('블로그', it['id'], check(it, '링크클린(제주 청소업체)' if 'linkcleaning' in str(it.get('blog')) else '이케이클린(서귀포 여성기업 청소업체)')))
        except Exception as e: done.append(('블로그', it['id'], 'ERR '+str(e)[:80]))
json.dump(dq, open(p, 'w'), ensure_ascii=False, indent=1)
print('CHECKED', done)
