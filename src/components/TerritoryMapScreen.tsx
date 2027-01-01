// ───────────────────────────────────────────────
// 발자국 지도: 100m 격자 땅따먹기
//  · Leaflet + OpenStreetMap(CARTO 파스텔 타일, API 키 불필요)
//  · 가족별 색 칠하기 · 발자국 + 점령자 미니 아바타 표시
//  · 상단 가족 대결 게이지 · 앱을 켜고 걸으면 자동으로 칠해짐 (조이스틱은 '혼자 연습 모드'에서만)
// ───────────────────────────────────────────────
import L from 'leaflet';
import { AnimatePresence, motion } from 'framer-motion';
import { Crosshair, Gamepad2, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Circle, MapContainer, Marker, Rectangle, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { useFamily } from '../hooks/useFamily';
import type { Tracker } from '../hooks/useTerritoryTracker';
import { josa, sortedMembers, spotClaimed, tileCounts } from '../lib/game';
import type { Spot } from '../lib/spots';
import { spotIcon, useAllSpots } from './Treasure';
import { SpawnLayer, useSpawns } from './Dex';
import { AR_NEAR_M, SPECIES_BY_ID, type Spawn } from '../lib/monsters';
import { tileBounds, tileCenter, tilesInBounds } from '../lib/grid';
import { renderToStaticMarkup } from 'react-dom/server';
import { itemOf } from '../lib/items';
import { pawSvg } from '../lib/paws';
import { Look, RoleId, roleOf, RULES, Snapshot } from '../lib/types';
import { HeadSvg, MiniAvatar } from './CharacterAvatar';

const headCache = new Map<string, string>();
function headHtml(look: Look) {
  const k = JSON.stringify(look);
  if (!headCache.has(k)) headCache.set(k, renderToStaticMarkup(<HeadSvg look={look} />).replace(/drop-shadow\([^)]*\)\)?/g, ''));
  return headCache.get(k)!;
}

const iconCache = new Map<string, L.DivIcon>();
function ownerIcon(role: RoleId, look: Look) {
  const key = role + JSON.stringify(look);
  if (!iconCache.has(key)) {
    const r = roleOf(role);
    iconCache.set(
      key,
      L.divIcon({
        className: 'bdj-owner',
        html: `<div class="bdj-owner-in" style="--c:${r.color};--s:${r.soft}"><span class="e">${headHtml(look)}</span><span class="f">${pawSvg(itemOf(look.foot, 'foot').style, look.foot && look.foot !== 'f_human' ? itemOf(look.foot, 'foot').c1 : r.color, 11)}</span></div>`,
        iconSize: [26, 26],
        iconAnchor: [13, 13],
      }),
    );
  }
  return iconCache.get(key)!;
}

function meIcon(role: RoleId, look: Look, moving: boolean) {
  const r = roleOf(role);
  return L.divIcon({
    className: 'bdj-me',
    html: `<div class="bdj-me-in ${moving ? 'moving' : ''}" style="--c:${r.color};--s:${r.soft}"><span class="pulse"></span><span class="face">${headHtml(look)}</span></div>`,
    iconSize: [48, 48],
    iconAnchor: [24, 40],
  });
}

/** 지도가 이미 닫혔으면(화면 전환·걷기 종료) 지도 명령을 건너뜀 — '_leaflet_pos' 오류 방지 */
export function mapAlive(map: L.Map): boolean {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const m = map as any;
  return !!(m && m._mapPane && m._container && m._container.isConnected);
}

export function ViewWatcher({ onChange, onDrag }: { onChange: (b: L.LatLngBounds, z: number) => void; onDrag: () => void }) {
  const cb = useRef(onChange);
  cb.current = onChange;
  const map = useMapEvents({
    dragstart: onDrag,
    moveend: () => mapAlive(map) && cb.current(map.getBounds(), map.getZoom()),
    zoomend: () => mapAlive(map) && cb.current(map.getBounds(), map.getZoom()),
  });
  useEffect(() => {
    cb.current(map.getBounds(), map.getZoom());
    // 탭 전환 직후 지도 크기 재계산
    const t = setTimeout(() => mapAlive(map) && map.invalidateSize(), 50);
    return () => {
      clearTimeout(t);
      if (mapAlive(map)) map.stop(); // 움직이던 지도 애니메이션 정지
    };
  }, [map]);
  return null;
}

