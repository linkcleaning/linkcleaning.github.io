/* 크림어스 메뉴 · 가격 (현재 카톡 주문서 기준) */
export type SizeOpt = { id: string; name: string; desc: string; price: number; ppl?: string; noFlavor?: boolean };
export type Category = {
  id: string;
  name: string;
  tagline: string;
  emoji: string;
  flavor: boolean;   // 시트·크림 맛 고르기 가능?
  design: boolean;   // 디자인 추가 가능?
  letter: boolean;   // 레터링 가능?
  boxIncluded?: boolean; // 투명상자 기본 포함?
  sizes: SizeOpt[];
  note?: string;
};

export const CATEGORIES: Category[] = [
  {
    id: 'wine', name: '와인잔 케이크', tagline: '브라이덜 샤워 · 파티에 가장 인기', emoji: '🥂',
    flavor: false, design: false, letter: true, boxIncluded: true,
    sizes: [
      { id: 'w1', name: '1구', desc: '투명상자 포함', price: 25000 },
      { id: 'w2', name: '2구', desc: '투명상자 포함', price: 50000 },
      { id: 'w2b', name: '2구 케이크판', desc: '케이크판 변경 + 투명상자', price: 55000 },
      { id: 'w3', name: '3구', desc: '케이크판 + 투명상자', price: 80000 },
      { id: 'w4', name: '4구', desc: '케이크판 + 투명상자', price: 100000 }
    ],
    note: '다시 쓸 수 있는 와인잔에 생화 장식을 더했어요. 맛은 플레인 기본이고, 쿠앤크를 원하시면 요청사항에 적어 주세요.'
  },
  {
    id: 'flower', name: '생화 케이크', tagline: '그날의 꽃으로 한 송이씩', emoji: '💐',
    flavor: true, design: true, letter: true,
    sizes: [
      { id: 'f0', name: '초미니', desc: '지름 약 10cm', price: 35000, ppl: '1~2인' },
      { id: 'f1', name: '미니', desc: '지름 약 12cm', price: 42000, ppl: '1~2인' },
      { id: 'f2', name: '1호', desc: '지름 약 16cm', price: 51000, ppl: '2~4인' },
      { id: 'f3', name: '2호', desc: '지름 약 19cm', price: 64000, ppl: '4~6인' }
    ],
    note: '생화는 소독 후 랩으로 마감해요. 꽃 수급에 따라 비슷한 색감으로 준비될 수 있어요.'
  },
  {
    id: 'lettering', name: '커스텀 레터링 케이크', tagline: '하고 싶은 말을 케이크 위에', emoji: '✍️',
    flavor: true, design: true, letter: true,
    sizes: [
      { id: 'l0', name: '도시락', desc: '2단 샌딩 · 지름 약 10cm', price: 20000, ppl: '1~2인', noFlavor: true },
      { id: 'l1', name: '미니', desc: '지름 약 12cm', price: 39000, ppl: '1~2인' },
      { id: 'l2', name: '1호', desc: '지름 약 16cm', price: 46000, ppl: '2~4인' },
      { id: 'l3', name: '2호', desc: '지름 약 19cm', price: 57000, ppl: '4~6인' }
    ]
  },
  {
    id: 'bridal', name: '브라이덜 샤워 케이크', tagline: '리본 · 진주 · 레이스 무드', emoji: '🤍',
    flavor: true, design: true, letter: true,
    sizes: [
      { id: 'b1', name: '미니', desc: '지름 약 12cm', price: 39000, ppl: '1~2인' },
      { id: 'b2', name: '1호', desc: '지름 약 16cm', price: 46000, ppl: '2~4인' },
      { id: 'b3', name: '2호', desc: '지름 약 19cm', price: 57000, ppl: '4~6인' }
    ],
    note: '레퍼런스 사진을 꼭 함께 올려 주세요. 디자인에 따라 상담 후 금액이 달라질 수 있어요.'
  },
  {
    id: 'calendar', name: '달력 케이크', tagline: '기념일 날짜에 하트 콕', emoji: '📅',
    flavor: true, design: true, letter: true,
    sizes: [
      { id: 'c1', name: '직사각 8×17', desc: '가로 17 · 세로 8cm', price: 33000, ppl: '2~3인' },
      { id: 'c2', name: '직사각 10×20', desc: '가로 20 · 세로 10cm', price: 48000, ppl: '3~4인' }
    ],
    note: '표시할 기념일 날짜를 레터링 칸에 적어 주세요. 사진 케이크는 사진을 함께 올려 주세요.'
  }
];

export const FLAVORS: { name: string; price: number; desc: string; tag: string; color: string }[] = [
  { name: '플레인', price: 0, desc: '바닐라 시트 + 100% 동물성 생크림 샌딩 + 크림치즈 아이싱', tag: '깔끔 · 누구나 좋아하는 기본', color: '#FBF3E4' },
  { name: '쿠앤크', price: 2000, desc: '초코쿠키를 부숴 넣은 쿠앤크 크림 샌딩', tag: '달콤 · 오독오독 씹는 맛', color: '#E9E3DE' },
  { name: '고구마', price: 3000, desc: '고소하고 달달한 고구마 크림 샌딩', tag: '고소 · 든든', color: '#EDC27E' },
  { name: '초코크림', price: 4000, desc: '초코크림 샌딩 + 바삭한 초코크런치', tag: '진한 초코 · 바삭', color: '#7A4B33' }
];
export const CHOCO_SHEET_FEE = 1000;

export const DESIGNS: [string, number][] = [
  ['스탠딩', 3000], ['하트 모양', 3000], ['사각 모양', 3000], ['단 추가', 2000],
  ['실타래 아이싱', 4000], ['그라데이션', 3000], ['진한 컬러', 2000], ['겉면 레이스', 6000]
];

export type Extra = { id: string; name: string; price: number; desc: string };
export const EXTRAS: Extra[] = [
  { id: 'cooler', name: '보냉백 + 아이스팩', price: 4000, desc: '30분 이상 이동하실 때 추천해요' },
  { id: 'candle', name: '숫자초 / 스파클라 초', price: 1500, desc: '숫자는 요청사항에 적어 주세요' },
  { id: 'clearbox', name: '투명 케이크 박스 업그레이드', price: 4000, desc: '선물용으로 예뻐요 (와인잔은 기본 포함)' }
];
