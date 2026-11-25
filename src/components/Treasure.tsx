// ───────────────────────────────────────────────
// 보물 장소: 자동 발견 · 축하 창 · 보물 지도 목록 · 지도 표시용 아이콘
// ───────────────────────────────────────────────
import L from 'leaflet';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, MapPin } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFamily } from '../hooks/useFamily';
import type { Tracker } from '../hooks/useTerritoryTracker';
import { spotClaimed } from '../lib/game';
import { haversine } from '../lib/grid';
import { BUILTIN_SPOTS, REPEAT_LABEL, Spot } from '../lib/spots';
import { Coin, Sheet } from './ui';

export function useAllSpots(): Spot[] {
  const { snap } = useFamily();
  return useMemo(() => [...BUILTIN_SPOTS, ...(snap?.spots ?? [])], [snap?.spots]);
}

export function fmtDist(m: number) {
  return m >= 1000 ? `${(m / 1000).toFixed(m >= 10000 ? 0 : 1)}km` : `${Math.round(m)}m`;
}

/** 가장 가까운 아직 안 받은 보물 */
export function useNearestSpot(lat: number, lng: number) {
  const { snap, me } = useFamily();
  const spots = useAllSpots();
  return useMemo(() => {
    const my = snap?.members[me];
    if (!my) return null;
    let best: { spot: Spot; d: number } | null = null;
    for (const s of spots) {
      if (spotClaimed(my, s)) continue;
      const d = haversine(lat, lng, s.lat, s.lng);
      if (!best || d < best.d) best = { spot: s, d };
    }
    return best;
  }, [snap, me, spots, lat, lng]);
}

/** 걸어서 보물 반경에 들어가면 자동으로 받기 */
export function useTreasureHunter(tracker: Tracker) {
  const { snap, me, backend } = useFamily();
  const spots = useAllSpots();
  const [found, setFound] = useState<Spot | null>(null);
  const busy = useRef(false);
  const { pos, inVehicle, hasFix } = tracker;

  useEffect(() => {
    const my = snap?.members[me];
    if (!my || !backend || !hasFix || inVehicle || busy.current) return;
    if (pos.source === 'default') return;
    if (pos.source === 'sim' && backend.mode !== 'local') return;
    const hit = spots.find((s) => !spotClaimed(my, s) && haversine(pos.lat, pos.lng, s.lat, s.lng) <= s.r);
    if (!hit) return;
    busy.current = true;
    backend
      .claimSpot(me, hit)
      .then((ok) => ok && setFound(hit))
      .catch(() => null)
      .finally(() => {
        busy.current = false;
      });
  }, [pos.lat, pos.lng, pos.source, inVehicle, hasFix, snap, me, backend, spots]);

  return { found, close: () => setFound(null) };
}

