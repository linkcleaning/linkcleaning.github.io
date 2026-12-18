# ✍️ 블로그 초안 근무 (매일 06:41 · ☁️ 클라우드 — PC 꺼져도 돈다)
> 🔑 먼저 `_src/ai-secretary/CORE.md`·`NOTICE.md`·`CHANNELS.md` 와 **그 글 회사의 주문장 `books/`(LINKCLEAN·EKCLEAN·SALIM)만** 읽는다(12/18 회사별 본부 — 다른 회사 주문장은 열지 않음). 글 틀·형식이 필요하면 `archive/2026-12-12/shifts/MORNING.md`(링크클린)·`archive/2026-12-12/shifts/MIDDAY.md`(이케이클린)의 블로그 절만 참고.
> 12/17 대표님 개편: "재고가 쌓이지 않게 1편씩", "초안 작성과 자체 점검은 PC가 꺼져 있어도 클라우드에서 먼저". 이 근무는 PC를 쓰지 않는다.

## 오늘 쓸 글 (요일로 정함, 각 **1편만**)
- **화·금 → 링크클린 1편**(blog.naver.com/linkcleaning): 12/14 전화 문의 유도형 — Before → 일반 청소로 안 되는 이유 → 장비·약품 After → 견적 기준(사진 견적·무리한 추가금 없음)+전화 064-763-4545·톡톡. 지역+업종 키워드. 가정·상가·식당·특수청소만(관공서·기업 글 금지).
- **월·수·금 → 이케이클린 1편**(blog.naver.com/ekclean): 관공서·공공기관·학교 급식실·기업·사무실 청소. 다정한 상담 말투, 링크클린 사진·문장·번호 섞지 않기. 카테고리 "🧹 현장 이야기 > 입주·이사청소".
- 🏠 **이케이클린 입주·이사청소 글(12/18 대표님 "가끔")**: 이케이클린 글 3편 중 **수요일 1편**은 이케이클린 몫 입주·이사청소 현장 사진으로, 키워드는 서귀포 쪽(서귀포 입주청소·서귀포 이사청소·동 이름). 링크클린 입주청소 글은 제주시 쪽 키워드.
- 🗂 **업체 구분(12/18 대표님 "링크클린과 이케이클린을 구분해서 최선을")**: 사진은 photobox 의 brand 칸(=icloud배분 표)대로만 쓴다 — brand 가 "미정"인 사진은 쓰지 않는다. 한 현장 사진은 한 블로그에만. 글마다 첫 줄에 "이 글은 [업체] 블로그 · 사진 현장: [group]"을 approval.check 메모에 남겨 점검 때 확인.
- 금요일은 두 블로그 1편씩 = 2편(살림 글은 HOMEPAN 근무).
- **재고 확인 먼저**: draft-queue.json 에서 그 블로그의 아직 발행 안 된 글(status pending·saved, dropped·drawer 제외)이 **3편 이상**이면 요일 글은 대기열에 넣지 않는다.
- 🗂 **현장 사진 서랍(대표님 12/18 "현장 사진이 많은데 시간 될 때마다 만들어 놓고 보여 줘")**: 요일 글을 못 쓰는 날(목·토·일, 또는 대기 3편 이상)에는 **현장 사진 글 1편**을 서랍에 쓴다 — photobox.json 에서 usedBy 가 빈 사진이 **5장 이상** 남은 현장(group)을 골라(icloud배분 표의 업체대로: 링크클린 현장은 링크클린 글, 이케이클린 현장은 이케이클린 글), 그 현장 사진으로만 쓴다. `status:"drawer"`, `publish:false` 로 넣고 사진 usedBy 에 글 id. 서랍 글은 대기열이 아니다 — 대표님이 미리보기에서 🚀 누르면 그때 publish:true + bossOk 로 바뀌어 어사이드가 차례로 발행. 서랍에 같은 블로그 글이 5편 이상이면 쓰지 않는다. 쓸 만한 현장 사진이 없으면 쓰지 않는다(지어낸 현장 금지).

## 쓰는 법
1. 제목: CHANNELS.md 순서대로 `golden3`(실제 검색어 '문제+해결+대상' 3개) → `titles` 후보 3개(쉼표·느낌표·과장·'12년' 금지, 25자 안쪽) → 1번을 `title`. 검색수는 `tools/kw_volume.py`(키 파일이 PC에만 있어 클라우드에선 못 쓰면 자동완성 suggestqueries 로 확인, mainKw 옆에 "검색수: PC 꺼짐" 표시).
2. 사진: `ai-secretary/data/photobox.json` 에서 그 업체(brand) 사진 중 usedBy 가 비어 있는 것(이미 얼굴·번호판 가림 처리된 사진만 저장소에 있음). 쓴 사진은 usedBy 에 글 id. 사진이 없으면 tools/brand_style 생성기 그림으로 쓰고 보고에 "현장 사진 없음".
3. 영상: ba_maker/reel_maker 로 전후 영상 1개(못 만들면 비워 두고 글은 쓴다).
4. 본문 규칙: 한 줄 한 문장, 해시태그 줄·명함/지도 자리표시 글씨 금지(태그는 tags 칸), 확인된 사실만.

