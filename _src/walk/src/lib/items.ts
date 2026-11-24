// ───────────────────────────────────────────────
// 옷장 아이템 목록 (헤어 · 상의 · 하의 · 신발 · 소품)
// price 0 = 기본 아이템(누구나 보유), isNew = New 탭에 표시
// 그림은 CharacterAvatar.tsx 의 style 이름으로 그려짐
// ───────────────────────────────────────────────
export type ItemCat = 'hair' | 'top' | 'bottom' | 'shoes' | 'acc';

export interface Item {
  id: string;
  cat: ItemCat;
  name: string;
  price: number;
  style: string;
  c1: string; // 주 색
  c2?: string; // 보조 색
  isNew?: boolean;
}

export const CAT_LABEL: Record<ItemCat, string> = { hair: '헤어', top: '상의', bottom: '하의', shoes: '신발', acc: '소품' };

const H = (id: string, name: string, price: number, style: string, c1: string, isNew = false): Item => ({ id, cat: 'hair', name, price, style, c1, isNew });
const T = (id: string, name: string, price: number, style: string, c1: string, c2?: string, isNew = false): Item => ({ id, cat: 'top', name, price, style, c1, c2, isNew });
const B = (id: string, name: string, price: number, style: string, c1: string, c2?: string, isNew = false): Item => ({ id, cat: 'bottom', name, price, style, c1, c2, isNew });
const S = (id: string, name: string, price: number, style: string, c1: string, c2?: string, isNew = false): Item => ({ id, cat: 'shoes', name, price, style, c1, c2, isNew });
const A = (id: string, name: string, price: number, style: string, c1: string, c2?: string, isNew = false): Item => ({ id, cat: 'acc', name, price, style, c1, c2, isNew });

const BR = '#4A2E22', BK = '#24201F', ASH = '#8C8079', BLOND = '#DDAE5A', PINKH = '#E58BB2', RED = '#A8402C', CHOCO = '#6B3F26';

