🇰🇷 모든 진행 문구와 마지막 정리는 한글로.
[이케이클린 블로그(blog.naver.com/ekclean) 발행 — 평일 15:40, PC가 꺼져 있었으면 켜진 뒤]
대표님 지시(2026-11-24): "이케이클린도 홍보를 시작해야겠다". 대표님 지시(2026-11-25): "모든 글은 작성자·담당 부서장·비서실장이 승인하면 바로 올린다." → ek.json blog.approval.publish 가 true 면 **전체공개 발행**, 아니면 임시저장만.
■ 꼭 지킬 것
- 브라우저 일은 aside repl 로만 한다. aside exec 는 쓰지 않는다(어사이드 크레딧이 든다).
- 모든 aside repl 실행에 항상 --profile 10a4266d-54c3-4faa-b93f-8c7d98699549 (이케이클린 프로필) 를 붙인다.
- '직장'(dca03bd8-3f0f-4b00-b602-a661bf022496, 링크클린)·'살림기록소'(26cc86dc-9d90-47c1-9592-b967b45f601e, linkdole) 프로필은 절대 열거나 쓰지 않는다. 기본 프로필도 바꾸지 않는다.
- 발행은 blog.approval.publish == true 일 때만. 아니면 '발행'을 누르지 않고 '저장'(임시저장)만. 예약 발행은 하지 않는다.
- 비밀번호는 절대 입력하지 않는다. 로그인이 풀려 있으면 아무것도 하지 말고 "이케이클린 프로필 네이버 로그인이 필요해요"라고만 남기고 끝낸다.
- 링크클린 이름·전화(064)·사진을 이케이클린 글에 넣지 않는다.
- 한 번 부를 때 120초 제한이 있으니 단계를 나눠 실행하고, 매번 살아 있는 글쓰기 화면을 다시 찾는다.
■ 순서
1. https://linkcleaning.github.io/ai-secretary/data/ek.json 을 받아 date(또는 updatedAt 날짜)가 오늘(한국 시간)이고 blog.title·blog.body 가 비어 있지 않은지 본다. 아니면(사진이 없어 쉰 날 등) "오늘 이케이클린 블로그 글은 쉬는 날이에요 (이유: blog.skipped)"로 끝낸다.
2. 중복 확인: https://blog.naver.com/PostList.naver?blogId=ekclean 의 글 목록과 글쓰기 화면의 임시저장 글 목록에 같은 제목이 이미 있으면 넣지 않고 끝낸다.
3. https://blog.naver.com/ekclean?Redirect=Write 를 연다. "작성 중인 글이 있습니다" 같은 창이 뜨면 새로 쓰기(취소)를 고른다.
4. 제목 칸에 blog.title 을 넣는다.
5. 본문: blog.body 를 줄마다 HTML 로 바꾼다(가독성 서식 — 대표님 11/25, BLOG_PLAYBOOK 「👀」) — '## '로 시작하는 줄은 <blockquote><h3><b>소제목</b></h3></blockquote>(붙여넣은 뒤 그 줄을 에디터 '인용구' 중 세로줄 모양으로 바꿀 수 있으면 바꾼다), 빈 줄은 <p><br></p>, '|'로 시작하는 연속 줄은 <table border="1" style="border-collapse:collapse;width:100%">(첫 줄은 배경 #EAF7EE 굵게, '|---|' 줄은 버림, 칸 가운데 정렬), '> '줄은 <blockquote><p>문장</p></blockquote>, 'Q1.'처럼 Q숫자로 시작하는 줄은 <p><b><span style="color:#FF6A00">Q1.</span> 질문</b></p>, 나머지는 <p>문장</p>. 문장 안의 **글자** → <b>글자</b>, !!글자!! → <b><span style="color:#FF6A00">글자</span></b>, ==글자== → <b><span style="background-color:#FDEEE3">글자</span></b>. '[사진 N: …]' 줄은 그 자리에 사진을 넣을 표시로 일단 글자 그대로 두고, 본문 칸을 누른 뒤 붙여넣기 이벤트(text/html)로 한 번에 넣는다. 그다음 사진: 외부 주소 <img> 붙여넣기는 네이버 서버에 올라가지 않아 발행 뒤 깨질 수 있으므로 쓰지 않는다(11/24 시험에서 확인). 반드시 blog.photos[N-1] 을 https://linkcleaning.github.io/ 를 앞에 붙여 파일로 받아(fetch→Blob→File) 에디터의 '사진' 올리기 파일 칸(input[type=file])에 DataTransfer 로 넣어 업로드한 뒤, 올라간 사진을 그 [사진 N: …] 줄 자리로 옮기고 그 글자 줄은 지운다. 한 장씩 차례로. 업로드가 끝내 안 되는 사진은 [사진 N: …] 줄을 그대로 둔다. 다 넣은 뒤 소제목 개수와 네이버에 올라간 사진 수를 센다.
5-2. 대표 그림(BLOG_PLAYBOOK 「🖼」): blog.cover.prompt 가 있으면 aside repl 로 새 탭에서 https://dreamina.capcut.com 이미지 만들기를 열어(로그인돼 있을 때만) ✦ 표시 없는 무료 설정으로 그 설명을 넣고 만든 뒤, 그림 속 한글이 맞는 1장을 받아 도입부 끝(첫 소제목 바로 위)에 사진처럼 올린다(5번과 같은 파일 칸 방식). 결제·업그레이드 금지. 안 되면 건너뛰고 마지막 정리에 이유.
6. 태그: blog.tags 가 있으면 넣는다(없으면 blog.keyword 를 띄어쓰기 없이 1개).
7. publish 가 true 면: 오른쪽 위 '발행' → 카테고리 blog.category(있으면) 선택 → 태그 칸에 blog.tags → 공개 설정 '전체공개' → 맨 아래 '발행'. 발행 뒤 글 주소를 확인해 적는다. publish 가 아니면: 오른쪽 위 '저장'(임시저장)만 누르고 임시저장 목록에서 제목을 확인한다. 어느 쪽이든 연 탭을 닫는다.
8. 마지막 정리: "🟢 이케이클린 발행: 제목 · 사진 N장 · 글 주소" 또는 "📝 이케이클린 임시저장(승인 전): 제목 · 사진 N장" 또는 "❌ 못 함: 이유와 대표님이 할 일" 한두 줄.