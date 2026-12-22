import { DOLL_ITEM_BY_ID } from './doll';
// ───────────────────────────────────────────────
// 옷장 아이템 목록 (헤어 · 상의 · 하의 · 신발 · 소품)
// price 0 = 기본 아이템(누구나 보유), isNew = New 탭에 표시
// 그림은 CharacterAvatar.tsx 의 style 이름으로 그려짐
// ───────────────────────────────────────────────
export type ItemCat = 'hair' | 'top' | 'bottom' | 'shoes' | 'hat' | 'glasses' | 'neck' | 'acc' | 'foot';

export type Gender = 'm' | 'f' | 'u';

export interface Item {
  id: string;
  cat: ItemCat;
  g?: Gender; // m 남자 · f 여자 · 없으면 공용
  name: string;
  price: number;
  style: string;
  c1: string; // 주 색
  c2?: string; // 보조 색
  isNew?: boolean;
}

export const CAT_LABEL: Record<ItemCat, string> = { hair: '헤어', top: '상의', bottom: '하의', shoes: '신발', hat: '모자', glasses: '안경', neck: '목도리·가방', acc: '얼굴 소품', foot: '발자국' };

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

// ── 남자 · 여자 구분 (없는 건 공용) ──
const GENDER: Record<string, Gender> = {
  h_wavy_br: 'm', h_wavy_bk: 'm', h_wavy_blond: 'm', h_short_bk: 'm', h_short_br: 'm', h_side_bk: 'm', h_side_ash: 'm', h_buzz: 'm', h_mohawk: 'm',
  h_bun_br: 'f', h_bun_bk: 'f', h_long_br: 'f', h_long_bk: 'f', h_long_pink: 'f', h_bob_br: 'f', h_bob_blond: 'f', h_pig_br: 'f', h_pony_bk: 'f', h_twin_pink: 'f',
  t_hanbok: 'f', b_cargo: 'm', b_skirt: 'f', b_pleat: 'f', b_skirt_pink: 'f', b_hanbok: 'f', s_mary: 'f', a_bow: 'f', a_crown: 'f', a_flower: 'f',
};