export function TreasureFound({ spot, onClose }: { spot: Spot | null; onClose: () => void }) {
  return (
    <AnimatePresence>
      {spot && (
        <motion.div className="fixed inset-0 z-[2300] flex items-center justify-center bg-ink/50 px-8" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div
            className="w-full max-w-sm rounded-[30px] px-6 pb-6 pt-8 text-center"
            style={{ background: 'linear-gradient(180deg,#FFF8E1 0%,#FFE7A8 100%)' }}
            initial={{ scale: 0.6, rotate: -6 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', damping: 12 }}
            onClick={(e) => e.stopPropagation()}
          >
            <motion.div className="text-[72px] leading-none" animate={{ y: [0, -10, 0], rotate: [0, -8, 8, 0] }} transition={{ repeat: Infinity, duration: 1.4 }}>
              🎁
            </motion.div>
            <div className="mt-3 text-[15px] font-bold text-gold-deep">보물 장소 발견!</div>
            <div className="mt-1 text-[24px] font-black text-ink">
              {spot.emoji} {spot.name}
            </div>
            <div className="mt-4 flex items-center justify-center gap-2 text-[40px] font-black text-gold-deep">
              <Coin size={38} />+{spot.coins.toLocaleString()}
            </div>
            <p className="mt-2 text-[12px] text-sub">{REPEAT_LABEL[spot.repeat]} 받을 수 있어요 · 가족에게도 알렸어요</p>
            <button onClick={onClose} className="mt-5 w-full rounded-2xl bg-ink py-3.5 text-[16px] font-bold text-white">
              좋아요!
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** 지도에 놓는 보물 상자 아이콘 */
const spotIconCache = new Map<string, L.DivIcon>();
export function spotIcon(spot: Spot, claimed: boolean) {
  const k = `${spot.id}|${claimed}`;
  if (!spotIconCache.has(k))
    spotIconCache.set(
      k,
      L.divIcon({
        className: 'bdj-spot',
        html: `<div class="bdj-spot-in ${claimed ? 'done' : ''}"><span class="em">${spot.emoji}</span><span class="c">${claimed ? '받음' : '+' + spot.coins}</span></div>`,
        iconSize: [44, 52],
        iconAnchor: [22, 50],
      }),
    );
  return spotIconCache.get(k)!;
}

const TABS = ['가까운 곳', '제주', '부산', '서울', '그 외', '관리인 보물'] as const;

export function TreasureSheet({ open, onClose, lat, lng, onPick }: { open: boolean; onClose: () => void; lat: number; lng: number; onPick: (s: Spot) => void }) {
  const { snap, me } = useFamily();
  const spots = useAllSpots();
  const [tab, setTab] = useState<(typeof TABS)[number]>('가까운 곳');
  const my = snap?.members[me];
  const rows = useMemo(() => {
    const withD = spots.map((s) => ({ s, d: haversine(lat, lng, s.lat, s.lng) }));
    let list = withD;
    if (tab === '제주' || tab === '부산' || tab === '서울') list = withD.filter((x) => x.s.region === tab && !x.s.custom);
    else if (tab === '그 외') list = withD.filter((x) => !['제주', '부산', '서울'].includes(x.s.region) && !x.s.custom);
    else if (tab === '관리인 보물') list = withD.filter((x) => x.s.custom);
    return list.sort((a, b) => a.d - b.d).slice(0, tab === '가까운 곳' ? 15 : 100);
  }, [spots, lat, lng, tab]);
  if (!my) return null;
  const got = spots.filter((s) => spotClaimed(my, s)).length;

  return (
    <Sheet open={open} onClose={onClose} title="🎁 전국 보물 지도">
      <p className="-mt-2 text-[13px] text-sub">
        표시된 장소를 <b className="text-ink">걸어서</b> 지나가면 코인을 왕창 받아요. 차로 지나가면 안 돼요! · 이번 달 {got}곳 찾음
      </p>
      <div className="no-scrollbar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`shrink-0 rounded-full px-4 py-2 text-[13px] font-bold ${tab === t ? 'bg-ink text-white' : 'bg-mist text-sub'}`}>
            {t}
          </button>
        ))}
      </div>
      <ul className="mt-3 space-y-2">
        {rows.length === 0 && <li className="py-8 text-center text-[13px] text-sub">{tab === '관리인 보물' ? '관리인이 만든 보물 장소가 아직 없어요.' : '장소가 없어요.'}</li>}
        {rows.map(({ s, d }) => {
          const done = spotClaimed(my, s);
          return (
            <li key={s.id}>
              <button onClick={() => onPick(s)} className={`flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-left ${done ? 'bg-mist opacity-70' : 'bg-[#FFF8E6]'}`}>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-paper text-[24px] shadow-sm">{s.emoji}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-bold text-ink">{s.name}</span>
                  <span className="flex items-center gap-1 text-[12px] text-sub">
                    <MapPin size={11} /> {s.region} · {fmtDist(d)}
                  </span>
                </span>
                {done ? (
                  <span className="flex items-center gap-1 text-[12px] font-bold text-mint-deep">
                    <Check size={14} /> 받음
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-[16px] font-black text-gold-deep">
                    <Coin size={16} />
                    {s.coins}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}
