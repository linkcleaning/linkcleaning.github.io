// ───────────────────────────────────────────────
// 이 기기 데모 모드 백엔드 (Firebase 설정 전에도 바로 실행)
// localStorage 저장 + BroadcastChannel 로 같은 PC의 다른 탭과 실시간 동기화
//  → 탭 2개를 열고 MY에서 각각 '아빠' '엄마'로 바꾸면 가족 대결 테스트 가능
// ───────────────────────────────────────────────
import {
  applyCatch, applyClaim, applyRunDay, applySpot, applyWalk, computeBuyItem, makeCatchEvent, computeDaily, computeWalk, dateKey, defaultMember, emptyDay, lastNDays, makeCheer,
} from './game';
import { DEFAULT_CENTER, neighborTiles, tileIdOf } from './grid';
import type { Spot } from './spots';
import { addRosterEntries, BASE_IDS, FamilyBackend, FamilyEvent, Look, removeRosterEntry, RoleId, ROLE_ORDER, RosterEntry, Snapshot } from './types';

const MAX_EVENTS = 60;

function seedState(lat: number, lng: number, base?: Snapshot): Snapshot {
  const members = base?.members ?? ({} as Snapshot['members']);
  for (const id of ROLE_ORDER) {
    if (!members[id]) {
      const m = defaultMember(id);
      // 지난 7일 가짜 기록 (통계 화면 확인용)
      for (const k of lastNDays(7)) {
        const isToday = k === dateKey();
        const steps = isToday ? (id === 'link' ? 0 : 1500 + Math.floor(Math.random() * 5000)) : 3000 + Math.floor(Math.random() * 7000);
        m.daily[k] = { ...emptyDay(), steps, meters: Math.round(steps * 0.72), captured: isToday ? 0 : Math.floor(Math.random() * 4) };
      }
      m.coins = 150 + Math.floor(Math.random() * 200);
      members[id] = m;
    }
  }
  const center = tileIdOf(lat, lng);
  const around = neighborTiles(center, 6).filter((t) => t !== center);
  const tiles: Snapshot['tiles'] = { ...(base?.tiles ?? {}) };
  const plan: [RoleId, number][] = ROLE_ORDER.map((id, i) => [id, [4, 6, 5, 4, 3, 7, 6, 4][i] ?? 3]);
  const shuffled = around.sort(() => Math.random() - 0.5);
  let i = 0;
  for (const [role, n] of plan) {
    for (let k = 0; k < n; k++) {
      const id = shuffled[i++];
      if (!id) break;
      tiles[id] = { id, owner: role, capturedAt: Date.now() - Math.floor(Math.random() * 86400000), progress: {} };
    }
  }
  return { members, tiles, events: base?.events ?? [] };
}

export class LocalBackend implements FamilyBackend {
  readonly mode = 'local' as const;
  private key: string;
  private state: Snapshot;
  private listeners = new Set<(s: Snapshot) => void>();
  private bc: BroadcastChannel | null = null;

  constructor(familyId: string) {
    this.key = `baldojang3_family_${familyId}`;
    this.state = this.load() ?? seedState(...DEFAULT_CENTER);
    this.persist(false);
    try {
      this.bc = new BroadcastChannel(this.key);
      this.bc.onmessage = () => {
        const s = this.load();
        if (s) {
          this.state = s;
          this.emit();
        }
      };
    } catch {
      /* 오래된 브라우저 */
    }
    window.addEventListener('storage', this.onStorage);
  }

  private onStorage = (e: StorageEvent) => {
    if (e.key === this.key) {
      const s = this.load();
      if (s) {
        this.state = s;
        this.emit();
      }
    }
  };

  private load(): Snapshot | null {
    try {
      const raw = localStorage.getItem(this.key);
      return raw ? (JSON.parse(raw) as Snapshot) : null;
    } catch {
      return null;
    }
  }

  private persist(broadcast = true) {
    try {
      localStorage.setItem(this.key, JSON.stringify(this.state));
    } catch {
      /* 용량 초과 등 */
    }
    if (broadcast) this.bc?.postMessage('changed');
    this.emit();
  }

  private emit() {
    const snap = { ...this.state };
    this.listeners.forEach((l) => l(snap));
  }

  private pushEvents(evs: FamilyEvent[]) {
    if (!evs.length) return;
    this.state.events = [...evs.reverse(), ...this.state.events].slice(0, MAX_EVENTS);
  }

  subscribe(cb: (s: Snapshot) => void) {
    for (const id of ROLE_ORDER) if (!this.state.members[id]) this.state.members[id] = defaultMember(id);
    this.listeners.add(cb);
    cb({ ...this.state });
    return () => this.listeners.delete(cb);
  }

  async walk(me: RoleId, tileId: string, steps: number, meters: number, countDaily: boolean) {
    const { member, tile, events, result } = computeWalk(this.state.members[me], this.state.tiles[tileId], tileId, steps, meters, countDaily);
    this.state = { ...this.state, members: { ...this.state.members, [me]: member }, tiles: { ...this.state.tiles, [tileId]: tile } };
    this.pushEvents(events);
    this.persist();
    return result;
  }

