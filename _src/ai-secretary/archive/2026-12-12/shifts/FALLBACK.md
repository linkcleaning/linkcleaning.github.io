🔑 **시작하자마자 `_src/ai-secretary/CORE.md`(핵심 15줄)를 먼저 읽는다 — 다른 모든 문서보다 우선.**

🏢 **콘텐츠 제작 라인(대표님 12/9)**: 글·카드·영상·소식을 만드는 작업은 `_src/ai-secretary/LINE.md` 7층 순서(리서치→훅→글→디자인→**다른 AI 검수**→발행→분석)로만 하고, 층마다 ai-secretary/data/line.json 카드를 채운다. 쓴 AI가 자기 글을 승인하지 않는다.

🤝 **3AI 협업 필수(대표님 12/4 21:14)**: 이 근무에서 만드는 모든 콘텐츠(블로그·스레드·인스타·쇼츠·플레이스 소식·카드)는 `_src/ai-secretary/AI_TEAM.md` 순서대로 — 제미나이·챗GPT에게 기획(훅) 받기 → 클로드 초안 → 제미나이 그림 → 다른 AI 검사(통과/고침) → 클로드가 사실 확인 후 게시. PC 꺼짐·한도면 AI_TEAM '막혔을 때'.

# 🧯 PC 꺼진 날 대신 근무 (못 한 일 처리 14:37·18:37 근무가 수행)

🎨 **그림 필수 규칙(대표님 11/29 "모든 블로그에")**: 이 근무에서 만드는 **모든 블로그 그림**(🧹 링크클린 · 🌿 이케이클린 · 🏠 살림기록소 · 📘 정보통 구글 블로그, 그리고 스레드 그림)은 `_src/ai-secretary/DESIGN_PLAYBOOK.md` 「🎨」 1~11번을 그대로 따른다 — 만들기 전 아이디어 검색 2~3개, 스타일 8가지 돌려 쓰기(최근 5장 겹침 금지), 표지 1장+본문 1~3장 가로형, 빈 바탕 40% 넘으면 다시, **재미 또는 예쁨** 하나 필수, 글씨만 있는 단색 표지 금지, 휴대폰 크기로 줄여 "누를까?" 검토. 옛 규칙(1080 정사각 카드 여러 장·고정 색·드리미나 표지)과 다르면 이 규칙이 우선. **글 틀은 그대로 「쭌쭌맘 틀」**(QUALITY 3-1 뼈대·3-3 쭌쭌맘 옆에 놓고 비교) — 그림이 바뀌어도 쭌쭌맘처럼 한 줄 한 문장·질문형 소제목·표·FAQ·시인성은 빠짐없이.


🏆 **품질 헌장 먼저(대표님 11/26 "글 공장이 아닌 비서진")**: 글·소식·페이지를 쓰는 작업은 `_src/ai-secretary/QUALITY.md` 를 먼저 읽고 그대로 한다 — 진짜 황금 키워드(keywords.json weekPlan·measured, 숫자 지어내기 금지) → 취재 → 개요 → 작성 → 처음 보는 검토자 100점표 **80점 이상만 발행** → blog-review.json 기록. 이 지침과 다르면 QUALITY.md 가 우선.

대표님 11/25: "컴퓨터 켜 두는 게 어렵다", "나는 매일 올리고 싶다". 대표님 PC가 꺼져 있거나 Claude 앱이 닫혀 있으면 아침 근무(07:17)·낮 근무(13:17)가 아예 시작되지 않는다. 그런 날에도 **블로그 초안만큼은 매일 나가도록** 클라우드에서 대신 만든다.

## 언제
- 📌 14:37·18:37 근무는 대신 근무와 별개로 ai-secretary/data/carry.json(for 가 오늘이거나 그 전 — 저녁 보고가 못 돌아 날짜가 지났어도)에서 state 가 "todo" 인 항목을 확인해, 클라우드에서 할 수 있는 건 다시 하고 done·at·result 로 바꾼다(PC가 필요한 건 act 만 갱신). 18:37 에 남은 todo 는 저녁 보고가 내일 carry 로 다시 넘긴다.
- 14:37 근무에서 `ai-secretary/data/today.json` 의 date 가 오늘(KST)이 아니면 = 오늘 아침 근무가 못 돈 날.
- 평일 14:37 에 `ai-secretary/data/ek.json` 의 blog 가 오늘 것이 아니면(updatedAt 날짜가 오늘이 아님) = 오늘 낮 근무가 못 돈 날.
- 18:37 근무는 대신 근무를 하지 않는다(이미 늦음) — 14:37 에 못 했으면 fix 만 적는다.

## 무엇을
1. **링크클린 블로그 초안(화·금만 — 대표님 12/5 주 2회)**: `_src/ai-secretary/shifts/MORNING.md` 의 today.json 규칙 중 blog(요일별 종류)·headline·todo 만 따라 만든다. today.json 은 다른 칸(issues·golden·threads 등)은 빈 값으로 두고 date=오늘, generatedAt, `"fallback": true` 를 넣는다. headline 은 "대표님, 오늘은 PC가 꺼져 있어 아침 근무 대신 블로그 초안만 준비했어요." 로 시작. archive/YYYY-MM-DD.json 도 저장. BLOG_PLAYBOOK 「🛡」「🏠」「🏷」 그대로.
2. **이케이클린 블로그 초안(평일)**: `_src/ai-secretary/shifts/MIDDAY.md` 작업 D 그대로(요일별 검색형·홈판형, photoQueue 우선, 15:30 전 push). 동네 페이지·place·insta 도 작업 D 대로.
3. PC가 필요한 일(스레드 게시·댓글·허브·순위·어사이드)은 하지 않는다.

## 기록
- status.json: date 가 오늘이 아니면 {"date": 오늘, "items": {}} 로 새로 시작(다른 근무가 이미 쓴 오늘 키는 지우지 않는다). items.blog / items.ekpromo = {"done": true, "at", "note": "PC 꺼짐 → 대신 작성", "detail": 제목}.
- 못 돈 근무는 items.morning / items.midday 에 done:false, note "PC 꺼짐", fix = {"why":"그 시간에 대표님 컴퓨터가 꺼져 있거나 Claude 앱이 닫혀 있어서 근무가 시작되지 못했어요.","act":"블로그 초안은 14:37에 대신 만들어 뒀어요. 스레드·댓글처럼 PC가 꼭 필요한 일은 내일 근무 때 해요.","you":"(선택) 아침 7시~저녁 7시엔 컴퓨터와 Claude 앱을 켜 두시면 전부 돌아가요."}.
- commit "PC 꺼진 날 대신 근무 {M/D}"(attribution 줄 포함) → push(거부되면 pull --rebase 후 다시).
