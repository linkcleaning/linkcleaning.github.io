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
    eyebrow: 'Christmas 2026', title: '크리스마스 케이크',
    lines: ['픽업 12/23 ~ 12/27 · 투명상자+초 포함'],
    badge: { text: '얼리버드 -2,000원', until: '2026-12-02' },
    photos: [XMAS(2), XMAS(3), XMAS(5)],
    cta: { label: '주문하기', href: '/creamus-xmas/?from=app' }
  },
  {
    id: 'newyear2027', from: '2026-11-20', until: '2027-01-15', theme: 'newyear',
    eyebrow: 'New Year 2027', title: '연말연시 · 새해 케이크',
    lines: ['송년 모임 · 새해 인사 · 부모님 선물'],
    photos: [],
    cta: { label: '레터링 주문', action: 'newyear' },
    sub: { label: '소식 받기', href: 'https://pf.kakao.com/_dwzxhX/friend' }
  }
];

export function activeEvents(today = new Date()) {
  const t = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  return EVENTS.filter((e) => e.from <= t && t <= e.until).map((e) => ({ ...e, badge: e.badge && t <= e.badge.until ? e.badge : undefined, daysLeft: e.badge ? Math.ceil((new Date(e.badge.until + 'T23:59:59').getTime() - today.getTime()) / 86400000) : null }));
}
