// ───────────────────────────────────────────────
// 위경도 ↔ 100m 격자 ID(`latIdx_lngIdx`) 변환
// 위도 1도 ≈ 111.32km. 경도 간격은 위도 1도 단위 '띠'마다
// 같은 값을 써서 같은 띠 안에서는 칸이 정확히 맞물리게 함.
// ───────────────────────────────────────────────
import { RULES } from './types';

const M_PER_DEG = 111320;
export const DLAT = RULES.CELL_METERS / M_PER_DEG;

function dlngForLat(lat: number) {
  const band = Math.floor(lat) + 0.5; // 1도 띠의 중앙 위도
  return RULES.CELL_METERS / (M_PER_DEG * Math.cos((band * Math.PI) / 180));
}

export function latIdxOf(lat: number) {
  return Math.floor(lat / DLAT);
}

function bandLatOfIdx(latIdx: number) {
  return (latIdx + 0.5) * DLAT;
}

export function tileIdOf(lat: number, lng: number): string {
  const li = latIdxOf(lat);
  const dlng = dlngForLat(bandLatOfIdx(li));
  return `${li}_${Math.floor(lng / dlng)}`;
}

export function parseTileId(id: string) {
  const [a, b] = id.split('_').map(Number);
  return { latIdx: a, lngIdx: b };
}

export function tileBounds(id: string): [[number, number], [number, number]] {
  const { latIdx, lngIdx } = parseTileId(id);
  const dlng = dlngForLat(bandLatOfIdx(latIdx));
  return [
    [latIdx * DLAT, lngIdx * dlng],
    [(latIdx + 1) * DLAT, (lngIdx + 1) * dlng],
  ];
}

export function tileCenter(id: string): [number, number] {
  const [[a, b], [c, d]] = tileBounds(id);
  return [(a + c) / 2, (b + d) / 2];
}

/** 화면 범위 안의 모든 칸 ID */
export function tilesInBounds(south: number, west: number, north: number, east: number, max = 900): string[] {
  const out: string[] = [];
  const l0 = latIdxOf(south);
  const l1 = latIdxOf(north);
  for (let li = l0; li <= l1; li++) {
    const dlng = dlngForLat(bandLatOfIdx(li));
    const g0 = Math.floor(west / dlng);
    const g1 = Math.floor(east / dlng);
    for (let gi = g0; gi <= g1; gi++) {
      out.push(`${li}_${gi}`);
      if (out.length >= max) return out;
    }
  }
  return out;
}

/** 주변 n칸 (같은 띠 기준) */
export function neighborTiles(id: string, radius: number): string[] {
  const { latIdx, lngIdx } = parseTileId(id);
  const out: string[] = [];
  for (let a = -radius; a <= radius; a++) for (let b = -radius; b <= radius; b++) out.push(`${latIdx + a}_${lngIdx + b}`);
  return out;
}

export function haversine(lat1: number, lng1: number, lat2: number, lng2: number) {
  const R = 6371000;
  const toR = (d: number) => (d * Math.PI) / 180;
  const dLat = toR(lat2 - lat1);
  const dLng = toR(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toR(lat1)) * Math.cos(toR(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

/** 미터 단위로 위치 이동 (동쪽 +dx, 북쪽 +dy) */
export function offsetMeters(lat: number, lng: number, dx: number, dy: number): [number, number] {
  const nLat = lat + dy / M_PER_DEG;
  const nLng = lng + dx / (M_PER_DEG * Math.cos((lat * Math.PI) / 180));
  return [nLat, nLng];
}

/** 기본 위치: 제주시청 */
export const DEFAULT_CENTER: [number, number] = [33.4996, 126.5312];
