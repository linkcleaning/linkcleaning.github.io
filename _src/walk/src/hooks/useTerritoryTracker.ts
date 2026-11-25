// ───────────────────────────────────────────────
// 땅따먹기 위치 추적
//  · Capacitor Geolocation(웹에서는 브라우저 GPS)으로 이동 경로 수신
//  · 좌표 → 격자 ID(latIdx_lngIdx) 변환 → 이동 거리를 걸음으로 환산
//  · 구역별로 걸음을 모았다가 Firestore에 기록(점령/뺏기 판정)
//  · 테스트 모드: 조이스틱 이동 · 타일 클릭 순간이동
// ───────────────────────────────────────────────
import { useCallback, useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import { startNativeWatch, stopNativeWatch } from '../lib/bgGeo';
import { DEFAULT_CENTER, haversine, offsetMeters, tileCenter, tileIdOf } from '../lib/grid';
import { FamilyBackend, RoleId, RULES, WalkResult } from '../lib/types';

export interface Pos {
  t?: number;
  lat: number;
  lng: number;
  acc?: number;
  source: 'gps' | 'sim' | 'default';
}

const LAST_POS = 'bdj_last_pos';
const SESSIONS = 'bdj_sessions';

export type SessionState = 'idle' | 'walking' | 'paused';
export interface Session {
  state: SessionState;
  startedAt: number; // 처음 시작 시각
  runningSince: number | null; // 현재 구간 시작 시각
  elapsedMs: number; // 지난 구간 누적
  meters: number;
  steps: number;
  tiles: string[]; // 지나간 구역
  path: [number, number][]; // 지나온 길 (지도에 선으로)
  rewarded?: boolean; // 이번 걷기로 횟수 보상 받았는지
  mode: 'walk' | 'run'; // 걷기 · 달리기
  splits: number[]; // 달리기: 1km마다 누적 시간(ms)
  kmPaid: number; // 달리기: km 보상 받은 수
}
export interface SessionRecord {
  id: string;
  startedAt: number;
  durationMs: number;
  meters: number;
  steps: number;
  tiles: number;
  me: RoleId;
  mode?: 'walk' | 'run';
  splits?: number[];
}
const emptySession = (): Session => ({ state: 'idle', startedAt: 0, runningSince: null, elapsedMs: 0, meters: 0, steps: 0, tiles: [], path: [], mode: 'walk', splits: [], kmPaid: 0 });

/** 오늘 걸은 분 (산책 바 기준, 이 폰) */
export function loadMinutes(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem('bdj_minutes') || '{}');
  } catch {
    return {};
  }
}
function addMinute(dateKeyStr: string, m: number) {
  const all = loadMinutes();
  all[dateKeyStr] = (all[dateKeyStr] ?? 0) + m;
  localStorage.setItem('bdj_minutes', JSON.stringify(all));
}

export function loadSessions(): SessionRecord[] {
  try {
    return JSON.parse(localStorage.getItem(SESSIONS) || '[]');
  } catch {
    return [];
  }
}
const MAX_ACCURACY_M = 120; // 이보다 부정확하면 내 위치 표시도 옮기지 않음
const PAINT_ACCURACY_M = 50; // 땅 칠하기는 칸(50m)보다 정확할 때만
const APPROX_M = 500; // 이 이상이 계속되면 '정확한 위치'가 꺼진 것
// GPS 흔들림 무시: 정확할수록 조금만 움직여도 인정
const minMove = (acc?: number) => Math.max(5, Math.min(20, (acc ?? 10) * 0.3));
const MAX_JUMP_M = 250;
const MAX_WALK_SPEED = 4.2;
const MAX_RUN_SPEED = 5.6; // m/s (약 20km/h)
const RUN_STRIDE_M = 1.1; // m/s (약 15km/h) — 이보다 빠르면 차·자전거로 보고 안 칠함 // 순간이동(터널·신호 끊김)은 걸음으로 치지 않음
const FLUSH_STEPS = 10;

function loadLastPos(): Pos {
  try {
    const p = JSON.parse(localStorage.getItem(LAST_POS) || 'null');
    if (p && typeof p.lat === 'number') return { ...p, source: 'default' };
  } catch {
    /* noop */
  }
  return { lat: DEFAULT_CENTER[0], lng: DEFAULT_CENTER[1], source: 'default' };
}

const clearW = (id: string) => (Capacitor.isNativePlatform() ? stopNativeWatch(id) : Geolocation.clearWatch({ id }));

