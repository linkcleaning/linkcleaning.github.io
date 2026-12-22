import type { Spot } from './spots';
// ───────────────────────────────────────────────
// 공통 타입 · 가족(맞고·링크 더비와 같은 8명) · 게임 규칙
// ───────────────────────────────────────────────

export type RoleId = string;

export interface Look {
  hair: string;
  top: string;
  bottom: string;
  shoes: string;
  acc: string;
  hat?: string; // 모자·머리띠
  glasses?: string; // 안경
  neck?: string; // 목도리·가방·목걸이
  foot?: string; // 발자국 모양
  pic?: string;
  // ── 동물 종이인형 (v23) ──
  animal?: string; // horse·cat·bear·dog·rabbit·pig
  dhat?: string; // 'none' = 안 씀
  dtop?: string;
  dbottom?: string;
  dshoes?: string;
  deyes?: string;
  dbag?: string;
  dhand?: string;
  dollAt?: number; // 마지막으로 꾸민 시각 (폰 저장본과 맞추기) // 손그림 캐릭터(d1~d15) · 'none'이면 옷 입히는 캐릭터
}

/** 손그림 캐릭터 그림 (public/doodle/d1~d15.png) */
export const PICS = Array.from({ length: 15 }, (_, i) => `d${i + 1}`);

export interface RosterEntry {
  id: RoleId;
  nick: string; // 맞고 별명 (화면 표시 이름)
  real: string; // 실명
  color: string; // 지도 땅 색
  soft: string;
  g: 'm' | 'f';
  look: Look; // 처음 모습
}

/** 길쭈기 맞고 · 링크 더비와 같은 이름 그대로 */
export const ROSTER: RosterEntry[] = [
  { id: 'link', nick: '링크돌이', g: 'm', real: '한승우', color: '#0F9D8F', soft: '#D5F3EF', look: { hair: 'h_wavy_br', top: 't_long_white', bottom: 'b_jeans', shoes: 's_white', acc: 'a_leaf' } },
  { id: 'hana', nick: '하나토탈이', g: 'm', real: '안영삼', color: '#6BA319', soft: '#E6F4D2', look: { hair: 'h_short_bk', top: 't_tee_green', bottom: 'b_cargo', shoes: 's_black', acc: 'a_bucket' } },
  { id: 'return', nick: '리턴팩토리', g: 'm', real: '한정호', color: '#5C7584', soft: '#E1E8EC', look: { hair: 'h_side_bk', top: 't_hood_gray', bottom: 'b_jogger', shoes: 's_black', acc: 'a_cap_gray' } },
  { id: 'kihun', nick: '기훈짱', g: 'm', real: '김기훈', color: '#F27A12', soft: '#FFE8D3', look: { hair: 'h_buzz', top: 't_tee_orange', bottom: 'b_shorts', shoes: 's_runner', acc: 'a_band' } },
  { id: 'gas', nick: '까스돌이', g: 'm', real: '맹길이', color: '#1E88E5', soft: '#DCEBFC', look: { hair: 'h_short_br', top: 't_long_blue', bottom: 'b_slacks', shoes: 's_black', acc: 'a_flame' } },
  { id: 'soon', nick: '링크순이', g: 'f', real: '이은경', color: '#8E63D9', soft: '#ECE3FA', look: { hair: 'h_bun_br', top: 't_cardigan_y', bottom: 'b_skirt', shoes: 's_flat', acc: 'a_earring' } },
  { id: 'pink', nick: '핑크공주', g: 'f', real: '한정민', color: '#E9468F', soft: '#FDE0EE', look: { hair: 'h_long_br', top: 't_dress_flower', bottom: 'b_pleat', shoes: 's_mary', acc: 'a_crown' } },
  { id: 'cream', nick: '크림어스', g: 'f', real: '박시은', color: '#C58B4E', soft: '#F7EBDD', look: { hair: 'h_wave_br', top: 't_blouse_white', bottom: 'b_long_skirt', shoes: 's_flat', acc: 'a_chef' } },
];

export const BASE_IDS = ROSTER.map((r) => r.id);
export const ROLE_ORDER: RoleId[] = ROSTER.map((r) => r.id);
export const ROLES: Record<RoleId, RosterEntry> = Object.fromEntries(ROSTER.map((r) => [r.id, r]));