const MORE: Item[] = [
  // 헤어 · 남자
  { id: 'h_twoblock_bk', cat: 'hair', g: 'm', name: '투블럭 · 흑발', price: 80, style: 'twoblock', c1: BK },
  { id: 'h_twoblock_br', cat: 'hair', g: 'm', name: '투블럭 · 갈색', price: 80, style: 'twoblock', c1: BR },
  { id: 'h_dandy_bk', cat: 'hair', g: 'm', name: '댄디컷 · 흑발', price: 0, style: 'dandy', c1: BK },
  { id: 'h_dandy_br', cat: 'hair', g: 'm', name: '댄디컷 · 갈색', price: 60, style: 'dandy', c1: BR },
  { id: 'h_slick_bk', cat: 'hair', g: 'm', name: '포마드 올백', price: 150, style: 'slick', c1: BK, isNew: true },
  { id: 'h_gray_m', cat: 'hair', g: 'm', name: '은발 신사', price: 200, style: 'side', c1: '#C9C6C2' },
  // 헤어 · 여자
  { id: 'h_wave_br', cat: 'hair', g: 'f', name: '긴 웨이브 · 갈색', price: 0, style: 'wavelong', c1: BR },
  { id: 'h_wave_choco', cat: 'hair', g: 'f', name: '긴 웨이브 · 초코', price: 100, style: 'wavelong', c1: CHOCO },
  { id: 'h_hime_bk', cat: 'hair', g: 'f', name: '히메컷', price: 120, style: 'hime', c1: BK },
  { id: 'h_halfup_br', cat: 'hair', g: 'f', name: '반묶음', price: 90, style: 'halfup', c1: BR },
  { id: 'h_braid_br', cat: 'hair', g: 'f', name: '한쪽 땋은 머리', price: 120, style: 'braid', c1: BR, isNew: true },
  { id: 'h_highpony_br', cat: 'hair', g: 'f', name: '높이 묶은 포니테일', price: 90, style: 'highpony', c1: BR },
  { id: 'h_short_f', cat: 'hair', g: 'f', name: '여자 숏컷 + 핀', price: 80, style: 'shortf', c1: CHOCO },

  // 상의 · 남자
  { id: 't_shirt_tie', cat: 'top', g: 'm', name: '와이셔츠 + 넥타이', price: 120, style: 'shirt', c1: '#F7F8FA', c2: '#2F3E66' },
  { id: 't_shirt_blue', cat: 'top', g: 'm', name: '하늘 셔츠 + 빨간 넥타이', price: 120, style: 'shirt', c1: '#CFE3F7', c2: '#C0392B' },
  { id: 't_suit_navy', cat: 'top', g: 'm', name: '네이비 정장 재킷', price: 300, style: 'suit', c1: '#26355C', c2: '#B03A2E', isNew: true },
  { id: 't_suit_gray', cat: 'top', g: 'm', name: '회색 정장 재킷', price: 300, style: 'suit', c1: '#6B7280', c2: '#2F3E66' },
  { id: 't_polo_navy', cat: 'top', g: 'm', name: '네이비 카라티', price: 80, style: 'polo', c1: '#2F3E66', c2: '#FFFFFF' },
  { id: 't_polo_green', cat: 'top', g: 'm', name: '골프 카라티', price: 100, style: 'polo', c1: '#3E8E5B', c2: '#FFFFFF' },
  { id: 't_vest_m', cat: 'top', g: 'm', name: '셔츠 + 니트 조끼', price: 150, style: 'vest', c1: '#8A6E4B', c2: '#F7F8FA' },
  { id: 't_jersey', cat: 'top', g: 'm', name: '농구 유니폼 23', price: 180, style: 'jersey', c1: '#E5484D', c2: '#FFFFFF' },
  { id: 't_aloha', cat: 'top', g: 'm', name: '제주 알로하 셔츠', price: 160, style: 'aloha', c1: '#1E9AA8', c2: '#FFD54F', isNew: true },
  // 상의 · 여자
  { id: 't_blouse_white', cat: 'top', g: 'f', name: '프릴 블라우스', price: 120, style: 'blouse', c1: '#FFFFFF', c2: '#F3C6D7' },
  { id: 't_blouse_pink', cat: 'top', g: 'f', name: '분홍 리본 블라우스', price: 140, style: 'blouse', c1: '#F9D2E1', c2: '#E9468F' },
  { id: 't_puff_lav', cat: 'top', g: 'f', name: '퍼프소매 티', price: 90, style: 'puff', c1: '#C9B6F2' },
  { id: 't_cardigan_y', cat: 'top', g: 'f', name: '노란 가디건', price: 130, style: 'cardigan', c1: '#F7D774', c2: '#FFFFFF' },
  { id: 't_cardigan_p', cat: 'top', g: 'f', name: '연분홍 가디건', price: 130, style: 'cardigan', c1: '#F6B8CF', c2: '#FFFFFF' },
  { id: 't_sailor', cat: 'top', g: 'f', name: '세일러 카라 티', price: 150, style: 'sailor', c1: '#FFFFFF', c2: '#2F3E66' },
  { id: 't_dress_flower', cat: 'top', g: 'f', name: '꽃무늬 원피스', price: 250, style: 'dress', c1: '#F7C6D9', c2: '#E9468F', isNew: true },
  { id: 't_dress_dot', cat: 'top', g: 'f', name: '물방울 원피스', price: 220, style: 'dressdot', c1: '#2F3E66', c2: '#FFFFFF' },
  { id: 't_dress_white', cat: 'top', g: 'f', name: '흰 레이스 원피스', price: 280, style: 'dress', c1: '#FFFFFF', c2: '#F3C6D7' },
  { id: 't_dress_yellow', cat: 'top', g: 'f', name: '유채꽃 원피스', price: 240, style: 'dress', c1: '#FFE27A', c2: '#7CB342', isNew: true },
  // 상의 · 공용
  { id: 't_puffer', cat: 'top', name: '롱패딩', price: 260, style: 'puffer', c1: '#1F2937', c2: '#374151' },

  // 하의
  { id: 'b_suit_navy', cat: 'bottom', g: 'm', name: '정장 바지 · 네이비', price: 120, style: 'suitpants', c1: '#26355C' },
  { id: 'b_suit_gray', cat: 'bottom', g: 'm', name: '정장 바지 · 회색', price: 120, style: 'suitpants', c1: '#6B7280' },
  { id: 'b_wide_beige', cat: 'bottom', name: '와이드 슬랙스', price: 90, style: 'wide', c1: '#D8C7A5' },
  { id: 'b_leggings', cat: 'bottom', g: 'f', name: '검정 레깅스', price: 70, style: 'leggings', c1: '#22252B' },
  { id: 'b_long_skirt', cat: 'bottom', g: 'f', name: '롱 플리츠 치마', price: 130, style: 'longskirt', c1: '#B9A6E0' },
  { id: 'b_denim_skirt', cat: 'bottom', g: 'f', name: '청치마', price: 90, style: 'skirt', c1: '#5A7BB0' },
  { id: 'b_tennis', cat: 'bottom', g: 'f', name: '테니스 치마', price: 110, style: 'pleat', c1: '#FFFFFF' },

  // 신발
  { id: 's_loafer', cat: 'shoes', g: 'm', name: '갈색 로퍼', price: 110, style: 'loafer', c1: '#7A4A2A', c2: '#3D2414' },
  { id: 's_dress_m', cat: 'shoes', g: 'm', name: '검정 구두', price: 150, style: 'loafer', c1: '#1F1F22', c2: '#000000' },
  { id: 's_heel_pink', cat: 'shoes', g: 'f', name: '분홍 하이힐', price: 160, style: 'heel', c1: '#F28DB5', c2: '#D0457F', isNew: true },
  { id: 's_heel_red', cat: 'shoes', g: 'f', name: '빨간 하이힐', price: 180, style: 'heel', c1: '#D93636', c2: '#9E1E1E' },
  { id: 's_flat', cat: 'shoes', g: 'f', name: '리본 플랫슈즈', price: 90, style: 'flat', c1: '#F5E6C8', c2: '#C58B4E' },
  { id: 's_sandal', cat: 'shoes', name: '여름 샌들', price: 70, style: 'sandal', c1: '#8D6E63' },
  { id: 's_navy', cat: 'shoes', name: '네이비 스니커즈', price: 50, style: 'sneaker', c1: '#2F3E66', c2: '#FFFFFF' },

  // 소품 · 남자
  { id: 'a_mustache', cat: 'acc', g: 'm', name: '신사 콧수염', price: 120, style: 'mustache', c1: '#3A2A22', isNew: true },
  { id: 'a_beard', cat: 'acc', g: 'm', name: '덥수룩 턱수염', price: 150, style: 'beard', c1: '#3A2A22' },
  { id: 'a_bowtie', cat: 'acc', g: 'm', name: '나비넥타이', price: 90, style: 'bowtie', c1: '#C0392B', c2: '#8E1F14' },
  { id: 'a_fedora', cat: 'acc', g: 'm', name: '중절모', price: 200, style: 'fedora', c1: '#5D4A3A', c2: '#2B211A' },
  { id: 'a_horn', cat: 'acc', g: 'm', name: '뿔테 안경', price: 80, style: 'squareglasses', c1: '#2B211A' },
  // 소품 · 여자
  { id: 'a_earring', cat: 'acc', g: 'f', name: '진주 귀걸이', price: 100, style: 'earring', c1: '#FFFFFF', c2: '#E8E1D6' },
  { id: 'a_necklace', cat: 'acc', g: 'f', name: '하트 목걸이', price: 130, style: 'necklace', c1: '#F2C14E', c2: '#E9468F' },
  { id: 'a_ribbonband', cat: 'acc', g: 'f', name: '리본 머리띠', price: 110, style: 'ribbonband', c1: '#E9468F', c2: '#F9A8D4', isNew: true },
  { id: 'a_pearlband', cat: 'acc', g: 'f', name: '진주 머리띠', price: 150, style: 'pearlband', c1: '#FFFFFF', c2: '#E8E1D6' },
  { id: 'a_beret', cat: 'acc', g: 'f', name: '베레모', price: 140, style: 'beret', c1: '#C0392B' },
  { id: 'a_hairpin', cat: 'acc', g: 'f', name: '똑딱핀 세트', price: 50, style: 'hairpin', c1: '#FFD54F', c2: '#80CBC4' },
  // 발자국 (걸어온 길 · 내 땅 표시)
  { id: 'f_human', cat: 'foot', name: '사람 발자국', price: 0, style: 'human', c1: '#3A3F4B' },
  { id: 'f_bear', cat: 'foot', name: '곰 발바닥', price: 80, style: 'bear', c1: '#8D5A3B', isNew: true },
  { id: 'f_dog', cat: 'foot', name: '강아지 발바닥', price: 80, style: 'dog', c1: '#C98A4B', isNew: true },
  { id: 'f_cat', cat: 'foot', name: '고양이 젤리', price: 100, style: 'cat', c1: '#F08DB0', isNew: true },
  { id: 'f_rabbit', cat: 'foot', name: '토끼 발', price: 100, style: 'rabbit', c1: '#B9A6E0' },
  { id: 'f_duck', cat: 'foot', name: '오리 물갈퀴', price: 120, style: 'duck', c1: '#F5A623' },
  { id: 'f_dino', cat: 'foot', name: '공룡 발', price: 150, style: 'dino', c1: '#4CAF50' },
  { id: 'f_heart', cat: 'foot', name: '하트 도장', price: 120, style: 'heart', c1: '#E9468F' },
  { id: 'f_star', cat: 'foot', name: '별 도장', price: 120, style: 'star', c1: '#F2C14E' },
  { id: 'f_snow', cat: 'foot', name: '눈송이', price: 150, style: 'snow', c1: '#5AA9E6', isNew: true },
  { id: 'f_clover', cat: 'foot', name: '네잎클로버', price: 200, style: 'clover', c1: '#3E9B5C' },

  // 소품 · 공용
  { id: 'a_scarf', cat: 'acc', name: '체크 목도리', price: 120, style: 'scarf', c1: '#C0392B', c2: '#2F3E66' },
];

