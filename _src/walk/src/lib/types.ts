// ───────────────────────────────────────────────
// 공통 타입 · 가족 구성원 · 의상 · 게임 규칙 상수
// ───────────────────────────────────────────────

export type RoleId = 'dad' | 'mom' | 'daughter' | 'son';
export type OutfitId = 'basic' | 'sporty' | 'raincoat' | 'hanbok' | 'santa';

export const ROLE_ORDER: RoleId[] = ['dad', 'mom', 'daughter', 'son'];

export const ROLES: Record<RoleId, { label: string; color: string; soft: string; emoji: string }> = {
  dad: { label: '아빠', color: '#10B981', soft: '#D9F7EC', emoji: '👨' },
  mom: { label: '엄마', color: '#F43F5E', soft: '#FFE1E7', emoji: '👩' },
  daughter: { label: '딸', color: '#F59E0B', soft: '#FEF1D6', emoji: '👧' },
  son: { label: '아들', color: '#3B82F6', soft: '#DCE9FF', emoji: '👦' },
};

export const OUTFITS: { id: OutfitId; name: string; price: number; main: string; accent: string }[] = [
  { id: 'basic', name: '흰 티 + 청바지', price: 0, main: 'role', accent: '#FFFFFF' },
  { id: 'sporty', name: '러닝 트레이닝복', price: 120, main: '#334155', accent: '#10B981' },
  { id: 'raincoat', name: '노란 우비', price: 200, main: '#FACC15', accent: '#FDE68A' },
  { id: 'hanbok', name: '설빔 한복', price: 350, main: '#EC4899', accent: '#22C55E' },
  { id: 'santa', name: '산타 옷', price: 500, main: '#DC2626', accent: '#FFFFFF' },
];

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
};

export interface DayStat {
  steps: number;
  meters: number;
  captured: number; // 그날 새로 점령한 칸
  stolen: number; // 그날 뺏은 칸
}

export interface Member {
  id: RoleId;
  name: string;
  coins: number;
  outfit: OutfitId;
  owned: OutfitId[];
  daily: Record<string, DayStat>; // 'YYYY-MM-DD' → 기록 (최근 21일만 보관)
  lastTileId?: string | null;
  lastSeen?: number;
}

export interface Tile {
  id: string; // `${latIdx}_${lngIdx}`
  owner: RoleId | null;
  capturedAt: number;
  progress: Partial<Record<RoleId, number>>; // 점령/뺏기 진행 걸음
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
  events: FamilyEvent[]; // 최신순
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
  readonly mode: 'firebase' | 'local';
  subscribe(cb: (s: Snapshot) => void): () => void;
  walk(me: RoleId, tileId: string, steps: number, meters: number, countDaily: boolean): Promise<WalkResult>;
  setDaily(me: RoleId, date: string, steps: number, meters: number): Promise<void>;
  updateMember(me: RoleId, patch: Partial<Pick<Member, 'name' | 'outfit'>>): Promise<void>;
  buyOutfit(me: RoleId, outfit: OutfitId): Promise<boolean>;
  cheer(me: RoleId, target: RoleId): Promise<void>;
  seedAround?(lat: number, lng: number): Promise<void>;
  resetDemo?(): Promise<void>;
  dispose(): void;
}
