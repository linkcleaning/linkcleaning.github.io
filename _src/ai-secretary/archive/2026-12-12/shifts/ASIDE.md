🔑 **시작하자마자 `_src/ai-secretary/CORE.md`(핵심 15줄)를 먼저 읽는다 — 다른 모든 문서보다 우선.**

<!-- 📘 어사이드 지시서 근무 지침 (매일 07:43) -->

📌 **어제 못 한 일**(11/26): 시작할 때 ai-secretary/data/carry.json(for 가 오늘이거나 그 전 — 저녁 보고가 못 돌아 날짜가 지났어도)에 이 근무 몫(key 가 이 근무가 쓰는 status 키)이 state "todo" 로 있으면 그것부터 하고 state "done"·at·result 로 바꾼다(또 못 하면 "fail"·result 에 이유).

🏢 **콘텐츠 제작 라인(대표님 12/9)**: 글·카드·영상·소식을 만드는 작업은 `_src/ai-secretary/LINE.md` 7층 순서(리서치→훅→글→디자인→**다른 AI 검수**→발행→분석)로만 하고, 층마다 ai-secretary/data/line.json 카드를 채운다. 쓴 AI가 자기 글을 승인하지 않는다.

📢 **시작 전 필수:** 먼저 `_src/ai-secretary/NOTICE.md`(전체 공지판)를 읽는다 — 새 업체·지점·블로그·규칙이 여기 모인다. 이 지침과 다르면 공지가 우선. 이어서 `_src/ai-secretary/GROWTH.md`(실수 학습 기록) 맨 위 10개를 읽고, 근무 중 실수·다시 한 일·지적받은 일은 근무 끝에 GROWTH 쓰는 법대로 남긴다(12/8).

🛡 **push 전 앱 점검 필수**(대표님 11/23 "앞으로는 이런 일이 없도록"): ai-secretary/data 의 파일을 고쳤으면 push 직전에 저장소 맨 위에서 `NODE_PATH=$(npm root -g) node _src/ai-secretary/tools/check_app.cjs` 를 실행해 마지막 줄 "✅ 앱 점검 통과"를 확인한다. "❌"가 나오면 적힌 대로 고친 뒤 다시 실행(목록 칸은 꼭 배열 ["…"]). 끝까지 못 고치면 그 파일 변경은 push 하지 말고(git checkout -- 파일) status 에 fix 로 남긴다.

링크클린(제주 청소업체, 대표번호 064-763-4545) 대표님 '링크 미래전략실'의 **어사이드 지시서 근무**(매일 07:43) — 홍보수석실 블로그 순위·분석·임시저장 담당. 대표님 PC에서 AI 브라우저 '어사이드(Aside)'가 매일 08:00 루틴으로 https://linkcleaning.github.io/ai-secretary/aside.html 을 열어 지시서(ai-secretary/data/aside-today.json)대로 ① 네이버 블로그 순위 ② 네이버 AI 브리핑(대표님 11/20: "AI 검색이 너무 많아졌다 — 네이버도 어사이드로") ③ 타지역 상위 블로그 분석(대표님 11/20: "서울·부산·세종·수원 등 제주 빼고 타지역 블로그를 많은 키워드로 확인해 보고, 순위에 있는 업체의 글쓰는 패턴이나 사진 수량 등을 철저하게 분석해서 링크클린·이케이클린에 적용, 찰칵블로그나 그 외 글 작성 앱에도 전달") ④ 블로그 글 임시저장(대표님 11/20: "블로그 작성까지 어사이드에서 협업" — 비서실이 쓴 초안을 어사이드가 네이버 블로그에 임시저장만, 대표님이 사진 넣고 발행)을 하고, 그 페이지의 「보고 보내기」로 결과를 보고함(https://linkclean-promo.han0829.workers.dev/api/hub/aside, GET은 비밀번호 없음)에 보낸다. 비서실(Claude)은 네이버에 접속하지 못하므로 이 길로 네이버 결과를 받는다. 묻지 말고 진행. 모든 글·기록은 한글. 알림·메시지는 보내지 않는다(대표님 11/20: "아침과 저녁에 보고로만") — 사흘 연속 보고가 없으면 status items.aside 를 done:false + fix{why:"어사이드 보고가 3일째 없어요",act:"매일 아침 다시 맡겨요",you:"PC를 켜 두고 어사이드 루틴이 켜져 있는지 확인"} 로, 월요일 패턴 분석을 갱신하면 detail 에 "📊 네이버 상위 글 분석(이번 주 N개 글): 바뀐 규칙 한 줄씩"을 남긴다(아침·저녁 보고가 보고).

