# 헤이젠(HyperFrames) 1주 비교 시험 — 2026-12-03 ~ 12-10 (대표님 "해보자")

- 도구: `hyperframes@0.10.10` (Apache-2.0). **사용 기록 반드시 끔**: `export HYPERFRAMES_NO_TELEMETRY=1 DO_NOT_TRACK=1 HYPERFRAMES_SKIP_SKILLS=1`
- 설치: 작업 폴더에서 `npm i hyperframes@0.10.10 gsap@3.15.0` → `npx hyperframes init <이름> --example blank --resolution portrait --non-interactive --skip-skills`
- GSAP·글꼴은 인터넷에서 못 받으므로 `assets/gsap.min.js`(npm gsap), Black Han Sans woff2(`tools/fonts` fontsource)를 프로젝트 assets 로 복사. 이 폴더의 `bhs.css` 사용.
- 예시: `gen_padding.py` — 12/1 패딩 쇼츠를 같은 제미나이 장면 4장·같은 문구로 다시 만든 생성기(장면별 sub-composition, 사진 펀치인→천천히 밀기, 글자 마스크 등장).
- 순서: `npx hyperframes check --json`(오류 0, 안전영역·읽기시간 경고 고치기) → `npx hyperframes render -o out.mp4 --fps 30 --crf 20`(13초에 약 50초).
- 소리: 헤이젠 음악 목록은 헤이젠 로그인이 필요해서 지금은 무음(기존 방식도 무음).
- **시험 기간에 올리는 영상은 기존 reel_maker v1.3 그대로.** 헤이젠 버전은 대표님 비교용으로만 만든다. 대표님이 고르면 DESIGN_PLAYBOOK 「🎬 모든 영상은 이 방식」을 바꾼다.
