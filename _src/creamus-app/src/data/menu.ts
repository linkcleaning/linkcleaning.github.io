/* 크림어스 메뉴 · 가격 (현재 카톡 주문서 기준) */
export type SizeOpt = { id: string; name: string; desc: string; price: number; ppl?: string; noFlavor?: boolean };
import { P } from './photos';

export type Category = {
  id: string;
  photos: string[];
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
    id: 'wine', photos: [P.wine1, P.wine2], name: '와인잔 케이크', tagline: '브라이덜 샤워 · 파티에 가장 인기', emoji: '🥂',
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
    id: 'flower', photos: [P.daisyBlue, P.gerberaTall, P.redRose, P.pinkRoseDrizzle, P.roseBox, P.daisyPink], name: '생화 케이크', tagline: '그날의 꽃으로 한 송이씩', emoji: '💐',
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
    id: 'lettering', photos: [P.loveYou, P.heartLetter, P.heartSparkle, P.gerberaBox], name: '커스텀 레터링 케이크', tagline: '하고 싶은 말을 케이크 위에', emoji: '✍️',
    flavor: true, design: true, letter: true,
    sizes: [
      { id: 'l0', name: '도시락', desc: '2단 샌딩 · 지름 약 10cm', price: 20000, ppl: '1~2인', noFlavor: true },
      { id: 'l1', name: '미니', desc: '지름 약 12cm', price: 39000, ppl: '1~2인' },
      { id: 'l2', name: '1호', desc: '지름 약 16cm', price: 46000, ppl: '2~4인' },
      { id: 'l3', name: '2호', desc: '지름 약 19cm', price: 57000, ppl: '4~6인' }
    ]
  },
  {
    id: 'bridal', photos: [P.tulipWhite, P.blueWhite, P.roseDrape, P.blueStanding, P.blueBoard], name: '브라이덜 샤워 케이크', tagline: '리본 · 진주 · 레이스 무드', emoji: '🤍',
    flavor: true, design: true, letter: true,
    sizes: [
      { id: 'b1', name: '미니', desc: '지름 약 12cm', price: 39000, ppl: '1~2인' },
      { id: 'b2', name: '1호', desc: '지름 약 16cm', price: 46000, ppl: '2~4인' },
      { id: 'b3', name: '2호', desc: '지름 약 19cm', price: 57000, ppl: '4~6인' }
    ],
    note: '레퍼런스 사진을 꼭 함께 올려 주세요. 디자인에 따라 상담 후 금액이 달라질 수 있어요.'
  },
  {
    id: 'calendar', photos: [P.calendar, P.fiveCalendar], name: '달력 케이크', tagline: '기념일 날짜에 하트 콕', emoji: '📅',
    flavor: true, design: true, letter: true,
    sizes: [
      { id: 'c1', name: '직사각 8×17', desc: '가로 17 · 세로 8cm', price: 33000, ppl: '2~3인' },
      { id: 'c2', name: '직사각 10×20', desc: '가로 20 · 세로 10cm', price: 48000, ppl: '3~4인' }
    ],
    note: '표시할 기념일 날짜를 레터링 칸에 적어 주세요. 사진 케이크는 사진을 함께 올려 주세요.'
  },
  {
    id: 'heart', photos: [P.heartRose, P.gerberaHeart, P.tulipHeart, P.ribbonPink], name: '하트 스탠딩 케이크', tagline: '꽃 한 송이 세운 미니 하트', emoji: '💗',
    flavor: true, design: false, letter: true, boxIncluded: true,
    sizes: [{ id: 'h1', name: '하트스탠딩 1호', desc: '지름 약 13cm 미니 하트 · 투명박스 포장', price: 59000, ppl: '1~3인' }],
    note: '꽃 색감 · 리본 · 글씨 · 전체 컬러감을 고를 수 있어요(꽃 종류 지정은 어려워요). 리본·진주 +1,000원, 진한 컬러 +2,000원은 디자인 설명에 적어 주세요.'
  },
  {
    id: 'cup', photos: [P.cupGerbera, P.cupMany, P.cupWhite, P.cupPair, P.cupBox], name: '생화 컵케이크', tagline: '답례품 · 작은 선물로 인기', emoji: '🧁',
    flavor: false, design: false, letter: false, boxIncluded: true,
    sizes: [
      { id: 'cu1', name: '1구', desc: '지름 5.5cm 컵케이크 · 투명상자', price: 15000 },
      { id: 'cu2', name: '2구', desc: '투명상자', price: 30000 },
      { id: 'cu4', name: '4구', desc: '투명상자', price: 58000 },
      { id: 'cu6', name: '6구', desc: '투명상자', price: 87000 }
    ],
    note: '빵 맛(바닐라블루베리 / 발로나초코 +2,000)과 크림(크림치즈 / 라즈베리 생크림)은 요청사항에 적어 주세요. 2구 이상은 상담 후 최종 금액을 안내드려요.'
  },
  {
    id: 'five', photos: [P.fiveStanding, P.pinkBoard, P.daisyStand, P.twoMini, P.hydrangea], name: '다섯입 케이크', tagline: '크림어스 대표 미니 디자인', emoji: '🌷',
    flavor: false, design: false, letter: true,
    sizes: [{ id: 'fv', name: '다섯입케이크', desc: '지름 약 10cm 초미니 · 종이박스 포장', price: 27000, ppl: '1~2인' }],
    note: '플레인 시트 + 100% 동물성 생크림 + 크림치즈 아이싱 단일 맛이에요. 꽃 종류 대신 컬러감을 골라 주세요.'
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
  { id: 'clearbox', name: '투명 케이크 박스 업그레이드', price: 4000, desc: '선물용으로 예뻐요' }
];