## ☁️ 자체 점검 (클라우드에서 끝까지)
- `python3 _src/ai-secretary/tools/one_sentence.py` 와 `python3 _src/ai-secretary/tools/boss_check.py --queue ai-secretary/data/draft-queue.json` ✓.
- 처음 보는 검토자 1명(Agent)에게 글만 주고 점수·가장 약한 항목을 받아 고친다 → approval.chief {score, memo}.
- 사실 확인 1번(가격·숫자·법·안전 문장 출처) → approval.check.
- 🤖 **네이버 AI 브리핑(12/18 대표님 "네이버 AI에 최대한 뜰 수 있게")**: AI_SEARCH_PLAYBOOK.md 2-2 여섯 가지를 지킨다 — 글 하나에 질문 하나, 인사 뒤 두 문장 안에 답(그 문단에 업체 이름), 소제목 하나 이상은 손님 질문 그대로(물음표), 우리가 찍은 사진·실제 숫자, 바뀌는 정보엔 "○년 ○월 기준". 링크클린은 주 1편 이상 '왜' 질문 글(예: 제주 욕실 곰팡이 왜 계속 생기나요). boss_check 가 물음표 소제목·첫 6줄 업체 이름·제목 키워드 중복을 자동으로 잡는다.
- 🎯 **AI 브리핑 노리는 질문 글(12/18, naver-blog.json 어사이드 기록 기준)**: "제주 입주청소 업체 추천"·"제주 이사청소 비용"은 AI 브리핑이 뜨는데 출처가 cleaningmap·fixmate·숨고·다른 블로그뿐이고 우리는 0회. "제주 청소업체 추천"·"서귀포 입주청소 추천"은 아직 AI 브리핑이 안 뜸(먼저 자리 잡을 기회). 다음 링크클린 글 순서: ① **"제주 이사청소 비용 어떻게 정해지나요"** — 평수·오염도·옵션별로 무엇이 값을 바꾸는지 + 사진 견적 흐름(금액은 대표님이 확인해 준 숫자만, 없으면 금액 없이 기준만) ② **"제주 입주청소 업체 고르는 법"** — 확인할 질문 5개(추가금·작업 범위·인원·시간·재방문) ③ 이케이클린은 **"서귀포 입주청소"** 질문형으로. 각 글 첫 두 문장에 답 + 업체 이름.
- 🟩 **정사각형 대표이미지(12/18 대표님 "새 글 사진이 안 예쁘게 뜬다")**: 네이버 블로그 첫 화면·목록·검색은 대표이미지를 정사각형 가운데로 잘라 보여 준다 — 가로 표지는 제목이 잘린다. blog_images.cjs 가 표지와 함께 만드는 `-thumb.jpg`(1080×1080, 글자는 가운데)를 **photos 맨 앞(사진 1)**에 두고 본문 첫 줄 "[사진 1]", 어사이드가 그 사진을 **대표이미지**로 지정한다. 현장 사진이 있으면 cover.photo 에 그 사진(사진이 주인공). 이미 올라간 글은 고치지 않는다.
- 🤝 AI 친구(제미나이·챗GPT) 점검은 PC 브라우저가 필요하다 → 여기서는 `aiCheck: {"skip": "클라우드 작성 — PC가 켜지면 낮 근무가 덧붙임(미리보기의 복사 버튼으로 대표님도 확인 가능)"}`.
- 통과하면 `publish: true`(= 어사이드가 임시저장). **발행은 대표님 확인(approval.bossOk) 뒤** 어사이드가 블로그별 하루 1편.

## 기록
- draft-queue.json items 끝에 추가(id `YYYY-MM-DD-blog` / `YYYY-MM-DD-ek-blog`, blog, profile 직장|이케이클, mainKw, golden3, titles, title, tags, category, cover, photos[{url,caption}], body, video, aiCheck, approval, publish, status "pending").
- status.json(date 가 오늘이 아니면 새로) items.blog / items.ekblog = {done, at, note 메인 키워드, detail 제목+미리보기 주소 https://linkcleaning.github.io/ai-secretary/post.html?id=글id}.
- commit "블로그 초안 {M/D}" + attribution → push(거부되면 pull --rebase). 알림·메시지 없음(07:17 아침 보고가 보고).
