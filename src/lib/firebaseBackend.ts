// ───────────────────────────────────────────────
// Firebase Firestore 실시간 가족 동기화 백엔드
// 구조:
//   families/{가족코드}/members/{dad|mom|daughter|son}
//   families/{가족코드}/tiles/{latIdx_lngIdx}
//   families/{가족코드}/events/{자동ID}
// ───────────────────────────────────────────────
import { initializeApp, getApps } from 'firebase/app';
import { getAuth, signInAnonymously } from 'firebase/auth';
import {
  collection, doc, getDoc, getFirestore, limit, onSnapshot, orderBy, query, runTransaction, setDoc, updateDoc, Firestore,
} from 'firebase/firestore';
import { applyCatch, applyClaim, applyRunDay, applySpot, applyWalk, computeBuyItem, makeCatchEvent, computeDaily, computeWalk, defaultMember, makeCheer, normalizeMember } from './game';
import { firebaseConfig } from './firebaseConfig';
import type { Spot } from './spots';
import { addRosterEntries, FamilyBackend, Look, Member, removeRosterEntry, RoleId, ROLE_ORDER, RosterEntry, Snapshot, Tile, FamilyEvent, WalkResult } from './types';

export async function createFirebaseBackend(familyId: string): Promise<FamilyBackend> {
  const app = getApps()[0] ?? initializeApp(firebaseConfig);
  await signInAnonymously(getAuth(app));
  const db = getFirestore(app);
  const b = new FirebaseBackend(db, familyId);
  await b.ensureMembers();
  return b;
}

class FirebaseBackend implements FamilyBackend {
  readonly mode = 'firebase' as const;
  private snap: Snapshot = { members: {} as Snapshot['members'], tiles: {}, events: [] };
  private listeners = new Set<(s: Snapshot) => void>();
  private unsubs: (() => void)[] = [];

  constructor(private db: Firestore, private fid: string) {
    const base = `families/${fid}`;
    this.unsubs.push(
      onSnapshot(collection(db, base, 'members'), (qs) => {
        const members = { ...this.snap.members };
        qs.forEach((d) => (members[d.id] = normalizeMember(d.id, d.data() as Member)));
        this.snap = { ...this.snap, members };
        this.emit();
      }),
      onSnapshot(collection(db, base, 'tiles'), (qs) => {
        const tiles: Record<string, Tile> = {};
        qs.forEach((d) => (tiles[d.id] = { ...(d.data() as Tile), id: d.id }));
        this.snap = { ...this.snap, tiles };
        this.emit();
      }),
      onSnapshot(query(collection(db, base, 'events'), orderBy('at', 'desc'), limit(60)), (qs) => {
        const events: FamilyEvent[] = [];
        qs.forEach((d) => events.push({ ...(d.data() as FamilyEvent), id: d.id }));
        this.snap = { ...this.snap, events };
        this.emit();
      }),
    );
  }

  private m(id: RoleId) {
    return doc(this.db, 'families', this.fid, 'members', id);
  }
  private t(id: string) {
    return doc(this.db, 'families', this.fid, 'tiles', id);
  }
  private e() {
    return doc(collection(this.db, 'families', this.fid, 'events'));
  }

  async ensureMembers() {
    await Promise.all(
      ROLE_ORDER.map(async (id) => {
        const s = await getDoc(this.m(id));
        if (!s.exists()) await setDoc(this.m(id), defaultMember(id));
      }),
    );
  }

  private emit() {
    if (Object.keys(this.snap.members).length < ROLE_ORDER.length) return;
    this.listeners.forEach((l) => l(this.snap));
  }

  subscribe(cb: (s: Snapshot) => void) {
    this.listeners.add(cb);
    this.emit();
    return () => this.listeners.delete(cb);
  }

  async walk(me: RoleId, tileId: string, steps: number, meters: number, countDaily: boolean): Promise<WalkResult> {
    return runTransaction(this.db, async (tx) => {
      const [ms, ts] = await Promise.all([tx.get(this.m(me)), tx.get(this.t(tileId))]);
      const member = normalizeMember(me, ms.data() as Member | undefined);
      const tile = ts.exists() ? ({ ...(ts.data() as Tile), id: tileId }) : undefined;
      const r = computeWalk(member, tile, tileId, steps, meters, countDaily);
      tx.set(this.m(me), r.member);
      tx.set(this.t(tileId), r.tile);
      for (const ev of r.events) {
        const { id: _id, ...rest } = ev;
        void _id;
        tx.set(this.e(), rest);
      }
      return r.result;
    });
  }

