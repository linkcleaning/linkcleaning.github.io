"""네이버 블로그 3곳의 실제 공개 글 목록(RSS)을 읽어 비서실 기록과 맞춘다.
어사이드 보고가 안 들어와도, 블로그에 실제로 올라간 글이면 'published' + 주소로 바꾼다."""
import json, re, urllib.request, html, datetime, os
BLOGS = {'linkcleaning': '링크클린', 'ekclean': '이케이클린', 'linkdole': '살림기록소'}
D = 'ai-secretary/data/'
def norm(t): return re.sub(r'[\s\W_]+', '', html.unescape(t or '')).lower()
feed = {}
for bid in BLOGS:
    try:
        x = urllib.request.urlopen(urllib.request.Request(f'https://rss.blog.naver.com/{bid}.xml', headers={'User-Agent': 'Mozilla/5.0'}), timeout=30).read().decode('utf-8', 'replace')
        items = re.findall(r'<item>(.*?)</item>', x, re.S); out = []
        for it in items:
            g = lambda tag: (re.search(rf'<{tag}>(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?</{tag}>', it, re.S) or [None, ''])[1].strip()
            out.append({'title': html.unescape(g('title')), 'url': g('link').split('?')[0], 'date': g('pubDate')})
        feed[bid] = out
    except Exception as e: feed[bid] = {'error': str(e)[:200]}
kst = datetime.datetime.utcnow() + datetime.timedelta(hours=9)
json.dump({'updatedAt': kst.strftime('%Y-%m-%d %H:%M'), 'blogs': feed}, open(D+'blog-feed.json', 'w'), ensure_ascii=False, indent=1)
def match(title, bid):
    n = norm(title); posts = feed.get(bid)
    if not isinstance(posts, list) or len(n) < 6: return None
    for p in posts:
        m = norm(p['title'])
        if n == m or (len(n) > 10 and (n in m or m in n)): return p
    return None
changed = []
p = D+'draft-queue.json'; dq = json.load(open(p))
for it in dq['items']:
    if it.get('status') in ('published', 'dropped', 'replaced'): continue
    bid = (it.get('blog') or '').rstrip('/').split('/')[-1]
    cands = [it.get('title')] + list(it.get('titles') or []) + [it.get('titleBefore')]
    hit = next((h for t in cands if t for h in [match(t, bid)] if h), None)
    if hit: it['status'] = 'published'; it['url'] = hit['url']; it['seenOnBlog'] = hit['date']; changed.append(('draft', it['id'], hit['title']))
json.dump(dq, open(p, 'w'), ensure_ascii=False, indent=1)
p = D+'homepan.json'; hp = json.load(open(p))
for it in hp['items']:
    if it.get('status') == 'published': continue
    cands = [it.get('title')] + list(it.get('titles') or [])
    hit = next((h for t in cands if t for h in [match(t, 'linkdole')] if h), None)
    if hit: it['status'] = 'published'; it['url'] = hit['url']; it['seenOnBlog'] = hit['date']; changed.append(('salim', it['id'], hit['title']))
json.dump(hp, open(p, 'w'), ensure_ascii=False, indent=1)
print('FEED', {k: (len(v) if isinstance(v, list) else v) for k, v in feed.items()}); print('CHANGED', changed)
