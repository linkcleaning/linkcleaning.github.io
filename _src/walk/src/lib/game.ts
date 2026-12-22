// ───────────────────────────────────────────────
// 땅따먹기 핵심 규칙 (로컬·Firebase 공통으로 사용하는 순수 함수)
// ───────────────────────────────────────────────
import { ITEM_BY_ID, isOwned, migrateLook } from './items';
import { DEFAULT_ANIMAL, DOLL_DEFAULT, DOLL_ITEM_BY_ID } from './doll';
import { Spot, spotPeriod } from './spots';
import {
  FamilyEvent, Look, Member, RoleId, roleOf, ROLE_ORDER, RULES, Snapshot, Tile, WalkResult, DayStat,
} from './types';

export function dateKey(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function lastNDays(n: number): string[] {
  const out: string[] = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    out.push(dateKey(d));
  }
  return out;
}

export const emptyDay = (): DayStat => ({ steps: 0, meters: 0, captured: 0, stolen: 0 });

export function defaultMember(id: RoleId): Member {
  return { id, name: roleOf(id).nick, coins: RULES.START_COINS, look: { ...roleOf(id).look }, owned: Object.values(roleOf(id).look), daily: {}, lastTileId: null, lastSeen: 0 };
}

/** 서버에서 읽은 값에 빠진 칸 채우기 */
export function normalizeMember(id: RoleId, raw: Partial<Member> | null | undefined): Member {
  const d = defaultMember(id);
  const m = { ...d, ...(raw ?? {}), id } as Member;
  m.look = migrateLook({ animal: DEFAULT_ANIMAL[id] ?? 'horse', ...DOLL_DEFAULT, ...d.look, ...(raw?.look ?? {}) });
  m.owned = Array.isArray(raw?.owned) ? raw!.owned : Object.values((raw?.owned as unknown as Record<string, string>) ?? {});
  m.daily = raw?.daily ?? {};
  m.coins = typeof raw?.coins === 'number' ? raw.coins : d.coins;
  if (!raw?.life) {
    // 평생 기록이 없던 옛 데이터: 남아 있는 날짜 기록으로 시작값 만들기
    const days = Object.values(m.daily ?? {});
    m.life = { steps: days.reduce((a, x) => a + (x.steps ?? 0), 0), caps: days.reduce((a, x) => a + (x.captured ?? 0), 0), steals: days.reduce((a, x) => a + (x.stolen ?? 0), 0) };
    m._seedLife = true;
  } else m.life = { steps: raw.life.steps ?? 0, caps: raw.life.caps ?? 0, steals: raw.life.steals ?? 0 };
  return m;
}

export function pruneDaily(daily: Record<string, DayStat>) {
  const keep = new Set(lastNDays(70)); // 도장 달력용으로 10주 보관
  const out: Record<string, DayStat> = {};
  for (const k of Object.keys(daily)) if (keep.has(k)) out[k] = daily[k];
  return out;
}

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

/** 한 구역에서 걸었을 때의 결과 계산 */
export function computeWalk(
  member: Member,
  tileIn: Tile | undefined,
  tileId: string,
  steps: number,
  meters: number,
  countDaily: boolean,
  now = Date.now(),
) {
  const me = member.id;
  const today = dateKey(new Date(now));
  const m: Member = { ...member, daily: { ...member.daily } };
  const day = { ...(m.daily[today] ?? emptyDay()) };
  const tile: Tile = tileIn
    ? { ...tileIn, progress: { ...tileIn.progress } }
    : { id: tileId, owner: null, capturedAt: 0, progress: {} };
  const events: FamilyEvent[] = [];
  let coins = 0;

  if (countDaily) {
    const before = day.steps;
    day.steps += steps;
    day.meters += meters;
    coins += Math.floor(day.steps / RULES.STEPS_PER_COIN) - Math.floor(before / RULES.STEPS_PER_COIN);
  }

  let result: WalkResult;
  if (tile.owner === me) {
    result = { outcome: 'own', tileId, coins: 0, progress: 0, need: 0 };
  } else {
    const need = tile.owner ? RULES.STEAL_STEPS : RULES.CLAIM_STEPS;
    const prev = tile.progress[me] ?? 0;
    const next = prev + steps;
    if (next >= need) {
      const victim = tile.owner;
      const bonus = victim ? RULES.STEAL_COINS : RULES.CLAIM_COINS;
      coins += bonus;
      if (victim) day.stolen += 1;
      day.captured += 1;
      tile.owner = me;
      tile.capturedAt = now;
      tile.progress = {};
      events.push({ id: uid(), at: now, type: victim ? 'steal' : 'claim', actor: me, target: victim, tileId });
      result = { outcome: victim ? 'stolen' : 'claimed', tileId, coins: bonus, progress: need, need, victim };
    } else {
      tile.progress[me] = next;
      if (tile.owner && prev === 0) {
        events.push({ id: uid(), at: now, type: 'trespass', actor: me, target: tile.owner, tileId });
      }
      result = { outcome: 'progress', tileId, coins: 0, progress: next, need, victim: tile.owner };
    }
  }

  m.daily[today] = day;
  m.daily = pruneDaily(m.daily);
  m.coins = (m.coins ?? 0) + coins;
  const l = m.life ?? { steps: 0, caps: 0, steals: 0 };
  m.life = {
    steps: l.steps + (countDaily ? steps : 0),
    caps: l.caps + (result.outcome === 'claimed' || result.outcome === 'stolen' ? 1 : 0),
    steals: l.steals + (result.outcome === 'stolen' ? 1 : 0),
  };
  m.lastTileId = tileId;
  m.lastSeen = now;
  return { member: m, tile, events, result };
}

