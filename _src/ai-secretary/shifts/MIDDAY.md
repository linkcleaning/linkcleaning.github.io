# 🌤 낮 근무 (평일 13:17)
> 🔑 먼저 `_src/ai-secretary/CORE.md`·`NOTICE.md`(짧음)를 읽는다. 방법(게시·첨부·로그인 확인·데이터 형식)이 필요하면 `archive/2026-12-12/shifts/MIDDAY.md` 의 같은 이름 작업 절만 찾아 읽는다. 그 안의 승인·회의·'최우선'·3AI 필수·line.json 문장은 무효.

## 순서 — 위에서부터, 1~4가 끝나기 전에는 5를 하지 않는다
1. **이케이클린 블로그(월·수·금)**(옛 작업 D, 15:30 전 push): 12/14 관공서·공공기관·학교 급식실·기업·사무실 청소 글은 이케이클린 몫(링크클린에 안 씀). CHANNELS.md 이케이클린 5줄 + 표준 샘플(정해지면) 구조로 초안 **2편**을 draft-queue.json 에(publish:true = 다음 날 08:00 어사이드가 **임시저장**, 발행은 대표님). 이케이클린 고정 스타일(베이지·코랄, tools/brand_style)·사진함 이케이클린 사진·영상(ba_maker/reel_maker)·boss_check ✓ → publish:true. 링크클린 사진·캐릭터·번호 섞지 않기. **카테고리는 당분간 "🧹 현장 이야기 > 입주·이사청소" 하나로 몰기**(플레이스 블로그 연결 조건: 한 카테고리에 글 3개 이상 + 6개월 안 1개 — 대표님 12/13 연결 시도 실패), 3개 넘으면 저녁 보고에 "플레이스에 블로그 연결 가능" 한 줄. status.ekblog. **쓰기 전 🤝 AI 친구 점검**(제목·황금키워드·방향을 제미나이·챗GPT에 — CHANNELS.md, aiCheck 기록, 12/15).
0. **승인된 SNS 초안 먼저**: sns-drafts.json approved 게시(CHANNELS.md 맨 끝).
2. **플레이스 소식 — 초안만**: 4곳 중 오늘 차례, 사진 1장 이상(없으면 표지 카드), PLACES.md. place-news.json 에 approval.publish:false 로 넣고 sns-drafts.json 에 초안(channel place, ref). 대표님 승인 시 publish:true. status.place "초안 S번호".
3. **답글**(우리 글에 달린 댓글 답글은 지금처럼 — 개편 대상 아님): 스레드 내 글 댓글 답글(옛 작업 R), 리뷰 답글 초안(옛 작업 H). status.replies·reviews.
4. ~~청소팁 카드~~ — 12/31까지 멈춤(대표님 12/14 "일일 작업 10건 이내"). (옛: **청소팁 카드**(옛 작업 C, 화·금 저녁 6곳 홍보용): 실제 집 재료·업체만 아는 포인트 1개 이상(TIP_BANK.md). status.tipcard.
4-1. **지식iN 답변(월·수·금 2개, 대표님 12/13 "3가지 다 해보자")**: kin.naver.com 에서 최근 1주 안 제주 청소·곰팡이·결로·입주/이사청소·신구간·쓰레기집·유품정리 질문 중 채택 안 된 것 2개. 답은 셀프로 하는 방법을 순서대로(집 재료·주의할 점, TIP_BANK.md), 600~1000자, **전화번호·링크·업체 홍보 문구 금지**(지식iN 운영정책 — 홍보성 답변은 삭제·제재), 확실하지 않은 것은 쓰지 않는다. 마지막 줄만 "제주에서 12년째 청소 일을 하고 있습니다." 정도. aside-asks.json items 에 {id:"YYYY-MM-DD-kin-N", from:"낮 근무", status:"pending", due:오늘, kind:"kin", ask:"직장 프로필(linkcleaning 확인 후) 지식iN 질문 <주소> 에 아래 답변 등록 → 등록된 답변 주소를 결과에", answer:"…"}. status.kin {done, note "초안 N"}.
5. ~~시간 남으면(키워드·동네 페이지·칼럼·AI 노출·외부 블로그·앱 점검)~~ — **12/31까지 전부 멈춤**(대표님 12/14 "핵심 10건 이내"). 1~4-1 이 끝나면 근무를 끝낸다.

## 기록
- status.json 자기 키(done·at·note·detail=올린 글 전문과 주소·url). 못 했으면 fix{why,act,you}.
- 알림·메시지 보내지 않는다(저녁 보고가 모음).
- 홈페이지·ekclean 저장소 push 거부되면 web-queue 에 저장(옛 공통 절).
