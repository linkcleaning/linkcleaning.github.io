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
  { match: /스타리아/, fuel: 'diesel', label: '스타리아 디젤 2.2 2WD (트림마다 10.0~11.3)', value: 10.8, tank: 75 },
  { match: /스타리아/, fuel: 'diesel', label: '스타리아 디젤 2.2 AWD', value: 10.3, tank: 75 },
  { match: /스타리아/, fuel: 'hybrid', label: '스타리아 하이브리드 1.6T 투어러·라운지', value: 12.7, tank: 65 },
  { match: /스타리아/, fuel: 'hybrid', label: '스타리아 하이브리드 1.6T 카고', value: 13.1, tank: 65 },
  { match: /스타리아/, fuel: 'hybrid', label: '스타리아 하이브리드 1.6T 킨더', value: 11.4, tank: 65 },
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
  approx?: boolean; // 날짜·거리를 어림으로 넣음 (연도만 기억)
  note?: string;
  src?: 'official' | 'guide' | 'check';
};

/** 차종별 정비 주기 — src: 'official'(제조사 설명서 표) / 'guide'(일반 권장·점검 기준) / 'check'(설명서 확인 필요) */
export type SchedItem = { category: ConsumableState['category']; name: string; km: number; months: number; first?: number; firstMonths?: number; note?: string; src?: 'official' | 'guide' | 'check' };
export type Schedule = { key: string; basis: string; items: SchedItem[] };

const COOLANT: SchedItem = { category: 'coolant', name: '냉각수', km: 40000, months: 24, first: 200000, firstMonths: 120, note: '첫 교체 20만km·10년, 이후 4만km·2년', src: 'official' };
const BRAKE_FLUID: SchedItem = { category: 'brake_fluid', name: '브레이크액', km: 50000, months: 0, note: '50,000km마다 교체', src: 'official' };
const WIPER: SchedItem = { category: 'wiper', name: '와이퍼', km: 15000, months: 6, note: '닦임 상태 따라', src: 'guide' };
const BRAKE_PAD: SchedItem = { category: 'brake_pad', name: '브레이크 패드', km: 35000, months: 24, note: '점검 기준 · 마모 따라 교체', src: 'guide' };
const TIRE: SchedItem = { category: 'tire_replace', name: '타이어 교체', km: 50000, months: 48, note: '홈 깊이·갈라짐 따라', src: 'guide' };
const BATTERY: SchedItem = { category: 'battery', name: '배터리', km: 60000, months: 36, note: '보통 3년 전후 점검', src: 'guide' };
const LPG_LEAK: SchedItem = { category: 'lpg_leak', name: 'LPG 누설 점검', km: 20000, months: 0, note: '최소 20,000km마다 누설 점검 장비로 · 매일 주행 전 냄새 확인', src: 'official' };

/** 현대 스타리아 LPG 3.5 (US4 설명서 통상 조건) */
const STARIA_LPG: SchedItem[] = [
  { category: 'engine_oil', name: '엔진오일·오일필터', km: 15000, months: 12, note: '15,000km 또는 12개월마다 교체', src: 'official' },
  LPG_LEAK,
  { category: 'aircon_filter', name: '에어컨 필터', km: 15000, months: 12, note: '설명서: 12개월마다 점검 (15,000km는 일반 권장)', src: 'official' },
  { category: 'tire_rotation', name: '타이어 위치교환', km: 10000, months: 12, src: 'guide' },
  WIPER,
  BRAKE_PAD,
  BRAKE_FLUID,
  TIRE,
  BATTERY,
  { category: 'spark_plug', name: '점화플러그', km: 160000, months: 0, first: 160000, note: '160,000km마다 교체', src: 'official' },
  COOLANT,
];