/** 헬스킷/헬스커넥트 걸음 수 반영 (줄어들지 않게 max) */
export function computeDaily(member: Member, date: string, steps: number, meters: number) {
  const m: Member = { ...member, daily: { ...member.daily } };
  const day = { ...(m.daily[date] ?? emptyDay()) };
  const before = day.steps;
  day.steps = Math.max(day.steps, Math.round(steps));
  day.meters = Math.max(day.meters, Math.round(meters));
  if (date === dateKey()) {
    m.coins += Math.max(0, Math.floor(day.steps / RULES.STEPS_PER_COIN) - Math.floor(before / RULES.STEPS_PER_COIN));
  }
  m.daily[date] = day;
  m.daily = pruneDaily(m.daily);
  const l = m.life ?? { steps: 0, caps: 0, steals: 0 };
  m.life = { ...l, steps: l.steps + Math.max(0, day.steps - before) };
  return m;
}

/** 아이템 사기 (산 뒤 바로 입음) */
export function computeBuyItem(member: Member, itemId: string): Member | null {
  const d = DOLL_ITEM_BY_ID[itemId];
  const it = ITEM_BY_ID[itemId] ?? (d ? { id: d.id, cat: d.slot, price: d.price } : undefined);
  if (!it) return null;
  const look: Look = { ...member.look, [it.cat]: it.id, ...(d ? { dollAt: Date.now() } : {}) };
  if (isOwned(member.owned, it.id)) return { ...member, look };
  if (member.coins < it.price) return null;
  return { ...member, coins: member.coins - it.price, owned: [...member.owned, it.id], look };
}

export function makeCheer(me: RoleId, target: RoleId): FamilyEvent {
  return { id: uid(), at: Date.now(), type: 'cheer', actor: me, target };
}

// ── 화면용 헬퍼 ──
export function tileCounts(s: Snapshot): Record<RoleId, number> {
  const c = Object.fromEntries(ROLE_ORDER.map((id) => [id, 0])) as Record<RoleId, number>;
  for (const t of Object.values(s.tiles)) if (t.owner) c[t.owner] = (c[t.owner] ?? 0) + 1;
  return c;
}

/** 받침 유무에 따른 조사: 아빠가 / 아들이 */
export function josa(word: string, a: '이' | '은' | '을' | '과' = '이') {
  const ch = word.charCodeAt(word.length - 1);
  const has = ch >= 0xac00 && ch <= 0xd7a3 ? (ch - 0xac00) % 28 !== 0 : false;
  const pair = { 이: ['이', '가'], 은: ['은', '는'], 을: ['을', '를'], 과: ['과', '와'] }[a];
  return word + (has ? pair[0] : pair[1]);
}

export function formatEvent(e: FamilyEvent, me: RoleId, members: Record<RoleId, Member>): string {
  const n = (id?: RoleId | null) => (id ? members[id]?.name ?? roleOf(id).nick : '');
  const actorSubj = e.actor === me ? '내가' : josa(n(e.actor));
  const targetOwn = e.target === me ? '내' : `${n(e.target)}의`;
  switch (e.type) {
    case 'claim':
      return e.actor === me ? '새 구역을 점령했어! 🚩' : `${actorSubj} 새 구역을 점령했어!`;
    case 'steal':
      if (e.target === me) return `앗! ${actorSubj} 내 구역을 뺏어갔어! 😤`;
      return e.actor === me ? `${n(e.target)} 구역을 뺏었어! +${RULES.STEAL_COINS}🪙` : `${actorSubj} ${targetOwn} 구역을 뺏었어!`;
    case 'trespass':
      if (e.target === me) return `${actorSubj} 내 구역을 밟고 지나갔어! 👣`;
      return e.actor === me ? `${n(e.target)} 구역에 들어왔어. 계속 걸으면 뺏을 수 있어!` : `${actorSubj} ${targetOwn} 구역을 밟았어`;
    case 'catch':
      return `${actorSubj} ${josa(e.spot ?? '몬스터', '을')} 잡았어! +${e.coins ?? 0}🪙`;
    case 'treasure':
      return `${actorSubj} ${e.spot ?? '보물 장소'}에서 보물을 찾았어! +${e.coins ?? 0}🪙`;
    case 'cheer':
      if (e.target === me) return `${actorSubj} 나를 응원했어! 💚`;
      return `${actorSubj} ${josa(n(e.target), '을')} 응원했어`;
  }
}

