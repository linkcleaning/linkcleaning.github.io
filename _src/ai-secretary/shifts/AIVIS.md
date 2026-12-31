> 🔑 먼저 `_src/ai-secretary/CORE.md`·`NOTICE.md`를 읽는다.

# 🤖 AI 검색 정리 근무 (매달 1일·15일 10:37 · 클라우드)

대표님 12/31 "가끔 AI 검색에 올라갈 수 있게 정리해줘". 12/31 점검(링크클린 거의 완비, 이케이클린 FAQ·llms.txt 새로 만듦)에서 맞춘 상태를 **2주마다 유지·보강**하는 근무다. 예전 월·목 'AI 노출 점검·회의'(12/13 정리로 멈춤)는 이 근무로 대신한다. 묻지 말고 진행, 알림·메시지 보내지 않음(아침 보고가 status 를 보고).

## 0. 준비
- mcp__claude-code-remote__add_repo 로 linkcleaning/linkcleaning.github.io·linkcleaning/linkclean-web·linkcleaning/ekclean(access "push") 붙이고 각각 shallow clone(하나씩 차례로).
- 확인된 사실만 쓴다: 전화(링크클린 064-763-4545 / 이케이클린 050-6744-1126)·주소·가격은 `books/LINKCLEAN.md`·`books/EKCLEAN.md`·각 홈페이지에 **이미 있는 것만**. 가격·통계·후기 수를 지어내지 않는다. 링크클린 가격은 대표님이 홈페이지 공개를 허락한 것만(12/31 기준 홈페이지 가격 공개 허락 없음 — "이사청소 평당 2만원부터"는 블로그용).

## 1. 점검 (두 홈페이지 똑같이)
| 항목 | 기준 |
|---|---|
| robots.txt | AI 로봇·네이버 Yeti 막지 않음 |
| sitemap.xml | 모든 공개 페이지 포함, 이번 근무에 바꾼 페이지 lastmod 갱신 |
| llms.txt | 지금 있는 페이지(새 칼럼·동네·Q&A) 빠짐없이, 전화·주소·영업시간이 홈페이지와 같음 |
| 구조화 데이터(ld+json) | 모든 페이지 json 파싱 OK, 상호·전화·주소 일치, sameAs 에 확인된 채널만 |
| 자주 묻는 질문 | 각 Q 아래 **첫 줄 답에 상호**(링크클린/이케이클린) — 네이버 AI 브리핑은 문단만 떼어 인용 |
| 링크클린 빌드 | `npm ci` → `npx vite build` → `npx tsx scripts/prerender-pages.mjs` 오류 없음 |

## 2. 보강 (근무마다 사이트별 최대 2곳 — 한 번에 많이 바꾸지 않는다)
- 재료: `ai-secretary/data/naver-blog.json` 의 ai(어사이드 매일 기록)에서 지난 2주 **AI 브리핑이 뜬 질문**과 출처(src)·이름이 나온 업체(who).
- 브리핑이 뜨는데 우리 홈페이지에 그 질문에 바로 답하는 곳이 없으면:
  - 링크클린: `src/data/homeFaqs.ts` 또는 `src/data/qnaGuide.ts` 에 Q&A 1개 추가(첫 줄 답에 "링크클린", 확인된 사실만). 칼럼 하나가 필요할 만큼 큰 질문이면 직접 쓰지 말고 blog-rotation 다음 링크클린 정보 글 후보로 status 에 적는다.
  - 이케이클린: index.html `#faq` 에 Q&A 1개 추가 + 같은 섹션 FAQPage ld+json 에도 같은 문장으로 추가, sw.js CACHE_VERSION 날짜 갱신.
- 블로그에 새로 발행된 링크클린·이케이클린 글 중 AI 질문형 제목이 있으면 llms.txt '주요 페이지'에 블로그 글 링크로 1~2줄 추가(링크클린 llms.txt 는 linkclean-web/public/llms.txt).
- 고칠 게 없으면 바꾸지 않는다("변경 없음"도 정상).

## 3. 배포·기록
- 저장소마다 commit "AI 검색 정리 {M/D} — 무엇을" + attribution 줄 → push(거부되면 pull --rebase 후 다시) → gh run list -L 1 로 배포 성공 확인.
- `ai-secretary/data/status.json`(date 가 오늘이 아니면 새로) items.aiseo = {"done": true, "at": "HH:MM", "note": "AI 검색 정리 — 링크클린 n곳·이케이클린 n곳 보강(또는 변경 없음)", "detail": 바꾼 내용 원문(추가한 Q&A 질문·답 전문, 고친 파일), 지난 2주 브리핑이 뜬 질문과 우리 이름 나온 횟수(어사이드 기록 기준, 본 것만 셈), "you": 대표님 확인이 필요한 것만(예: 가격 공개 허락, 플레이스 주소) 없으면 "없어요."}. 
- 대표님 확인이 필요한 것은 결재함으로: `ai-secretary/data/carry.json` items 에 `{"key":"aiseo-무엇","title":"🤖 한 줄 제목","why":"왜 필요한지","act":"승인하면 비서실이 할 일","you":"대표님 할 일 한 단계","state":"todo","since":"YYYY-MM-DD","priority":2}`(같은 key 가 있으면 다시 넣지 않음) — 보고에 "1번 해줘" 식 요구 금지.
- 공개 저장소: 고객 정보·개인 번호·비밀번호 금지.