/** 스마트스트림 LPG 2.5 터보 — 포터Ⅱ·봉고Ⅲ 같은 엔진 (기아 봉고Ⅲ 2026 설명서 통상 조건) */
const PORTER_LPG: SchedItem[] = [
  { category: 'engine_oil', name: '엔진오일·오일필터', km: 10000, months: 12, note: '10,000km 또는 12개월마다 교체', src: 'official' },
  LPG_LEAK,
  { category: 'fuel_filter', name: 'LPG 연료필터', km: 60000, months: 0, note: '60,000km마다 교체 · 충전이 유난히 오래 걸리면 점검', src: 'official' },
  { category: 'air_cleaner', name: '에어클리너', km: 40000, months: 0, note: '10,000km 점검, 40,000km 교체', src: 'official' },
  { category: 'aircon_filter', name: '에어컨 필터', km: 15000, months: 12, note: '15,000km 또는 12개월마다 교체', src: 'official' },
  { category: 'tire_rotation', name: '타이어 위치교환', km: 10000, months: 12, note: '10,000km 또는 12개월마다', src: 'official' },
  { category: 'diff_oil', name: '디퍼런셜(액슬) 오일', km: 40000, months: 0, note: '20,000km 점검, 40,000km 교체', src: 'official' },
  { category: 'spark_plug', name: '점화플러그', km: 75000, months: 0, note: '75,000km마다 교체', src: 'official' },
  BRAKE_FLUID,
  BRAKE_PAD,
  WIPER,
  TIRE,
  BATTERY,
  COOLANT,
];

/** 포터Ⅱ·봉고Ⅲ 2.5 디젤(~2023) — 국내판 표를 못 찾아 해외판·같은 회사 디젤 기준, 설명서로 확인 필요 */
const PORTER_DIESEL: SchedItem[] = [
  { category: 'engine_oil', name: '엔진오일·오일필터', km: 15000, months: 12, note: '해외판 설명서 15,000km·12개월 — 국내 설명서로 확인해 주세요', src: 'check' },
  { category: 'fuel_filter', name: '연료필터', km: 60000, months: 0, note: '연료필터 경고등이 켜지면 물 빼기 · 교체 주기는 설명서 확인', src: 'check' },
  { category: 'air_cleaner', name: '에어클리너', km: 40000, months: 0, note: '먼지 많은 길이면 더 자주', src: 'guide' },
  { category: 'aircon_filter', name: '에어컨 필터', km: 15000, months: 12, src: 'guide' },
  { category: 'tire_rotation', name: '타이어 위치교환', km: 10000, months: 12, src: 'guide' },
  { category: 'diff_oil', name: '디퍼런셜(액슬) 오일', km: 40000, months: 0, note: '설명서 확인', src: 'check' },
  BRAKE_FLUID,
  BRAKE_PAD,
  WIPER,
  TIRE,
  BATTERY,
  COOLANT,
];

