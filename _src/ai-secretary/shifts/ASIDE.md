# 📘 어사이드 지시서 (매일 07:43, 08:00 전에 push)
> 🔑 먼저 `_src/ai-secretary/CORE.md`·`NOTICE.md`(짧음)와 **그 글 회사의 주문장 `books/`만** 읽는다(12/18 — 다른 회사 주문장은 열지 않음). 데이터 형식·보고 읽는 법은 `archive/2026-12-12/shifts/ASIDE.md` 2~5번 참고. 그 안의 승인·회의·'최우선'·벤치마크 분석·취재 문장은 무효(시간 남으면만).

블로그: 링크클린 blog.naver.com/linkcleaning · 이케이클린 blog.naver.com/ekclean · 살림 blog.naver.com/linkdole

1. **지시서 먼저**: ai-secretary/data/aside-today.json 통째로 {date, by, note, ourBlogs, ranks, placeRanks, aiQuestions, drafts, memo}.
   - 🟩 **대표이미지(12/18)**: 블로그 글 지시마다 "사진 1(정사각형 썸네일)을 대표이미지로 지정"을 넣는다 — 링크클린·이케이클린·살림기록소 모두. photos[0] 이 -thumb.jpg 가 아니면 메모에 "썸네일 없음"으로 남기고 그대로 진행.
   - 🧾 **상담 카드(12/15 대표님)**: 링크클린·이케이클린 블로그 글은 지시서에 넣을 때 photos 맨 끝에 {url:"https://linkcleaning.github.io/ai-secretary/data/blogimg/endcard-linkclean.jpg"(이케이클린 글은 endcard-ek.jpg), caption:"상담 카드"} 를 붙이고 body 맨 끝 줄에 "[사진 K: 상담 카드]"(K=그 번호)를 넣는다 → 어사이드가 본문 끝 카드 → 그 아래 장소 지도 순서로 넣음. 본문에 키워드·#해시태그 줄 없음(태그 칸만).
   - drafts = draft-queue.json 에서 publish:true 이고 아직 published 아닌 글 전부(오래된 것부터, 블로그별 그날 최대 2편). **🚀 12/17 대표님 결정 — 밀린 글은 버리지 않는다**: 날짜가 지났거나 PC가 꺼져 못 올린 글도 다음 지시서에 다시 넣는다(오래된 것부터). approval.bossOk(대표님 확인)가 있는 글은 `go:true`(이미 임시저장된 status "saved" 면 `saved:true` 도) = 어사이드가 **발행까지**. 단 **블로그별 발행은 하루 1편**(같은 블로그 두 편 동시 발행 금지) — 나머지 확인 글은 다음 날로. bossOk 없는 글은 임시저장만. **프로필별 루틴(12/18)**: 08:00 직장 루틴은 링크클린 글·순위·플레이스만, 08:12 이케이클 루틴은 이케이클린 글만, 13:15 살림기록소 루틴은 살림 글만 — 지시서 하나에 모두 담되 글마다 profile 을 정확히. **살림기록소(12/17 승인제 통일)**: homepan.json 에서 approval.bossOk 가 있고 아직 published 아닌 글 중 가장 오래된 **1편**(approval.first 가 있으면 그 글 먼저 — 대표님 순서 지정)을 drafts 에 `{go:true, saved:true, salim:true, profile:"살림기록소", blog:"blog.naver.com/linkdole", title, id}` 로 넣는다 — 어사이드는 살림기록소 프로필의 임시저장 목록에서 그 제목 글을 불러와 발행만 한다(새로 쓰지 않음, 목록에 없으면 메모 "아직 임시저장 전 — 15:30 발행기 뒤 다음 날"). 발행 주소가 오면 homepan 그 글 status "published"+url. 수정할 글(fix)은 맨 앞. **memo 에 매일**: "스마트플레이스 3곳(제주시점·서귀포점·이케이클린) 리뷰 수와 어제 전화·톡톡·예약 수를 결과에"(12/14 대표님 목표 — 리뷰 증가·문의 전환), 다음 날 그 숫자를 metrics.json 에. **12/17: 대표님 확인 글은 어사이드가 블로그별 하루 1편 발행, 나머지는 임시저장**. 어제 발행·임시저장한 글이 블로그 공개 목록에 보이면 그 글 status "published"+url. 이케이클린 표준 샘플이 아직 없고 대표님이 발행한 이케이클린 글이 처음 보이면 CHANNELS.md 이케이클린 샘플 줄에 적는다. **이미 올라간 글은 고치지 않는 게 원칙**(대표님 12/14 글 관리 3원칙) — 치명적 오타·법 문제(대가성 문구 누락 등) 수정 요청만 drafts 에 {edit:true, title, url, fix, profile} 로 넣는다(memo 에만 두면 어사이드가 안 함). 각 글에 어느 프로필(직장/이케이클)인지.
   - ranks = keywords.json focus + 고정 7개(제주 유품정리·제주 입주청소·제주 이사청소·서귀포 입주청소·서귀포 이사청소·제주 곰팡이 청소·제주 청소업체) + 발행 3일째·7일째 글 키워드.
   - placeRanks = 고정 6개(제주 청소업체·제주 입주청소·제주 이사청소·서귀포 청소업체·서귀포 입주청소·서귀포 이사청소).
   - aiQuestions 4개(제주 청소업체 추천·제주 입주청소 업체 추천·서귀포 입주청소 추천·제주 이사청소 비용).
   - memo: aside-asks.json 의 pending 일 중 오늘 할 것 1~2개(kind "kin" 지식iN 답변은 그날 최대 2개 따로 더) + **"발행한 글은 공개 주소를 결과에 꼭 적기"** + "글에 placeMap 칸이 있으면 본문 끝에 편집기 '장소' 버튼으로 그 지점 지도를 넣기(못 넣으면 생략), 대괄호 [ ] 자리표시 문구가 보이면 지우고 발행" + "tags 는 본문이 아니라 편집기 아래 '태그' 칸에, 본문에 #해시태그 줄이 보이면 지우고 발행(12/14)".
   - 💰 플레이스 광고(월·목, 광고가 켜져 있을 때만, CHANNELS 「💰」): memo 에 "읽기만 — 로그인·충전·ON/OFF·입찰가·예산 변경 금지. 링크클린 제주시점·서귀포점 따로 지난 7일 클릭수·평균 클릭비용·예산이 끝난 시간대·검색어 보고서 상위 30개".
