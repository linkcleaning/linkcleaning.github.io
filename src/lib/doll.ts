// ───────────────────────────────────────────────
// 동물 종이인형 옷장 & 코인 상점 데이터 (v23)
// ───────────────────────────────────────────────
export type AnimalId = 'horse' | 'cat' | 'bear' | 'dog' | 'rabbit' | 'pig';
export type DollSlot = 'dhat' | 'dtop' | 'dbottom' | 'dshoes' | 'deyes' | 'dbag' | 'dhand';

export const ANIMALS: { id: AnimalId; name: string; emoji: string }[] = [
  { id: 'horse', name: '하얀 조랑말', emoji: '🐴' },
  { id: 'cat', name: '감귤 고양이', emoji: '🐱' },
  { id: 'bear', name: '돌하르방 곰돌이', emoji: '🐻' },
  { id: 'dog', name: '제주 강아지', emoji: '🐶' },
  { id: 'rabbit', name: '해녀 토끼', emoji: '🐰' },
  { id: 'pig', name: '아기 흑돼지', emoji: '🐷' },
];

export interface DollItem {
  id: string;
  slot: DollSlot;
  name: string;
  price: number;
  style: string;
  c1: string;
  c2?: string;
}

/** 상점 탭 (이미지 기획안 그대로) */
export const DOLL_TABS: { id: string; label: string; slots: DollSlot[] }[] = [
  { id: 'hat', label: '모자', slots: ['dhat'] },
  { id: 'top', label: '상의·외투', slots: ['dtop'] },
  { id: 'bottom', label: '하의·전신', slots: ['dbottom'] },
  { id: 'acc', label: '신발·소품', slots: ['dshoes', 'dbag', 'deyes', 'dhand'] },
];

const I = (id: string, slot: DollSlot, name: string, price: number, style: string, c1: string, c2?: string): DollItem => ({ id, slot, name, price, style, c1, c2 });

export const DOLL_ITEMS: DollItem[] = [
  // 기본 옷 (처음부터 입고 있음 · 무료)
  I('d_base_tee', 'dtop', '기본 티', 0, 'tee', '#DDEBF5'),
  I('d_base_shorts', 'dbottom', '기본 반바지', 0, 'shorts', '#8FA8C8'),
  // 모자
  I('d_gyulcap', 'dhat', '감귤 모자', 40, 'gyulcap', '#F5862B', '#3E9B5C'),
  I('d_explorer', 'dhat', '탐험가 모자', 50, 'explorer', '#F2C55C', '#C8962F'),
  I('d_beanie', 'dhat', '니트 비니', 30, 'beanie', '#F1E6D2', '#FBF6EC'),
  I('d_dolhat', 'dhat', '돌하르방 모자', 60, 'dolhat', '#6B6A6E'),
  I('d_goggles', 'dhat', '해녀 수경', 40, 'goggles', '#E0785A', '#3C4250'),
  I('d_gyulband', 'dhat', '감귤 머리띠', 25, 'gyulband', '#F5932B', '#3E9B5C'),
  // 상의·외투
  I('d_gyulhood', 'dtop', '감귤 후드티', 60, 'hoodie', '#F5862B'),
  I('d_jean', 'dtop', '청자켓', 80, 'jacket', '#5B8CC8', '#F4F3F0'),
  I('d_rain', 'dtop', '노란 우비', 75, 'raincoat', '#F6CF3C'),
  I('d_knit', 'dtop', '꽈배기 니트', 55, 'knit', '#9ED9BE'),
  I('d_scarfknit', 'dtop', '빨간 목도리 니트', 70, 'scarfknit', '#D2463E', '#B83229'),
  I('d_sweat', 'dtop', '보라 맨투맨', 50, 'sweat', '#B7A2DA'),
  I('d_anorak', 'dtop', '캠핑 아노락', 85, 'anorak', '#D9CBB0'),
  // 하의·전신
  I('d_overall', 'dbottom', '청멜빵바지', 70, 'overall', '#5B82B8'),
  I('d_cargo', 'dbottom', '카고 반바지', 45, 'cargo', '#BFA57A'),
  I('d_skirt', 'dbottom', '체크 치마', 50, 'skirt', '#C9443B', '#7A1E1E'),
  I('d_training', 'dbottom', '트레이닝 바지', 40, 'training', '#B9BCC2'),
  I('d_dress', 'dbottom', '원피스', 85, 'dress', '#FBEBD0', '#F08A5D'),
  // 신발·소품
  I('d_sneaker', 'dshoes', '걷기 운동화', 30, 'sneaker', '#EFE6D6', '#6C9BD2'),
  I('d_backpack', 'dbag', '등산 배낭', 55, 'backpack', '#5B82B8'),
  I('d_gyulbag', 'dbag', '감귤 가방', 40, 'gyulbag', '#F5932B', '#C8742A'),
  I('d_sunglass', 'deyes', '선글라스', 25, 'sunglasses', '#4A3B33'),
  I('d_umbrella', 'dhand', '미니 우산', 35, 'umbrella', '#F6D24A'),
  I('d_tumbler', 'dhand', '텀블러', 20, 'tumbler', '#EDE6DA', '#6B7280'),
];

export const DOLL_ITEM_BY_ID: Record<string, DollItem> = Object.fromEntries(DOLL_ITEMS.map((i) => [i.id, i]));

export const DOLL_SLOTS: DollSlot[] = ['dhat', 'dtop', 'dbottom', 'dshoes', 'deyes', 'dbag', 'dhand'];

/** 동물을 처음 골랐을 때 입는 기본 옷 */
export const DOLL_DEFAULT = { dtop: 'd_base_tee', dbottom: 'd_base_shorts' } as const;

/** 가족별 처음 동물 (옷장에서 언제든 바꿀 수 있음) */
export const DEFAULT_ANIMAL: Record<string, AnimalId> = {
  link: 'horse', hana: 'bear', return: 'dog', kihun: 'pig', gas: 'cat', soon: 'rabbit', pink: 'cat', cream: 'rabbit',
};

/** 동물이 정해지지 않은 옛 데이터도 기본 동물·기본 옷으로 보이게 */
export function withDoll<T extends { animal?: string; dtop?: string; dbottom?: string }>(look: T, member?: string): T {
  if (look.animal) return look;
  return { ...DOLL_DEFAULT, ...look, animal: (member && DEFAULT_ANIMAL[member]) || 'horse' };
}

/** 다른 곳(폰 저장본·백업)에서 온 코디를 안전하게 합치기: 가진 옷(또는 무료 기본 옷)만 입힘 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function safeDollLook<T extends object>(cur: T, incomingRaw: any, owned: string[]): T {
  const incoming: Record<string, unknown> = incomingRaw && typeof incomingRaw === 'object' ? incomingRaw : {};
  const out: Record<string, unknown> = { ...(cur as Record<string, unknown>) };
  const an = incoming.animal;
  if (typeof an === 'string' && ANIMALS.some((a) => a.id === an)) out.animal = an;
  for (const slot of DOLL_SLOTS) {
    const id = incoming[slot];
    if (id === 'none') out[slot] = 'none';
    else if (typeof id === 'string') {
      const it = DOLL_ITEM_BY_ID[id];
      if (it && it.slot === slot && (it.price === 0 || owned.includes(id))) out[slot] = id;
    }
  }
  if (typeof incoming.dollAt === 'number') out.dollAt = incoming.dollAt;
  return out as T;
}