/** 차종을 모를 때 유종별 일반 기준 (현대·기아 설명서에 공통으로 나오는 값은 공식, 나머지는 권장) */
const GAS: SchedItem[] = [
  { category: 'engine_oil', name: '엔진오일·오일필터', km: 10000, months: 12, note: '터보 엔진 기준 10,000km·12개월 (자연흡기는 15,000km인 차도 있어요)', src: 'guide' },
  { category: 'air_cleaner', name: '에어클리너', km: 40000, months: 0, src: 'guide' },
  { category: 'aircon_filter', name: '에어컨 필터', km: 15000, months: 12, src: 'guide' },
  { category: 'tire_rotation', name: '타이어 위치교환', km: 10000, months: 12, src: 'guide' },
  { category: 'spark_plug', name: '점화플러그', km: 75000, months: 0, note: '차에 따라 75,000~160,000km', src: 'check' },
  BRAKE_FLUID,
  BRAKE_PAD,
  WIPER,
  TIRE,
  BATTERY,
  COOLANT,
];
const DIESEL: SchedItem[] = [
  { category: 'engine_oil', name: '엔진오일·오일필터', km: 15000, months: 12, note: '차에 따라 15,000~20,000km·12개월', src: 'check' },
  { category: 'fuel_filter', name: '연료필터', km: 60000, months: 0, note: '경고등이 켜지면 물 빼기 · 교체 주기는 설명서 확인', src: 'check' },
  { category: 'air_cleaner', name: '에어클리너', km: 40000, months: 0, src: 'guide' },
  { category: 'aircon_filter', name: '에어컨 필터', km: 15000, months: 12, src: 'guide' },
  { category: 'tire_rotation', name: '타이어 위치교환', km: 10000, months: 12, src: 'guide' },
  BRAKE_FLUID,
  BRAKE_PAD,
  WIPER,
  TIRE,
  BATTERY,
  COOLANT,
];
const LPG: SchedItem[] = [
  { category: 'engine_oil', name: '엔진오일·오일필터', km: 10000, months: 12, note: '차에 따라 10,000~15,000km·12개월', src: 'check' },
  LPG_LEAK,
  { category: 'fuel_filter', name: 'LPG 연료필터', km: 60000, months: 0, note: '충전이 유난히 오래 걸리면 점검 · 주기는 설명서 확인', src: 'check' },
  { category: 'air_cleaner', name: '에어클리너', km: 40000, months: 0, src: 'guide' },
  { category: 'aircon_filter', name: '에어컨 필터', km: 15000, months: 12, src: 'guide' },
  { category: 'tire_rotation', name: '타이어 위치교환', km: 10000, months: 12, src: 'guide' },
  { category: 'spark_plug', name: '점화플러그', km: 75000, months: 0, note: '차에 따라 75,000~160,000km', src: 'check' },
  BRAKE_FLUID,
  BRAKE_PAD,
  WIPER,
  TIRE,
  BATTERY,
  COOLANT,
];
const HYBRID: SchedItem[] = GAS.map((x) => (x.category === 'engine_oil' ? { ...x, note: '차에 따라 10,000~15,000km·12개월' } : x));
const EV: SchedItem[] = [
  { category: 'aircon_filter', name: '에어컨 필터', km: 15000, months: 12, src: 'guide' },
  { category: 'tire_rotation', name: '타이어 위치교환', km: 10000, months: 12, note: '전기차는 무거워 타이어가 빨리 닳아요', src: 'guide' },
  BRAKE_FLUID,
  { ...BRAKE_PAD, km: 50000, months: 36, note: '회생제동 덕에 덜 닳지만 녹·고착 점검' },
  WIPER,
  TIRE,
  { ...BATTERY, name: '12V 보조 배터리' },
  { ...COOLANT, name: '냉각수(구동 배터리·전장)', note: '전기차 냉각수는 설명서 주기 확인', src: 'check' },
];

const isStaria = (v: Vehicle) => /스타리아|staria/i.test(`${v.name} ${(v as { maker?: string }).maker ?? ''} ${(v as { model?: string }).model ?? ''}`);
const isPorter = (v: Vehicle) => /포터|봉고|porter|bongo/i.test(`${v.name} ${(v as { model?: string }).model ?? ''}`);
export function isStariaLpg(v?: Vehicle) {
  return Boolean(v && v.fuelType === 'lpg' && isStaria(v));
}
const FUEL_KO: Record<string, string> = { gasoline: '휘발유', diesel: '경유', lpg: 'LPG', hybrid: '하이브리드', electric: '전기' };
export function scheduleOf(v?: Vehicle): Schedule {
  if (!v) return { key: 'gas', basis: '휘발유 일반 기준', items: GAS };
  const f = v.fuelType;
  if (f === 'lpg' && isStaria(v)) return { key: 'staria-lpg', basis: '현대 스타리아 LPG 3.5 공식 정비표', items: STARIA_LPG };
  if (f === 'lpg' && isPorter(v)) return { key: 'porter-lpg', basis: '스마트스트림 LPG 2.5 터보 공식 정비표 (포터Ⅱ와 같은 엔진인 봉고Ⅲ 설명서)', items: PORTER_LPG };
  if (f === 'diesel' && isPorter(v)) return { key: 'porter-diesel', basis: '포터Ⅱ·봉고Ⅲ 2.5 디젤 (일부 항목은 설명서 확인 필요)', items: PORTER_DIESEL };
  const items = f === 'diesel' ? DIESEL : f === 'lpg' ? LPG : f === 'hybrid' ? HYBRID : f === 'electric' ? EV : GAS;
  return { key: `gen-${f}`, basis: `${FUEL_KO[f] ?? "휘발유"}차 일반 기준 (차종별 설명서와 다를 수 있어요)`, items };
}
export function scheduleFor(v?: Vehicle): SchedItem[] {
  return scheduleOf(v).items;
}