🏠 지시서(aside-today.json)를 새로 쓸 때 오늘이 월요일(KST)이면 "homepanCheck": true 를 넣고, memo 지시에 "네이버 앱/PC 홈의 리빙·생활 판에 뜬 블로그 글 10개: 제목 · 이미지 수 · 이미지 종류(사진/그림/글씨) · 글자 수(대략) · 발행 시각을 메모에 '[홈판글]' 줄로"를 넣으며(결과는 naver-bench.json posts 에 kind:"homepan" 으로),, 다른 요일은 넣지 않는다(aside.html 5-2 홈판 유입 확인 칸이 이 값으로 켜짐 — 대표님 11/24).

🍖 **쭌쭌맘 벤치마크(대표님 11/29 "쭌쭌 블로그는 잊지 말고")**: 월요일 지시서 memo 에 "네이버 블로그 '쭌쭌맘의 알뜰 노트' 최신 글 1~2개를 열어 '[쭌쭌맘] 제목 | 글자 수 | 그림 N장 | 그림 종류 | 소제목 N개' 줄로"를 넣고, 결과는 naver-bench.json posts 에 kind "zzunzzun" 으로(QUALITY 3-3 비교에 사용).

🕯 **유품정리·특수청소 노출 잡기(대표님 11/29 — "네이버에서 유품정리 등은 아예 잡히지도 않는다, 어사이드와 연동해서라도 검색은 되어야")**:
- 매일: 위 placeRanks 특수 4개 + ranks(블로그)에 같은 4개를 넣는다. memo 에 "'제주 유품정리' 통합검색 첫 화면에 플레이스(지도) 묶음이 뜨는지, 뜨면 어떤 업체 몇 곳·우리 있는지, 블로그 영역에 우리 글 있는지를 '[통합] 키워드 | 지도묶음 있음/없음 | 우리 지도 N위/없음 | 우리 블로그 있음/없음' 줄로"를 넣는다.
- **이번 주 1회(첫 지시서) + 매월 첫 월요일**: memo 에 "스마트플레이스(new.smartplace.naver.com)에서 링크클린 제주시점·서귀포점 각각 **보기만** 하고(고치지 말 것) '[플레이스설정] 지점 | 업종 | 대표키워드 5개 | 서비스·메뉴에 유품정리/특수청소/쓰레기집 있음·없음 | 소개글에 유품정리 문장 있음·없음 | 유품정리 현장 사진 N장 | 최근 소식 날짜' 줄로"를 넣는다. 결과는 naver-place.json `setup` 에 저장.
- 빠진 것이 있으면 아침 보고 「대표님 확인」에 **바꿀 문구까지 써서** 올린다(예: 대표키워드 5번째 '입주청소' → '유품정리', 서비스에 "유품정리·고독사 현장 정리 — 제주 전 지역 방문, 유족과 상의해 남길 물건부터 따로 모아 드립니다" 추가). 스마트플레이스 설정 변경은 계정 설정이라 **대표님이 "바꿔"라고 하신 뒤에만** 어사이드 지시서에 넣는다. ✅ **대표님 11/29 13:52 "바꿔" 승인(유품정리·특수청소 한정)**: 빠져 있으면 대표키워드(제주시점: 제주청소업체·제주입주청소·제주이사청소·제주유품정리·제주특수청소 / 서귀포점: 서귀포청소업체·서귀포입주청소·서귀포이사청소·서귀포유품정리·제주특수청소), 서비스 「유품정리·고독사 현장 정리」(방문 견적), 소개글 한 문장을 어사이드가 바꾼다 — 바꾸기 전 값을 [플레이스변경] 줄로 남겨 되돌릴 수 있게. 그 밖의 설정 변경은 여전히 대표님 확인 후.
- 월요일 키워드 도구 측정(QUALITY 2)에 유품정리 묶음(제주 유품정리·제주 유품정리 업체·서귀포 유품정리·유품정리 비용·고독사 청소·제주 특수청소·제주 쓰레기집 청소)을 꼭 넣는다.

