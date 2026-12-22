// ───────────────────────────────────────────────
// 레벨 · 배지(업적) (v25) — 오래 가는 목표
// ───────────────────────────────────────────────
import { dateKey } from './game';
import { goalOf, Member } from './types';

export interface Life {
  steps: number; // 지금까지 걸은 걸음 (평생)
  caps: number; // 지금까지 칠한 칸
  steals: number; // 지금까지 뺏은 칸
}

export const lifeOf = (m: Member): Life => m.life ?? { steps: 0, caps: 0, steals: 0 };

const dexTotal = (m: Member) => Object.values(m.dex ?? {}).reduce((a, b) => a + b, 0);
const dexKinds = (m: Member) => Object.keys(m.dex ?? {}).length;
const spotsCount = (m: Member) => Object.keys(m.spots ?? {}).length;

/** 경험치: 걸음 100보 = 1 · 칠한 칸 10 · 뺏은 칸 15 · 몬스터 20 · 보물 장소 30 */
export function xpOf(m: Member) {
  const l = lifeOf(m);
  return Math.floor(l.steps / 100) + l.caps * 10 + l.steals * 15 + dexTotal(m) * 20 + spotsCount(m) * 30;
}

const TITLES: [number, string][] = [
  [1, '산책 새싹'],
  [3, '동네 탐험가'],
  [5, '올레 걷기꾼'],
  [8, '오름 등반가'],
  [12, '한라 산책왕'],
  [16, '제주 땅부자'],
  [20, '전설의 발도장'],
];

/** 레벨 L이 되려면 경험치 25·(L-1)² 필요 → 1만 보 ≈ Lv3, 10만 보 ≈ Lv7 */
export function levelOf(m: Member) {
  const xp = xpOf(m);
  const lv = Math.floor(Math.sqrt(xp / 25)) + 1;
  const cur = 25 * (lv - 1) ** 2;
  const next = 25 * lv ** 2;
  const title = [...TITLES].reverse().find(([n]) => lv >= n)![1];
  return { lv, xp, cur, next, pct: Math.round(((xp - cur) / (next - cur)) * 100), title };
}

/** 지난 기록에서 가장 길게 이어진 목표 달성 일수 */
function bestStreak(m: Member) {
  const goal = goalOf(m);
  const keys = Object.keys(m.daily).sort();
  let best = 0;
  let run = 0;
  let prev = '';
  for (const k of keys) {
    const ok = (m.daily[k]?.steps ?? 0) >= goal;
    const d = new Date(k);
    d.setDate(d.getDate() - 1);
    const contiguous = prev === dateKey(d);
    run = ok ? (contiguous ? run + 1 : 1) : 0;
    best = Math.max(best, run);
    prev = k;
  }
  return best;
}

export interface Badge {
  id: string;
  emoji: string;
  name: string;
  how: string;
  coins: number;
  done: (m: Member, ctx: { tiles: number }) => boolean;
  prog?: (m: Member, ctx: { tiles: number }) => [number, number];
}

const maxDay = (m: Member) => Math.max(0, ...Object.values(m.daily).map((d) => d.steps));

export const BADGES: Badge[] = [
  { id: 'b_first', emoji: '👣', name: '첫 발도장', how: '처음으로 칸 하나 칠하기', coins: 20, done: (m) => lifeOf(m).caps >= 1 },
  { id: 'b_10k', emoji: '🔟', name: '만보 클럽', how: '하루에 10,000걸음', coins: 40, done: (m) => maxDay(m) >= 10000, prog: (m) => [Math.min(maxDay(m), 10000), 10000] },
  { id: 'b_streak3', emoji: '🔥', name: '3일 연속', how: '하루 목표 3일 연속 달성', coins: 40, done: (m) => bestStreak(m) >= 3, prog: (m) => [Math.min(bestStreak(m), 3), 3] },
  { id: 'b_streak7', emoji: '🌋', name: '7일 연속', how: '하루 목표 7일 연속 달성', coins: 100, done: (m) => bestStreak(m) >= 7, prog: (m) => [Math.min(bestStreak(m), 7), 7] },
  { id: 'b_land30', emoji: '🏝️', name: '동네 땅부자', how: '내 땅 30칸 갖기', coins: 60, done: (_m, c) => c.tiles >= 30, prog: (_m, c) => [Math.min(c.tiles, 30), 30] },
  { id: 'b_thief', emoji: '🦝', name: '땅 도둑', how: '가족 땅 10칸 뺏기', coins: 60, done: (m) => lifeOf(m).steals >= 10, prog: (m) => [Math.min(lifeOf(m).steals, 10), 10] },
  { id: 'b_dex5', emoji: '📖', name: '몬스터 수집가', how: '몬스터 5종 잡기', coins: 60, done: (m) => dexKinds(m) >= 5, prog: (m) => [Math.min(dexKinds(m), 5), 5] },
  { id: 'b_spot3', emoji: '🗺️', name: '보물 사냥꾼', how: '보물 장소 3곳 다녀오기', coins: 80, done: (m) => spotsCount(m) >= 3, prog: (m) => [Math.min(spotsCount(m), 3), 3] },
  { id: 'b_style', emoji: '🎀', name: '멋쟁이', how: '옷·소품 5개 모으기', coins: 40, done: (m) => (m.owned ?? []).filter((x) => x.startsWith('d_')).length >= 5, prog: (m) => [Math.min((m.owned ?? []).filter((x) => x.startsWith('d_')).length, 5), 5] },
  { id: 'b_100k', emoji: '🥾', name: '10만 걸음', how: '모두 합쳐 100,000걸음', coins: 80, done: (m) => lifeOf(m).steps >= 100000, prog: (m) => [Math.min(lifeOf(m).steps, 100000), 100000] },
  { id: 'b_1m', emoji: '🏔️', name: '100만 걸음', how: '모두 합쳐 1,000,000걸음', coins: 300, done: (m) => lifeOf(m).steps >= 1000000, prog: (m) => [Math.min(lifeOf(m).steps, 1000000), 1000000] },
  { id: 'b_run', emoji: '🏃', name: '첫 1km 달리기', how: '달리기로 1km', coins: 30, done: (m) => !!m.runDay },
];

export function badgeState(m: Member, tiles: number) {
  const got = new Set(m.badges ?? []);
  return BADGES.map((b) => ({ b, done: b.done(m, { tiles }), claimed: got.has(b.id), prog: b.prog?.(m, { tiles }) }));
}