/** 새로 늘어난 가족용 색 */
export const EXTRA_COLORS: [string, string][] = [
  ['#D9534F', '#FBE0DF'], ['#00A6A6', '#D2F1F1'], ['#B5651D', '#F4E3D3'], ['#4C6EF5', '#E0E7FF'],
  ['#C2185B', '#F9D9E6'], ['#7B8D2A', '#ECF0D6'], ['#795548', '#EDE3DF'], ['#E67E22', '#FCE8D5'],
  ['#2E7D32', '#DCEFDD'], ['#6A1B9A', '#EBDDF3'], ['#00838F', '#D3EEF0'], ['#AD1457', '#F6D5E3'],
];

export const DEFAULT_LOOK: Record<'m' | 'f', Look> = {
  m: { hair: 'h_dandy_bk', top: 't_tee_white', bottom: 'b_jeans', shoes: 's_white', acc: 'a_none' },
  f: { hair: 'h_wave_br', top: 't_long_white', bottom: 'b_skirt', shoes: 's_white', acc: 'a_none' },
};

/** 관리인이 추가한 가족을 명단에 넣기 (저장소에서 읽을 때마다 호출) */
export function addRosterEntries(list: RosterEntry[]) {
  let changed = false;
  for (const r of list) {
    if (!r?.id) continue;
    if (!ROLES[r.id]) {
      ROSTER.push(r);
      ROLE_ORDER.push(r.id);
      changed = true;
    } else if (!BASE_IDS.includes(r.id)) {
      Object.assign(ROSTER.find((x) => x.id === r.id)!, r);
    }
    ROLES[r.id] = ROSTER.find((x) => x.id === r.id)!;
  }
  try {
    localStorage.setItem('bdj_roster_extra', JSON.stringify(ROSTER.filter((x) => !BASE_IDS.includes(x.id))));
  } catch {
    /* noop */
  }
  return changed;
}

/** 명단에서 빼기 (추가한 사람만) */
export function removeRosterEntry(id: RoleId) {
  if (BASE_IDS.includes(id)) return;
  const i = ROSTER.findIndex((x) => x.id === id);
  if (i >= 0) ROSTER.splice(i, 1);
  const j = ROLE_ORDER.indexOf(id);
  if (j >= 0) ROLE_ORDER.splice(j, 1);
  delete ROLES[id];
  localStorage.setItem('bdj_roster_extra', JSON.stringify(ROSTER.filter((x) => !BASE_IDS.includes(x.id))));
}

// 앱 시작 때 지난번에 받아 둔 추가 명단 불러오기
try {
  addRosterEntries(JSON.parse(localStorage.getItem('bdj_roster_extra') || '[]'));
} catch {
  /* noop */
}

export const roleOf = (id: RoleId): RosterEntry =>
  ROLES[id] ?? { id, nick: '손님', real: '', g: 'm', color: '#9AA3B2', soft: '#EEF0F3', look: DEFAULT_LOOK.m };

export function newRosterEntry(nick: string, real: string, g: 'm' | 'f'): RosterEntry {
  const used = new Set(ROSTER.map((r) => r.color));
  const [color, soft] = EXTRA_COLORS.find(([c]) => !used.has(c)) ?? EXTRA_COLORS[ROSTER.length % EXTRA_COLORS.length];
  return { id: 'p' + Date.now().toString(36), nick, real, g, color, soft, look: { ...DEFAULT_LOOK[g] } };
}

/** 게임 규칙 */
export const RULES = {
  CELL_METERS: 50, // 격자 한 칸 크기 (50m × 50m)
  CLAIM_STEPS: 20, // 빈 구역: 이만큼 걸으면 점령
  STEAL_STEPS: 60, // 남의 구역: 이만큼 걸으면 뺏기 (약 45m)
  CLAIM_COINS: 10,
  STEAL_COINS: 50,
  STEPS_PER_COIN: 100, // 100걸음당 1코인
  STRIDE_M: 0.75, // GPS 거리 → 걸음 환산 보폭
  DAILY_GOAL: 8000,
  START_COINS: 100,
};

export interface DayStat {
  steps: number;
  meters: number;
  captured: number;
  stolen: number;
}

