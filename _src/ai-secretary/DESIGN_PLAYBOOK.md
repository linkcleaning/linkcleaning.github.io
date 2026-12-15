# 🎨 그림·영상 요령 (12/13 정리판 — 옛 지침은 archive/2026-12-12/DESIGN_PLAYBOOK.md 참고서)
- 🧽 **캐릭터 그림은 `*-clean.png`(배경·발밑 흰 그림자 지운 판)을 쓴다**(12/15 대표님 채용 rembg). 새 캐릭터·상품 그림도 `python3 -c "from rembg import remove..."`로 배경을 지운 뒤 카드에 얹는다(pip install --break-system-packages "rembg[cpu]").
- 블로그별 고정 스타일: tools/brand_style/ 생성기. 살림기록소는 살림아빠 캐릭터·관찰 노트 틀.
- 영상: ba_maker **v3**(전후 — 12/14 대표님 "무료로": spec.title 위 고정 제목 + tease.reveal:true 첫 1.4초 BEFORE/AFTER 결과 먼저 + 자막은 아래 띠 2줄. 세 가지 꼭 켠다. 견본 data/shorts/2026-12-14-kitchen-v3-sample.json), reel_maker v1.4(정보 릴스 — spec.gauge 50% 훅, steps[].short 단계 표시). 그림 없는 단색 카드 영상 금지.
- 정확한 정보만 그림에 담는다. 얼굴·주소·간판·차 번호 가림. 그림 승인 단계는 없다 — 만든 근무가 직접 열어 글자 잘림·오타만 확인.
