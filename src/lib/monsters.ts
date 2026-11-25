// ───────────────────────────────────────────────
// 제주 몬스터 (발도장 오리지널) · 출현 규칙
//  · 200m 구역마다 15분마다 새로 나타남 (같은 시간·장소면 가족 모두에게 같은 몬스터)
//  · 흔함 → 바로 잡기 / 희귀·전설 → 싸워서 기절시킨 뒤 잡기
// ───────────────────────────────────────────────
export type Rarity = 'common' | 'rare' | 'legend';

export interface Species {
  id: string;
  name: string;
  rarity: Rarity;
  hp: number;
  coins: number; // 잡으면 받는 코인
  desc: string;
}

export const SPECIES: Species[] = [
  { id: 'gyul', name: '귤요정', rarity: 'common', hp: 0, coins: 15, desc: '귤밭에서 태어난 새콤한 요정. 잎사귀가 자랑이에요.' },
  { id: 'hallabong', name: '한라봉 꼬마', rarity: 'common', hp: 0, coins: 15, desc: '꼭지가 볼록! 겨울에 제일 신나요.' },
  { id: 'jelly', name: '바다 해파리', rarity: 'common', hp: 0, coins: 15, desc: '함덕 바다를 둥둥 떠다니는 말랑이.' },
  { id: 'canola', name: '유채 나비', rarity: 'common', hp: 0, coins: 15, desc: '봄이면 노란 들판을 팔랑팔랑.' },
  { id: 'snail', name: '올레 달팽이', rarity: 'common', hp: 0, coins: 15, desc: '느려도 올레길 끝까지 꼭 가요.' },
  { id: 'pony', name: '조랑말 꼬마', rarity: 'rare', hp: 60, coins: 40, desc: '갈기를 휘날리며 오름을 뛰어다녀요.' },
  { id: 'camellia', name: '동백 요정', rarity: 'rare', hp: 60, coins: 40, desc: '겨울에 빨간 꽃잎으로 인사해요.' },
  { id: 'turtle', name: '현무암 거북', rarity: 'rare', hp: 70, coins: 45, desc: '등껍질에 송송 구멍이 난 단단한 친구.' },
  { id: 'dolphin', name: '남방큰돌고래', rarity: 'rare', hp: 70, coins: 50, desc: '대정 바다에서 가끔 얼굴을 보여 줘요.' },
  { id: 'hareubang', name: '돌하르방 정령', rarity: 'legend', hp: 120, coins: 120, desc: '제주를 지키는 전설의 수호 정령.' },
  { id: 'wind', name: '바람 도깨비', rarity: 'legend', hp: 110, coins: 120, desc: '제주 바람을 부르는 장난꾸러기 도깨비.' },
  { id: 'galchi', name: '은갈치 왕', rarity: 'legend', hp: 130, coins: 150, desc: '반짝반짝 은빛 왕관을 쓴 바다의 왕.' },
];

export const SPECIES_BY_ID: Record<string, Species> = Object.fromEntries(SPECIES.map((s) => [s.id, s]));
export const RARITY_LABEL: Record<Rarity, string> = { common: '흔함', rare: '희귀', legend: '전설' };
export const RARITY_COLOR: Record<Rarity, string> = { common: '#10B981', rare: '#3B82F6', legend: '#F59E0B' };
export const CATCH_RATE: Record<Rarity, number> = { common: 0.7, rare: 0.45, legend: 0.3 };

export type SpawnKind = 'monster' | 'chest';
export interface Spawn {
  id: string;
  kind: SpawnKind;
  species?: string;
  lat: number;
  lng: number;
}

// ── 같은 조건이면 같은 결과를 내는 난수 ──
function hash(str: string) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function rng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CELL_LAT = 0.0018; // 약 200m
const CELL_LNG = 0.0022;
export const SPAWN_WINDOW_MS = 15 * 60_000;

function pickSpecies(r: number) {
  const pool = r < 0.7 ? 'common' : r < 0.95 ? 'rare' : 'legend';
  const list = SPECIES.filter((s) => s.rarity === pool);
  return list[Math.floor((r * 997) % list.length)];
}

/** 내 주변(3×3 구역) 지금 시간대의 몬스터·상자 */
export function spawnsAround(lat: number, lng: number, now = Date.now()): Spawn[] {
  const win = Math.floor(now / SPAWN_WINDOW_MS);
  const ci = Math.floor(lat / CELL_LAT);
  const cj = Math.floor(lng / CELL_LNG);
  const out: Spawn[] = [];
  for (let a = -1; a <= 1; a++)
    for (let b = -1; b <= 1; b++) {
      const i = ci + a, j = cj + b;
      const r = rng(hash(`${i}_${j}_${win}`));
      const n = r() < 0.5 ? 1 : 2;
      for (let k = 0; k < n; k++) {
        const la = (i + 0.1 + r() * 0.8) * CELL_LAT;
        const ln = (j + 0.1 + r() * 0.8) * CELL_LNG;
        const kind: SpawnKind = r() < 0.22 ? 'chest' : 'monster';
        const sp = pickSpecies(r());
        out.push({ id: `${i}_${j}_${win}_${k}`, kind, species: kind === 'monster' ? sp.id : undefined, lat: la, lng: ln });
      }
    }
  return out;
}

// ── 이미 잡은 출현 기록 (이 폰) ──
const KEY = 'bdj_caught_spawns';
export function caughtSpawns(): Record<string, number> {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || '{}') as Record<string, number>;
    const cut = Date.now() - 3 * 3600_000;
    for (const k of Object.keys(o)) if (o[k] < cut) delete o[k];
    return o;
  } catch {
    return {};
  }
}
export function markSpawn(id: string) {
  const o = caughtSpawns();
  o[id] = Date.now();
  localStorage.setItem(KEY, JSON.stringify(o));
}

export const AR_NEAR_M = 45; // 이 안으로 오면 카메라로 볼 수 있음
