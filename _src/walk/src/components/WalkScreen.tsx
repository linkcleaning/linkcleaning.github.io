// ───────────────────────────────────────────────
// 걷는 중 화면 (전체 지도)
//  · 캐릭터가 지도 위를 걸어가고, 지나온 길이 선으로 그려짐
//  · 길 주변에 코인이 떠 있고, 가까이 가면 줍기 (+1~3)
//  · 아래 카드: 거리 · 걸음 · N분째 걷는 중 · 일시정지/다시 걷기/종료
// ───────────────────────────────────────────────
import L from 'leaflet';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, Crosshair, Footprints, Gift, Pause, Play, Square } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MapContainer, Marker, Polyline, useMap } from 'react-leaflet';
import { useFamily } from '../hooks/useFamily';
import type { Tracker } from '../hooks/useTerritoryTracker';
import { dateKey, emptyDay, josa, RUN_KM_COINS } from '../lib/game';
import { haversine, offsetMeters } from '../lib/grid';
import { itemOf } from '../lib/items';
import { pawSvg } from '../lib/paws';
import { Look, roleOf } from '../lib/types';
import { AnimalDoll } from './AnimalDoll';
import { withDoll } from '../lib/doll';
import { BaseTiles, GridLayer, SpotLayer, ViewWatcher, mapAlive } from './TerritoryMapScreen';
import { fmtDist, useNearestSpot } from './Treasure';
import { WalkProgressLine } from './WalkCount';
import { SpawnLayer, useSpawns } from './Dex';
import { AR_NEAR_M, SPECIES_BY_ID, type Spawn } from '../lib/monsters';

const COIN_PICK_M = 25;
const COIN_DAILY_MAX = 30;

function walkerIcon(look: Look, walking: boolean, running = false) {
  const svg = renderToStaticMarkup(<AnimalDoll look={withDoll(look)} />);
  return L.divIcon({
    className: 'bdj-walker',
    html: `<div class="bdj-walker-in ${walking ? (running ? 'go run' : 'go') : ''}">${svg}</div><span class="bdj-walker-shadow"></span>`,
    iconSize: [46, 54],
    iconAnchor: [23, 51],
  });
}

const coinIcon = L.divIcon({
  className: 'bdj-coinpin',
  html: `<div class="bdj-coinpin-in"><span></span></div>`,
  iconSize: [30, 38],
  iconAnchor: [15, 36],
});

function Follow({ lat, lng, on }: { lat: number; lng: number; on: boolean }) {
  const map = useMap();
  useEffect(() => {
    if (on && mapAlive(map)) map.panTo([lat, lng], { animate: true });
  }, [lat, lng, on, map]);
  useEffect(() => {
    const t = setTimeout(() => mapAlive(map) && map.invalidateSize(), 60);
    return () => {
      clearTimeout(t);
      if (mapAlive(map)) map.stop();
    };
  }, [map]);
  return null;
}

/** 지나온 길을 따라 12m마다 발자국 도장 (왼발·오른발 번갈아) */
function stampsAlong(path: [number, number][], every = 12): { lat: number; lng: number; deg: number; left: boolean }[] {
  const out: { lat: number; lng: number; deg: number; left: boolean }[] = [];
  let carry = 0;
  let left = true;
  for (let i = 1; i < path.length; i++) {
    const [a1, b1] = path[i - 1];
    const [a2, b2] = path[i];
    const seg = haversine(a1, b1, a2, b2);
    if (seg < 0.5) continue;
    const dy = (a2 - a1) * 111320;
    const dx = (b2 - b1) * 111320 * Math.cos((a1 * Math.PI) / 180);
    const deg = (Math.atan2(dx, dy) * 180) / Math.PI; // 북쪽 0도, 시계 방향
    let d = every - carry;
    while (d <= seg) {
      const f = d / seg;
      const side = left ? -1.6 : 1.6; // 옆으로 살짝 벌려 찍기
      const px = dx / seg, py = dy / seg;
      const [la, ln] = offsetMeters(a1 + (a2 - a1) * f, b1 + (b2 - b1) * f, py * side, -px * side);
      out.push({ lat: la, lng: ln, deg, left });
      left = !left;
      d += every;
    }
    carry = seg - (d - every);
  }
  return out.slice(-220);
}

const stampCache = new Map<string, L.DivIcon>();
function stampIcon(style: string, color: string, deg: number) {
  const k = `${style}|${color}|${Math.round(deg / 10) * 10}`;
  if (!stampCache.has(k))
    stampCache.set(
      k,
      L.divIcon({
        className: 'bdj-stamp',
        html: `<div style="transform:rotate(${Math.round(deg / 10) * 10}deg)">${pawSvg(style, color, 17)}</div>`,
        iconSize: [17, 17],
        iconAnchor: [8, 8],
      }),
    );
  return stampCache.get(k)!;
}

