# 🌤 낮 근무 (평일 13:17)
> 🔑 먼저 `_src/ai-secretary/CORE.md`·`NOTICE.md`(짧음)를 읽는다. 방법(게시·첨부·로그인 확인·데이터 형식)이 필요하면 `archive/2026-12-12/shifts/MIDDAY.md` 의 같은 이름 작업 절만 찾아 읽는다. 그 안의 승인·회의·'최우선'·3AI 필수·line.json 문장은 무효.

## 순서 — 위에서부터, 1~4가 끝나기 전에는 5를 하지 않는다
1. ~~이케이클린 블로그 초안~~ — 12/17부터 06:41 ☁️ 블로그 초안 근무가 1편씩 쓴다. 대신 **🤝 AI 친구 점검 덧붙이기**(PC 브라우저): aiCheck 가 skip 이거나 verdict 없는 글(링크클린·이케이클린 draft-queue — 서랍 글 포함, 살림 homepan) 전부를 **CHANNELS.md '🤝 블로그 발행 승인 = 세 AI 다수결'(12/21)** 대로 — 제목·키워드 투표(동점이면 제미나이 안) → 본문 제미나이 1번(민감 현장만 챗GPT 1번 더) → bossOk. status "hold" 글은 건드리지 않는다. 이미 임시저장된 글은 본문 대신 fix-notes 에 남기고 OK 판정만 받는다.
0-1. **🤝 살림 예약 글 AI 친구 점검 (12/26 대표님 — 맨 먼저)**: homepan.json 에서 needAi:true 인 글을 reserve 순으로 하루 최대 3편 — 먼저 aiCheck.geminiAuto(새벽·낮 GitHub 자동 제미나이 기록, PC 없이)를 읽는다: 이 기록이 제미나이 1표다. 여기에 클로드 1표(+챗GPT 1표, PC가 켜져 있으면)를 더해 다수결 — 제목 후보 3개·키워드 3개를 클로드·제미나이·챗GPT 1표씩 다수결(동점 제미나이), 본문은 제미나이 "발행 전 최종 검수" 1회 → 고칠 곳 반영 → aiCheck {vote, gemini, at} 기록 후 needAi 지움(그래야 어사이드가 예약). 수정 필요로 끝나면 needAi 유지, 결재함에 안 올림.
0. **SNS 초안 먼저**: sns-drafts.json pending → AI 친구 2명 검수(CHANNELS.md 「🗂」 12/20) → 둘 다 OK·approved 게시.
0-1. **✅ 결재함 처리(12/21 대표님 "결재함 탭")**: PC 크롬 새 탭에서 https://linkclean-promo.han0829.workers.dev/api/hub/decide 를 읽는다(비밀번호 없이 GET). done:false 인 것만, id 로 구분해 처리: `blog-<글id>` ok → draft-queue 그 글 publish:true · status "pending" · approval.bossOk {by:"대표님(결재함)", at} / hold → status "hold". `day-<날짜>-<번호>`·`meet-…` ok → 그 제목대로 처리(대표님이 "그 번호 해줘"라고 하신 것과 같음), hold → 하지 않고 그대로 둠. `photo-…` → 처리할 것 없음(대표님이 데스크톱 앱에서 재승인함). `carry-<key>`(밀린 일 정리, 12/25 버튼 「▶ 진행 / 🗑 그만」) ok = **진행** → carry.json 그 항목의 decide·ask 를 지우고 since 를 오늘로, `boss:"go"`(대표님이 진행 지시)를 붙인다. 이 표시가 있는 항목은 모든 근무가 '어제 못 한 일' 맨 앞에서 먼저 처리하고, 대표님 손이 필요한 일이면 다음 아침 보고 🔴 칸에 '무엇을·어디서' 한 줄로 올린다. 그냥 들고만 있지 않는다. / hold = **그만** → carry.json 에서 그 항목을 지움. 플레이스 소식은 결재함 [승인] 때 허브 placeok 로 바로 가므로 여기서 할 일 없음. 처리한 것마다 같은 주소에 POST {"id":…,"done":true,"note":"한 일 한 줄"} (헤더 X-Hub-Pin: {허브 비밀번호}) — 같은 일을 두 번 하지 않게.
2. **플레이스 소식 — 초안만**: 4곳 중 오늘 차례, 사진 1장 이상(없으면 표지 카드), PLACES.md. place-news.json 에 approval.publish:false 로 넣고 sns-drafts.json 에 초안(channel place, ref). 대표님 승인 시 publish:true. status.place "초안 S번호".
2-1. **💬 카카오 소식 게시(12/29)**: sns-drafts 의 channel kakao 초안 중 approved(또는 AI 친구 2명 OK)를 CHANNELS.md 「💬 카카오 소식」 순서대로 파트너센터에 직접 게시(무료 소식만, 채널 메시지 금지). 하루 채널당 1건. status.kakao "게시 N건".
2-2. **📱 토스 미니앱 '장실' 점검(12/29 대표님 "비서실에서 가끔 보고 확인") — 월·목만**: PC 크롬에서 앱인토스 콘솔(apps-in-toss.toss.im, 워크스페이스 링크클린 → 장실)을 열어 ① 출시 상태 ② 대시보드 사용자 수(지난 점검 대비) ③ 새 리뷰·사용자 문의 ④ 콘솔 공지·검수 반려/경고를 본다. 숫자만 metrics.json `toss.jangsil` 에 {date, users, reviews, asks} 로, 문의·리뷰는 답글 초안만(보내지 않음 — 대표님 확인). 경고·반려·노출 문제는 다음 아침 보고 [앱/홈페이지] 🔴 한 줄. 로그인이 풀려 있으면 CORE 🔑 규칙. status.toss {done, note "사용자 N·문의 N"}.
3. **답글**(우리 글에 달린 댓글 답글은 지금처럼 — 개편 대상 아님): 스레드 내 글 댓글 답글(옛 작업 R), 리뷰 답글 초안(옛 작업 H). status.replies·reviews.
4. ~~청소팁 카드~~ — 12/31까지 멈춤(대표님 12/14 "일일 작업 10건 이내"). (옛: **청소팁 카드**(옛 작업 C, 화·금 저녁 6곳 홍보용): 실제 집 재료·업체만 아는 포인트 1개 이상(TIP_BANK.md). status.tipcard.
4-1. **지식iN 답변(월·수·금 2개, 대표님 12/13 "3가지 다 해보자")**: kin.naver.com 에서 최근 1주 안 제주 청소·곰팡이·결로·입주/이사청소·신구간·쓰레기집·유품정리 질문 중 채택 안 된 것 2개. 답은 셀프로 하는 방법을 순서대로(집 재료·주의할 점, TIP_BANK.md), 600~1000자, **전화번호·링크·업체 홍보 문구 금지**(지식iN 운영정책 — 홍보성 답변은 삭제·제재), 확실하지 않은 것은 쓰지 않는다. 마지막 줄만 "제주에서 12년째 청소 일을 하고 있습니다." 정도. aside-asks.json items 에 {id:"YYYY-MM-DD-kin-N", from:"낮 근무", status:"pending", due:오늘, kind:"kin", ask:"직장 프로필(linkcleaning 확인 후) 지식iN 질문 <주소> 에 아래 답변 등록 → 등록된 답변 주소를 결과에", answer:"…"}. status.kin {done, note "초안 N"}.
5. 🔍 **구글 30% 몫(12/18 대표님 "27년 1월 네이버·구글 최상위권" — STANDARD 1번, 12/19부터 재개)**: 요일마다 하나만, 결과는 `ai-secretary/data/google-sync.json` items 에 {date, kind, for, title, body, src(원본 네이버 글 id), status:"draft"}.
   - 월: **GBP 소식 초안** 2개(링크클린 제주시점·서귀포점 — 이번 주 네이버 글을 요약, 실사진 1장, 064-763-4545) / 화: **블로거 글 1편**(이번 주 링크클린 네이버 글을 요약·구조화: 핵심 3줄 + 표/체크리스트 + 사진 1~2장 + 원문 링크, 복붙 금지) / 수: **홈페이지 동네 페이지 초안 1개**(동 단위, 실제 현장이 있는 동만) / 목: **구글 순위·AI 개요 점검**(WebSearch 로 "제주 입주청소"·"제주 청소업체"·"서귀포 입주청소" 등 5개, 우리 사이트·GBP 순위와 AI 답변에 이름이 나오는지 metrics.json google 칸에 숫자로) / 금: **홈페이지 칼럼 초안 1편**(그 주 블로그 Q&A 를 질문형 제목으로).
   - 홈페이지(linkclean-web)는 **초안만** — push 는 대표님 승인 후(CORE). GBP·블로거 게시도 대표님 확인 후. 못 하면 이유와 대표님 할 일을 status.midday.note 에.

## 기록
- status.json 자기 키(done·at·note·detail=올린 글 전문과 주소·url). 못 했으면 fix{why,act,you}.
- 알림·메시지 보내지 않는다(저녁 보고가 모음).
- 홈페이지·ekclean 저장소 push 거부되면 web-queue 에 저장(옛 공통 절).
