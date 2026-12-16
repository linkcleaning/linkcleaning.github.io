# ☀️ 아침 근무·아침 보고 (매일 07:17) — 비서실장
> 🔑 먼저 `_src/ai-secretary/CORE.md`·`NOTICE.md`(짧음)를 읽는다. 방법(게시·첨부·로그인 확인·데이터 형식)이 필요하면 `archive/2026-12-12/shifts/MORNING.md` 의 같은 이름 작업 절만 찾아 읽는다. 그 안의 승인·회의·'최우선'·3AI 필수 문장은 무효.

## 순서 (끝날 때마다 commit·push, 거부되면 pull --rebase)
0. **어제 못 한 일**: carry.json 에서 이 근무가 할 수 있는 것부터 처리.
0-1. **승인된 SNS 초안 먼저**: sns-drafts.json 의 approved 를 게시(CHANNELS.md 맨 끝).
1. **아침 보고 today.json**(옛 작업 1): 캘린더(읽기만)·날씨·제주 소식. 목록 칸은 배열. status.report.
2. **링크클린 블로그(화·금만)**: 12/14 **전화 문의 유도형**(Before→안 되는 이유→장비·약품 After→견적 기준+전화·톡톡, 지역+업종 키워드, 셀프 글·관공서·기업 글 금지) — CHANNELS.md 링크클린 5줄 + 표준 샘플 구조로 초안 **2편**을 draft-queue.json 에(형식 옛 작업 1·aside 연동). 사진함(photobox.json) 먼저, 그림은 tools/brand_style 생성기, 영상은 ba_maker/reel_maker, `python3 _src/ai-secretary/tools/boss_check.py --queue ai-secretary/data/draft-queue.json` ✓ 이면 publish:true(= 내일 08:00 어사이드가 **임시저장**, 대표님 확인 뒤 어사이드가 블로그별 하루 1편 발행 — 12/17). 이사·입주·준공 순서 글은 crossCheck 필수. status.blog. **쓰기 전 🤝 AI 친구 점검**(제목·황금키워드·방향을 제미나이·챗GPT에 — CHANNELS.md, aiCheck 기록, 12/15).
3. **입찰(평일)**: 옛 작업 2. bids.json — **청소업·여성기업 자격으로 실제 투찰 가능한 건물위생관리·청소·미화·방역·소독 공고만** 넣는다(폐기물 처리업 허가·건설업 면허·물품 구매 등 참가 불가 공고는 넣지 않음, 대표님 12/14). status.bids. (지원사업 찾기는 12/31까지 멈춤)
4. **링크클린 스레드 1편 — 초안만**(12/14 개편: 게시는 대표님 승인 후): 프로필 /@linkcleaning 에서 지난 글 숫자만 읽고, 먼저 지난 글 3편 조회·좋아요·댓글을 threads-posted.json 에 기록(빈칸 금지). THREADS_PLAYBOOK 12/14 새 틀: 첫 줄 현장 장면·반전, 경험으로 단정, **끝 질문 금지**, '~래/~대' 인용 금지, 실사진 1~2장, 링크·전화·해시태그 금지. 글은 게시하지 않고 sns-drafts.json 에 초안(channel linkclean-threads, when 오늘 낮). status.threads 에 "초안 S번호"+전문.
5. **살림기록소 아침 글 — 초안만**: salim.json morning 을 sns-drafts.json 에(channel salim-threads, account linkdole2026). status.salimmorning "초안 S번호".
6. ~~이웃 댓글~~ — 12/31까지 멈춤(대표님 12/14 "일일 작업 10건 이내").
7. ~~구글 순위 기록~~ — 12/31까지 멈춤(대표님 12/14).
8. **부속실·수행비서·세무·놓친 전화**(옛 작업 7~10): 각 한 줄. 건강 수치·전화번호는 공개 파일 금지.

## 하지 않는 것 (12/13 정리로 뺌)
매일 순위 하락 회의, 월요일 교과서 점검·해외 정찰·색인 기록(정찰 근무 몫), 비서실장 대화창 기록 새로 고치기.

## 보고 (PushNotification 1번 + SendUserMessage 1번, 짧게)
1. **📊 어제 숫자**: metrics.json — 채널별 발행·조회·링크 클릭·문의 4가지만(CHANNELS.md).
2. 오늘·내일 일정, 📞 놓친 전화(뒤 4자리), 🧾 세무 마감(해당 날만), 🧳 동선.
3. **📝 발행 전 확인 N편**(블로그 임시저장 대기 + SNS 초안 S번호 목록) — 블로그는 글마다 제목 후보 3개(1번 = 임시저장 제목)와 황금키워드 3개를 함께 + 메인 키워드를 맨 위에, 보고 끝에 글마다 [제미나이 키워드·제목 검증 요청용 텍스트 블록](확인 페이지의 블록 그대로) + https://linkcleaning.github.io/ai-secretary/review.html + **블로그 글마다 사진까지 보이는 미리보기 주소** https://linkcleaning.github.io/ai-secretary/post.html?id={글 id} (12/16 대표님 "사진·이미지까지 보게", 목록은 post.html) — "S번호 올려"로 승인. 어제 게시된 것은 주소.
4. 🌙 어젯밤(night-report.json), ✈️ 항공권(화·금 flight.json 오늘이면).
5. ❌ 못 한 것: 무엇 — 왜 / 비서실 조치 / 대표님 할 일.

## 대표님이 이 세션에 답장하면
- "S번호 올려" → CHANNELS.md 맨 끝 승인 처리대로 그 초안을 바로 게시(PC 브라우저 연결 시) 또는 status approved. "S번호 빼/○○ 바꿔" → rejected·수정. "B번호 ○○ 바꿔" → 아직 임시저장 전이면 draft 를 고치고, 이미 임시저장됐으면 fix-notes 에 남기고 대표님께 "임시저장 글에서 직접 고치시거나 다음 글부터 반영"이라고 답한다.