function fmtPace(ms: number) {
  const sec = Math.round(ms / 1000);
  return `${Math.floor(sec / 60)}'${String(sec % 60).padStart(2, '0')}"`;
}

/** 1km에 걸린 시간 (평균 페이스) */
function pace(ms: number, meters: number) {
  if (meters < 50) return `-'--"`;
  return fmtPace((ms / meters) * 1000);
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-mist px-1 py-2">
      <div className="text-[10px] font-bold text-sub">{label}</div>
      <div className="text-[16px] font-black tabular-nums text-ink">{value}</div>
    </div>
  );
}

type CoinSpot = { id: string; lat: number; lng: number; value: number };

function todayCoins() {
  try {
    const o = JSON.parse(localStorage.getItem('bdj_walkcoins') || '{}');
    return o[dateKey()] ?? 0;
  } catch {
    return 0;
  }
}
function addTodayCoins(n: number) {
  const o = { [dateKey()]: todayCoins() + n };
  localStorage.setItem('bdj_walkcoins', JSON.stringify(o));
}

export default function WalkScreen({ open, onClose, tracker, onSpawn }: { open: boolean; onClose: () => void; tracker: Tracker; onSpawn: (s: Spawn, d: number) => void }) {
  return <AnimatePresence>{open && <Walk onClose={onClose} tracker={tracker} onSpawn={onSpawn} />}</AnimatePresence>;
}

