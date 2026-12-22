// ───────────────────────────────────────────────
// 홈: 코인 · 순위/옷장 · 말풍선 알림 · 3D 아바타 · 걸음/거리 · 가족 리더보드
// ───────────────────────────────────────────────
import { AnimatePresence, animate, motion } from 'framer-motion';
import { Heart, MapPin, RefreshCw, Shirt, Trophy, Watch, Play } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFamily } from '../hooks/useFamily';
import type { Tracker } from '../hooks/useTerritoryTracker';
import type { HealthSync } from '../hooks/useWatchHealthSync';
import { dateKey, emptyDay, formatEvent, sortedMembers, tileCounts } from '../lib/game';
import { goalOf, RoleId, roleOf, RULES } from '../lib/types';
import ChallengeSheet, { useChallengeReady } from './ChallengeSheet';
import { fmtDist, useNearestSpot } from './Treasure';
import { WalkCountCard } from './WalkCount';
import CharacterAvatar, { MiniAvatar } from './CharacterAvatar';
import { Card, CoinBadge, fmtKm, fmtNum, OutlineBtn, Sheet } from './ui';

function cheerLine(steps: number, pct: number) {
  if (steps === 0) return '걸어서 우리 동네 다 칠해볼까?';
  if (pct >= 100) return '오늘 목표 달성! 땅 부자 되는 중 👑';
  if (pct >= 50) return '절반 넘었어! 조금만 더 걷자';
  return '좋아, 계속 걸으면 땅이 늘어나!';
}

