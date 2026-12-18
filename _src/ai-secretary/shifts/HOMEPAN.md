# 🏠 살림 블로그 글 (매일 14:47 · ☁️ 클라우드) — 제휴수석 · 12/17부터 하루 1편
> 🔑 먼저 `_src/ai-secretary/CORE.md`·`NOTICE.md`(짧음)를 읽는다. 방법·글 틀이 필요하면 `archive/2026-12-12/shifts/HOMEPAN.md` 의 '2. 글 쓰기(쭌쭌맘 틀)'·'🔠 큰 글씨'·'3. 그림'·'4. 올리기·기록' 절만 참고. 승인·회의·'최우선'·3AI 필수·요일 쉬는 날 문장은 무효.

- **CHANNELS.md 살림기록소 5줄 + 표준 샘플(정해지면) 구조를 그대로** — 아래 줄과 다르면 CHANNELS 가 우선. AI 친구 점검은 PC 브라우저가 필요해 여기선 aiCheck {"skip":"클라우드 작성 — 평일 낮 근무가 덧붙임"}(12/17). **재고 확인 먼저**: homepan.json 에서 아직 발행 안 된 글이 3편 이상이면 새로 쓰지 않는다.
- 블로그 blog.naver.com/linkdole(살림기록소). 청소·링크클린·회사 이야기 금지.
- **매일 1편**(12/17 대표님 "재고 쌓이지 않게")을 homepan.json items 맨 앞에(PC 발행기가 15:30에 네이버 **임시저장** → 대표님이 미리보기에서 확인(bossOk) → 다음 08:00 어사이드가 살림기록소 프로필로 **발행**). **홀수 날**은 쇼핑커넥트 상품 글(**salim-15.json 핵심 15개 안에서만**): shop 칸 {query,name,why,card}(card = ai-secretary/data/salim/shopcards/{품목}.jpg 가 있으면 그 전체 주소 https://linkcleaning.github.io/ai-secretary/data/salim/shopcards/... — 12/15 상품 카드 그림, 누르면 상품으로), 본문 첫 줄 "(광고) 이 포스팅은 네이버 쇼핑 커넥트 활동의 일환으로, 판매 발생 시 수수료를 제공받습니다.", 본문 끝 "## 👇 글에 나온 물건" + `[상품: 이름]` 줄(PC 발행기가 링크 앞 대가성 문구 + 썸네일 링크 카드로 바꿈). 쿠팡 링크는 블로그에 넣지 않는다.
- 주제: 지금 사람들이 보는 계절 살림(최근 14일 겹침 금지). 제목은 자동완성(suggestqueries.google.com/complete/search?client=firefox&hl=ko&q=)에 그대로 있는 말로 시작, 25자 안쪽, 쉼표 없음.
- 본문: 쭌쭌맘 틀(도입 → ✔ 요약 3줄 → ## 이모지 질문형 소제목 + ### 중간 소제목 → 표 → FAQ → 정리 한 줄로 끝, **끝 유도 질문 금지**), 한 줄 한 문장, 정보는 1차 출처 확인. 약품 사용법 금지.
- 🏷 제목 후보 3개 중 1개는 홈판형(12/18 — CHANNELS.md 살림기록소 "홈판 제목 시험" 3가지·금지 표현), titles 에 `{"homepan":true}` 표시.
- 그림: 표지 1 + 본문 1~3 (tools/blog_images.cjs, 살림아빠 캐릭터). 🟩 12/18: 맨 앞 그림은 정사각형 썸네일(-thumb.jpg)로, 대표이미지 지정(첫 화면 목록이 예쁘게). 영상: reel_maker 정보 릴스 1개를 video 칸에(못 만들면 비워 두고 글은 올린다).
- 검사(이것만): `TZ=Asia/Seoul python3 _src/ai-secretary/tools/one_sentence.py ai-secretary/data/homepan.json` → `python3 _src/ai-secretary/tools/boss_check.py --homepan ai-secretary/data/homepan.json` ✓ 면 그 글에 "check":"ok".
- 밀린 대기 글 중 ✗ 가 있으면 새 글보다 먼저 ✓ 로 고친다.
- 기록: status.homepan {done, at, note 황금키워드, detail 제목+첫 3줄+미리보기 주소 https://linkcleaning.github.io/ai-secretary/post.html?id=글id}. commit "살림 블로그 글 {M/D}". 알림 없음.