function Walk({ onClose, tracker, onSpawn }: { onClose: () => void; tracker: Tracker; onSpawn: (s: Spawn, d: number) => void }) {
  const { snap, me, backend } = useFamily();
  const [follow, setFollow] = useState(true);
  const [view, setView] = useState<{ b: L.LatLngBounds; z: number } | null>(null);
  const [coins, setCoins] = useState<CoinSpot[]>([]);
  const [pop, setPop] = useState<string | null>(null);
  const [, tick] = useState(0);
  const s = tracker.session;
  const walking = s.state === 'walking';
  const pos = tracker.pos;
  const my = snap?.members[me];

  useEffect(() => {
    const t = setInterval(() => tick((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, []);

  // 코인 뿌리기: 내 주변 40~110m에 3개 (하루 30코인까지)
  useEffect(() => {
    if (!walking || !tracker.hasFix || coins.length >= 3 || todayCoins() >= COIN_DAILY_MAX) return;
    const add: CoinSpot[] = [];
    for (let i = coins.length; i < 3; i++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = 40 + Math.random() * 70;
      const [la, ln] = offsetMeters(pos.lat, pos.lng, Math.cos(ang) * dist, Math.sin(ang) * dist);
      add.push({ id: `${Date.now()}_${i}`, lat: la, lng: ln, value: 1 + Math.floor(Math.random() * 3) });
    }
    setCoins((c) => [...c, ...add]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [walking, tracker.hasFix, coins.length]);

  // 코인 줍기
  useEffect(() => {
    if (!walking || !backend) return;
    const near = coins.find((c) => haversine(c.lat, c.lng, pos.lat, pos.lng) <= COIN_PICK_M);
    if (!near) return;
    setCoins((c) => c.filter((x) => x.id !== near.id));
    addTodayCoins(near.value);
    backend.addCoins(me, near.value).catch(() => null);
    setPop(`+${near.value} 코인!`);
    setTimeout(() => setPop(null), 1500);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pos.lat, pos.lng, walking]);

  // 너무 멀어진 코인은 새로 뿌리기
  useEffect(() => {
    setCoins((c) => c.filter((x) => haversine(x.lat, x.lng, pos.lat, pos.lng) < 400));
  }, [pos.lat, pos.lng]);

  const ms = s.elapsedMs + (s.runningSince ? Date.now() - s.runningSince : 0);
  const mins = Math.floor(ms / 60000);
  const dist = s.meters >= 1000 ? `${(s.meters / 1000).toFixed(2)}km` : `${Math.round(s.meters)}m`;
  const todaySteps = my ? (my.daily[dateKey()] ?? emptyDay()).steps : 0;
  const fiveDone = ms >= 5 * 60000 || todaySteps >= 500;
  const icon = useMemo(() => (my ? walkerIcon(my.look, walking && tracker.isMoving, s.mode === 'run') : null), [my, walking, tracker.isMoving, s.mode]);
  const color = roleOf(me).color;
  const foot = my ? itemOf(my.look.foot, 'foot') : null;
  const footColor = foot && foot.id !== 'f_human' ? foot.c1 : color;
  const stamps = useMemo(() => stampsAlong(s.path, 18), [s.path]);
  const near = useNearestSpot(pos.lat, pos.lng);
  const run = s.mode === 'run';
  const spawns = useSpawns(pos.lat, pos.lng);
  const nearSpawn = spawns.find((x) => x.d <= AR_NEAR_M) ?? null;
  const nearText = near && near.d < 1500 ? `${near.spot.emoji} 보물 ${near.spot.name}까지 ${fmtDist(near.d)} · +${near.spot.coins}` : null;

  if (!snap || !my || !icon || !foot) return null;

  return (
    <motion.div className="fixed inset-0 z-[1700] mx-auto max-w-md bg-paper" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 40 }}>
      <MapContainer center={[pos.lat, pos.lng]} zoom={17} minZoom={12} maxZoom={19} zoomControl={false} className="h-full w-full">
        <BaseTiles />
        <ViewWatcher onChange={(b, z) => setView({ b, z })} onDrag={() => setFollow(false)} />
        <Follow lat={pos.lat} lng={pos.lng} on={follow} />
        {view && <GridLayer snap={snap} view={view} me={me} focus={null} currentTileId={tracker.currentTileId} testMode={false} onTileClick={() => null} />}
        {s.path.length > 1 && (
          <>
            <Polyline positions={s.path} pathOptions={{ color: footColor, weight: 14, opacity: 0.18, lineCap: 'round', lineJoin: 'round' }} />
            {stamps.map((p, i) => (
              <Marker key={i} position={[p.lat, p.lng]} icon={stampIcon(foot.style, footColor, p.deg)} interactive={false} />
            ))}
          </>
        )}
        <SpotLayer snap={snap} me={me} />
        <SpawnLayer list={spawns} onOpen={onSpawn} />
        {coins.map((c) => (
          <Marker key={c.id} position={[c.lat, c.lng]} icon={coinIcon} interactive={false} />
        ))}
        <Marker position={[pos.lat, pos.lng]} icon={icon} zIndexOffset={2000} interactive={false} />
      </MapContainer>

      {/* 위: 뒤로 · 안내 띠 */}
      <div className="safe-top pointer-events-none absolute inset-x-0 top-0 z-[1000] flex items-center gap-2.5 px-4 pt-3">
        <button onClick={onClose} className="pointer-events-auto flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-2xl border-[1.5px] border-line bg-paper text-ink shadow-card" aria-label="뒤로">
          <ChevronLeft size={22} />
        </button>
        <div className={`flex min-w-0 flex-1 items-center gap-2 whitespace-nowrap rounded-2xl border-[1.5px] px-3.5 py-2.5 text-[13px] font-bold shadow-card ${tracker.inVehicle ? 'border-[#F5C2C2] bg-[#FFF1F1] text-[#C53030]' : 'border-[#EED9A6] bg-[#FFF8E6] text-ink'}`}>
          {tracker.inVehicle ? (
            '🚗 차로 이동 중엔 땅이 안 칠해져요'
          ) : run && s.state !== 'idle' ? (
            <span className="truncate">🏃 달리기 중 · 1km마다 +{RUN_KM_COINS}코인</span>
          ) : nearText ? (
            <span className="truncate">{nearText}</span>
          ) : fiveDone ? (
            <>
              <Gift size={16} className="shrink-0 text-gold-deep" /> 오늘 챌린지 완료! 홈에서 선물 받기
            </>
          ) : (
            <>
              <Gift size={16} className="shrink-0 text-gold-deep" /> 5분 이상 걸으면 선물을 받아요!
            </>
          )}
        </div>
      </div>

      {/* 코인 주웠을 때 */}
      <AnimatePresence>
        {pop && (
          <motion.div className="pointer-events-none absolute inset-x-0 top-[38%] z-[1100] flex justify-center" initial={{ y: 10, opacity: 0, scale: 0.8 }} animate={{ y: -20, opacity: 1, scale: 1.1 }} exit={{ opacity: 0, y: -50 }}>
            <span className="rounded-full bg-gold px-5 py-2 text-[20px] font-black text-white shadow-pop">🪙 {pop}</span>
          </motion.div>
        )}
      </AnimatePresence>


      {nearSpawn && (
        <button
          onClick={() => onSpawn(nearSpawn.s, nearSpawn.d)}
          className="absolute inset-x-0 z-[1050] mx-auto flex w-fit items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-[14px] font-extrabold text-white shadow-pop"
          style={{ bottom: '220px' }}
        >
          📷 {nearSpawn.s.kind === 'chest' ? '보물상자가' : josa(SPECIES_BY_ID[nearSpawn.s.species!].name)} 근처에! 카메라로 보기
        </button>
      )}

      {/* 내 위치 */}
      <button
        onClick={() => setFollow(true)}
        className={`absolute bottom-[200px] right-4 z-[1000] flex h-12 w-12 items-center justify-center rounded-2xl border-[1.5px] border-line shadow-card ${follow ? 'bg-paper text-mint-deep' : 'bg-paper text-sub'}`}
        aria-label="내 위치로"
      >
        <Crosshair size={21} />
      </button>

      {/* 아래 카드 */}
      <div className="safe-bottom absolute inset-x-0 bottom-0 z-[1000] px-4 pb-4">
        <div className="rounded-[24px] bg-paper px-5 pb-4 pt-4 shadow-[0_-6px_30px_-12px_rgba(31,36,48,0.25)]">
          {s.state === 'idle' ? (
            <>
              <div className="text-[18px] font-extrabold text-ink">무엇을 할까요?</div>
              <p className="mt-0.5 text-[12px] text-sub">걸어도, 달려도 지나간 칸이 내 땅이 돼요</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button onClick={() => tracker.startSession('walk')} className="flex flex-col items-center gap-0.5 rounded-2xl bg-[#05A85B] py-3.5 text-white active:scale-[0.98]">
                  <span className="text-[26px] leading-none">🚶</span>
                  <span className="text-[16px] font-extrabold">걷기 시작</span>
                  <span className="text-[11px] font-semibold opacity-80">5분·200m마다 횟수 보상</span>
                </button>
                <button onClick={() => tracker.startSession('run')} className="flex flex-col items-center gap-0.5 rounded-2xl bg-[#F97316] py-3.5 text-white active:scale-[0.98]">
                  <span className="text-[26px] leading-none">🏃</span>
                  <span className="text-[16px] font-extrabold">달리기 시작</span>
                  <span className="text-[11px] font-semibold opacity-80">1km마다 +{RUN_KM_COINS}코인</span>
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-start justify-between">
                <div className="text-[34px] font-black leading-none tracking-tight text-ink">{run ? `${(s.meters / 1000).toFixed(2)}km` : dist}</div>
                <div className="mt-1.5 text-[14px] font-bold" style={{ color: run ? '#EA580C' : '#1F2430' }}>
                  {s.state === 'paused' ? '일시정지 중' : `${mins < 1 ? 1 : mins + 1}분째 ${run ? '달리는' : '걷는'} 중`}
                </div>
              </div>
              {run ? (
                <>
                  <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                    <Stat label="평균 페이스" value={pace(ms, s.meters)} />
                    <Stat label="지금 속도" value={`${(tracker.speed * 3.6).toFixed(1)}km/h`} />
                    <Stat label="걸음" value={Math.round(s.steps).toLocaleString()} />
                  </div>
                  {s.splits.length > 0 && (
                    <div className="no-scrollbar mt-2 flex gap-1.5 overflow-x-auto">
                      {s.splits.map((t, i) => (
                        <span key={i} className="shrink-0 rounded-full bg-[#FFEDD5] px-2.5 py-1 text-[11px] font-bold text-[#C2410C]">
                          {i + 1}km {fmtPace(t - (s.splits[i - 1] ?? 0))}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="mt-2">
                    <div className="flex justify-between text-[12px] font-semibold text-sub">
                      <span>다음 1km까지 {Math.max(0, Math.round(1000 - (s.meters % 1000)))}m</span>
                      <span className="font-extrabold text-gold-deep">+{RUN_KM_COINS}</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-mist">
                      <div className="h-full rounded-full bg-[#F97316] transition-all" style={{ width: `${((s.meters % 1000) / 1000) * 100}%` }} />
                    </div>
                  </div>
                </>
              ) : (
                <div className="mt-2 flex items-center gap-1.5 text-[18px] font-extrabold text-ink">
                  <Footprints size={18} /> {Math.round(s.steps).toLocaleString()}걸음
                  <span className="ml-auto text-[12px] font-bold" style={{ color }}>
                    지나간 칸 {s.tiles.length}
                  </span>
                </div>
              )}
              <WalkProgressLine tracker={tracker} />
              {s.state === 'walking' ? (
                <button onClick={tracker.pauseSession} className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-[16px] font-extrabold text-white active:scale-[0.98]" style={{ background: run ? '#F97316' : '#05A85B' }}>
                  <Pause size={17} fill="white" /> 일시정지
                </button>
              ) : (
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={async () => {
                      await tracker.finishSession();
                      onClose();
                    }}
                    className="flex items-center justify-center gap-1.5 rounded-2xl bg-mist px-5 py-3 text-[15px] font-bold text-ink"
                  >
                    <Square size={16} fill="currentColor" /> 종료
                  </button>
                  <button onClick={() => tracker.startSession()} className="flex flex-1 items-center justify-center gap-2 rounded-2xl py-3 text-[16px] font-extrabold text-white" style={{ background: run ? '#F97316' : '#05A85B' }}>
                    <Play size={17} fill="white" /> {run ? '다시 달리기' : '다시 걷기'}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </motion.div>
  );
}
