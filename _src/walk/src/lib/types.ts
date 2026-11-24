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
}

export interface RosterEntry {
  id: RoleId;
  nick: string; // 맞고 별명 (화면 표시 이름)
  real: string; // 실명
  color: string; // 지도 땅 색
  soft: string;
  look: Look; // 처음 모습
}

/** 길쭈기 맞고 · 링크 더비와 같은 이름 그대로 */
export const ROSTER: RosterEntry[] = [
  { id: 'link', nick: '링크돌이', real: '한승우', color: '#0F9D8F', soft: '#D5F3EF', look: { hair: 'h_wavy_br', top: 't_long_white', bottom: 'b_jeans', shoes: 's_white', acc: 'a_leaf' } },
  { id: 'hana', nick: '하나토탈이', real: '안영삼', color: '#6BA319', soft: '#E6F4D2', look: { hair: 'h_short_bk', top: 't_tee_green', bottom: 'b_cargo', shoes: 's_black', acc: 'a_bucket' } },
  { id: 'return', nick: '리턴팩토리', real: '한정호', color: '#5C7584', soft: '#E1E8EC', look: { hair: 'h_side_bk', top: 't_hood_gray', bottom: 'b_jogger', shoes: 's_black', acc: 'a_cap_gray' } },
  { id: 'kihun', nick: '기훈짱', real: '김기훈', color: '#F27A12', soft: '#FFE8D3', look: { hair: 'h_buzz', top: 't_tee_orange', bottom: 'b_shorts', shoes: 's_runner', acc: 'a_band' } },
  { id: 'gas', nick: '까스돌이', real: '맹길이', color: '#1E88E5', soft: '#DCEBFC', look: { hair: 'h_short_br', top: 't_long_blue', bottom: 'b_slacks', shoes: 's_black', acc: 'a_flame' } },
  { id: 'soon', nick: '링크순이', real: '이은경', color: '#8E63D9', soft: '#ECE3FA', look: { hair: 'h_bun_br', top: 't_knit_mint', bottom: 'b_skirt', shoes: 's_white', acc: 'a_bow' } },
  { id: 'pink', nick: '핑크공주', real: '한정민', color: '#E9468F', soft: '#FDE0EE', look: { hair: 'h_long_br', top: 't_tee_pink', bottom: 'b_pleat', shoes: 's_mary', acc: 'a_crown' } },
  { id: 'cream', nick: '크림어스', real: '박시은', color: '#C58B4E', soft: '#F7EBDD', look: { hair: 'h_bob_br', top: 't_knit_cream', bottom: 'b_slacks', shoes: 's_white', acc: 'a_chef' } },
];

export const ROLE_ORDER: RoleId[] = ROSTER.map((r) => r.id);
export const ROLES: Record<RoleId, RosterEntry> = Object.fromEntries(ROSTER.map((r) => [r.id, r]));
export const roleOf = (id: RoleId): RosterEntry => ROLES[id] ?? ROSTER[0];

/** 게임 규칙 */
export const RULES = {
  CELL_METERS: 100, // 격자 한 칸 크기 (100m × 100m)
  CLAIM_STEPS: 20, // 빈 구역: 이만큼 걸으면 점령
  STEAL_STEPS: 100, // 남의 구역: 이만큼 걸으면 뺏기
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
}

export interface Tile {
  id: string;
  owner: RoleId | null;
  capturedAt: number;
  progress: Record<string, number>;
}

export type EventType = 'claim' | 'steal' | 'trespass' | 'cheer';

export interface FamilyEvent {
  id: string;
  at: number;
  type: EventType;
  actor: RoleId;
  target?: RoleId | null;
  tileId?: string | null;
}

export interface Snapshot {
  members: Record<RoleId, Member>;
  tiles: Record<string, Tile>;
  events: FamilyEvent[];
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
  updateMember(me: RoleId, patch: { name?: string; look?: Look }): Promise<void>;
  buyItem(me: RoleId, itemId: string): Promise<boolean>;
  cheer(me: RoleId, target: RoleId): Promise<void>;
  // 관리인 전용
  adminCoins(id: RoleId, delta: number): Promise<void>;
  adminSetCoins(id: RoleId, value: number): Promise<void>;
  adminGiveItem(id: RoleId, itemId: string): Promise<void>;
  adminClearTiles(id: RoleId | null): Promise<number>;
  seedAround?(lat: number, lng: number): Promise<void>;
  resetDemo?(): Promise<void>;
  dispose(): void;
}
