// ───────────────────────────────────────────────
// 몬스터 도감 · 가족 잡기 순위 · 지도 출현 표시
// ───────────────────────────────────────────────
import L from 'leaflet';
import { useEffect, useMemo, useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Marker } from 'react-leaflet';
import { useFamily } from '../hooks/useFamily';
import { sortedMembers } from '../lib/game';
import { haversine } from '../lib/grid';
import { AR_NEAR_M, caughtSpawns, RARITY_COLOR, RARITY_LABEL, Spawn, spawnsAround, SPAWN_WINDOW_MS, SPECIES } from '../lib/monsters';
import { MiniAvatar } from './CharacterAvatar';
import MonsterSvg, { ChestSvg } from './MonsterSvg';
import { Sheet } from './ui';

/** 내 주변 지금 나와 있는 몬스터·상자 (잡은 건 빼고) */
export function useSpawns(lat: number, lng: number) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((x) => x + 1), 30_000);
    return () => clearInterval(t);
  }, []);
  const cellKey = `${Math.floor(lat / 0.0006)}_${Math.floor(lng / 0.0007)}_${Math.floor(Date.now() / SPAWN_WINDOW_MS)}`;
  return useMemo(() => {
    const done = caughtSpawns();
    return spawnsAround(lat, lng)
      .filter((s) => !done[s.id])
      .map((s) => ({ s, d: haversine(lat, lng, s.lat, s.lng) }))
      .sort((a, b) => a.d - b.d);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cellKey, tick]);
}

const iconCache = new Map<string, L.DivIcon>();
function spawnIcon(s: Spawn, near: boolean) {
  const k = `${s.kind}|${s.species}|${near}`;
  if (!iconCache.has(k)) {
    const sp = SPECIES.find((x) => x.id === s.species);
    const svg = s.kind === 'chest' ? renderToStaticMarkup(<ChestSvg />) : renderToStaticMarkup(<MonsterSvg species={s.species!} />);
    const ring = s.kind === 'chest' ? '#F59E0B' : RARITY_COLOR[sp!.rarity];
    iconCache.set(
      k,
      L.divIcon({
        className: 'bdj-mon',
        html: `<div class="bdj-mon-in ${near ? 'near' : ''}" style="--r:${ring}">${svg}${near ? '<span class="cam">📷</span>' : ''}</div>`,
        iconSize: [44, 44],
        iconAnchor: [22, 38],
      }),
    );
  }
  return iconCache.get(k)!;
}

export function SpawnLayer({ list, onOpen }: { list: { s: Spawn; d: number }[]; onOpen: (s: Spawn, d: number) => void }) {
  return (
    <>
      {list
        .filter((x) => x.d < 600)
        .map(({ s, d }) => (
          <Marker key={s.id} position={[s.lat, s.lng]} icon={spawnIcon(s, d <= AR_NEAR_M)} zIndexOffset={800} eventHandlers={{ click: () => onOpen(s, d) }} />
        ))}
    </>
  );
}

export function DexSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { snap, me } = useFamily();
  if (!snap) return null;
  const dex = snap.members[me]?.dex ?? {};
  const kinds = SPECIES.filter((s) => (dex[s.id] ?? 0) > 0).length;
  const rank = sortedMembers(snap)
    .map((m) => ({ m, n: Object.values(m.dex ?? {}).reduce((a, b) => a + b, 0) }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n);

  return (
    <Sheet open={open} onClose={onClose} title="📖 몬스터 도감">
      <p className="-mt-2 text-[13px] text-sub">
        {kinds}/{SPECIES.length}종 모음 · 걷다 보면 지도에 몬스터가 나타나요. {AR_NEAR_M}m 안으로 가서 📷 를 누르세요!
      </p>
      <div className="mt-4 grid grid-cols-3 gap-2.5">
        {SPECIES.map((s) => {
          const n = dex[s.id] ?? 0;
          return (
            <div key={s.id} className="flex flex-col items-center rounded-2xl bg-mist px-1 pb-2 pt-2">
              <MonsterSvg species={s.id} silhouette={!n} className="h-20 w-20" />
              <span className="mt-1 text-[12px] font-bold text-ink">{n ? s.name : '???'}</span>
              <span className="text-[10px] font-bold" style={{ color: RARITY_COLOR[s.rarity] }}>
                {RARITY_LABEL[s.rarity]} {n ? `· ${n}마리` : ''}
              </span>
            </div>
          );
        })}
      </div>
      {rank.length > 0 && (
        <>
          <h3 className="mt-5 text-[16px] font-extrabold text-ink">가족 잡기 순위</h3>
          <ul className="mt-2 space-y-1.5">
            {rank.map(({ m, n }, i) => (
              <li key={m.id} className="flex items-center gap-3 rounded-2xl bg-mist px-3 py-2">
                <span className="w-5 text-center text-[14px] font-black text-sub">{i + 1}</span>
                <MiniAvatar member={m.id} look={m.look} size={30} ring={false} />
                <span className="flex-1 text-[14px] font-bold text-ink">{m.name}</span>
                <span className="text-[14px] font-black text-ink">{n}마리</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Sheet>
  );
}