export function sortedMembers(s: Snapshot) {
  return ROLE_ORDER.map((id) => s.members[id]).filter(Boolean);
}

// ── 주간 챌린지: 5분(≈500걸음) 이상 걸은 날마다 한 칸 ──
export const CHALLENGE_STEPS = 500;
export const CHALLENGE_REWARDS: { coins: number; gift?: boolean }[] = [{ coins: 10 }, { coins: 30 }, { coins: 10 }, { coins: 50 }, { coins: 0, gift: true }];

export function weekStart(d = new Date()) {
  const m = new Date(d);
  m.setHours(0, 0, 0, 0);
  m.setDate(m.getDate() - ((m.getDay() + 6) % 7));
  return m;
}

export function weekKey(d = new Date()) {
  return dateKey(weekStart(d));
}

export function challengeDays(member: Member, localMinutes: Record<string, number> = {}) {
  const start = weekStart();
  let n = 0;
  for (let i = 0; i < 7; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const k = dateKey(d);
    if ((member.daily[k]?.steps ?? 0) >= CHALLENGE_STEPS || (localMinutes[k] ?? 0) >= 5) n++;
  }
  return Math.min(5, n);
}

export function claimedThisWeek(member: Member) {
  return member.challenge?.week === weekKey() ? member.challenge.claimed : 0;
}

export function applyClaim(member: Member, week: string, round: number, coins: number, itemId: string | null): Member | null {
  const already = member.challenge?.week === week ? member.challenge.claimed : 0;
  if (round <= already) return null;
  return {
    ...member,
    coins: member.coins + coins,
    owned: itemId && !member.owned.includes(itemId) ? [...member.owned, itemId] : member.owned,
    challenge: { week, claimed: round },
  };
}

// ── 보물 장소 ──
export function applySpot(member: Member, spot: Spot, now = Date.now()) {
  const period = spotPeriod(spot.repeat, new Date(now));
  if (member.spots?.[spot.id] === period) return null;
  const m: Member = { ...member, coins: member.coins + spot.coins, spots: { ...(member.spots ?? {}), [spot.id]: period } };
  const ev: FamilyEvent = { id: uid(), at: now, type: 'treasure', actor: member.id, spot: spot.name, coins: spot.coins };
  return { member: m, event: ev, period };
}

export function spotClaimed(member: Member, spot: Spot) {
  return member.spots?.[spot.id] === spotPeriod(spot.repeat);
}

// ── 오늘의 걷기 횟수 보상 ──
export const WALK_REWARDS = [20, 30, 50];
export const WALK_MIN_MS = import.meta.env.VITE_WALK_TEST ? 10_000 : 5 * 60_000;
export const WALK_MIN_M = 200;
export const WALK_GAP_MS = 60 * 60_000; // 다음 회차까지 1시간

export function walksToday(member: Member) {
  const w = member.walks;
  return w && w.date === dateKey() ? w : { date: dateKey(), count: 0, lastAt: 0 };
}

export function applyWalk(member: Member, now = Date.now()) {
  const w = walksToday(member);
  if (w.count >= WALK_REWARDS.length) return null;
  if (w.lastAt && now - w.lastAt < WALK_GAP_MS) return null;
  const coins = WALK_REWARDS[w.count];
  const walks = { date: dateKey(new Date(now)), count: w.count + 1, lastAt: now };
  return { member: { ...member, coins: member.coins + coins, walks }, n: walks.count, coins };
}

// ── 달리기 보상 ──
export const RUN_KM_COINS = 20; // 달리기 1km마다
export const RUN_DAY_COINS = 50; // 오늘 첫 1km 달리기
export function applyRunDay(member: Member) {
  const d = dateKey();
  if (member.runDay === d) return null;
  return { ...member, coins: member.coins + RUN_DAY_COINS, runDay: d };
}

// ── AR 몬스터 ──
export function applyCatch(member: Member, species: string | null, coins: number) {
  const dex = { ...(member.dex ?? {}) };
  if (species) dex[species] = (dex[species] ?? 0) + 1;
  return { ...member, coins: member.coins + coins, dex };
}

export function makeCatchEvent(actor: string, name: string, coins: number): FamilyEvent {
  return { id: uid(), at: Date.now(), type: 'catch', actor, spot: name, coins };
}