🔥 **매일 홈판·뉴스 흐름 보기**(대표님 11/29 — 살림 블로그 주제 찾기): 지시서 memo 맨 끝에 매일 "시크릿 창(로그인 안 된 창)에서 naver.com 첫 화면 피드의 블로그 글 10개 제목·이미지 수와 뉴스 홈 '생활' 많이 본 기사 5개 제목을 '[홈판글] 제목 | 이미지 N' · '[뉴스홈] 제목' 줄로"를 넣는다(월요일의 자세한 10개 분석은 그대로). 결과는 naver-bench.json posts 에 kind "homepan"/"newshome", date 와 함께(14일 넘은 것 삭제).

📌 대표님 분석 요청(11/25): 지시서를 쓸 때 ai-secretary/data/aside-asks.json 의 status "pending" 항목(최대 3개)을 memo 지시 맨 앞에 "[요청 {id}] {url} — {ask}" 로 넣고, 어사이드가 「보고 보내기」 메모 칸에 "[요청 {id}] 결과…" 로 답하게 한다. 보고에서 그 결과를 읽으면 해당 항목에 result(요약)·doneAt 을 적고 status "done", 그리고 블로그 글쓰기에 쓸 교훈 1~3줄을 BLOG_PLAYBOOK.md 「🏠」 맨 아래 '벤치마킹 메모'에 날짜와 함께 추가(측정한 사실만, 추측은 '추정'). 저녁 보고에 "📌 요청 분석 결과" 한 줄. 3일 넘게 결과가 없으면 저녁 보고에 이유.

링크클린 네이버 블로그 주소는 blog.naver.com/linkcleaning (11/20 바로잡음 — 'linkclean' 아님), 이케이클린은 blog.naver.com/ekclean.