export const ITEMS: Item[] = [
  // ── 헤어 ──
  H('h_wavy_br', '곱슬 웨이브 · 갈색', 0, 'wavy', BR),
  H('h_wavy_bk', '곱슬 웨이브 · 흑발', 60, 'wavy', BK),
  H('h_wavy_blond', '곱슬 웨이브 · 금발', 180, 'wavy', BLOND, true),
  H('h_short_bk', '단정한 짧은 머리 · 흑발', 0, 'short', BK),
  H('h_short_br', '단정한 짧은 머리 · 갈색', 0, 'short', BR),
  H('h_side_bk', '옆가르마 · 흑발', 0, 'side', BK),
  H('h_side_ash', '옆가르마 · 애쉬', 120, 'side', ASH),
  H('h_buzz', '까까머리', 0, 'buzz', '#3A3330'),
  H('h_mohawk', '닭벼슬 모히칸', 250, 'mohawk', RED, true),
  H('h_curly_br', '뽀글 파마', 120, 'curly', CHOCO),
  H('h_bun_br', '똥머리 · 갈색', 0, 'bun', BR),
  H('h_bun_bk', '똥머리 · 흑발', 60, 'bun', BK),
  H('h_long_br', '긴 생머리 · 갈색', 0, 'long', BR),
  H('h_long_bk', '긴 생머리 · 흑발', 60, 'long', BK),
  H('h_long_pink', '긴 생머리 · 벚꽃핑크', 220, 'long', PINKH, true),
  H('h_bob_br', '단발 · 갈색', 0, 'bob', BR),
  H('h_bob_blond', '단발 · 금발', 160, 'bob', BLOND),
  H('h_pig_br', '양갈래 땋기', 90, 'pig', BR),
  H('h_pony_bk', '포니테일', 90, 'pony', BK),
  H('h_twin_pink', '양쪽 똥머리 · 핑크', 240, 'twin', PINKH, true),

  // ── 상의 ──
  T('t_long_white', '흰 긴팔 티', 0, 'long', '#F4F3F0'),
  T('t_long_blue', '하늘 긴팔 티', 0, 'long', '#7FB3E6'),
  T('t_long_black', '검정 긴팔 티', 60, 'long', '#2E2E33'),
  T('t_tee_white', '흰 반팔 티', 0, 'tee', '#F4F3F0'),
  T('t_tee_green', '연두 반팔 티', 0, 'tee', '#8BC34A'),
  T('t_tee_orange', '주황 반팔 티', 0, 'tee', '#FF9A3D'),
  T('t_tee_pink', '분홍 반팔 티', 0, 'tee', '#F7A1C4'),
  T('t_tee_navy', '네이비 반팔 티', 40, 'tee', '#2F3E66'),
  T('t_tee_yellow', '레몬 반팔 티', 40, 'tee', '#FFD54F'),
  T('t_stripe', '마린 줄무늬 티', 90, 'stripe', '#F4F3F0', '#2F3E66'),
  T('t_hood_gray', '회색 후드티', 0, 'hood', '#A3A8B1'),
  T('t_hood_black', '검정 후드티', 120, 'hood', '#2E2E33'),
  T('t_hood_mint', '민트 후드티', 150, 'hood', '#7DDCC0'),
  T('t_knit_mint', '민트 니트', 0, 'knit', '#9ADBC7'),
  T('t_knit_cream', '크림 니트', 0, 'knit', '#F3E3C8'),
  T('t_knit_red', '빨간 꽈배기 니트', 120, 'knit', '#D84A4A'),
  T('t_sweat_purple', '보라 맨투맨', 120, 'sweat', '#9C7BDB'),
  T('t_denim', '청자켓', 220, 'denim', '#5A7BB0', '#F4F3F0', true),
  T('t_rain', '노란 우비', 200, 'rain', '#FACC15', '#CA8A04'),
  T('t_uniform', '링크클린 작업복', 300, 'uniform', '#0F7C74', '#F59E0B', true),
  T('t_hanbok', '설빔 한복 저고리', 350, 'hanbok', '#FDE047', '#EC4899'),
  T('t_santa', '산타 옷', 500, 'santa', '#DC2626', '#FFFFFF', true),

  // ── 하의 ──
  B('b_jeans', '롤업 청바지', 0, 'pants', '#26324A', '#6B7FA6'),
  B('b_jeans_black', '검정 청바지', 60, 'pants', '#2B2B2E', '#5A5A60'),
  B('b_cargo', '카고 바지', 0, 'cargo', '#9C8B5E'),
  B('b_jogger', '회색 조거팬츠', 0, 'jogger', '#868B95', '#5C616B'),
  B('b_slacks', '슬랙스', 0, 'pants', '#3B3F4A', '#3B3F4A'),
  B('b_training', '초록 삼선 츄리닝', 100, 'training', '#2E7D4F', '#FFFFFF'),
  B('b_shorts', '베이지 반바지', 0, 'shorts', '#CDB88E'),
  B('b_shorts_denim', '청 반바지', 60, 'shorts', '#4F6FA0'),
  B('b_skirt', '베이지 A라인 치마', 0, 'skirt', '#E9D7B4'),
  B('b_pleat', '네이비 주름치마', 0, 'pleat', '#34427A'),
  B('b_skirt_pink', '분홍 플레어 치마', 80, 'skirt', '#F5A3C7'),
  B('b_hanbok', '한복 치마', 250, 'hanbok', '#E05591', '#F9A8D4', true),
  B('b_santa', '산타 바지', 200, 'pants', '#DC2626', '#FFFFFF'),

  // ── 신발 ──
  S('s_white', '흰 스니커즈', 0, 'sneaker', '#FFFFFF', '#E3E5E8'),
  S('s_black', '검정 스니커즈', 0, 'sneaker', '#2E2E33', '#FFFFFF'),
  S('s_runner', '빨간 러닝화', 0, 'sneaker', '#E5484D', '#FFFFFF'),
  S('s_mary', '분홍 메리제인', 0, 'mary', '#F28DB5', '#D0457F'),
  S('s_hightop', '하이탑 운동화', 150, 'hightop', '#FFFFFF', '#2E2E33'),
  S('s_boots', '갈색 워커', 120, 'boots', '#7A4A2A', '#3D2414'),
  S('s_rain', '노란 장화', 90, 'boots', '#FACC15', '#CA8A04'),
  S('s_slipper', '삼선 슬리퍼', 60, 'slipper', '#1F2937', '#FFFFFF'),
  S('s_gold', '황금 운동화', 400, 'sneaker', '#F2C14E', '#B8860B', true),

  // ── 소품 ──
  A('a_none', '안 쓰기', 0, 'none', '#FFFFFF'),
  A('a_leaf', '새싹', 0, 'leaf', '#4CAF50', '#2E7D32'),
  A('a_bucket', '벙거지 모자', 0, 'bucket', '#8D9A5B', '#6B7741'),
  A('a_cap_gray', '회색 야구모자', 0, 'cap', '#8A9099', '#5C616B'),
  A('a_cap_red', '빨간 야구모자', 50, 'cap', '#E5484D', '#B0282D'),
  A('a_band', '머리띠 헤어밴드', 0, 'band', '#FF8A3D', '#FFFFFF'),
  A('a_flame', '불꽃', 0, 'flame', '#FF7043', '#FFC107'),
  A('a_bow', '리본 핀', 0, 'bow', '#B48BEA', '#8E63D9'),
  A('a_crown', '공주 왕관', 0, 'crown', '#F6C343', '#E9468F'),
  A('a_chef', '파티시에 모자', 0, 'chef', '#FFFFFF', '#E7E5E4'),
  A('a_beanie', '털모자 비니', 80, 'beanie', '#4FA3A5', '#FFFFFF'),
  A('a_glasses', '동글 안경', 70, 'glasses', '#3A3330'),
  A('a_sunglasses', '선글라스', 120, 'sunglasses', '#1F2430'),
  A('a_flower', '유채꽃 핀', 60, 'flower', '#FFD54F', '#FF9800'),
  A('a_earmuff', '귀마개', 140, 'earmuff', '#F8BBD0', '#F06292'),
  A('a_headphones', '헤드폰', 180, 'headphones', '#2E2E33', '#10B981', true),
  A('a_cat', '고양이 귀', 200, 'cat', '#4A4A4A', '#F8BBD0', true),
  A('a_santa', '산타 모자', 300, 'santahat', '#DC2626', '#FFFFFF'),
  A('a_halo', '천사 링', 350, 'halo', '#FCD34D', '#F59E0B', true),
];

export const ITEM_BY_ID: Record<string, Item> = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
export const itemOf = (id: string | undefined, cat: ItemCat): Item => (id && ITEM_BY_ID[id]?.cat === cat ? ITEM_BY_ID[id] : ITEMS.find((i) => i.cat === cat && i.price === 0)!);
export const isOwned = (owned: string[], id: string) => (ITEM_BY_ID[id]?.price ?? 1) === 0 || owned.includes(id);