/** '이미 했어요·넘기기' 표시 (차·항목별 마지막 표시 거리·날짜) */
const MARK_KEY = 'smart_car_guide_marks';
export function guideMarks(vid: string): Record<string, { km: number; date: string; approx?: boolean }> {
  try {
    return (JSON.parse(localStorage.getItem(MARK_KEY) || '{}')[vid] ?? {}) as Record<string, { km: number; date: string; approx?: boolean }>;
  } catch {
    return {};
  }
}
export function setGuideMark(vid: string, category: string, km: number, date: string, approx = false) {
  try {
    const all = JSON.parse(localStorage.getItem(MARK_KEY) || '{}');
    all[vid] = { ...(all[vid] ?? {}), [category]: approx ? { km, date, approx } : { km, date } };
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
    // 예전엔 LPG 누설 점검을 '정기검사'로 저장했음 → 이름에 LPG가 들어간 정기검사 기록·표시도 인정
    const legacy = (m: MaintenanceLog) => c.category === 'lpg_leak' && m.category === 'inspection' && /LPG|누설/.test(m.itemName || '');
    const rec = maint.filter((m) => m.vehicleId === v.id && (m.category === c.category || legacy(m))).sort((a, b) => b.date.localeCompare(a.date))[0];
    const mk = marks[c.category] ?? (c.category === 'lpg_leak' ? marks.inspection : undefined);
    const recBase = rec ? { km: rec.odometer || 0, date: rec.date } : undefined;
    const base = recBase && mk ? (mk.date > recBase.date || mk.km > recBase.km ? mk : recBase) : recBase ?? mk;
    const basic = { category: c.category, name: c.name, everyKm: c.km, months: c.months, note: c.note, src: c.src };
    if (!base) {
      if (c.first && cur < c.first) {
        const remainingKm = c.first - cur;
        // 첫 교체 기간(예: 냉각수 10년)은 연식 1월 1일부터로 잡음 (출고일을 몰라 이르게)
        const my = Number((v as { modelYear?: number }).modelYear) || 0;
        const remainingDays = c.firstMonths && my > 1990 ? daysBetween(today, addMonthsTo(`${my}-01-01`, c.firstMonths)) : 99999;
        const life = Math.max(0, Math.min(1, Math.min(remainingKm / c.first, c.firstMonths && remainingDays < 99999 ? remainingDays / (c.firstMonths * 30.4) : 1)));
        const status = remainingDays <= 0 ? ('over' as const) : remainingKm <= 3000 || remainingDays <= 30 ? ('soon' as const) : ('ok' as const);
        return { ...basic, hasRecord: false, assumed: true, nextKm: c.first, remainingKm, remainingDays, life, status };
      }
      return { ...basic, hasRecord: false, unknown: true, remainingKm: 0, remainingDays: 0, life: 1, status: 'ok' as const };
    }
    const nextKm = (base.km || 0) + c.km;
    const remainingKm = nextKm - cur;
    const remainingDays = c.months ? daysBetween(today, addMonthsTo(base.date, c.months)) : 99999;
    const life = Math.max(0, Math.min(1, Math.min(remainingKm / c.km, c.months ? remainingDays / (c.months * 30.4) : 1)));
    const status = remainingKm <= 0 || remainingDays <= 0 ? 'over' : remainingKm <= 3000 || remainingDays <= 30 ? 'soon' : 'ok';
    return { ...basic, hasRecord: true, lastDate: base.date, lastKm: base.km, approx: Boolean((base as { approx?: boolean }).approx), nextKm, remainingKm, remainingDays, life, status };
  });
}

export function nextDueFor(category: string, date: string, odometer: number, v?: Vehicle) {
  const c = (v ? scheduleFor(v) : CONSUMABLES).find((x) => x.category === category);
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