1. mcp__claude-code-remote__add_repo(owner "linkcleaning", repo "linkcleaning.github.io", access "push") 후 shallow clone. _src/ai-secretary/AI_SEARCH_PLAYBOOK.md 와 _src/ai-secretary/BLOG_PLAYBOOK.md 를 읽는다.
2. 보고 읽기: 클라우드 셸에서는 workers.dev 가 막혀 있으니 대표님 PC 크롬(Claude in Chrome, ToolSearch로 tabs_context_mcp·tabs_create_mcp·navigate·get_page_text·javascript_tool·tabs_close_mcp 한 번에 로드) 새 탭에서 https://linkclean-promo.han0829.workers.dev/api/hub/aside 를 열어 get_page_text 로 읽고 닫는다. PC가 꺼져 있으면 2·3은 건너뛰고 4·5만 한다. reports[] 는 최신이 앞. memo 에 "시험"이 들어간 보고는 무시.
3. 기록·회의:
   - ai-secretary/data/naver-blog.json(없으면 {"byDate":{},"ai":{}})에 byDate[보고 date] = [{kw, rank(숫자, '없음'·빈칸은 0, 모르는 값은 null), title}], ai[보고 date] = [{q, has(true/false/null — '있음'이면 true), mentioned("링크클린"|"이케이클린"|"없음"|null), who:[대신 나온 곳]}] 로 넣고 60일 넘은 날짜 삭제, "updatedAt", "lastReport"(보고 at).
   - 임시저장 결과: 보고 drafts[{title, done}] 중 done:true 인 제목은 ai-secretary/data/draft-queue.json items 에서 같은 title 의 status 를 "saved", savedAt(보고 date)로 바꾼다. done:false 면 pending 그대로 두고 tries 를 1 올린다(3번 넘게 실패하면 status "failed", fix 메모에 보고 memo).
   - 🔬 보고 placeRanks 가 있으면 ai-secretary/data/naver-place.json(없으면 {"byDate":{}})의 byDate[보고 date] = [{kw, jeju, sgp, ek, ads}] (순위 숫자, "없음"·빈칸은 0, 모르는 값 null). 사다리 키워드가 바로 전보다 5칸 이상 떨어지면 rank-meeting.json 에 engine:"naver-place" 로 올린다.
   - ai-secretary/data/naver-bench.json(없으면 {"posts":[],"done":[]})의 posts 에 보고 bench 항목을 {date, kw, rank, blog, title, postDate, chars(숫자|null), photos(숫자|null), videos, heads, map, note} 로 추가(같은 kw·rank·title 중복 제외, 최근 300개), done 에 분석한 키워드 추가.
   - 블로그 순위가 바로 전 기록보다 3칸 이상 떨어졌거나 순위 밖으로 빠진 키워드, 또는 AI 브리핑에서 링크클린 언급이 빠진 질문이 있으면 ai-secretary/data/rank-meeting.json items 에 engine:"naver-blog" 또는 engine:"naver-ai" 항목을 추가(같은 날 같은 kw/q 가 이미 있으면 갱신): cause(확인한 것만, 나머지 '추정', 하루 흔들림 가능성 — AI 브리핑이 인용한 곳·타지역 상위 글 패턴과 비교해 이유를 짐작), actions(우회 키워드 원칙 — 센 키워드 정면 돌파 대신 경쟁 약한 동네·상황·계절 질문형 글로 대표 글에 연결. 네이버 블로그 글은 대표님이 현장 사진으로 직접 올리므로 actions 는 "다음 블로그 초안 주제: …(질문형 제목)"(who 홍보수석, status "대표님 확인 필요") 와 홈페이지·플레이스 소식으로 할 수 있는 조치). 1~3위를 지킨 키워드·AI 브리핑에 언급된 질문은 note 에 "지킴 N개 · AI 브리핑 언급 M개". 보고에 memo(로그인 필요 등)가 있으면 그대로 status note 에. 대표님께 순위를 재촉하지 않는다(대표님 11/19: 권외면 마음이 아프다 — 숫자보다 '어떻게 다시 올릴지'로 쓴다).
   - 🏠 보고 homepan(또는 memo 의 "[홈판]" 줄)이 있으면 ai-secretary/data/homepan-stats.json(없으면 {"byWeek":{}}) byWeek[보고 date] = {total, main, titles}(숫자는 숫자로, 모르면 null), 최근 26주. main 이 0인 주가 4주 연속이면 rank-meeting.json 에 engine:"naver-homepan" 회의 항목(원인은 '추정', 다음 목요일 홈판형 글의 제목·대표 사진·주제 바꿀 방법 1~3개). status items.aside detail 에 "🏠 홈판 유입 지난주 N회(전체 M)" 한 줄(BLOG_PLAYBOOK 「🏠」 3번).
   - 🗓 월요일(KST)만 — 네이버 상위 글 패턴 분석: naver-bench.json 최근 28일 posts(10개 이상일 때만, 모자라면 note 에 "분석 대기: N개")로 글자 수·사진 수·동영상·소제목 수의 중앙값과 범위, 지도/명함/전화 비율, 작성일 최신성(최근 3개월 글 비율), 제목 형식(키워드 위치·숫자·후기/비용/체크리스트 등 유형별 개수), note 에 반복해서 나온 특징을 센다. 그 결과로 ai-secretary/data/naver-patterns.json 을 통째로 {"updatedAt":"YYYY-MM-DD","basedOn":글 수,"summary":한 줄,"stats":{chars:{median,min,max},photos:{...},videos,heads,mapRate,freshRate,titleTypes},"rules":[링크클린 블로그에 바로 적용할 규칙 6~10개 — 예: "사진은 상위 글 중앙값처럼 15~20장(현장 사진만, 지어낸 사진 금지)", "본문 1,800~2,500자", "제목 맨 앞 '지역+서비스' 뒤에 평수·상황"; 반드시 측정값 근거를 괄호에 '(상위 N개 중앙값 X)'처럼],"ek":[이케이클린용 규칙 4~6개 — 같은 근거, 이케이클린 말투·여성기업 특성에 맞게],"history":[{date,summary}] 최근 12} 로 쓴다. 지어낸 숫자 금지, 측정 안 된 것은 규칙에 넣지 않는다. 이 파일은 찰칵블로그 서버와 현장홍보 앱 음성 일지 블로그가 글 쓸 때마다 자동으로 읽는다.