ITEMS.push(...MORE);

// 새 아이템 (v22): 제주 감귤 모자 · 밀짚모자 · 하트 안경 · 크로스백 · 노랑 목도리
ITEMS.push(
  { id: 'a_gyul', cat: 'acc', name: '제주 감귤 모자', price: 80, style: 'gyul', c1: '#FF9F1C', c2: '#3E9B5C', isNew: true },
  { id: 'a_straw', cat: 'acc', name: '밀짚모자', price: 60, style: 'straw', c1: '#F2D27A', c2: '#C0392B', isNew: true },
  { id: 'a_heartglass', cat: 'acc', name: '하트 선글라스', price: 100, style: 'heartglass', c1: '#E9468F', isNew: true },
  { id: 'a_bag', cat: 'acc', name: '크로스백', price: 70, style: 'bag', c1: '#8D5A3B', c2: '#5B3A26', isNew: true },
  { id: 'a_muffler', cat: 'acc', name: '노랑 목도리', price: 40, style: 'scarf', c1: '#F6C343', c2: '#E59A1B', isNew: true },
);

// 소품을 칸별로 나누기 → 모자·안경·목도리를 동시에 착용
const HAT_STYLES = ['leaf', 'bucket', 'cap', 'band', 'flame', 'bow', 'crown', 'chef', 'beanie', 'flower', 'earmuff', 'headphones', 'cat', 'santahat', 'halo', 'fedora', 'ribbonband', 'pearlband', 'beret', 'hairpin', 'gyul', 'straw'];
const GLASS_STYLES = ['glasses', 'sunglasses', 'squareglasses', 'heartglass'];
const NECK_STYLES = ['bowtie', 'necklace', 'scarf', 'bag'];
for (const it of ITEMS) {
  if (it.cat !== 'acc') continue;
  if (HAT_STYLES.includes(it.style)) it.cat = 'hat';
  else if (GLASS_STYLES.includes(it.style)) it.cat = 'glasses';
  else if (NECK_STYLES.includes(it.style)) it.cat = 'neck';
}
// 칸마다 '안 쓰기'를 맨 앞에 (기본값)
ITEMS.unshift(
  { id: 'x_hat_none', cat: 'hat', name: '안 쓰기', price: 0, style: 'none', c1: '#FFFFFF' },
  { id: 'x_glasses_none', cat: 'glasses', name: '안 쓰기', price: 0, style: 'none', c1: '#FFFFFF' },
  { id: 'x_neck_none', cat: 'neck', name: '안 하기', price: 0, style: 'none', c1: '#FFFFFF' },
);
// 가격: 걷기 보상(+20·+30·+50)으로 모을 수 있게 20~150코인
for (const it of ITEMS) if (it.price > 0) it.price = Math.min(150, Math.max(20, Math.round((it.price * 0.45) / 5) * 5));
for (const it of ITEMS) if (!it.g) it.g = GENDER[it.id] ?? 'u';

