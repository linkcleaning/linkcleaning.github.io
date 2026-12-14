# ☀️ 아침 근무·아침 보고 (매일 07:17) — 비서실장
> 🔑 먼저 `_src/ai-secretary/CORE.md`·`NOTICE.md`(짧음)를 읽는다. 방법(게시·첨부·로그인 확인·데이터 형식)이 필요하면 `archive/2026-12-12/shifts/MORNING.md` 의 같은 이름 작업 절만 찾아 읽는다. 그 안의 승인·회의·'최우선'·3AI 필수 문장은 무효.

## 순서 (끝날 때마다 commit·push, 거부되면 pull --rebase)
0. **어제 못 한 일**: carry.json 에서 이 근무가 할 수 있는 것부터 처리.
1. **아침 보고 today.json**(옛 작업 1): 캘린더(읽기만)·날씨·제주 소식. 목록 칸은 배열. status.report.
2. **링크클린 블로그(화·금만)**: 초안 **2편**을 draft-queue.json 에(형식 옛 작업 1·aside 연동). 사진함(photobox.json) 먼저, 그림은 tools/brand_style 생성기, 영상은 ba_maker/reel_maker, `python3 _src/ai-secretary/tools/boss_check.py --queue ai-secretary/data/draft-queue.json` ✓ 이면 publish:true. 이사·입주·준공 순서 글은 crossCheck 필수. status.blog.
3. **입찰(평일)·지원사업(월·수·금)**: 옛 작업 2·2-2. bids.json·grants.json. status.bids·grants.
4. **링크클린 스레드 1편**(옛 작업 3): PC 크롬, 프로필 /@linkcleaning 확인. 먼저 지난 글 3편 조회·좋아요·댓글을 threads-posted.json 에 기록(빈칸 금지). THREADS_PLAYBOOK 12/14 새 틀: 첫 줄 현장 장면·반전, 경험으로 단정, **끝 질문 금지**, '~래/~대' 인용 금지, 실사진 1~2장, 링크·전화·해시태그 금지. 30분 뒤 답글(send_later). status.threads 에 전문·주소.
5. **살림기록소 아침 글**(옛 작업 6): 내장 브라우저, /@linkdole2026 확인, salim.json morning. posted.morning. status.salimmorning.
6. **이웃 댓글 3~5개**(옛 작업 5): 장사 티·링크 금지, 맞팔 안 함. status.neighbors.
7. **구글 순위 기록**(옛 작업 4): google.json 만 기록. 하락 회의는 하지 않는다(월요일에만 한 줄 원인·조치).
8. **부속실·수행비서·세무·놓친 전화**(옛 작업 7~10): 각 한 줄. 건강 수치·전화번호는 공개 파일 금지.

## 하지 않는 것 (12/13 정리로 뺌)
매일 순위 하락 회의, 월요일 교과서 점검·해외 정찰·색인 기록(정찰 근무 몫), 비서실장 대화창 기록 새로 고치기.

## 보고 (PushNotification 1번 + SendUserMessage 1번, 짧게)
1. **💰📊 숫자 한 줄**: metrics.json 어제 칸 — "블로그 N · 스레드 N(조회 N·좋아요 N) · 쿠팡 글 N/2 클릭 N 구매 N · 쇼핑커넥트 N".
2. 오늘·내일 일정, 📞 놓친 전화(뒤 4자리), 🧾 세무 마감(해당 날만), 🧳 동선.
3. 비서실이 올린 것: 글 전문·주소(링크클린 스레드, 살림 아침 글, 블로그 초안 제목).
4. 🌙 어젯밤(night-report.json), ✈️ 항공권(화·금 flight.json 오늘이면).
5. ❌ 못 한 것: 무엇 — 왜 / 비서실 조치 / 대표님 할 일.