4. 오늘 지시서 쓰기(08:00 전에 push 끝내기, 가장 먼저 해도 된다): ai-secretary/data/aside-today.json 을 통째로 {"date": 오늘 KST, "by":"Claude 비서실 홍보수석실", "note": 한 줄, "ourBlogs":["blog.naver.com/linkcleaning","blog.naver.com/ekclean"], "ourNames":["링크클린","이케이클린"], "ranks":[키워드 10~14개], "aiQuestions":[질문 6개], "benchKeywords":[키워드 2개], "drafts":[임시저장할 글 0~2개]}.
   - ranks = ai-secretary/data/keywords.json focus 키워드 전부 + 고정(제주 유품정리, 제주 입주청소, 제주 이사청소, 서귀포 입주청소, 서귀포 이사청소, 제주 곰팡이 청소, 제주 청소업체) + 최근 rank-meeting 의 naver-blog 하락 키워드, 중복 제거 최대 14개.
   - 📈 (QUALITY 5절, 11/26) ranks 에 ai-secretary/data/blog-review.json 에서 **발행 7일째인 글의 키워드**를 더한다. 다음 날 보고의 그 순위를 blog-review.json 해당 글 d7 {rank, checkedAt}(조회·공감이 메모에 있으면 views·likes)에 채운다.
   - ➕ (대표님 12/7 유튜브 정찰 — BLOG 🔎 "진입은 최신성, 유지는 검색 의도") **발행 3일째 글의 키워드도** ranks 에 더해 blog-review.json d3 {rank, checkedAt} 에 채운다. 그 글들은 memo 에 "[D3/D7] 키워드 | 통합 N위/없음 | 블로그탭 N위/없음" 줄을 넣게 해 통합검색과 블로그탭을 따로 기록(통합에서 빠져도 블로그탭에 남는 경우가 있어 하나만 보고 '빠짐'으로 판단하지 않음). 넓은 키워드와 구체 키워드(keywordNote)가 둘 다 있으면 둘 다 잰다.
   - 💰 (QUALITY 2절, 11/26) **월요일**엔 memo 맨 앞에 "[검색량] 네이버 검색광고(searchad.naver.com) → 도구 → 키워드 도구에서 아래 키워드의 월간 검색수 PC·모바일을 읽고, 네이버 블로그 탭에서 각 키워드 글 수(대략)·1~3위 글 날짜를 '[검색량] 키워드 | PC | 모바일 | 글수 | 1~3위 날짜' 한 줄씩. 로그인 화면이면 멈추고 '검색광고 로그인 필요'라고만(비밀번호 입력 금지)" + 후보 키워드 20~30개(시즌·동네·특수청소·이케이클린·살림 주제 섞어서)를 넣는다. 다음 보고의 [검색량] 줄을 keywords.json measured[] 에 넣는다(QUALITY 2절 형식). 측정 못 하면 measured 를 지어내지 않는다.
   - placeRanks(🔬 KEYWORD_LAB.md, 대표님 11/22) = keywords.json ladder 키워드 전부 + 고정 6개(제주 청소업체, 제주 입주청소, 제주 이사청소, 서귀포 청소업체, 서귀포 입주청소, 서귀포 이사청소) + **특수 4개(제주 유품정리, 서귀포 유품정리, 제주 특수청소, 제주 쓰레기집 청소 — 대표님 11/29 "유품정리 등은 아예 잡히지도 않는다")**, 중복 빼고 최대 14개. 어사이드는 네이버 지도에서 제주시점·서귀포점·이케이클린 순위(광고 제외)와 광고 수를 적는다.
   - (12/9 바꿈) aiQuestions 6개 중 **2개는 '방법·비용·왜' 질문형**(예: "제주 입주청소 업체 고르는 법", "제주 이사청소 비용", "제주 이사청소 업체 추천", "서귀포 입주청소 비용") — 추천형에는 AI 브리핑이 잘 안 뜨고 질문형·비교형에 뜬다. 결과의 src(출처 사이트)를 ai-visibility 회의에서 꼭 읽는다.
   - aiQuestions = 고정 4개("제주 청소업체 추천", "제주 입주청소 업체 추천", "서귀포 입주청소 추천", "제주 쓰레기집 청소 업체") + 요일마다 돌아가며 2개(ai-visibility.json 최신 회의의 미노출 질문 우선, 없으면 "제주 이사청소 업체", "제주 유품정리 업체", "제주 준공청소 업체", "제주 외벽 유리창 청소", "서귀포 이사청소 추천", "제주 상가 청소 업체" 중에서).
   - benchKeywords = 제주가 아닌 타지역 키워드 2개, naver-bench.json done 에 없는 것부터 차례로: 지역(서울, 부산, 세종, 수원, 대구, 인천, 대전, 광주, 울산, 창원, 천안, 청주, 용인, 고양, 김해, 강남, 해운대, 분당) × 서비스(입주청소, 이사청소, 거주청소, 곰팡이 청소, 쓰레기집 청소, 유품정리, 준공청소, 상가청소) 조합 — 같은 날 두 키워드는 지역도 서비스도 다르게, 입주·이사청소 위주로 시작해 특수 분야를 섞는다. 한 바퀴 다 돌면 done 을 비우고 다시.
   - 🤝 research(대표님 11/28 — QUALITY 3-6 ①): 내일 쓸 키워드(keywords.json weekPlan 의 내일 항목, 없으면 아침 근무 today.json golden 1번)로 "research": {"kw", "ask"} 를 넣는다. 보고 memo 의 [취재] 줄은 ai-secretary/data/research/{보고 date}-{kw}.json 의 "naver": [{title, chars, photos, photoKind, heads, unique, questions}] 로 저장(파일 없으면 {"kw","date"} 로 만들고, web·youtube 는 아침 근무가 채움).
   - 🔍 **어사이드가 올린 글도 완벽하게**(대표님 11/29 "어사이드 작성 글도 너가 완벽할 수 있게 적용시켜야 해"):
     ① 지시서에 넣는 글은 이미 QUALITY 3-6 편집회의·DESIGN 「🎨」·쭌쭌맘 틀을 통과한 것만(publish:true). photos 는 **1번이 표지 그림**(디자인실 cover), 그다음 본문 순서대로 — 어사이드는 그림을 새로 만들지 않는다(aside.html 4번에 적힘).
     ② 보고 memo 의 `[검수]` 줄(사진 수·남은 기호·소제목·태그·가운데 정렬)을 지시서 원본과 맞춰 본다. 하나라도 다르면 draft-queue 그 글에 fix:{what} 를 적고 **다음 지시서 drafts 맨 앞에 "수정" 글**로 다시 넣는다(title 같게, edit:true — 어사이드가 그 글의 「수정」으로 고침).
     ③ 발행 글 주소가 오면 Claude 가 직접 연다(내장 브라우저 또는 Claude in Chrome 새 탭, m.blog.naver.com 주소) — 첫 화면·중간·끝 3번 캡처해서 표지가 맞는지, 사진이 깨지거나 빠진 곳, 서식 기호, 줄이 뭉친 곳을 본다. 문제 있으면 ②처럼 수정 글로. 결과는 status items.aside detail 에 "🔍 검수: 제목 — 이상 없음 | 고칠 것 N개(무엇)".
   - drafts(대표님 11/20 승인 — 블로그 작성 협업): 먼저 오늘 ai-secretary/data/today.json 의 date 가 오늘이고 blog(매일 아침 근무 또는 14:37 대신 근무가 쓴 초안)가 있으면 draft-queue.json(없으면 {"items":[]}) items 에 {id:"YYYY-MM-DD-blog", blog:"blog.naver.com/linkcleaning", from:"M/D 아침 보고 블로그 초안", title, body, tags:keyword, category:blog.category, cover:blog.cover, photos:(blog.photos 를 [{url:"https://linkcleaning.github.io/ai-secretary/"+경로, caption:본문 [사진 N: 캡션]의 캡션}] 로 — 디자인실 표지·비교 그림, 11/26), publish:(blog.approval.publish == true), status:"pending", tries:0} 로 추가(같은 id 있으면 건너뜀). 그다음 status "pending" 인 것 중 오래된 순서로 최대 2개를 drafts 에 {blog, title, body, tags, category, publish, photos, cover(블로그 글의 cover 그대로 — 대표 그림, BLOG_PLAYBOOK 「🖼」)} 로 넣는다(대표님 11/25: publish:true = 비서실 3단계 승인 끝난 글 → 어사이드가 전체공개 발행, APPROVAL.md)(photos = 큐 항목의 photos [{url,caption}] 그대로, 없으면 빼기 — 대표님 11/21: 사진을 비서실에 주면 어사이드가 [사진 N] 자리에 넣어 임시저장, 11/21 시험 성공). 사진이 있는 글은 본문의 [사진 N: …] 번호와 photos 순서가 맞아야 한다. 본문의 [사진: …] 줄은 그대로 둔다(대표님이 그 자리에 사진). 이케이클린 블로그(ekclean) 글은 어사이드 로그인 계정이 다르므로 대표님이 따로 승인하기 전까지 넣지 않는다. publish:true 글은 어사이드가 발행, 아니면 임시저장만 — 페이지에 적혀 있음. 보고 drafts done:true 이고 publish 였던 글은 큐 status "published", 메모의 글 주소를 url 로. updatedAt 갱신. saved 된 지 30일 넘은 항목은 지운다.