export interface Member {
  id: RoleId;
  name: string;
  coins: number;
  look: Look;
  owned: string[]; // 산 아이템 id
  daily: Record<string, DayStat>;
  lastTileId?: string | null;
  lastSeen?: number;
  challenge?: { week: string; claimed: number }; // 주간 챌린지 받은 회차
  spots?: Record<string, string>; // 보물 장소 id → 받은 기간(달·날·once)
  walks?: { date: string; count: number; lastAt: number }; // 오늘의 걷기 횟수 보상
  runDay?: string; // 오늘의 첫 1km 달리기 보상 받은 날
  dex?: Record<string, number>; // 몬스터 도감: 종류 → 잡은 수
  goal?: number; // 일일 목표 걸음 (MY에서 변경)
  life?: { steps: number; caps: number; steals: number }; // 평생 기록 (레벨용)
  badges?: string[]; // 받은 배지
  _seedLife?: boolean; // 서버에 평생 기록이 아직 없음 (화면용 표시, 저장 안 함)
}

/** 이름·꾸미기·목표·백업 복원으로 바꿀 수 있는 것 (코인은 제외) */
export type MemberPatch = { name?: string; look?: Look; goal?: number; owned?: string[]; dex?: Record<string, number>; life?: { steps: number; caps: number; steals: number }; badges?: string[] };

/** 일일 목표 걸음 */
export const goalOf = (m?: { goal?: number }) => (m?.goal && m.goal >= 1000 ? m.goal : RULES.DAILY_GOAL);

export interface Tile {
  id: string;
  owner: RoleId | null;
  capturedAt: number;
  progress: Record<string, number>;
}

export type EventType = 'claim' | 'steal' | 'trespass' | 'cheer' | 'treasure' | 'catch';

export interface FamilyEvent {
  id: string;
  at: number;
  type: EventType;
  actor: RoleId;
  target?: RoleId | null;
  tileId?: string | null;
  spot?: string; // 보물 장소 이름
  coins?: number;
}

export interface Snapshot {
  members: Record<RoleId, Member>;
  tiles: Record<string, Tile>;
  events: FamilyEvent[]; // 최신순
  spots?: Spot[]; // 관리인이 만든 보물 장소
}

export type WalkOutcome = 'claimed' | 'stolen' | 'progress' | 'own';

export interface WalkResult {
  outcome: WalkOutcome;
  tileId: string;
  coins: number;
  progress: number;
  need: number;
  victim?: RoleId | null;
}

export interface FamilyBackend {
  readonly mode: 'firebase' | 'shared' | 'local';
  subscribe(cb: (s: Snapshot) => void): () => void;
  walk(me: RoleId, tileId: string, steps: number, meters: number, countDaily: boolean): Promise<WalkResult>;
  setDaily(me: RoleId, date: string, steps: number, meters: number): Promise<void>;
  updateMember(me: RoleId, patch: MemberPatch): Promise<void>;
  buyItem(me: RoleId, itemId: string): Promise<boolean>;
  cheer(me: RoleId, target: RoleId): Promise<void>;
  // 관리인 전용
  adminCoins(id: RoleId, delta: number): Promise<void>;
  adminSetCoins(id: RoleId, value: number): Promise<void>;
  adminGiveItem(id: RoleId, itemId: string): Promise<void>;
  adminClearTiles(id: RoleId | null): Promise<number>;
  adminAddMember(entry: RosterEntry): Promise<void>;
  addCoins(me: RoleId, n: number): Promise<void>;
  claimSpot(me: RoleId, spot: Spot): Promise<boolean>;
  claimWalk(me: RoleId): Promise<{ n: number; coins: number } | null>;
  claimRunDay(me: RoleId): Promise<boolean>;
  recordCatch(me: RoleId, species: string | null, coins: number, announce: string | null): Promise<void>;
  adminSaveSpot(spot: Spot): Promise<void>;
  adminDeleteSpot(id: string): Promise<void>;
  claimChallenge(me: RoleId, week: string, round: number, coins: number, itemId: string | null): Promise<boolean>;
  adminRemoveMember(id: RoleId): Promise<void>;
  seedAround?(lat: number, lng: number): Promise<void>;
  resetDemo?(): Promise<void>;
  dispose(): void;
}