function CountUp({ value, decimals = 0 }: { value: number; decimals?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const prev = useRef(value);
  useEffect(() => {
    const c = animate(prev.current, value, {
      duration: 0.8,
      ease: 'easeOut',
      onUpdate: (v) => {
        if (ref.current) ref.current.textContent = decimals ? v.toFixed(decimals) : Math.round(v).toLocaleString();
      },
    });
    prev.current = value;
    return () => c.stop();
  }, [value, decimals]);
  return <span ref={ref}>{decimals ? value.toFixed(decimals) : Math.round(value).toLocaleString()}</span>;
}

export default function HomeScreen({ tracker, health, onGoMap, onCloset, onViewLand, onTreasure, onStartWalk }: { tracker: Tracker; health: HealthSync; onGoMap: () => void; onCloset: () => void; onViewLand: (id: RoleId) => void; onTreasure: () => void; onStartWalk: () => void }) {
  const { snap, me, backend } = useFamily();
  const [unit, setUnit] = useState<'steps' | 'km'>('steps');
  const [rankOpen, setRankOpen] = useState(false);
  const [chOpen, setChOpen] = useState(false);
  const chReady = useChallengeReady();
  const near = useNearestSpot(tracker.pos.lat, tracker.pos.lng);
  const [cheered, setCheered] = useState<RoleId | null>(null);

  const today = dateKey();
  const counts = useMemo(() => (snap ? tileCounts(snap) : null), [snap]);
  if (!snap || !counts) return <Loading />;

  const my = snap.members[me];
  const myDay = my.daily[today] ?? emptyDay();
  const tile = snap.tiles[tracker.currentTileId];

  // 말풍선: 나와 관련된 최근 알림(6시간 이내) → 없으면 오늘 상태
  const recent = snap.events.find((e) => (e.target === me || e.actor === me) && Date.now() - e.at < 6 * 3600_000);
  const bubble = recent && Date.now() - recent.at < 30 * 60_000
    ? formatEvent(recent, me, snap.members)
    : tracker.session.state === 'walking'
      ? '같이 걷는 중이야! 발도장 쾅쾅 👣'
      : tracker.session.state === 'paused'
        ? '잠깐 멈춰있는 상태야.'
        : recent
          ? formatEvent(recent, me, snap.members)
    : myDay.captured > 0
      ? `오늘 ${myDay.captured}개 구역을 새로 점령했어!`
      : myDay.steps > 0
        ? `오늘 ${fmtNum(myDay.steps)}걸음 걸었어! 땅 따러 가볼까?`
        : '안녕! 오늘도 같이 걸어서 땅 따먹자 👣';

  // 발밑 구역 배지
  let footBadge: { text: string; color: string };
  if (!tracker.hasFix) footBadge = { text: '위치 확인 전 · 지도에서 확인', color: '#8A90A0' };
  else if (!tile?.owner) {
    const p = tile?.progress[me] ?? 0;
    footBadge = { text: `빈 구역 · 점령까지 ${Math.max(0, RULES.CLAIM_STEPS - p)}걸음`, color: '#8A90A0' };
  } else if (tile.owner === me) footBadge = { text: '내 구역 위에 있어요', color: roleOf(me).color };
  else {
    const p = tile.progress[me] ?? 0;
    footBadge = { text: `${snap.members[tile.owner].name} 구역 · 뺏기 ${p}/${RULES.STEAL_STEPS}`, color: roleOf(tile.owner).color };
  }

  const leaders = sortedMembers(snap)
    .map((m) => ({ m, day: m.daily[today] ?? emptyDay(), tiles: counts[m.id] }))
    .sort((a, b) => b.day.steps - a.day.steps);

  const goalPct = Math.min(100, Math.round((myDay.steps / goalOf(my)) * 100));

  const cheer = async (id: RoleId) => {
    if (!backend) return;
    setCheered(id);
    await backend.cheer(me, id);
    setTimeout(() => setCheered(null), 1200);
  };

  return (
    <div className="flex min-h-full flex-col bg-paper px-5 pb-6 pt-4">
      {/* 상단 바 */}
      <div className="flex items-center justify-between">
        <CoinBadge coins={my.coins} />
        <div className="flex items-center gap-2.5">
          <OutlineBtn onClick={() => setChOpen(true)} label="주간 챌린지">
            챌린지
            {chReady && <span className="-mr-1 -mt-4 h-2 w-2 rounded-full bg-[#E5484D]" />}
          </OutlineBtn>
          <OutlineBtn onClick={() => setRankOpen(true)} label="가족 땅따먹기 순위">
            <Trophy size={20} className="text-gold" />
          </OutlineBtn>
          <OutlineBtn onClick={onCloset} label="옷장">
            <Shirt size={21} />
          </OutlineBtn>
        </div>
      </div>

      {/* 말풍선 */}
      <div className="mt-4 flex justify-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={bubble}
            initial={{ opacity: 0, y: 8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6 }}
            className="relative flex max-w-[92%] items-center gap-2.5 rounded-full border-[1.5px] border-line bg-paper px-5 py-3 text-[16px] font-bold text-ink shadow-[0_14px_30px_-14px_rgba(31,36,48,0.18)]"
          >
            <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${tracker.session.state === 'walking' ? 'animate-pulse bg-mint' : recent ? 'bg-gold' : 'bg-sub/60'}`} />
            <span className="min-w-0">{bubble}</span>
            <span className="absolute -bottom-[7px] left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-b-[1.5px] border-r-[1.5px] border-line bg-paper" />
          </motion.div>
        </AnimatePresence>
      </div>

      {/* 아바타 + 발밑 배지 */}
      <div className="relative mt-4 flex flex-col items-center">
        <div className="absolute bottom-[36px] h-8 w-36 rounded-[50%] bg-[#E9F1EE]" />
        <CharacterAvatar member={me} look={my.look} state={tracker.isMoving || tracker.session.state === 'walking' ? 'walking' : 'idle'} size={150} shadow={false} />
        <button onClick={onGoMap} className="-mt-2 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-bold" style={{ color: footBadge.color, background: `${footBadge.color}14` }}>
          <MapPin size={14} /> {footBadge.text}
        </button>
      </div>

      {/* 걸음/거리 토글 + 큰 숫자 */}
      <div className="mt-3 flex flex-col items-center">
        <button onClick={() => setUnit(unit === 'steps' ? 'km' : 'steps')} className="flex items-center gap-1.5 rounded-2xl border-[1.5px] border-line px-3.5 py-1.5 text-[14px] font-semibold text-sub active:scale-95">
          <RefreshCw size={15} /> {unit === 'steps' ? '걸음수' : '거리'}
        </button>
        <div className="mt-2 flex items-end gap-2">
          <span className="mb-2 text-[15px] font-semibold text-sub">오늘</span>
          <span className="text-[60px] font-black leading-none tracking-tighter text-ink">
            {unit === 'steps' ? <CountUp value={myDay.steps} /> : <CountUp value={myDay.meters / 1000} decimals={2} />}
          </span>
          <span className="mb-2 text-[20px] font-extrabold text-ink">{unit === 'steps' ? '걸음' : 'km'}</span>
        </div>
        <p className="mt-2 text-[17px] font-bold text-ink">{cheerLine(myDay.steps, goalPct)}</p>
        <div className="mt-3 w-full max-w-[240px]">
          <div className="h-2 overflow-hidden rounded-full bg-mist">
            <motion.div className="h-full rounded-full bg-mint" initial={{ width: 0 }} animate={{ width: `${goalPct}%` }} transition={{ duration: 0.8 }} />
          </div>
          <div className="mt-1.5 flex justify-between text-[12px] text-sub">
            <span>목표 {fmtNum(goalOf(my))}걸음</span>
            <span className="flex items-center gap-1">
              {health.usesWatchSteps && <Watch size={12} />}
              {goalPct}%
            </span>
          </div>
        </div>
        {tracker.session.state === 'idle' && (
          <button onClick={onStartWalk} className="mt-3 flex h-12 w-full max-w-[240px] items-center justify-center gap-2 rounded-2xl bg-mint text-[16px] font-extrabold text-white shadow-[0_10px_20px_-10px_rgba(16,185,129,0.8)] active:scale-[0.98]">
            <Play size={18} fill="currentColor" /> 걷기 시작
          </button>
        )}
      </div>

      {/* 오늘의 걷기 횟수 */}
      <WalkCountCard onStart={onStartWalk} />

      {/* 가까운 보물 */}
      {near && (
        <button onClick={onTreasure} className="mt-3 flex w-full items-center gap-3 rounded-[22px] bg-[#FFF5D9] px-4 py-3.5 text-left active:scale-[0.99]">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-paper text-[24px]">{near.spot.emoji}</span>
          <span className="min-w-0 flex-1">
            <span className="block text-[12px] font-bold text-gold-deep">🎁 가까운 보물 장소</span>
            <span className="block truncate text-[15px] font-extrabold text-ink">
              {near.spot.name} · {fmtDist(near.d)}
            </span>
          </span>
          <span className="shrink-0 text-[17px] font-black text-gold-deep">+{near.spot.coins}</span>
        </button>
      )}

      {/* 가족 리더보드 */}
      <Card className="mt-3">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="font-display font-extrabold tracking-tight text-[19px] text-ink">
            오늘 우리 가족<span className="ml-2 text-[11px] font-semibold text-sub">누르면 그 사람 땅 보기</span>
          </h3>
          <span className="flex items-center gap-1 text-[11px] text-mint">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-mint" /> 실시간
          </span>
        </div>
        <ul className="divide-y divide-line/70">
          {leaders.map(({ m, day, tiles }, i) => (
            <li key={m.id} className="flex items-center gap-3 py-2.5">
              <span className={`w-5 text-center font-display font-extrabold tracking-tight text-[17px] ${i === 0 ? 'text-gold' : 'text-sub'}`}>{i + 1}</span>
              <button onClick={() => onViewLand(m.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left active:opacity-70">
              <MiniAvatar member={m.id} look={m.look} size={38} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-[15px] font-bold text-ink">
                  {m.name}
                  {m.id === me && <span className="rounded-full bg-mint-soft px-1.5 py-0.5 text-[10px] text-mint-deep">나</span>}
                </div>
                <div className="text-[12px] text-sub">
                  {unit === 'steps' ? `${fmtNum(day.steps)}걸음` : `${fmtKm(day.meters)}km`} · 땅 <b style={{ color: roleOf(m.id).color }}>{tiles}칸</b>
                </div>
              </div>
              </button>
              {m.id !== me && (
                <button onClick={() => cheer(m.id)} className="relative rounded-full bg-paper p-2 text-[#F43F5E] active:scale-90" aria-label="응원하기">
                  <Heart size={16} fill={cheered === m.id ? '#F43F5E' : 'none'} />
                  <AnimatePresence>
                    {cheered === m.id && (
                      <motion.span className="absolute -top-3 left-1/2 text-[14px]" initial={{ y: 0, opacity: 1, x: '-50%' }} animate={{ y: -18, opacity: 0 }} exit={{ opacity: 0 }}>
                        💚
                      </motion.span>
                    )}
                  </AnimatePresence>
                </button>
              )}
            </li>
          ))}
        </ul>
      </Card>

      <ChallengeSheet open={chOpen} onClose={() => setChOpen(false)} />
      <RankingSheet open={rankOpen} onClose={() => setRankOpen(false)} counts={counts} onPick={(id) => { setRankOpen(false); onViewLand(id); }} />
    </div>
  );
}

function RankingSheet({ open, onClose, counts, onPick }: { open: boolean; onClose: () => void; counts: Record<RoleId, number>; onPick: (id: RoleId) => void }) {
  const { snap, me } = useFamily();
  if (!snap) return null;
  const rows = sortedMembers(snap).sort((a, b) => counts[b.id] - counts[a.id]);
  const max = Math.max(1, ...rows.map((r) => counts[r.id]));
  const medals = ['🥇', '🥈', '🥉'];
  return (
    <Sheet open={open} onClose={onClose} title="가족 땅따먹기 순위">
      <div className="space-y-3">
        {rows.map((m, i) => (
          <button key={m.id} onClick={() => onPick(m.id)} className={`flex w-full items-center gap-3 rounded-2xl p-3 text-left active:opacity-70 ${m.id === me ? 'bg-mint-soft' : 'bg-mist'}`}>
            <span className="w-7 text-center font-display font-extrabold tracking-tight text-[20px] text-sub">{medals[i] ?? i + 1}</span>
            <MiniAvatar member={m.id} look={m.look} size={40} />
            <div className="flex-1">
              <div className="flex justify-between text-[15px] font-bold text-ink">
                <span>{m.name}</span>
                <span style={{ color: roleOf(m.id).color }}>{counts[m.id]}칸</span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-paper">
                <motion.div className="h-full rounded-full" style={{ background: roleOf(m.id).color }} initial={{ width: 0 }} animate={{ width: `${(counts[m.id] / max) * 100}%` }} />
              </div>
            </div>
          </button>
        ))}
      </div>
      <p className="mt-4 text-center text-[12px] text-sub">
        빈 구역은 {RULES.CLAIM_STEPS}걸음이면 점령(+{RULES.CLAIM_COINS}🪙), 가족 구역은 {RULES.STEAL_STEPS}걸음이면 뺏기(+{RULES.STEAL_COINS}🪙)
      </p>
    </Sheet>
  );
}

function Loading() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 text-sub">
      <motion.div animate={{ y: [0, -10, 0] }} transition={{ repeat: Infinity, duration: 0.8 }} className="text-[40px]">
        👣
      </motion.div>
      가족 정보를 불러오는 중…
    </div>
  );
}