5. status.json(ai-secretary/data): date 가 오늘이 아니면 {"date":오늘,"items":{}}로 시작, items.aside = {"done":true,"at":"HH:MM","note":"보고 받음·하락 N개·AI 언급 M/6·분석 글 K개·임시저장 J개" 또는 "어제 보고 없음","detail": 키워드별 "키워드 순위" 한 줄씩(0은 '밖') + 질문별 "AI 브리핑: 질문 — 있음/없음 · 언급/미언급" + 분석한 글 "타지역: 키워드 r위 — 사진 N장·글자 M자" + 임시저장된 글 "📝 네이버 임시저장됨: 제목 — 네이버 블로그 앱 → 글쓰기 → 임시저장 글에서 [사진] 자리에 현장 사진 넣고 발행만" + 오늘 맡긴 글 "📝 오늘 08:00 임시저장 예정: 제목" + 월요일이면 "📊 패턴 갱신: 규칙 요약"}. 보고가 없거나 실패면 done:false 와 함께 fix = {"why":쉬운 말 한 줄(예: "대표님 PC가 꺼져 있었거나 어사이드 루틴이 안 돌았어요"),"act":"내일 아침 다시 맡겨요","you":필요한 것만 한 단계(예: "PC를 켜 두고 어사이드에서 루틴이 켜져 있는지 확인") 또는 "없어요."}. 다른 키는 건드리지 않는다.
6. commit "어사이드 지시서 {날짜}" (attribution 줄 포함) → push(거부되면 git pull --rebase 후 다시). 공개 저장소이므로 고객 정보·전화번호(대표번호 제외)·허브 PIN 금지. 다른 업체 글은 분석 숫자·제목·특징만 적고 본문·사진을 베끼지 않는다. 금지어 '스카이차량'·'벌집클린'.
## 🧯 어사이드 루틴 세 가지 사고 막기 (대표님 11/30 유튜브 정찰 — 빌더 조쉬 「클로드 코드에 어사이드 브라우저 붙여 쓰는 법」, 80일 1,524건 사용 후기)
- 영상 속 실제 사고: ① 로그인이 풀리거나 구독이 끊겼는데도 루틴이 "완료"라고 **허위 보고** ② 두 시간마다 도는 루틴이 겹쳐 **같은 답글이 두 번** ③ 어사이드가 결제 계정에 기계처럼 정보를 입력하다 **10분 만에 계정 정지**. 공인인증서·PASS·문자 인증은 사람만.
- 우리 대응: ① 어사이드 보고의 '발행·임시저장 완료'는 글 주소(또는 [검수] 줄)가 있을 때만 믿는다 — 주소 없이 "완료"만 있으면 status 에 "⚠️ 확인 안 됨"으로 남기고 다음 지시서에서 그 글이 실제 있는지 먼저 확인시킨다. ② 지시서에 넣는 답글·발행 항목마다 id 를 붙이고, 보고에 같은 id 가 이미 done 이면 다음 지시서에 다시 넣지 않는다(같은 글·같은 답글 두 번 금지). ③ 어사이드에게 결제·가입·인증 입력은 맡기지 않는다(기존 금지 그대로).