export function useTerritoryTracker(backend: FamilyBackend | null, me: RoleId, countDaily: boolean) {
  const [pos, setPos] = useState<Pos>(loadLastPos);
  const [hasFix, setHasFix] = useState(false);
  const [tracking, setTracking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<(WalkResult & { nonce: number }) | null>(null);
  const [isMoving, setIsMoving] = useState(false);
  const [gps, setGps] = useState<{ acc: number; at: number } | null>(null);
  const [approx, setApprox] = useState(false);
  const approxCount = useRef(0);
  const goodFix = useRef<{ at: number; acc: number } | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [permDenied, setPermDenied] = useState(false);
  const [inVehicle, setInVehicle] = useState(false);
  const [speed, setSpeed] = useState(0); // m/s
  const vehTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const moveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const markMoving = useCallback(() => {
    setIsMoving(true);
    if (moveTimer.current) clearTimeout(moveTimer.current);
    moveTimer.current = setTimeout(() => setIsMoving(false), 2500);
  }, []);

  const [session, setSession] = useState<Session>(emptySession);
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const watchId = useRef<string | null>(null);
  const lastRef = useRef<Pos | null>(null);
  const buffer = useRef<{ tileId: string; steps: number; meters: number } | null>(null);
  const ctx = useRef({ backend, me, countDaily });
  ctx.current = { backend, me, countDaily };

  const flush = useCallback(async () => {
    const b = buffer.current;
    const { backend: be, me: who, countDaily: cd } = ctx.current;
    if (!b || !be || b.steps < 1) return;
    buffer.current = null;
    try {
      const r = await be.walk(who, b.tileId, Math.round(b.steps), Math.round(b.meters), cd);
      setLastResult({ ...r, nonce: Date.now() });
      setSaveError(null);
    } catch (e) {
      console.warn('구역 기록 실패', e);
      // 못 보낸 걸음은 다시 모아 두었다가 다음에 보내기
      const cur = buffer.current as { tileId: string; steps: number; meters: number } | null;
      if (!cur) buffer.current = b;
      else if (cur.tileId === b.tileId) {
        cur.steps += b.steps;
        cur.meters += b.meters;
      }
      setSaveError('인터넷이 약해서 땅 기록을 못 보냈어요. 연결되면 자동으로 다시 보낼게요.');
    }
  }, []);

  const addWalk = useCallback(
    async (tileId: string, steps: number, meters: number) => {
      if (buffer.current && buffer.current.tileId !== tileId) await flush();
      buffer.current ??= { tileId, steps: 0, meters: 0 };
      buffer.current.steps += steps;
      buffer.current.meters += meters;
      if (buffer.current.steps >= FLUSH_STEPS) await flush();
    },
    [flush],
  );

  const handlePosition = useCallback(
    (lat: number, lng: number, acc: number | undefined, source: 'gps' | 'sim', at?: number) => {
      const now = Date.now();
      if (source === 'gps') {
        setGps({ acc: Math.round(acc ?? 0), at: now });
        // '정확한 위치'가 꺼지면 아이폰이 수 km 오차 위치를 줌 → 안내
        approxCount.current = acc && acc >= APPROX_M ? approxCount.current + 1 : 0;
        setApprox(approxCount.current >= 2);
        if (acc && acc > MAX_ACCURACY_M) return;
        // 방금 정확한 위치를 받았는데 흐릿한 위치가 오면 표시를 흔들지 않기
        const g = goodFix.current;
        if (acc && acc > PAINT_ACCURACY_M && g && now - g.at < 20000) return;
        if (acc && acc <= PAINT_ACCURACY_M) goodFix.current = { at: now, acc };
      }
      const p: Pos = { lat, lng, acc, source, t: at && at > 0 ? at : now };
      const last = lastRef.current;
      setPos(p);
      setHasFix(true);
      localStorage.setItem(LAST_POS, JSON.stringify({ lat, lng }));
      if (source === 'gps' && acc && acc > PAINT_ACCURACY_M) return; // 흐릿하면 보여 주기만
      if (!last) {
        lastRef.current = p;
        return;
      }
      const d = haversine(last.lat, last.lng, lat, lng);
      if (source === 'gps' && d < minMove(acc)) return;
      lastRef.current = p;
      if (d > MAX_JUMP_M) return;
      // 차를 타고 가면 걸음·땅으로 치지 않기
      const dt = last.t ? (p.t! - last.t) / 1000 : 0;
      const running = sessionRef.current.state === 'walking' && sessionRef.current.mode === 'run';
      if (dt > 0) setSpeed(d / dt);
      if (source === 'gps' && dt > 0 && d / dt > (running ? MAX_RUN_SPEED : MAX_WALK_SPEED)) {
        setInVehicle(true);
        if (vehTimer.current) clearTimeout(vehTimer.current);
        vehTimer.current = setTimeout(() => setInVehicle(false), 20000);
        return;
      }
      markMoving();
      const tid = tileIdOf(lat, lng);
      const stride = running ? RUN_STRIDE_M : RULES.STRIDE_M;
      if (sessionRef.current.state === 'walking') {
        setSession((x) => {
          const meters = x.meters + d;
          const splits = [...x.splits];
          if (x.mode === 'run' && Math.floor(meters / 1000) > splits.length) {
            splits.push(x.elapsedMs + (x.runningSince ? Date.now() - x.runningSince : 0));
          }
          return {
            ...x,
            meters,
            splits,
            steps: x.steps + d / stride,
            tiles: x.tiles.includes(tid) ? x.tiles : [...x.tiles, tid],
            path: [...x.path, [lat, lng] as [number, number]].slice(-2000),
          };
        });
      }
      addWalk(tid, d / stride, d);
    },
    [addWalk, markMoving],
  );

  /** 현재 위치 한 번 가져오기 (지도 중심 맞추기) */
  const locate = useCallback(async () => {
    try {
      if (Capacitor.isNativePlatform()) await Geolocation.requestPermissions();
      const r = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 10000 });
      const p: Pos = { lat: r.coords.latitude, lng: r.coords.longitude, acc: r.coords.accuracy, source: 'gps' };
      setPos(p);
      setHasFix(true);
      lastRef.current = p;
      localStorage.setItem(LAST_POS, JSON.stringify({ lat: p.lat, lng: p.lng }));
      setError(null);
      return p;
    } catch (e) {
      setPermDenied(true);
      setError('위치를 못 찾았어요. 아이폰 설정 → 개인정보 보호 → 위치 서비스에서 위치 사용을 허용해 주세요.');
      return null;
    }
  }, []);

  /** 산책 모드 시작: 실제 GPS로 걸으며 땅 칠하기 */
  const startWalk = useCallback(async () => {
    if (watchId.current) return;
    try {
      lastRef.current = null;
      if (Capacitor.isNativePlatform()) {
        // 스토어 앱: 화면을 꺼도 계속 기록 (안드로이드는 알림 표시, 아이폰은 파란 표시)
        watchId.current = await startNativeWatch(
          (lat, lng, acc, at) => {
            setPermDenied(false);
            handlePosition(lat, lng, acc, 'gps', at);
          },
          () => setPermDenied(true),
        );
        setTracking(true);
        setError(null);
        return;
      }
      watchId.current = await Geolocation.watchPosition(
        { enableHighAccuracy: true, timeout: 20000, maximumAge: 3000 },
        (p, err) => {
          if (err) {
            const code = (err as { code?: number }).code;
            if (code === 1 || /denied|permission/i.test(String((err as { message?: string }).message ?? ''))) setPermDenied(true);
            return;
          }
          if (!p) return;
          setPermDenied(false);
          handlePosition(p.coords.latitude, p.coords.longitude, p.coords.accuracy, 'gps');
        },
      );
      setTracking(true);
      setError(null);
    } catch {
      setPermDenied(true);
      setError('위치 권한을 허용해야 땅을 칠할 수 있어요.');
    }
  }, [handlePosition]);

  /** 위치 권한 다시 시도 (안내 창의 '다시 확인' 버튼) */
  const retryLocation = useCallback(async () => {
    if (watchId.current) await clearW(watchId.current).catch(() => null);
    watchId.current = null;
    setTracking(false);
    const p = await locate();
    if (p) setPermDenied(false);
    await startWalk();
    return !!p;
  }, [locate, startWalk]);

  // 브라우저가 알려 주는 위치 권한 상태 확인 (거부 → 안내 창)
  useEffect(() => {
    const perms = (navigator as Navigator & { permissions?: Permissions }).permissions;
    if (!perms?.query) return;
    let st: PermissionStatus | null = null;
    perms
      .query({ name: 'geolocation' as PermissionName })
      .then((r) => {
        st = r;
        setPermDenied(r.state === 'denied');
        r.onchange = () => {
          setPermDenied(r.state === 'denied');
          if (r.state === 'granted') startWalk();
        };
      })
      .catch(() => null);
    return () => {
      if (st) st.onchange = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stopWalk = useCallback(async () => {
    if (watchId.current) await clearW(watchId.current);
    watchId.current = null;
    setTracking(false);
    await flush();
  }, [flush]);

  /** 테스트: 조이스틱으로 dx(동), dy(북) 미터 이동 */
  const simMove = useCallback(
    (dx: number, dy: number) => {
      const base = lastRef.current ?? pos;
      const [lat, lng] = offsetMeters(base.lat, base.lng, dx, dy);
      if (!lastRef.current) lastRef.current = { ...base, source: 'sim' };
      handlePosition(lat, lng, 5, 'sim');
    },
    [handlePosition, pos],
  );

  /** 테스트: 타일로 순간이동 후 n걸음 걷기 */
  const simWalkInTile = useCallback(
    async (tileId: string, steps: number) => {
      const [lat, lng] = tileCenter(tileId);
      const p: Pos = { lat, lng, acc: 5, source: 'sim' };
      lastRef.current = p;
      setPos(p);
      setHasFix(true);
      markMoving();
      await flush();
      buffer.current = { tileId, steps, meters: steps * RULES.STRIDE_M };
      await flush();
    },
    [flush, markMoving],
  );

  const markRewarded = useCallback(() => setSession((x) => ({ ...x, rewarded: true })), []);
  const markKmPaid = useCallback((n: number) => setSession((x) => ({ ...x, kmPaid: Math.max(x.kmPaid, n) })), []);

  /** 하단 바: 산책 시작/다시 시작 */
  const startSession = useCallback(async (mode?: 'walk' | 'run') => {
    await startWalk();
    setSession((x) => ({
      ...x,
      mode: x.state === 'idle' ? mode ?? 'walk' : x.mode,
      state: 'walking',
      startedAt: x.startedAt || Date.now(),
      runningSince: Date.now(),
      path: x.path.length ? x.path : lastRef.current ? [[lastRef.current.lat, lastRef.current.lng]] : [],
    }));
  }, [startWalk]);

  /** 일시정지 */
  const pauseSession = useCallback(async () => {
    await flush();
    setSession((x) => ({ ...x, state: 'paused', elapsedMs: x.elapsedMs + (x.runningSince ? Date.now() - x.runningSince : 0), runningSince: null }));
  }, [flush]);

  /** 종료 → 기록 저장 */
  const finishSession = useCallback(async () => {
    await flush();
    const x = sessionRef.current;
    const durationMs = x.elapsedMs + (x.runningSince ? Date.now() - x.runningSince : 0);
    if (x.meters > 5 || durationMs > 30_000) {
      const rec: SessionRecord = { id: String(Date.now()), startedAt: x.startedAt, durationMs, meters: Math.round(x.meters), steps: Math.round(x.steps), tiles: x.tiles.length, me: ctx.current.me, mode: x.mode, splits: x.splits };
      localStorage.setItem(SESSIONS, JSON.stringify([rec, ...loadSessions()].slice(0, 100)));
    }
    setSession(emptySession());
  }, [flush]);

  // 앱을 열어 두면 항상 GPS로 땅 칠하기 (산책 바는 기록용)
  useEffect(() => {
    startWalk();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 걷는 중 1분마다 오늘 걸은 시간 +1 (주간 챌린지용)
  useEffect(() => {
    if (session.state !== 'walking') return;
    const t = setInterval(() => {
      const d = new Date();
      addMinute(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, 1);
    }, 60_000);
    return () => clearInterval(t);
  }, [session.state]);

  // 산책 중에는 화면이 꺼지지 않게 (화면이 꺼지면 아이폰이 GPS를 멈춰요)
  useEffect(() => {
    if (session.state !== 'walking') return;
    let lock: { release: () => Promise<void> } | null = null;
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } };
    const get = () => nav.wakeLock?.request('screen').then((l) => (lock = l)).catch(() => null);
    get();
    const onVis = () => document.visibilityState === 'visible' && get();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      lock?.release().catch(() => null);
    };
  }, [session.state]);

  useEffect(() => {
    const t = setInterval(flush, 5000);
    return () => {
      clearInterval(t);
      if (watchId.current) clearW(watchId.current);
    };
  }, [flush]);

  return {
    pos,
    hasFix,
    currentTileId: tileIdOf(pos.lat, pos.lng),
    tracking,
    error,
    gps,
    approx,
    saveError,
    permDenied,
    retryLocation,
    inVehicle,
    lastResult,
    isMoving,
    session,
    markRewarded,
    markKmPaid,
    speed,
    startSession,
    pauseSession,
    finishSession,
    locate,
    startWalk,
    stopWalk,
    simMove,
    simWalkInTile,
  };
}

export type Tracker = ReturnType<typeof useTerritoryTracker>;