export const GENDER_LABEL: Record<Gender, string> = { m: '남자', f: '여자', u: '공용' };

export const ITEM_BY_ID: Record<string, Item> = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
export const itemOf = (id: string | undefined, cat: ItemCat): Item => (id && ITEM_BY_ID[id]?.cat === cat ? ITEM_BY_ID[id] : ITEMS.find((i) => i.cat === cat && i.price === 0)!);
export const NONE_OF: Partial<Record<ItemCat, string>> = { hat: 'x_hat_none', glasses: 'x_glasses_none', neck: 'x_neck_none', acc: 'a_none' };

/** 예전 '소품' 한 칸 데이터 → 모자·안경·목도리 칸으로 옮기기 (가족 데이터 그대로 유지) */
export function migrateLook<T extends { acc?: string; hat?: string; glasses?: string; neck?: string }>(look: T): T {
  const out = { ...look };
  const a = out.acc ? ITEM_BY_ID[out.acc] : undefined;
  if (a && a.cat !== 'acc' && (a.cat === 'hat' || a.cat === 'glasses' || a.cat === 'neck')) {
    if (!out[a.cat] || out[a.cat] === NONE_OF[a.cat]) out[a.cat] = a.id;
    out.acc = 'a_none';
  }
  out.hat = out.hat ?? 'x_hat_none';
  out.glasses = out.glasses ?? 'x_glasses_none';
  out.neck = out.neck ?? 'x_neck_none';
  return out;
}

export const isOwned = (owned: string[], id: string) => (ITEM_BY_ID[id]?.price ?? DOLL_ITEM_BY_ID[id]?.price ?? 1) === 0 || owned.includes(id);