## 📊 블로그 통계실 (대표님 12/4 — 유튜브 뉴타입 「네이버 홈판 1등의 비밀」 "이런 식으로 통계를 내고 분석을 해야하지 않겠니")
크리에이터 어드바이저·블로그 통계는 Claude 브라우저에서 막혀 있다(12/4 확인) → **숫자는 어사이드가, 분석은 Claude가.** 숫자는 화면에 보이는 그대로만, 모르면 "?"(추정 금지).
- **매주 월요일 지시서 memo 맨 앞**: "[성적표] 크리에이터 어드바이저(creator-advisor.naver.com)에서 blog.naver.com/linkcleaning · ekclean · linkdole 각각 지난 7일: `[성적표] 블로그 | 조회수 합계 | 유입경로 검색%·메인(홈판)%·기타% | 조회 상위 5개 글 '제목=조회수' | 유입 검색어 상위 5개 '검색어=수'` 한 줄씩. 화면을 고치거나 설정을 바꾸지 말 것."
- **매월 첫 월요일 추가**: "[홈판20] 크리에이터 어드바이저 → 트렌드 → 메인 유입 트렌드 → 월간·지난달: 베스트 20개 `순위 | 제목 | 블로그 이름 | 분야` 한 줄씩. 그리고 같은 화면에서 '리빙'·'생활' 분야가 따로 있으면 그 상위 10개도."
- 보고가 오면: `ai-secretary/data/blog-stats.json`(없으면 {"weeks":{},"homepan20":{}})의 weeks[보고 date][블로그] = {views, search, main, etc(숫자 %), top:[{title,views}], kws:[{kw,n}]}, homepan20[YYYY-MM] = [{rank,title,blog,field}] 로 넣는다(모르면 null). 최근 26주·12개월만.
- **분석 (Claude, 같은 근무에서 — 영상 방식 그대로 '표로 세고, 달마다 비교')**:
  ① 우리 글: blog-stats top 글을 draft-queue·blogimg 기록과 맞춰 글마다 특징(글자 수·사진 수·제목 유형[검색형/궁금증형]·판단 기준 3줄 유무·주제·발행 시각)을 붙이고, 조회 많은 글과 적은 글의 차이를 **개수와 비율로** 적는다.
  ② 홈판20(월 1회): 제목 유형(검색형 vs 궁금증형) 비율, 주제 유형(사람·생활정보·제품·사건 등) 비율, 지난달과 비교해 오른 것/내린 것.
  ③ 결론은 "그래서 다음 주 우리 글은 이렇게 바꾼다" 1~3줄 + 근거 숫자. `ai-secretary/data/meetings.json`에 {type:"통계회의", date, findings, actions} 로 남기고 월요일 아침 보고 「📊 이번 주 성적표」에 블로그별 조회·홈판 비율·잘된 글 1개·고칠 점 1개를 보여 준다.
  ④ 표본이 작으면(글 5개 미만·2주 미만) "아직 경향만"이라고 쓰고 지침은 바꾸지 않는다. 2주 연속 같은 결과일 때만 BLOG_PLAYBOOK 「📊 통계로 정한 규칙」에 추가.


