// ───────────────────────────────────────────────
// 가족 공유 저장소 (길쭈기 맞고 · 링크 더비와 같은 link-derby 온라인 저장소)
//  · 경로: /derby/walk/{가족코드}/members · tiles · events
//  · 4초마다 새로 읽어 가족 화면을 맞추고, 코인은 '변한 만큼만' 더해서 덮어쓰기 방지
// ───────────────────────────────────────────────
import { applyCatch, applyClaim, applyRunDay, applySpot, applyWalk, computeBuyItem, makeCatchEvent, RUN_DAY_COINS, computeDaily, computeWalk, dateKey, makeCheer, normalizeMember } from './game';
import type { Spot } from './spots';
import { addRosterEntries, BASE_IDS, FamilyBackend, FamilyEvent, Member, MemberPatch, removeRosterEntry, RoleId, ROLE_ORDER, RosterEntry, ROSTER, Snapshot, Tile, WalkResult } from './types';

/** 칸 크기별로 따로 저장 (50m 칸) */
const TILES = 'tiles50';

export const SHARED_URL = 'https://link-derby-default-rtdb.asia-southeast1.firebasedatabase.app';

const inc = (n: number) => ({ '.sv': { increment: n } });

export async function createSharedBackend(familyId: string): Promise<FamilyBackend> {
  const b = new SharedBackend(familyId);
  await b.init();
  return b;
}

class SharedBackend implements FamilyBackend {
  readonly mode = 'shared' as const;
  private base: string;
  private snap: Snapshot = { members: {}, tiles: {}, events: [] };
  private listeners = new Set<(s: Snapshot) => void>();
  private timer: ReturnType<typeof setTimeout> | null = null;
  private disposed = false;

  constructor(fid: string) {
    this.base = `${SHARED_URL}/derby/walk/${encodeURIComponent(fid)}`;
  }

