// ───────────────────────────────────────────────
// 이 기기 데모 모드 백엔드 (Firebase 설정 전에도 바로 실행)
// localStorage 저장 + BroadcastChannel 로 같은 PC의 다른 탭과 실시간 동기화
//  → 탭 2개를 열고 MY에서 각각 '아빠' '엄마'로 바꾸면 가족 대결 테스트 가능
// ───────────────────────────────────────────────
import {
  computeBuy, computeDaily, computeWalk, dateKey, defaultMember, emptyDay, lastNDays, makeCheer,
} from './game';
import { DEFAULT_CENTER, neighborTiles, tileIdOf } from './grid';
import { FamilyBackend, FamilyEvent, OutfitId, RoleId, ROLE_ORDER, Snapshot } from './types';

const MAX_EVENTS = 60;

function seedState(lat: number, lng: number, base?: Snapshot): Snapshot {
  const members = base?.members ?? ({} as Snapshot['members']);
  for (const id of ROLE_ORDER) {
    if (!members[id]) {
      const m = defaultMember(id);
      // 지난 7일 가짜 기록 (통계 화면 확인용)
      for (const k of lastNDays(7)) {
        const isToday = k === dateKey();
        const steps = isToday ? (id === 'dad' ? 0 : 1500 + Math.floor(Math.random() * 5000)) : 3000 + Math.floor(Math.random() * 7000);
        m.daily[k] = { ...emptyDay(), steps, meters: Math.round(steps * 0.72), captured: isToday ? 0 : Math.floor(Math.random() * 4) };
      }
      m.coins = 150 + Math.floor(Math.random() * 200);
      members[id] = m;
    }
  }
  const center = tileIdOf(lat, lng);
  const around = neighborTiles(center, 5).filter((t) => t !== center);
  const tiles: Snapshot['tiles'] = { ...(base?.tiles ?? {}) };
  const plan: [RoleId, number][] = [['mom', 9], ['daughter', 6], ['son', 5], ['dad', 4]];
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
    this.key = `baldojang_family_${familyId}`;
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

  async updateMember(me: RoleId, patch: { name?: string; outfit?: OutfitId }) {
    this.state = { ...this.state, members: { ...this.state.members, [me]: { ...this.state.members[me], ...patch } } };
    this.persist();
  }

  async buyOutfit(me: RoleId, outfit: OutfitId) {
    const m = computeBuy(this.state.members[me], outfit);
    if (!m) return false;
    this.state = { ...this.state, members: { ...this.state.members, [me]: m } };
    this.persist();
    return true;
  }

  async cheer(me: RoleId, target: RoleId) {
    this.pushEvents([makeCheer(me, target)]);
    this.persist();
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