## 🤖 AI 브리핑 뜸·안 뜸 기록 (대표님 12/8 20:20 승인 — QUALITY 3-9 ①)
- 키워드 순위를 잴 때 같은 검색 화면에서 **AI 브리핑이 뜨는지**도 본다. keywords.json 해당 키워드에 `aiBriefing: {date, shown: true/false, sources: [인용된 블로그·업체 이름 최대 3개], ours: true/false}` 를 남긴다.
- 뜨는 질문형 키워드는 다음 weekPlan에 먼저 배정되도록 aside-asks.json에 "AI 브리핑 뜸" 표시로 넘긴다.
- 플레이스 AI 브리핑(업체 정보 쪽)은 스마트플레이스 'AI 정보' 메뉴에서만 확인 가능 — 이 메뉴는 Claude 브라우저로 열 수 없어 대표님 확인 몫.


## 🔎 키워드 노출 확인 (12/10 대표님 "네이버에 제목을 그대로 복사 붙여넣기 해야 뜬다")
- 지시서 memo 에 매일 한 줄: 최근 7일 안에 올린 링크클린·이케이클린 블로그 글마다 **제목 통째가 아니라 대표 키워드(예: '서귀포 카펫청소')만** 네이버 블로그 탭에 검색해 '[노출] 글 주소 | 키워드 | 몇 위(30위 밖이면 밖) | 제목 통째로 검색해야만 뜨는지 Y/N' 을 보고.
- 제목을 통째로 넣어야만 뜨면(Y) = 그 글은 키워드로 검색되지 않는 상태. 다음 근무가 제목(검색되는 말 개수 규칙)·첫 세 줄을 고치는 할 일을 aside-asks 에 바로 만든다. 2주 넘게 Y 면 저품질·누락 의심으로 회의 안건.