  private async req<T = unknown>(path: string, method = 'GET', body?: unknown, query = ''): Promise<T> {
    const ac = new AbortController();
    const tm = setTimeout(() => ac.abort(), 8000);
    try {
      const r = await fetch(`${this.base}${path ? '/' + path : ''}.json${query}`, {
        method,
        cache: 'no-store',
        signal: ac.signal,
        headers: { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      if (!r.ok) throw new Error(`저장소 응답 ${r.status}`);
      return (await r.json()) as T;
    } finally {
      clearTimeout(tm);
    }
  }

  async init() {
    await this.pull();
    const missing = ROLE_ORDER.filter((id) => !this.rawMembers?.[id]);
    if (missing.length) {
      const patch: Record<string, unknown> = {};
      for (const id of missing) patch[id] = normalizeMember(id, null);
      await this.req('members', 'PATCH', patch);
      await this.pull();
    }
    this.loop();
  }

  private rawMembers: Record<string, Partial<Member>> | null = null;

  private async pull() {
    const [spots, roster, members, tiles, events] = await Promise.all([
      this.req<Record<string, Spot> | null>('spots'),
      this.req<Record<string, RosterEntry> | null>('roster'),
      this.req<Record<string, Partial<Member>> | null>('members'),
      this.req<Record<string, Tile> | null>(TILES),
      this.req<Record<string, Omit<FamilyEvent, 'id'>> | null>('events', 'GET', undefined, '?orderBy=%22$key%22&limitToLast=60'),
    ]);
    const extra = Object.values(roster ?? {});
    addRosterEntries(extra);
    // 다른 폰에서 명단에서 뺀 사람 정리
    for (const r of [...ROSTER]) if (!BASE_IDS.includes(r.id) && !roster?.[r.id]) removeRosterEntry(r.id);
    this.rawMembers = members;
    const m: Snapshot['members'] = {};
    for (const id of ROLE_ORDER) m[id] = normalizeMember(id, members?.[id]);
    const t: Snapshot['tiles'] = {};
    for (const [k, v] of Object.entries(tiles ?? {})) t[k] = { id: k, owner: v.owner ?? null, capturedAt: v.capturedAt ?? 0, progress: v.progress ?? {} };
    const e: FamilyEvent[] = Object.entries(events ?? {})
      .map(([k, v]) => ({ ...v, id: k }))
      .sort((a, b) => b.at - a.at);
    this.snap = { members: m, tiles: t, events: e, spots: Object.values(spots ?? {}).map((x) => ({ ...x, custom: true })) };
    this.emit();
  }

  private loop() {
    if (this.disposed) return;
    const wait = document.visibilityState === 'visible' ? 4000 : 30000;
    this.timer = setTimeout(async () => {
      try {
        await this.pull();
      } catch {
        /* 잠깐 끊김 — 다음에 다시 */
      }
      this.loop();
    }, wait);
  }

  private emit() {
    const s = { ...this.snap };
    this.listeners.forEach((l) => l(s));
  }

  subscribe(cb: (s: Snapshot) => void) {
    this.listeners.add(cb);
    cb({ ...this.snap });
    return () => this.listeners.delete(cb);
  }

  private async postEvents(evs: FamilyEvent[]) {
    for (const ev of evs) {
      const { id: _id, ...rest } = ev;
      void _id;
      await this.req('events', 'POST', rest);
    }
  }

  async walk(me: RoleId, tileId: string, steps: number, meters: number, countDaily: boolean): Promise<WalkResult> {
    // 그 칸은 최신 상태로 다시 읽고 판정 (다른 가족이 방금 뺏었을 수도 있음)
    const fresh = await this.req<Tile | null>(`${TILES}/${tileId}`);
    const tile = fresh ? { id: tileId, owner: fresh.owner ?? null, capturedAt: fresh.capturedAt ?? 0, progress: fresh.progress ?? {} } : undefined;
    const before = this.snap.members[me];
    const r = computeWalk(before, tile, tileId, steps, meters, countDaily);
    const today = dateKey();
    const delta = r.member.coins - before.coins;
    const patch: Record<string, unknown> = {
      [`${TILES}/${tileId}`]: r.tile,
      [`members/${me}/daily/${today}`]: r.member.daily[today],
      [`members/${me}/lastTileId`]: tileId,
      [`members/${me}/lastSeen`]: Date.now(),
    };
    if (delta) patch[`members/${me}/coins`] = inc(delta);
    const L0 = before.life ?? { steps: 0, caps: 0, steals: 0 };
    const L1 = r.member.life ?? L0;
    if (L1.steps - L0.steps) patch[`members/${me}/life/steps`] = inc(L1.steps - L0.steps);
    if (L1.caps - L0.caps) patch[`members/${me}/life/caps`] = inc(L1.caps - L0.caps);
    if (L1.steals - L0.steals) patch[`members/${me}/life/steals`] = inc(L1.steals - L0.steals);
    await this.req('', 'PATCH', patch);
    await this.postEvents(r.events);
    this.snap = { ...this.snap, members: { ...this.snap.members, [me]: r.member }, tiles: { ...this.snap.tiles, [tileId]: r.tile }, events: [...r.events, ...this.snap.events] };
    this.emit();
    return r.result;
  }

  async setDaily(me: RoleId, date: string, steps: number, meters: number) {
    const before = this.snap.members[me];
    const m = computeDaily(before, date, steps, meters);
    const delta = m.coins - before.coins;
    const patch: Record<string, unknown> = { [`members/${me}/daily/${date}`]: m.daily[date] };
    if (delta) patch[`members/${me}/coins`] = inc(delta);
    const dl = (m.life?.steps ?? 0) - (before.life?.steps ?? 0);
    if (dl > 0) patch[`members/${me}/life/steps`] = inc(dl);
    await this.req('', 'PATCH', patch);
    this.snap = { ...this.snap, members: { ...this.snap.members, [me]: m } };
    this.emit();
  }

  async updateMember(me: RoleId, patch: MemberPatch) {
    await this.req(`members/${me}`, 'PATCH', patch);
    this.snap = { ...this.snap, members: { ...this.snap.members, [me]: { ...this.snap.members[me], ...patch } } };
    this.emit();
  }

  async buyItem(me: RoleId, itemId: string) {
    const fresh = normalizeMember(me, await this.req<Partial<Member> | null>(`members/${me}`));
    const next = computeBuyItem(fresh, itemId);
    if (!next) return false;
    const delta = next.coins - fresh.coins;
    const patch: Record<string, unknown> = { look: next.look, owned: next.owned };
    if (delta) patch.coins = inc(delta);
    await this.req(`members/${me}`, 'PATCH', patch);
    this.snap = { ...this.snap, members: { ...this.snap.members, [me]: next } };
    this.emit();
    return true;
  }

  async addCoins(me: RoleId, n: number) {
    await this.req(`members/${me}`, 'PATCH', { coins: inc(n) });
    const m = this.snap.members[me];
    this.snap = { ...this.snap, members: { ...this.snap.members, [me]: { ...m, coins: m.coins + n } } };
    this.emit();
  }

  async claimSpot(me: RoleId, spot: Spot) {
    const fresh = normalizeMember(me, await this.req<Partial<Member> | null>(`members/${me}`));
    const r = applySpot(fresh, spot);
    if (!r) return false;
    await this.req(`members/${me}`, 'PATCH', { coins: inc(spot.coins), [`spots/${spot.id}`]: r.period });
    await this.postEvents([r.event]);
    this.snap = { ...this.snap, members: { ...this.snap.members, [me]: r.member }, events: [r.event, ...this.snap.events] };
    this.emit();
    return true;
  }

  async recordCatch(me: RoleId, species: string | null, coins: number, announce: string | null) {
    const patch: Record<string, unknown> = {};
    if (coins) patch.coins = inc(coins);
    if (species) patch[`dex/${species}`] = inc(1);
    if (Object.keys(patch).length) await this.req(`members/${me}`, 'PATCH', patch);
    const ev = announce ? makeCatchEvent(me, announce, coins) : null;
    if (ev) await this.postEvents([ev]);
    const m = applyCatch(this.snap.members[me], species, coins);
    this.snap = { ...this.snap, members: { ...this.snap.members, [me]: m }, events: ev ? [ev, ...this.snap.events] : this.snap.events };
    this.emit();
  }

  async claimRunDay(me: RoleId) {
    const fresh = normalizeMember(me, await this.req<Partial<Member> | null>(`members/${me}`));
    const next = applyRunDay(fresh);
    if (!next) return false;
    await this.req(`members/${me}`, 'PATCH', { coins: inc(RUN_DAY_COINS), runDay: next.runDay });
    this.snap = { ...this.snap, members: { ...this.snap.members, [me]: next } };
    this.emit();
    return true;
  }

  async claimWalk(me: RoleId) {
    const fresh = normalizeMember(me, await this.req<Partial<Member> | null>(`members/${me}`));
    const r = applyWalk(fresh);
    if (!r) return null;
    await this.req(`members/${me}`, 'PATCH', { coins: inc(r.coins), walks: r.member.walks });
    this.snap = { ...this.snap, members: { ...this.snap.members, [me]: r.member } };
    this.emit();
    return { n: r.n, coins: r.coins };
  }

  async adminSaveSpot(spot: Spot) {
    const { custom: _c, ...rest } = spot;
    void _c;
    await this.req(`spots/${spot.id}`, 'PUT', rest);
    await this.log('spot:' + spot.name, spot.id, spot.coins);
    await this.pull();
  }

  async adminDeleteSpot(id: string) {
    await this.req(`spots/${id}`, 'DELETE');
    await this.pull();
  }

  async claimChallenge(me: RoleId, week: string, round: number, coins: number, itemId: string | null) {
    const fresh = normalizeMember(me, await this.req<Partial<Member> | null>(`members/${me}`));
    const next = applyClaim(fresh, week, round, coins, itemId);
    if (!next) return false;
    const patch: Record<string, unknown> = { challenge: next.challenge, owned: next.owned };
    if (coins) patch.coins = inc(coins);
    await this.req(`members/${me}`, 'PATCH', patch);
    this.snap = { ...this.snap, members: { ...this.snap.members, [me]: next } };
    this.emit();
    return true;
  }

  async cheer(me: RoleId, target: RoleId) {
    const ev = makeCheer(me, target);
    await this.postEvents([ev]);
    this.snap = { ...this.snap, events: [ev, ...this.snap.events] };
    this.emit();
  }

  // ── 관리인 ──
  private log(what: string, target: string, amount: number) {
    return this.req('log', 'POST', { what, target, amount, ts: Date.now() }).catch(() => null);
  }

  async adminCoins(id: RoleId, delta: number) {
    await this.req(`members/${id}`, 'PATCH', { coins: inc(delta) });
    await this.log('coins', id, delta);
    await this.pull();
  }

  async adminSetCoins(id: RoleId, value: number) {
    await this.req(`members/${id}`, 'PATCH', { coins: Math.max(0, Math.round(value)) });
    await this.log('set', id, value);
    await this.pull();
  }

  async adminGiveItem(id: RoleId, itemId: string) {
    const m = normalizeMember(id, await this.req<Partial<Member> | null>(`members/${id}`));
    if (!m.owned.includes(itemId)) await this.req(`members/${id}`, 'PATCH', { owned: [...m.owned, itemId] });
    await this.log('item:' + itemId, id, 0);
    await this.pull();
  }

  async adminClearTiles(id: RoleId | null) {
    const ids = Object.values(this.snap.tiles).filter((t) => (id ? t.owner === id : true)).map((t) => t.id);
    if (!ids.length) return 0;
    const patch: Record<string, null> = {};
    for (const t of ids) patch[`${TILES}/${t}`] = null;
    await this.req('', 'PATCH', patch);
    await this.log('clear', id ?? 'all', ids.length);
    await this.pull();
    return ids.length;
  }

  async adminAddMember(entry: RosterEntry) {
    await this.req('', 'PATCH', { [`roster/${entry.id}`]: entry, [`members/${entry.id}`]: normalizeMember(entry.id, null) });
    addRosterEntries([entry]);
    await this.log('add', entry.id, 0);
    await this.pull();
  }

  async adminRemoveMember(id: RoleId) {
    if (BASE_IDS.includes(id)) return;
    await this.req(`roster/${id}`, 'DELETE');
    removeRosterEntry(id);
    await this.adminClearTiles(id);
    await this.log('remove', id, 0);
    await this.pull();
  }

  dispose() {
    this.disposed = true;
    if (this.timer) clearTimeout(this.timer);
    this.listeners.clear();
  }
}

// ── 관리인 비밀번호 (길쭈기 맞고 · 링크 더비와 같은 비밀번호) ──
async function sha(t: string) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('LD|' + t));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

/** 'ok' 맞음 · 'wrong' 틀림 · 'none' 아직 비밀번호 없음 · 'offline' 연결 안 됨 */
export async function checkAdmin(password: string): Promise<'ok' | 'wrong' | 'none' | 'offline'> {
  try {
    const r = await fetch(`${SHARED_URL}/derby/admin.json`, { cache: 'no-store' });
    if (!r.ok) return 'offline';
    const ad = (await r.json()) as { pin?: string } | null;
    if (!ad?.pin) return 'none';
    return ad.pin === (await sha(password)) ? 'ok' : 'wrong';
  } catch {
    return 'offline';
  }
}

export async function setAdminPin(password: string) {
  const r = await fetch(`${SHARED_URL}/derby/admin.json`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pin: await sha(password) }) });
  return r.ok;
}
