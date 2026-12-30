import { CONSUMABLES, type Entry, type FuelLog, type MaintenanceLog, type OtherExpenseLog, type Vehicle } from './types';

export const pad = (n: number) => String(n).padStart(2, '0');
export const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
export const nowTime = () => {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
export const ymOf = (date: string) => date.slice(0, 7);
export const thisYm = () => ymOf(todayStr());
export const addMonths = (ym: string, n: number) => {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
};
export const ymLabel = (ym: string, withYear = true) => {
  const [y, m] = ym.split('-').map(Number);
  return withYear ? `${y}년 ${m}월` : `${m}월`;
};
export const fmt = (n: number, digits = 0) =>
  Number.isFinite(n) ? n.toLocaleString('ko-KR', { maximumFractionDigits: digits, minimumFractionDigits: digits }) : '-';
export const wonShort = (n: number) => (n >= 100000 ? `${fmt(n / 10000, n >= 1000000 ? 0 : 1)}만` : fmt(n));
const DAY = 86400000;
export const daysBetween = (a: string, b: string) => Math.round((new Date(b).getTime() - new Date(a).getTime()) / DAY);
export const weekday = (date: string) => '일월화수목금토'[new Date(date + 'T00:00:00').getDay()];

/** 유종별로 말이 되는 공인 연비 범위 (이 밖이면 잘못 넣은 값으로 보고 비교하지 않음) */
const OFFICIAL_RANGE: Record<string, [number, number]> = {
  gasoline: [5, 25], premium_gasoline: [5, 20], diesel: [6, 25], lpg: [4, 11.5], hybrid: [8, 30], electric: [2.5, 8],
};
export function officialCheck(v: Vehicle | undefined, recentEff: number) {
  const off = v?.officialEfficiency || 0;
  if (!v || !off) return { state: 'none' as const, ratio: 0 };
  const [lo, hi] = OFFICIAL_RANGE[v.fuelType] ?? [2, 40];
  if (off < lo || off > hi) return { state: 'suspect' as const, ratio: 0 };
  return { state: recentEff ? ('ok' as const) : ('none' as const), ratio: recentEff ? recentEff / off : 0 };
}

/** 차 이름으로 찾는 공인 복합연비·연료탱크 (현대 가격표·카탈로그 기준). 같은 차·유종 안에서 첫 줄이 기본값 */
export const OFFICIAL_PRESETS: { match: RegExp; fuel: string; label: string; value: number; tank?: number }[] = [
  { match: /스타리아/, fuel: 'lpg', label: '스타리아 LPG 3.5 투어러·라운지', value: 6.7, tank: 85 },
  { match: /스타리아/, fuel: 'lpg', label: '스타리아 LPG 3.5 카고', value: 6.9, tank: 85 },
  { match: /스타리아/, fuel: 'lpg', label: '스타리아 LPG 3.5 킨더', value: 6.2, tank: 85 },
  { match: /스타리아/, fuel: 'diesel', label: '스타리아 디젤 2.2', value: 10.8 },
  { match: /스타리아/, fuel: 'hybrid', label: '스타리아 하이브리드 1.6T', value: 12.6 },
  { match: /포터/, fuel: 'lpg', label: '포터2 LPG 2.5터보 수동', value: 7.0, tank: 75 },
  { match: /포터/, fuel: 'lpg', label: '포터2 LPG 2.5터보 자동', value: 6.5, tank: 75 },
  { match: /포터/, fuel: 'lpg', label: '포터2 LPG 더블캡 수동', value: 6.8, tank: 75 },
  { match: /포터/, fuel: 'lpg', label: '포터2 LPG 4WD', value: 6.3, tank: 75 },
  { match: /포터/, fuel: 'diesel', label: '포터2 디젤 2.5 수동', value: 9.5, tank: 65 },
  { match: /포터/, fuel: 'diesel', label: '포터2 디젤 2.5 자동', value: 8.8, tank: 65 },
  { match: /포터/, fuel: 'diesel', label: '포터2 디젤 4WD', value: 9.2, tank: 60 },
];

export const unitOf = (v?: Vehicle) => (v?.fuelType === 'electric' ? 'kWh' : 'L');
export const effUnit = (v?: Vehicle) => (v?.fuelType === 'electric' ? 'km/kWh' : 'km/L');

const byTime = (a: FuelLog, b: FuelLog) =>
  a.date.localeCompare(b.date) || (a.time ?? '').localeCompare(b.time ?? '') || (a.createdAt ?? '').localeCompare(b.createdAt ?? '');

/**
 * 가득 주유 기준 실연비 (full-to-full)
 * 가득 주유 사이에 넣은 기름 양과 달린 트립 거리를 모두 합쳐 나눔.
 * 중간에 반만 넣은 주유가 있어도 다음 가득 주유에서 합쳐서 계산됨.
 */
export function fuelSegments(logs: FuelLog[]) {
  const sorted = logs.slice().sort(byTime);
  const eff = new Map<string, number>();
  const segments: { endId: string; date: string; dist: number; vol: number; eff: number }[] = [];
  let dist = 0;
  let vol = 0;
  for (const l of sorted) {
    dist += l.tripDistance || 0;
    vol += l.volume || 0;
    if (l.isFullTank) {
      const e = dist > 0 && vol > 0 ? dist / vol : 0;
      eff.set(l.id, Math.round(e * 10) / 10);
      if (e > 0) segments.push({ endId: l.id, date: l.date, dist, vol, eff: e });
      dist = 0;
      vol = 0;
    } else eff.set(l.id, 0);
  }
  return { sorted, eff, segments };
}

/** 저장할 때 모든 주유 기록의 연비를 다시 계산 (수정·삭제 후에도 맞게) */
export function withRecalculated(logs: FuelLog[]): FuelLog[] {
  const { eff } = fuelSegments(logs);
  return logs.map((l) => ({ ...l, calculatedEfficiency: eff.get(l.id) ?? 0 }));
}

export function entriesOf(vehicleId: string, fuel: FuelLog[], maint: MaintenanceLog[], other: OtherExpenseLog[]): Entry[] {
  const out: Entry[] = [
    ...fuel.filter((l) => l.vehicleId === vehicleId).map((log) => ({ kind: 'fuel' as const, date: log.date, cost: log.totalPrice || 0, log })),
    ...maint.filter((l) => l.vehicleId === vehicleId).map((log) => ({ kind: 'maint' as const, date: log.date, cost: log.cost || 0, log })),
    ...other.filter((l) => l.vehicleId === vehicleId).map((log) => ({ kind: 'other' as const, date: log.date, cost: log.cost || 0, log })),
  ];
  return out.sort((a, b) => b.date.localeCompare(a.date) || (b.log.createdAt ?? '').localeCompare(a.log.createdAt ?? ''));
}

export interface MonthSum {
  ym: string;
  fuelCost: number;
  maintCost: number;
  otherCost: number;
  total: number;
  fuelCount: number;
  maintCount: number;
  otherCount: number;
  volume: number;
  distance: number;
  avgEff: number; // 이 달에 끝난 가득 주유 구간 평균
  avgUnitPrice: number;
  perKm: number;
}

export function monthSum(ym: string, entries: Entry[], segments: ReturnType<typeof fuelSegments>['segments']): MonthSum {
  const s: MonthSum = { ym, fuelCost: 0, maintCost: 0, otherCost: 0, total: 0, fuelCount: 0, maintCount: 0, otherCount: 0, volume: 0, distance: 0, avgEff: 0, avgUnitPrice: 0, perKm: 0 };
  for (const e of entries) {
    if (ymOf(e.date) !== ym) continue;
    s.total += e.cost;
    if (e.kind === 'fuel') {
      s.fuelCost += e.cost;
      s.fuelCount++;
      s.volume += e.log.volume || 0;
      s.distance += e.log.tripDistance || 0;
    } else if (e.kind === 'maint') {
      s.maintCost += e.cost;
      s.maintCount++;
    } else {
      s.otherCost += e.cost;
      s.otherCount++;
    }
  }
  const seg = segments.filter((x) => ymOf(x.date) === ym);
  const d = seg.reduce((a, x) => a + x.dist, 0);
  const v = seg.reduce((a, x) => a + x.vol, 0);
  s.avgEff = v > 0 ? d / v : 0;
  s.avgUnitPrice = s.volume > 0 ? s.fuelCost / s.volume : 0;
  s.perKm = s.distance > 0 ? s.total / s.distance : 0;
  return s;
}

export type ConsumableState = {
  category: (typeof CONSUMABLES)[number]['category'];
  name: string;
  hasRecord: boolean; // 정비 기록이나 '이미 했어요' 표시가 있음
  lastDate?: string;
  lastKm?: number;
  remainingKm: number;
  remainingDays: number;
  life: number; // 0~1 (1 = 새것)
  status: 'ok' | 'soon' | 'over';
  everyKm: number;
  months: number;
  nextKm?: number;
  unknown?: boolean; // 기록이 없어 언제 했는지 모름 → 한 번 정리 필요
  assumed?: boolean; // 기록은 없지만 첫 교체 시기 전이라 출고 부품으로 봄
  note?: string;
};

/** 차종별 정비 주기 — 스타리아 LPG는 현대 공식 정비표(US4) 기준 */
export type SchedItem = { category: ConsumableState['category']; name: string; km: number; months: number; first?: number; firstMonths?: number; note?: string };
const STARIA_LPG: SchedItem[] = [
  { category: 'engine_oil', name: '엔진오일·오일필터', km: 15000, months: 12, note: '공식: 15,000km 또는 12개월' },
  { category: 'inspection', name: 'LPG 누설 점검', km: 20000, months: 0, note: '공식: 최소 20,000km마다 누설 점검 장비로 점검' },
  { category: 'aircon_filter', name: '에어컨 필터', km: 15000, months: 12, note: '공식: 12개월마다 점검' },
  { category: 'tire_rotation', name: '타이어 위치교환', km: 10000, months: 12 },
  { category: 'wiper', name: '와이퍼', km: 15000, months: 6, note: '권장 기준' },
  { category: 'brake_pad', name: '브레이크 패드', km: 35000, months: 24, note: '점검 권장 기준(마모 따라 다름)' },
  { category: 'brake_fluid', name: '브레이크액', km: 50000, months: 0, note: '공식: 50,000km마다 교체' },
  { category: 'tire_replace', name: '타이어 교체', km: 50000, months: 48, note: '마모 상태 따라 다름' },
  { category: 'battery', name: '배터리', km: 60000, months: 36, note: '권장 기준' },
  { category: 'spark_plug', name: '점화플러그', km: 160000, months: 0, first: 160000, note: '공식: 160,000km마다 교체' },
  { category: 'coolant', name: '냉각수', km: 40000, months: 24, first: 200000, firstMonths: 120, note: '공식: 첫 교체 20만km·10년, 이후 4만km·2년' },
];
export function isStariaLpg(v?: Vehicle) {
  return Boolean(v && v.fuelType === 'lpg' && /스타리아|staria/i.test(`${v.name} ${(v as { maker?: string }).maker ?? ''} ${(v as { model?: string }).model ?? ''}`));
}
export function scheduleFor(v?: Vehicle): SchedItem[] {
  return isStariaLpg(v) ? STARIA_LPG : CONSUMABLES;
}

/** '이미 했어요·넘기기' 표시 (차·항목별 마지막 표시 거리·날짜) */
const MARK_KEY = 'smart_car_guide_marks';
export function guideMarks(vid: string): Record<string, { km: number; date: string }> {
  try {
    return (JSON.parse(localStorage.getItem(MARK_KEY) || '{}')[vid] ?? {}) as Record<string, { km: number; date: string }>;
  } catch {
    return {};
  }
}
export function setGuideMark(vid: string, category: string, km: number, date: string) {
  try {
    const all = JSON.parse(localStorage.getItem(MARK_KEY) || '{}');
    all[vid] = { ...(all[vid] ?? {}), [category]: { km, date } };
    localStorage.setItem(MARK_KEY, JSON.stringify(all));
  } catch {
    /* 무시 */
  }
}

const addMonthsTo = (date: string, n: number) => {
  const d = new Date(date + 'T00:00:00');
  d.setMonth(d.getMonth() + n);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export function consumables(v: Vehicle | undefined, maint: MaintenanceLog[]): ConsumableState[] {
  if (!v) return [];
  const today = todayStr();
  const cur = v.currentMileage || 0;
  const marks = guideMarks(v.id);
  return scheduleFor(v).map((c) => {
    const rec = maint.filter((m) => m.vehicleId === v.id && m.category === c.category).sort((a, b) => b.date.localeCompare(a.date))[0];
    const mk = marks[c.category];
    const recBase = rec ? { km: rec.odometer || 0, date: rec.date } : undefined;
    const base = recBase && mk ? (mk.date > recBase.date || mk.km > recBase.km ? mk : recBase) : recBase ?? mk;
    const basic = { category: c.category, name: c.name, everyKm: c.km, months: c.months, note: c.note };
    if (!base) {
      if (c.first && cur < c.first) {
        const remainingKm = c.first - cur;
        return { ...basic, hasRecord: false, assumed: true, nextKm: c.first, remainingKm, remainingDays: 99999, life: remainingKm / c.first, status: remainingKm <= 3000 ? ('soon' as const) : ('ok' as const) };
      }
      return { ...basic, hasRecord: false, unknown: true, remainingKm: 0, remainingDays: 0, life: 1, status: 'ok' as const };
    }
    const nextKm = (base.km || 0) + c.km;
    const remainingKm = nextKm - cur;
    const remainingDays = c.months ? daysBetween(today, addMonthsTo(base.date, c.months)) : 99999;
    const life = Math.max(0, Math.min(1, Math.min(remainingKm / c.km, c.months ? remainingDays / (c.months * 30.4) : 1)));
    const status = remainingKm <= 0 || remainingDays <= 0 ? 'over' : remainingKm <= 3000 || remainingDays <= 30 ? 'soon' : 'ok';
    return { ...basic, hasRecord: true, lastDate: base.date, lastKm: base.km, nextKm, remainingKm, remainingDays, life, status };
  });
}

export function nextDueFor(category: string, date: string, odometer: number) {
  const c = CONSUMABLES.find((x) => x.category === category);
  if (!c) return {};
  const d = new Date(date + 'T00:00:00');
  d.setMonth(d.getMonth() + c.months);
  return { nextDueOdometer: odometer + c.km, nextDueDate: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` };
}

export const fmtNow = (iso?: string) => {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : `${d.getMonth() + 1}/${d.getDate()}`;
};