  async setDaily(me: RoleId, date: string, steps: number, meters: number) {
    await runTransaction(this.db, async (tx) => {
      const ms = await tx.get(this.m(me));
      const member = normalizeMember(me, ms.data() as Member | undefined);
      tx.set(this.m(me), computeDaily(member, date, steps, meters));
    });
  }

  async updateMember(me: RoleId, patch: { name?: string; look?: Look }) {
    await updateDoc(this.m(me), patch);
  }

  async buyItem(me: RoleId, itemId: string) {
    return runTransaction(this.db, async (tx) => {
      const ms = await tx.get(this.m(me));
      const member = normalizeMember(me, ms.data() as Member | undefined);
      const next = computeBuyItem(member, itemId);
      if (!next) return false;
      tx.set(this.m(me), next);
      return true;
    });
  }

  async addCoins(me: RoleId, n: number) {
    await this.adminCoins(me, n);
  }

  async claimSpot(me: RoleId, spot: Spot) {
    return runTransaction(this.db, async (tx) => {
      const ms = await tx.get(this.m(me));
      const r = applySpot(normalizeMember(me, ms.data() as Member | undefined), spot);
      if (!r) return false;
      tx.set(this.m(me), r.member);
      const { id: _id, ...ev } = r.event;
      void _id;
      tx.set(this.e(), ev);
      return true;
    });
  }

  async recordCatch(me: RoleId, species: string | null, coins: number, announce: string | null) {
    await runTransaction(this.db, async (tx) => {
      const ms = await tx.get(this.m(me));
      tx.set(this.m(me), applyCatch(normalizeMember(me, ms.data() as Member | undefined), species, coins));
      if (announce) {
        const { id: _id, ...ev } = makeCatchEvent(me, announce, coins);
        void _id;
        tx.set(this.e(), ev);
      }
    });
  }

  async claimRunDay(me: RoleId) {
    return runTransaction(this.db, async (tx) => {
      const ms = await tx.get(this.m(me));
      const next = applyRunDay(normalizeMember(me, ms.data() as Member | undefined));
      if (!next) return false;
      tx.set(this.m(me), next);
      return true;
    });
  }

  async claimWalk(me: RoleId) {
    return runTransaction(this.db, async (tx) => {
      const ms = await tx.get(this.m(me));
      const r = applyWalk(normalizeMember(me, ms.data() as Member | undefined));
      if (!r) return null;
      tx.set(this.m(me), r.member);
      return { n: r.n, coins: r.coins };
    });
  }

  async adminSaveSpot(_spot: Spot) {
    void _spot; // Firestore 모드는 기본 보물 장소만 사용
  }

  async adminDeleteSpot(_id: string) {
    void _id;
  }

  async claimChallenge(me: RoleId, week: string, round: number, coins: number, itemId: string | null) {
    return runTransaction(this.db, async (tx) => {
      const ms = await tx.get(this.m(me));
      const next = applyClaim(normalizeMember(me, ms.data() as Member | undefined), week, round, coins, itemId);
      if (!next) return false;
      tx.set(this.m(me), next);
      return true;
    });
  }

  async cheer(me: RoleId, target: RoleId) {
    const { id: _id, ...rest } = makeCheer(me, target);
    void _id;
    await setDoc(this.e(), rest);
  }

  async adminCoins(id: RoleId, delta: number) {
    await runTransaction(this.db, async (tx) => {
      const ms = await tx.get(this.m(id));
      const m = normalizeMember(id, ms.data() as Member | undefined);
      tx.set(this.m(id), { ...m, coins: Math.max(0, m.coins + delta) });
    });
  }

  async adminSetCoins(id: RoleId, value: number) {
    await updateDoc(this.m(id), { coins: Math.max(0, Math.round(value)) });
  }

  async adminGiveItem(id: RoleId, itemId: string) {
    const m = this.snap.members[id];
    if (!m.owned.includes(itemId)) await updateDoc(this.m(id), { owned: [...m.owned, itemId] });
  }

  async adminClearTiles(id: RoleId | null) {
    const ids = Object.values(this.snap.tiles).filter((t) => (id ? t.owner === id : true)).map((t) => t.id);
    const { deleteDoc } = await import('firebase/firestore');
    await Promise.all(ids.map((t) => deleteDoc(this.t(t))));
    return ids.length;
  }

  async adminAddMember(entry: RosterEntry) {
    addRosterEntries([entry]);
    await setDoc(this.m(entry.id), defaultMember(entry.id));
  }

  async adminRemoveMember(id: RoleId) {
    removeRosterEntry(id);
    await this.adminClearTiles(id);
  }

  dispose() {
    this.unsubs.forEach((u) => u());
    this.listeners.clear();
  }
}
