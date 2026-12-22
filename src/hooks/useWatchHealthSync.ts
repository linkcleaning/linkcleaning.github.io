// ───────────────────────────────────────────────
// 워치 걸음 수 동기화
//  · iOS  : Apple HealthKit (아이폰 + 애플워치 기록이 건강 앱에 모임)
//  · Android: Health Connect (갤럭시워치 → 삼성 헬스 → Health Connect)
//  · 웹    : 네이티브 건강 데이터 없음 → 지도 시뮬레이션/GPS 걸음이 기록됨
// 조회한 오늘·지난 7일 걸음/거리를 가족 서버(Firestore)에 올려 리더보드와 통계에 반영.
// ───────────────────────────────────────────────
import { useCallback, useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { dateKey } from '../lib/game';
import { FamilyBackend, RoleId } from '../lib/types';

export type HealthPlatform = 'healthkit' | 'healthconnect' | 'web';
export type HealthStatus = 'idle' | 'unavailable' | 'need-permission' | 'syncing' | 'ok' | 'error';

interface Sample {
  value: number;
  startDate: string;
  sourceName?: string;
  sourceId?: string;
}

/**
 * 같은 날짜에 아이폰·워치가 둘 다 걸음을 기록하면 단순 합산 시 두 배가 됨.
 * → 출처(기기)별로 하루 합계를 낸 뒤 가장 큰 값을 그날 기록으로 사용.
 */
function bucketByDay(samples: Sample[]) {
  const perDay: Record<string, Record<string, number>> = {};
  for (const s of samples) {
    const day = dateKey(new Date(s.startDate));
    const src = s.sourceId || s.sourceName || 'default';
    perDay[day] ??= {};
    perDay[day][src] = (perDay[day][src] ?? 0) + (s.value || 0);
  }
  const out: Record<string, number> = {};
  for (const [day, bySrc] of Object.entries(perDay)) out[day] = Math.max(...Object.values(bySrc));
  return out;
}

const HEALTH_ON = true as boolean; // v25: 스토어 앱에서 건강 앱(아이폰)·Health Connect(안드로이드) 걸음 자동 집계
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const loadHealth = async (): Promise<{ Health: any }> => import('@capgo/capacitor-health');

const AUTH_KEY = 'bdj_health_authorized';

export function useWatchHealthSync(backend: FamilyBackend | null, me: RoleId) {
  // 워치(건강 앱) 연결은 다음 스토어 업데이트에서 켜요 — 지금은 GPS 걸음으로 기록
  const isNative = HEALTH_ON && Capacitor.isNativePlatform();
  const platform: HealthPlatform = !isNative ? 'web' : Capacitor.getPlatform() === 'ios' ? 'healthkit' : 'healthconnect';
  const [status, setStatus] = useState<HealthStatus>(isNative ? 'idle' : 'unavailable');
  const [authorized, setAuthorized] = useState(() => isNative && localStorage.getItem(AUTH_KEY) === '1');
  const [lastSync, setLastSync] = useState<number | null>(null);
  const [message, setMessage] = useState<string>(isNative ? '' : '웹에서는 지도 테스트 모드의 걸음이 기록돼요.');
  const busy = useRef(false);

  const sync = useCallback(async () => {
    if (!isNative || !backend || busy.current) return;
    busy.current = true;
    setStatus('syncing');
    try {
      const { Health } = await loadHealth();
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      start.setDate(start.getDate() - 6);
      const range = { startDate: start.toISOString(), endDate: new Date().toISOString(), limit: 20000 };
      const [steps, dist] = await Promise.all([
        Health.readSamples({ dataType: 'steps', ...range }),
        Health.readSamples({ dataType: 'distance', ...range }).catch(() => ({ samples: [] })),
      ]);
      const s = bucketByDay(steps.samples);
      const d = bucketByDay(dist.samples);
      const days = new Set([...Object.keys(s), ...Object.keys(d)]);
      for (const day of days) await backend.setDaily(me, day, s[day] ?? 0, d[day] ?? (s[day] ?? 0) * 0.72);
      setLastSync(Date.now());
      setStatus('ok');
      setMessage('');
    } catch (e) {
      console.warn('건강 데이터 조회 실패', e);
      setStatus('error');
      setMessage('건강 데이터를 읽지 못했어요. 권한을 다시 확인해 주세요.');
    } finally {
      busy.current = false;
    }
  }, [backend, isNative, me]);

  const requestPermission = useCallback(async () => {
    if (!isNative) return false;
    try {
      const { Health } = await loadHealth();
      const avail = await Health.isAvailable();
      if (!avail.available) {
        setStatus('unavailable');
        setMessage(
          platform === 'healthconnect'
            ? 'Health Connect 앱이 필요해요. 플레이스토어에서 "Health Connect"를 설치한 뒤 삼성 헬스와 연결해 주세요.'
            : `건강 데이터를 쓸 수 없는 기기예요. (${avail.reason ?? ''})`,
        );
        return false;
      }
      const res = await Health.requestAuthorization({ read: ['steps', 'distance'] });
      // iOS는 개인정보 보호로 '거부' 여부를 알려주지 않음 → 요청 후 일단 조회 시도
      const ok = platform === 'healthkit' || res.readAuthorized.includes('steps');
      setAuthorized(ok);
      localStorage.setItem(AUTH_KEY, ok ? '1' : '0');
      if (ok) await sync();
      else {
        setStatus('need-permission');
        setMessage('걸음 수 읽기 권한이 꺼져 있어요.');
      }
      return ok;
    } catch (e) {
      console.warn(e);
      setStatus('error');
      setMessage('권한 요청 중 문제가 생겼어요.');
      return false;
    }
  }, [isNative, platform, sync]);

  // 앱 시작 · 1분마다 · 앱으로 돌아올 때 자동 동기화
  useEffect(() => {
    if (!isNative || !authorized || !backend) return;
    sync();
    const t = setInterval(sync, 60_000);
    const onVis = () => document.visibilityState === 'visible' && sync();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [authorized, backend, isNative, sync]);

  useEffect(() => {
    if (isNative && !authorized) setStatus('need-permission');
  }, [isNative, authorized]);

  return {
    isNative,
    platform,
    status,
    authorized,
    lastSync,
    message,
    /** 네이티브+권한 있음 → 걸음 수는 워치 기록으로, GPS 걸음은 땅따먹기 진행에만 사용 */
    usesWatchSteps: isNative && authorized,
    requestPermission,
    refresh: sync,
  };
}

export type HealthSync = ReturnType<typeof useWatchHealthSync>;
