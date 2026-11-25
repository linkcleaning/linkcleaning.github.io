/* 다른 주문제작 케이크 가게 주문서를 참고해 더한 세부 항목들 */
import { CATEGORIES } from './menu';

export const OCCASIONS = ['연말 · 새해', '생일', '기념일 · 커플', '브라이덜 샤워', '부모님 · 어른', '축하 · 응원', '답례 · 감사', '그냥 기분 좋은 날'];

/** 자리에 맞는 레터링 추천 (누르면 입력칸에 들어가요) */
export const LETTER_IDEAS: Record<string, string[]> = {
  '연말 · 새해': ['Happy New Year', 'Happy 2027', '새해 복 많이 받으세요', '올해도 고마웠어', '2027 꽃길만 걷자'],
  '생일': ['생일 축하해', 'Happy Birthday', '태어나줘서 고마워', '오늘의 주인공'],
  '기념일 · 커플': ['우리의 100일', 'Happy Anniversary', '늘 고마워 사랑해', '앞으로도 함께'],
  '브라이덜 샤워': ['Bride to be', '결혼 축하해', 'Happy Wedding', '꽃길만 걷자'],
  '부모님 · 어른': ['사랑하는 엄마 아빠', '늘 건강하세요', '감사합니다', '고생 많으셨어요'],
  '축하 · 응원': ['합격 축하해', '수고했어 오늘도', '새 출발을 응원해', 'Congratulations'],
  '답례 · 감사': ['Thank you', '감사합니다', '마음을 담아'],
  '그냥 기분 좋은 날': ['오늘도 행복하자', 'Sweet day', '너라서 좋아']
};

/** 원하는 색감 — 말로 설명하기 어려운 색을 눌러서 */
export const COLORS: [string, string][] = [
  ['아이보리', '#F6F0E4'], ['연핑크', '#F4CBD3'], ['코랄', '#F2A38F'], ['피치', '#F7C9A9'], ['버터', '#F5E3A3'],
  ['세이지', '#BFCBB0'], ['하늘', '#BFD7EA'], ['블루', '#7FA3D1'], ['라벤더', '#CDBFE3'], ['레드', '#C2484D'], ['초코', '#6B4A3A'], ['블랙', '#2C2522']
];

/** 꽃·재료가 없을 때 어떻게 할지 */
export const SUBSTITUTES = ['비슷한 색감으로 맡길게요', '바꾸기 전에 꼭 연락 주세요'];

/** 크림어스 사진에서 디자인 고르기 — 사진마다 '생화-02' 같은 이름표 */
const SHORT: Record<string, string> = { wine: '와인잔', flower: '생화', lettering: '레터링', bridal: '브라이덜', calendar: '달력', heart: '하트', cup: '컵케이크', five: '다섯입' };
export type ShopPhoto = { src: string; tag: string; catId: string; catName: string };
export const SHOP_GALLERY: ShopPhoto[] = CATEGORIES.flatMap((c) =>
  c.photos.map((src, i) => ({ src, catId: c.id, catName: c.name, tag: `${SHORT[c.id] || c.id}-${String(i + 1).padStart(2, '0')}` }))
);
