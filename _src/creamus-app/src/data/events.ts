/* 이벤트 창 — 날짜가 지나면 자동으로 사라져요. 내용·날짜는 여기만 고치면 돼요 */
export type ShopEvent = {
  id: string;
  from: string;   // 보이기 시작 (YYYY-MM-DD)
  until: string;  // 이 날까지 보임
  eyebrow: string;
  title: string;
  lines: string[];
  badge?: { text: string; until: string }; // 기간 한정 배지 (예: 얼리버드)
  photos: string[];
  cta: { label: string; href?: string; action?: 'newyear' };
  sub?: { label: string; href: string };
  theme: 'xmas' | 'newyear';
};

const XMAS = (n: number) => `/creamus-xmas/img/${n}.jpg`;

export const EVENTS: ShopEvent[] = [
  {
    id: 'xmas2026', from: '2026-11-20', until: '2026-12-27', theme: 'xmas',
    eyebrow: 'Merry Christmas 2026', title: '크림어스 크리스마스 케이크',
    lines: ['픽업 12/23(수) ~ 12/27(일)', '전 품목 투명상자 + 초 포함', '6가지 시즌 디자인 · 한정 수량'],
    badge: { text: '얼리버드 2,000원 할인 · 12/2(수)까지', until: '2026-12-02' },
    photos: [XMAS(2), XMAS(3), XMAS(5)],
    cta: { label: '크리스마스 주문서 열기', href: '/creamus-xmas/' }
  },
  {
    id: 'newyear2027', from: '2026-11-20', until: '2027-01-15', theme: 'newyear',
    eyebrow: 'Happy New Year 2027', title: '연말연시 · 2027 새해 케이크',
    lines: ['송년 모임 · 새해 인사 · 부모님 선물', '‘Happy 2027’ 레터링 추천 문구 준비', '시즌 디자인은 카톡 채널 소식으로 먼저 알려 드려요'],
    photos: [],
    cta: { label: '새해 레터링 케이크 주문', action: 'newyear' },
    sub: { label: '카톡 채널 추가하고 소식 받기', href: 'https://pf.kakao.com/_dwzxhX/friend' }
  }
];

export function activeEvents(today = new Date()) {
  const t = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  return EVENTS.filter((e) => e.from <= t && t <= e.until).map((e) => ({ ...e, badge: e.badge && t <= e.badge.until ? e.badge : undefined, daysLeft: e.badge ? Math.ceil((new Date(e.badge.until + 'T23:59:59').getTime() - today.getTime()) / 86400000) : null }));
}