function Follow({ lat, lng, follow }: { lat: number; lng: number; follow: boolean }) {
  const map = useMap();
  useEffect(() => {
    if (follow && mapAlive(map)) map.panTo([lat, lng], { animate: true });
  }, [lat, lng, follow, map]);
  return null;
}

export default function TerritoryMapScreen({ tracker, focus, setFocus, onGuide, onTreasure, spotFocus, onSpawn }: { tracker: Tracker; focus: RoleId | null; setFocus: (id: RoleId | null) => void; onGuide: () => void; onTreasure: () => void; spotFocus: { spot: Spot; n: number } | null; onSpawn: (s: Spawn, d: number) => void }) {
  const { snap, me, backend } = useFamily();
  const [view, setView] = useState<{ b: L.LatLngBounds; z: number } | null>(null);
  const [testMode, setTestMode] = useState(false);
  const [follow, setFollow] = useState(true);
  const [toast, setToast] = useState<{ text: string; color: string } | null>(null);
  const spawns = useSpawns(tracker.pos.lat, tracker.pos.lng);
  const nearSpawn = spawns.find((x) => x.d <= AR_NEAR_M) ?? null;
  const onView = useMemo(() => (b: L.LatLngBounds, z: number) => setView({ b, z }), []);

  // 결과 토스트
  useEffect(() => {
    const r = tracker.lastResult;
    if (!r || !snap) return;
    if (r.outcome === 'claimed') setToast({ text: `🚩 새 구역 점령! +${r.coins}🪙`, color: roleOf(me).color });
    else if (r.outcome === 'stolen') setToast({ text: `⚔️ ${snap.members[r.victim!]?.name} 구역 뺏기 성공! +${r.coins}🪙`, color: '#F59E0B' });
    else return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tracker.lastResult?.nonce]);

  // 처음 들어오면 현재 위치 한 번 잡기
  useEffect(() => {
    if (!tracker.hasFix) tracker.locate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!snap) return null;
  const counts = tileCounts(snap);
  const cur = snap.tiles[tracker.currentTileId];
  const curProgress = cur?.owner === me ? null : { p: cur?.progress[me] ?? 0, need: cur?.owner ? RULES.STEAL_STEPS : RULES.CLAIM_STEPS, owner: cur?.owner ?? null };

  return (
    <div className="relative h-full w-full bg-cloud">
      <MapContainer center={[tracker.pos.lat, tracker.pos.lng]} zoom={17} minZoom={7} maxZoom={19} zoomControl={false} attributionControl className="h-full w-full">
        <BaseTiles />
        <ViewWatcher onChange={onView} onDrag={() => setFollow(false)} />
        <ZoomScale />
        <Follow lat={tracker.pos.lat} lng={tracker.pos.lng} follow={follow && !focus} />
        {focus && <FocusFit snap={snap} focus={focus} />}
        <SpotLayer snap={snap} me={me} />
        <SpawnLayer list={spawns} onOpen={onSpawn} />
        {spotFocus && <FlyTo key={spotFocus.n} lat={spotFocus.spot.lat} lng={spotFocus.spot.lng} onDone={() => setFollow(false)} />}
        {view && <GridLayer snap={snap} view={view} me={me} focus={focus} currentTileId={tracker.currentTileId} testMode={testMode} onTileClick={(id) => tracker.simWalkInTile(id, 25)} />}
        {tracker.pos.source === 'gps' && (tracker.pos.acc ?? 0) > 15 && (
          <Circle center={[tracker.pos.lat, tracker.pos.lng]} radius={tracker.pos.acc!} pathOptions={{ color: '#3B82F6', weight: 1, opacity: 0.5, fillColor: '#3B82F6', fillOpacity: 0.08 }} interactive={false} />
        )}
        <Marker position={[tracker.pos.lat, tracker.pos.lng]} icon={meIcon(me, snap.members[me].look, tracker.isMoving)} zIndexOffset={1000} interactive={false} />
      </MapContainer>

      {/* 상단 대결 게이지 */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-[1000] p-3">
        <BattleGauge snap={snap} counts={counts} me={me} onPick={(id) => { setFollow(false); setFocus(id); }} />
        {focus && (
          <div className="pointer-events-auto mt-2 flex items-center gap-2.5 rounded-full bg-paper/95 py-1.5 pl-1.5 pr-2 shadow-card">
            <MiniAvatar member={focus} look={snap.members[focus]?.look} size={32} />
            <span className="flex-1 text-[14px] font-bold text-ink">
              {focus === me ? '내' : `${snap.members[focus]?.name}의`} 땅 <b style={{ color: roleOf(focus).color }}>{counts[focus] ?? 0}칸</b>
              {!counts[focus] && <span className="ml-1 text-[12px] font-semibold text-sub">아직 없어요</span>}
            </span>
            <button onClick={() => { setFocus(null); setFollow(true); }} className="rounded-full bg-mist px-3 py-1.5 text-[12px] font-bold text-sub">
              전체 보기
            </button>
          </div>
        )}
      </div>

      {/* 오른쪽 버튼 */}
      <div className={`absolute right-3 ${focus ? 'top-[200px]' : 'top-[150px]'} z-[1000] flex flex-col gap-2`}>
        <button
          onClick={async () => {
            setFollow(true);
            await tracker.locate();
          }}
          className={`rounded-2xl p-3 shadow-card ${follow ? 'bg-mint text-white' : 'bg-paper text-ink'}`}
          aria-label="내 위치"
        >
          <Crosshair size={18} />
        </button>
        <button onClick={onTreasure} className="rounded-2xl bg-[#FFF1C9] p-3 text-[18px] leading-none shadow-card" aria-label="보물 지도">
          🎁
        </button>
        {backend?.mode === 'local' && (
        <button onClick={() => setTestMode((v) => !v)} className={`rounded-2xl p-3 shadow-card ${testMode ? 'bg-gold text-white' : 'bg-paper text-ink'}`} aria-label="테스트 모드">
          <Gamepad2 size={18} />
        </button>
        )}
      </div>

      {/* 토스트 */}
      <AnimatePresence>
        {toast && (
          <div className="pointer-events-none absolute inset-x-0 top-[150px] z-[1100] flex justify-center">
            <motion.div
              initial={{ y: -20, opacity: 0, scale: 0.9 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ opacity: 0, y: -10 }}
              className="whitespace-nowrap rounded-full px-5 py-2.5 text-[16px] font-extrabold text-white shadow-pop"
              style={{ background: toast.color }}
            >
              {toast.text}
            </motion.div>
          </div>
        )}
      </AnimatePresence>


      {nearSpawn && (
        <button
          onClick={() => onSpawn(nearSpawn.s, nearSpawn.d)}
          className="absolute inset-x-0 z-[1050] mx-auto flex w-fit items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-[14px] font-extrabold text-white shadow-pop"
          style={{ bottom: '170px' }}
        >
          📷 {nearSpawn.s.kind === 'chest' ? '보물상자가' : josa(SPECIES_BY_ID[nearSpawn.s.species!].name)} 근처에! 카메라로 보기
        </button>
      )}

      {/* 하단 패널 */}
      <div className="absolute inset-x-0 bottom-0 z-[1000] p-3">
        {tracker.saveError && <div className="mb-2 rounded-2xl bg-paper/95 px-4 py-2 text-[12px] font-semibold text-[#C27C05] shadow-card">{tracker.saveError}</div>}
        {tracker.approx && !tracker.permDenied && !testMode && (
          <button onClick={onGuide} className="mb-2 w-full rounded-2xl bg-paper/95 px-4 py-2.5 text-left text-[13px] font-semibold text-[#E11D48] shadow-card">
            📍 '정확한 위치'가 꺼져 있어서 내 위치가 크게 빗나가요 · 켜는 방법 보기
          </button>
        )}
        {tracker.permDenied && !testMode && (
          <button onClick={onGuide} className="mb-2 w-full rounded-2xl bg-paper/95 px-4 py-2.5 text-left text-[13px] font-semibold text-[#E11D48] shadow-card">
            📍 위치가 꺼져 있어요 · 눌러서 켜는 방법 보기
          </button>
        )}
        <div className="flex items-end gap-3">
          <div className="flex-1 rounded-[24px] bg-paper/95 p-3.5 shadow-card backdrop-blur">
            <div className="flex items-center justify-between text-[13px]">
              <span className="font-bold text-ink">
                {cur?.owner ? (cur.owner === me ? '🟢 내 구역' : `🚩 ${snap.members[cur.owner].name} 구역`) : '⬜ 빈 구역'}
              </span>
              <button onClick={onGuide}>
                <GpsBadge gps={tracker.gps} />
              </button>
            </div>
            {curProgress && (
              <div className="mt-2">
                <div className="h-2 overflow-hidden rounded-full bg-cloud">
                  <motion.div
                    className="h-full rounded-full"
                    style={{ background: curProgress.owner ? '#F59E0B' : roleOf(me).color }}
                    animate={{ width: `${Math.min(100, (curProgress.p / curProgress.need) * 100)}%` }}
                  />
                </div>
                <div className="mt-1 text-[11px] text-sub">
                  {curProgress.owner ? '뺏기' : '점령'}까지 {Math.max(0, curProgress.need - curProgress.p)}걸음
                </div>
              </div>
            )}
            <p className="mt-2 text-[12px] text-sub">👣 앱을 켜 두고 걸으면 지나간 칸이 자동으로 칠해져요</p>
            <div className="mt-2 flex gap-2">
              {testMode && (
                <button onClick={() => tracker.simWalkInTile(tracker.currentTileId, 100)} className="rounded-2xl bg-gold px-3.5 py-3 text-[14px] font-bold text-white active:scale-95">
                  +100걸음
                </button>
              )}
            </div>
            {testMode && (
              <div className="mt-2 flex items-center justify-between text-[11px] text-sub">
                <span>테스트: 조이스틱으로 이동 · 칸 누르면 25걸음</span>
                {backend?.seedAround && (
                  <button onClick={() => backend.seedAround!(tracker.pos.lat, tracker.pos.lng)} className="flex items-center gap-1 font-bold text-gold-deep">
                    <Sparkles size={12} /> 주변에 가족 땅 깔기
                  </button>
                )}
              </div>
            )}
          </div>
          {testMode && (
            <Joystick
              onMove={(dx, dy) => {
                setFollow(true);
                tracker.simMove(dx, dy);
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}

export function GpsBadge({ gps }: { gps: { acc: number; at: number } | null }) {
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((x) => x + 1), 3000);
    return () => clearInterval(t);
  }, []);
  if (!gps) return <span className="text-[11px] font-semibold text-sub">📡 GPS 찾는 중…</span>;
  const ago = Math.round((Date.now() - gps.at) / 1000);
  const good = gps.acc <= 30;
  const ok = gps.acc <= 50;
  return (
    <span className={`text-[11px] font-bold ${good ? 'text-mint-deep' : ok ? 'text-gold-deep' : 'text-[#E5484D]'}`}>
      📡 ±{gps.acc}m{ago > 15 ? ` · ${ago}초 전` : ''}
      {!ok && (gps.acc >= 500 ? " · '정확한 위치' 꺼짐" : ' · 흐릿해서 칠하기 멈춤')}
    </span>
  );
}

// ── 바탕 지도: CARTO(연한 톤) → 안 되면 OpenStreetMap 으로 자동 전환 ──
const TILE_SOURCES = [
  {
    // OpenStreetMap 기본 지도 (열쇠 필요 없음)
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    subdomains: 'abc',
  },
  {
    // 예비: Esri 거리 지도 (열쇠 필요 없음)
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri',
    subdomains: 'abc',
  },
];

export function BaseTiles() {
  const [src, setSrc] = useState(() => Number(localStorage.getItem('bdj_tiles2') || 0) % TILE_SOURCES.length);
  const errors = useRef(0);
  const loaded = useRef(0);
  const t = TILE_SOURCES[src];
  return (
    <TileLayer
      key={src}
      url={t.url}
      attribution={t.attribution}
      subdomains={t.subdomains}
      maxZoom={19}
      opacity={0.72}
      eventHandlers={{
        tileload: () => {
          loaded.current++;
        },
        tileerror: () => {
          errors.current++;
          if (errors.current >= 4 && loaded.current === 0 && src < TILE_SOURCES.length - 1) {
            errors.current = 0;
            localStorage.setItem('bdj_tiles2', String(src + 1));
            setSrc(src + 1);
          }
        },
      }}
    />
  );
}

// ── 격자 그리기 ──
function FlyTo({ lat, lng, onDone }: { lat: number; lng: number; onDone: () => void }) {
  const map = useMap();
  useEffect(() => {
    onDone();
    if (mapAlive(map)) map.flyTo([lat, lng], 16, { duration: 1.2 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map]);
  return null;
}

export function SpotLayer({ snap, me }: { snap: Snapshot; me: RoleId }) {
  const spots = useAllSpots();
  const my = snap.members[me];
  return (
    <>
      {spots.map((s) => (
        <Marker key={s.id} position={[s.lat, s.lng]} icon={spotIcon(s, my ? spotClaimed(my, s) : false)} zIndexOffset={500} interactive={false} />
      ))}
    </>
  );
}

function FocusFit({ snap, focus }: { snap: Snapshot; focus: RoleId }) {
  const map = useMap();
  useEffect(() => {
    const own = Object.values(snap.tiles).filter((t) => t.owner === focus);
    if (!own.length) return;
    const b = L.latLngBounds(own.flatMap((t) => tileBounds(t.id)));
    if (mapAlive(map)) map.fitBounds(b, { padding: [60, 60], maxZoom: 17, animate: true });
    // 처음 한 번만 맞추기
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus, map]);
  return null;
}

export function GridLayer({
  snap, view, me, focus, currentTileId, testMode, onTileClick,
}: {
  focus: RoleId | null;
  snap: Snapshot;
  view: { b: L.LatLngBounds; z: number };
  me: RoleId;
  currentTileId: string;
  testMode: boolean;
  onTileClick: (id: string) => void;
}) {
  const { b, z } = view;
  const pad = 0.001;
  const ids = useMemo(
    () => (z >= 15 ? tilesInBounds(b.getSouth() - pad, b.getWest() - pad, b.getNorth() + pad, b.getEast() + pad, 2400) : []),
    [b, z],
  );
  const showEmpty = z >= 16 && ids.length < 2000;
  const showIcons = z >= 17;

  // 축소 상태: 점령된 칸만
  const owned = z < 15 ? Object.values(snap.tiles).filter((t) => t.owner && (!focus || t.owner === focus)) : null;
  const dim = (owner: RoleId) => focus && owner !== focus;

  return (
    <>
      {owned &&
        owned.map((t) => (
          <Rectangle key={t.id} bounds={tileBounds(t.id)} pathOptions={{ color: roleOf(t.owner!).color, weight: 0, fillColor: roleOf(t.owner!).color, fillOpacity: 0.5 }} />
        ))}
      {ids.map((id) => {
        const t = snap.tiles[id];
        const isCur = id === currentTileId;
        if (!t?.owner) {
          if (!showEmpty && !isCur) return null;
          return (
            <Rectangle
              key={id}
              bounds={tileBounds(id)}
              pathOptions={{
                color: isCur ? roleOf(me).color : '#9AA3B2',
                weight: isCur ? 2.5 : 0.6,
                opacity: isCur ? 0.9 : 0.35,
                dashArray: isCur ? undefined : '3 4',
                fillColor: isCur ? roleOf(me).color : '#FFFFFF',
                fillOpacity: isCur ? 0.1 : 0.02,
              }}
              eventHandlers={testMode ? { click: () => onTileClick(id) } : undefined}
            />
          );
        }
        const c = roleOf(t.owner).color;
        const d = dim(t.owner);
        return (
          <Rectangle
            key={id}
            bounds={tileBounds(id)}
            pathOptions={{ color: c, weight: isCur ? 3 : t.owner === focus ? 2.4 : t.owner === me ? 1.6 : 1, opacity: d ? 0.15 : 0.9, fillColor: c, fillOpacity: d ? 0.05 : t.owner === focus ? 0.55 : t.owner === me ? 0.42 : 0.32 }}
            eventHandlers={testMode ? { click: () => onTileClick(id) } : undefined}
          />
        );
      })}
      {showIcons &&
        ids.map((id) => {
          const t = snap.tiles[id];
          if (!t?.owner || dim(t.owner)) return null;
          return <Marker key={`m${id}`} position={tileCenter(id)} icon={ownerIcon(t.owner, snap.members[t.owner]?.look ?? roleOf(t.owner).look)} interactive={false} />;
        })}
    </>
  );
}

// ── 가족 대결 게이지 ──
function BattleGauge({ snap, counts, me, onPick }: { snap: Snapshot; counts: Record<RoleId, number>; me: RoleId; onPick: (id: RoleId) => void }) {
  const members = sortedMembers(snap);
  const total = Math.max(1, members.reduce((a, m) => a + counts[m.id], 0));
  return (
    <div className="pointer-events-auto rounded-[24px] bg-paper/95 p-3.5 shadow-card backdrop-blur">
      <div className="mb-2 flex items-center justify-between">
        <span className="font-display font-extrabold tracking-tight text-[17px] text-ink">가족 땅따먹기 대결</span>
        <span className="text-[11px] text-sub">총 {total}칸</span>
      </div>
      <div className="flex h-3.5 overflow-hidden rounded-full bg-cloud">
        {members.map((m) => (
          <motion.div key={m.id} style={{ background: roleOf(m.id).color }} animate={{ width: `${(counts[m.id] / total) * 100}%` }} transition={{ type: 'spring', damping: 20 }} />
        ))}
      </div>
      <div className="mt-2 grid grid-cols-4 gap-x-1 gap-y-1">
        {[...members].sort((a, b) => counts[b.id] - counts[a.id]).map((m) => (
          <button key={m.id} onClick={() => onPick(m.id)} className={`flex min-w-0 items-center gap-1 text-left text-[11px] active:opacity-60 ${m.id === me ? 'font-extrabold' : 'font-semibold'}`} style={{ color: roleOf(m.id).color }}>
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: roleOf(m.id).color }} />
            <span className="truncate">{m.name}</span>
            <span className="shrink-0">{counts[m.id]}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// ── 가상 조이스틱 ──
function Joystick({ onMove }: { onMove: (dx: number, dy: number) => void }) {
  const R = 52;
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const vec = useRef({ x: 0, y: 0 });
  const box = useRef<HTMLDivElement>(null);
  const cb = useRef(onMove);
  cb.current = onMove;

  useEffect(() => {
    const t = setInterval(() => {
      const { x, y } = vec.current;
      if (Math.hypot(x, y) > 0.15) cb.current(x * 9, -y * 9); // 최대 약 9m / 0.12초
    }, 120);
    return () => clearInterval(t);
  }, []);

  const update = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    let x = e.clientX - (r.left + r.width / 2);
    let y = e.clientY - (r.top + r.height / 2);
    const d = Math.hypot(x, y);
    if (d > R) {
      x = (x / d) * R;
      y = (y / d) * R;
    }
    setKnob({ x, y });
    vec.current = { x: x / R, y: y / R };
  };
  const end = () => {
    setKnob({ x: 0, y: 0 });
    vec.current = { x: 0, y: 0 };
  };

  return (
    <div
      ref={box}
      className="relative h-[124px] w-[124px] shrink-0 touch-none rounded-full border-4 border-paper bg-gold-soft/90 shadow-card"
      onPointerDown={(e) => {
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
        update(e);
      }}
      onPointerMove={(e) => e.buttons && update(e)}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <span className="absolute left-1/2 top-1.5 -translate-x-1/2 text-[10px] font-bold text-gold-deep">북</span>
      <div
        className="absolute left-1/2 top-1/2 h-14 w-14 rounded-full bg-gold shadow-[inset_0_-4px_0_rgba(0,0,0,0.15),0_6px_12px_-4px_rgba(245,158,11,0.6)]"
        style={{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }}
      />
    </div>
  );
}

/** 지도 줌에 맞춰 아이콘 크기 조절 → 멀리 보면 작게 (겹침 줄이기) */
export function ZoomScale() {
  const map = useMap();
  useEffect(() => {
    const apply = () => {
      const z = map.getZoom();
      const s = z >= 18 ? 1 : z >= 17 ? 0.9 : z >= 16 ? 0.75 : z >= 15 ? 0.6 : 0.5;
      map.getContainer().style.setProperty('--bdj-s', String(s));
    };
    apply();
    map.on('zoomend', apply);
    return () => {
      map.off('zoomend', apply);
    };
  }, [map]);
  return null;
}