2. **어제 결과 읽기**: PC 크롬 새 탭에서 허브의 어사이드 보고를 읽는다(옛 2번). 발행된 글 주소 → draft-queue status "published"+url. 실패 글은 tries+1(3번 넘으면 status "failed", fix.why).
3. **숫자 기록**: naver-blog.json(블로그 순위·AI 브리핑), naver-place.json(플레이스 순위), homepan-stats.json(살림 홈판). 회의는 하지 않는다 — 숫자만 기록, 판단은 2주 숫자 회의.
4. **발행 글 직접 확인**: 어제 발행된 글 1편 이상을 m.blog.naver.com 주소로 열어(내장 브라우저 또는 PC 화면) 표지·사진·서식 기호 남음 여부 확인. 이상하면 그 글 fix 를 다음 지시서 맨 앞에.
   - 🔍 9층 고정 항목(STANDARD 1번, 2027-06까지): 발행된 링크클린·이케이클린 글마다 **[구글 연동: 자사몰 / 블로거 / GBP 반영 여부]** 를 status.aside.google {글 id: {site, blogger, gbp: true|false}} 로 남긴다. 반영은 네이버 본문 복붙이 아니라 요약·구조화(핵심 3줄 + 표/체크리스트 + 사진 1~2장)로 — 못 했으면 false 와 이유.
5. status.aside {done, at, note "보고 받음·발행 N·실패 N"}. commit "어사이드 지시서 {날짜}". 알림 없음.