  async setDaily(me: RoleId, date: string, steps: number, meters: number) {
    const m = computeDaily(this.state.members[me], date, steps, meters);
    this.state = { ...this.state, members: { ...this.state.members, [me]: m } };
    this.persist();
  }

  async updateMember(me: RoleId, patch: { name?: string; look?: Look }) {
    this.state = { ...this.state, members: { ...this.state.members, [me]: { ...this.state.members[me], ...patch } } };
    this.persist();
  }

  async buyItem(me: RoleId, itemId: string) {
    const m = computeBuyItem(this.state.members[me], itemId);
    if (!m) return false;
    this.state = { ...this.state, members: { ...this.state.members, [me]: m } };
    this.persist();
    return true;
  }

  async addCoins(me: RoleId, n: number) {
    await this.adminCoins(me, n);
  }

  async claimSpot(me: RoleId, spot: Spot) {
    const r = applySpot(this.state.members[me], spot);
    if (!r) return false;
    this.state = { ...this.state, members: { ...this.state.members, [me]: r.member } };
    this.pushEvents([r.event]);
    this.persist();
    return true;
  }

  async recordCatch(me: RoleId, species: string | null, coins: number, announce: string | null) {
    this.state = { ...this.state, members: { ...this.state.members, [me]: applyCatch(this.state.members[me], species, coins) } };
    if (announce) this.pushEvents([makeCatchEvent(me, announce, coins)]);
    this.persist();
  }

  async claimRunDay(me: RoleId) {
    const next = applyRunDay(this.state.members[me]);
    if (!next) return false;
    this.state = { ...this.state, members: { ...this.state.members, [me]: next } };
    this.persist();
    return true;
  }

  async claimWalk(me: RoleId) {
    const r = applyWalk(this.state.members[me]);
    if (!r) return null;
    this.state = { ...this.state, members: { ...this.state.members, [me]: r.member } };
    this.persist();
    return { n: r.n, coins: r.coins };
  }

  async adminSaveSpot(spot: Spot) {
    const spots = (this.state.spots ?? []).filter((x) => x.id !== spot.id);
    this.state = { ...this.state, spots: [...spots, { ...spot, custom: true }] };
    this.persist();
  }

  async adminDeleteSpot(id: string) {
    this.state = { ...this.state, spots: (this.state.spots ?? []).filter((x) => x.id !== id) };
    this.persist();
  }

  async claimChallenge(me: RoleId, week: string, round: number, coins: number, itemId: string | null) {
    const m = applyClaim(this.state.members[me], week, round, coins, itemId);
    if (!m) return false;
    this.state = { ...this.state, members: { ...this.state.members, [me]: m } };
    this.persist();
    return true;
  }

  async cheer(me: RoleId, target: RoleId) {
    this.pushEvents([makeCheer(me, target)]);
    this.persist();
  }

  async adminCoins(id: RoleId, delta: number) {
    const m = this.state.members[id];
    this.state = { ...this.state, members: { ...this.state.members, [id]: { ...m, coins: Math.max(0, m.coins + delta) } } };
    this.persist();
  }

  async adminSetCoins(id: RoleId, value: number) {
    const m = this.state.members[id];
    this.state = { ...this.state, members: { ...this.state.members, [id]: { ...m, coins: Math.max(0, Math.round(value)) } } };
    this.persist();
  }

  async adminGiveItem(id: RoleId, itemId: string) {
    const m = this.state.members[id];
    if (m.owned.includes(itemId)) return;
    this.state = { ...this.state, members: { ...this.state.members, [id]: { ...m, owned: [...m.owned, itemId] } } };
    this.persist();
  }

  async adminClearTiles(id: RoleId | null) {
    const tiles = { ...this.state.tiles };
    let n = 0;
    for (const t of Object.values(tiles)) if (!id || t.owner === id) {
      delete tiles[t.id];
      n++;
    }
    this.state = { ...this.state, tiles };
    this.persist();
    return n;
  }

  async adminAddMember(entry: RosterEntry) {
    addRosterEntries([entry]);
    this.state = { ...this.state, members: { ...this.state.members, [entry.id]: defaultMember(entry.id) } };
    this.persist();
  }

  async adminRemoveMember(id: RoleId) {
    if (BASE_IDS.includes(id)) return;
    removeRosterEntry(id);
    await this.adminClearTiles(id);
  }

  async seedAround(lat: number, lng: number) {
    this.state = seedState(lat, lng, this.state);
    this.persist();
  }

  async resetDemo() {
    localStorage.removeItem(this.key);
    this.state = seedState(...DEFAULT_CENTER);
    this.persist();
  }

  dispose() {
    this.bc?.close();
    window.removeEventListener('storage', this.onStorage);
    this.listeners.clear();
  }
}
