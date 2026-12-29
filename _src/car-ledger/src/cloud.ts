/**
 * 자동 백업 — 기록이 바뀔 때마다 링크클린 서버에 이 폰의 복구 코드로 전체 기록을 보관.
 * 아이폰은 홈 화면 아이콘을 지우면 기록도 지워져서, 복구 코드만 있으면 되살릴 수 있게 함.
 * 영수증 사진은 용량 때문에 빼고, 기록이 비어 있으면 절대 올리지 않음(서버도 거절).
 */
import { applyBackup, buildBackup, type Backup } from './backup';

export const BACKUP_URL = 'https://linkclean-promo.han0829.workers.dev/api/carbackup';
const CODE_KEY = 'smart_car_backup_code';
const LAST_KEY = 'smart_car_backup_last';
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 헷갈리는 0·O·1·I 뺌

export const CODE_RE = /^CAR-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/;

/** 카톡에서 문장째 붙여넣어도 그 안의 CAR-XXXX-XXXX-XXXX 만 골라냄 */
export function normalizeCode(s: string) {
  const up = s.toUpperCase();
  const m = /CAR[\s\-–—_.:]*([A-Z0-9]{4})[\s\-–—_.]*([A-Z0-9]{4})[\s\-–—_.]*([A-Z0-9]{4})(?![A-Z0-9])/.exec(up);
  if (m) return `CAR-${m[1]}-${m[2]}-${m[3]}`;
  const raw = up.replace(/[^A-Z0-9]/g, '').replace(/^CAR/, '');
  if (raw.length !== 12) return '';
  return `CAR-${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
}

export function getCode(): string {
  try {
    const c = localStorage.getItem(CODE_KEY);
    if (c && CODE_RE.test(c)) return c;
    const r = crypto.getRandomValues(new Uint8Array(12));
    const body = [...r].map((b) => ABC[b % ABC.length]).join('');
    const code = `CAR-${body.slice(0, 4)}-${body.slice(4, 8)}-${body.slice(8)}`;
    localStorage.setItem(CODE_KEY, code);
    return code;
  } catch {
    return '';
  }
}

export interface BackupStatus { at?: string; ok?: boolean; error?: string; tried?: number }
export function lastStatus(): BackupStatus {
  try {
    return JSON.parse(localStorage.getItem(LAST_KEY) || '{}');
  } catch {
    return {};
  }
}
function setStatus(s: BackupStatus) {
  try {
    localStorage.setItem(LAST_KEY, JSON.stringify(s));
  } catch {
    /* 무시 */
  }
  window.dispatchEvent(new Event('car-backup'));
}

function payload(): Backup | null {
  const b = buildBackup();
  const n = b.vehicles.length + b.fuelLogs.length + b.maintenanceLogs.length + b.otherExpenseLogs.length;
  if (!n) return null;
  return { ...b, maintenanceLogs: b.maintenanceLogs.map(({ receiptImageUrl: _r, ...m }) => m), tripLogs: (b.tripLogs ?? []).map(({ odoPhotoStart: _a, odoPhotoEnd: _b, ...t }) => t) };
}

let timer: ReturnType<typeof setTimeout> | undefined;
let lastSent = '';

export async function backupNow(): Promise<BackupStatus> {
  const data = payload();
  if (!data) return lastStatus();
  const code = getCode();
  if (!code) return lastStatus();
  const body = JSON.stringify({ code, data: { vehicles: data.vehicles, fuelLogs: data.fuelLogs, maintenanceLogs: data.maintenanceLogs, otherExpenseLogs: data.otherExpenseLogs, tripLogs: data.tripLogs ?? [] } });
  if (body === lastSent) return lastStatus();
  try {
    const r = await fetch(BACKUP_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: body.length < 60000 });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || `서버 응답 ${r.status}`);
    lastSent = body;
    const s = { at: new Date().toISOString(), ok: true };
    setStatus(s);
    return s;
  } catch (e) {
    const s = { ...lastStatus(), ok: false, error: e instanceof Error ? e.message : '인터넷 연결 확인', tried: Date.now() };
    setStatus(s);
    return s;
  }
}

/** 기록이 바뀌면 4초 뒤 한 번만 올림 */
export function scheduleBackup() {
  clearTimeout(timer);
  timer = setTimeout(() => void backupNow(), 4000);
}

export async function fetchBackup(code: string) {
  const r = await fetch(`${BACKUP_URL}?code=${encodeURIComponent(code)}`);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || '불러오지 못했어요. 인터넷을 확인해 주세요.');
  return j as { at: string; counts: { vehicles: number; fuel: number; maint: number; other: number; trips?: number }; data: Omit<Backup, 'app' | 'version' | 'exportedAt'> };
}

/** 서버 백업으로 이 폰 기록을 바꾸고, 앞으로도 같은 코드로 백업 */
export function restoreFrom(code: string, data: Omit<Backup, 'app' | 'version' | 'exportedAt'>) {
  applyBackup({ app: 'smart-car-ledger', version: 4, exportedAt: '', ...data }, 'replace');
  localStorage.setItem(CODE_KEY, code);
}
