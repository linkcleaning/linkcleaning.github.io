// ───────────────────────────────────────────────
// 홈: 코인 · 순위/옷장 · 말풍선 알림 · 3D 아바타 · 걸음/거리 · 가족 리더보드
// ───────────────────────────────────────────────
import { AnimatePresence, animate, motion } from 'framer-motion';
import { Bell, Heart, MapPin, RefreshCw, Shirt, Watch, Play } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFamily } from '../hooks/useFamily';
import type { Tracker } from '../hooks/useTerritoryTracker';
import type { HealthSync } from '../hooks/useWatchHealthSync';
import { dateKey, emptyDay, sortedMembers, tileCounts } from '../lib/game';
import { goalOf, RoleId, roleOf, RULES } from '../lib/types';
import ChallengeSheet, { useChallengeReady } from './ChallengeSheet';
import { fmtDist, useNearestSpot } from './Treasure';
import { WalkCountCard } from './WalkCount';
import CharacterAvatar, { MiniAvatar } from './CharacterAvatar';
import { Card, CoinBadge, fmtKm, fmtNum, Sheet } from './ui';
import { InboxSheet, LevelBar, ProgressSheet, useBadgeReady, useUnread } from './ProgressSheets';
import { streakOf } from './StampCalendar';

/** 동물 말풍선: 오늘 걸음 수에 따라 */
function stepLine(steps: number, goal: number) {
  if (steps <= 0) return '오늘도 같이 걸어서 땅 따먹자!';
  if (steps >= goal) return '목표 달성! 오늘의 산책왕 최고! 👑';
  if (steps >= 3000) return '절반 넘었어! 발자국 지도 확인해 봐~';
  return '좋은 시작이야! 조금 더 걸어볼까?';
}

function cheerLine(steps: number, pct: number) {
  if (steps === 0) return '걸어서 우리 동네 다 칠해볼까?';
  if (pct >= 100) return '오늘 목표 달성! 땅 부자 되는 중 👑';
  if (pct >= 50) return '절반 넘었어! 조금만 더 걷자';
  return '좋아, 계속 걸으면 땅이 늘어나!';
}

function Tile({ emoji, label, onClick, dot }: { emoji: string; label: string; onClick: () => void; dot?: boolean }) {
  return (
    <button onClick={onClick} className="relative flex flex-col items-center gap-1 rounded-2xl bg-mist py-2.5 active:scale-95">
      <span className="text-[22px]">{emoji}</span>
      <span className="text-[12px] font-extrabold text-ink">{label}</span>
      {dot && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#E5484D]" />}
    </button>
  );
}

function Ring({ pct }: { pct: number }) {
  const r = 30;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative h-[78px] w-[78px] shrink-0">
      <svg viewBox="0 0 78 78" className="h-full w-full -rotate-90">
        <circle cx="39" cy="39" r={r} fill="none" stroke="#EEF0F3" strokeWidth="9" />
        <motion.circle cx="39" cy="39" r={r} fill="none" stroke={pct >= 100 ? '#F5A524' : '#10B981'} strokeWidth="9" strokeLinecap="round" strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - Math.min(pct, 100) / 100) }} transition={{ duration: 0.9 }} />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[17px] font-black text-ink">{pct}%</span>
        {pct >= 100 && <span className="text-[10px]">👑</span>}
      </span>
    </div>
  );
}

/** 홈 무대 배경: 하늘 · 한라산 · 오름 · 돌담 · 유채꽃 */
function JejuScene() {
  const h = new Date().getHours();
  const night = h >= 19 || h < 6;
  const sky = night ? ['#2D3A66', '#5B6FA8'] : h >= 16 ? ['#FFC9A8', '#FFF0DC'] : ['#9ED8F2', '#EAF7FB'];
  return (
    <svg viewBox="0 0 400 290" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
      <defs>
        <linearGradient id="jsky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky[0]} />
          <stop offset="1" stopColor={sky[1]} />
        </linearGradient>
      </defs>
      <rect width="400" height="290" fill="url(#jsky)" />
      {night ? (
        <g fill="#FFF7D6">
          <circle cx="330" cy="58" r="16" />
          {[[60, 40], [120, 70], [200, 30], [260, 80], [370, 110], [30, 100]].map(([x, y]) => (
            <circle key={`${x}${y}`} cx={x} cy={y} r="1.8" />
          ))}
        </g>
      ) : (
        <circle cx="330" cy="62" r="20" fill="#FFE27A" />
      )}
      <g fill="#FFFFFF" opacity="0.85">
        <ellipse cx="80" cy="64" rx="34" ry="11" />
        <ellipse cx="104" cy="56" rx="22" ry="12" />
      </g>
      {/* 한라산 */}
      <path d="M-10 200 Q90 120 200 112 Q310 120 410 200 Z" fill={night ? '#3F5A78' : '#8DBFA0'} />
      <path d="M170 118 Q200 108 230 118 L222 126 Q200 120 178 126 Z" fill="#FFFFFF" opacity="0.8" />
      {/* 오름 */}
      <path d="M-20 230 Q60 170 150 220 Q250 180 420 226 L420 290 L-20 290 Z" fill={night ? '#355E52' : '#7CC47F'} />
      {/* 유채꽃 */}
      <g fill="#F7D648">
        {[30, 54, 330, 356, 378, 12, 300].map((x, i) => (
          <circle key={x} cx={x} cy={238 + (i % 3) * 8} r="5" />
        ))}
      </g>
      {/* 돌담 */}
      <g fill={night ? '#4B4F57' : '#6E7074'}>
        {Array.from({ length: 14 }, (_, i) => (
          <ellipse key={i} cx={i * 30 + 10} cy={268} rx="16" ry="9" />
        ))}
      </g>
      <rect y="272" width="400" height="20" fill={night ? '#2E4A40' : '#6AB46E'} />
      <ellipse cx="200" cy="272" rx="70" ry="9" fill="#000" opacity="0.12" />
    </svg>
  );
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

export default function HomeScreen({ tracker, health, onGoMap, onCloset, onViewLand, onTreasure, onStartWalk, onGoStats }: { tracker: Tracker; health: HealthSync; onGoMap: () => void; onCloset: () => void; onViewLand: (id: RoleId) => void; onTreasure: () => void; onStartWalk: () => void; onGoStats: () => void }) {
  const { snap, me, backend } = useFamily();
  const [unit, setUnit] = useState<'steps' | 'km'>('steps');
  const [rankOpen, setRankOpen] = useState(false);
  const [chOpen, setChOpen] = useState(false);
  const chReady = useChallengeReady();
  const near = useNearestSpot(tracker.pos.lat, tracker.pos.lng);
  const [cheered, setCheered] = useState<RoleId | null>(null);
  const [toast, setToast] = useState('');
  const [progOpen, setProgOpen] = useState(false);
  const [inboxOpen, setInboxOpen] = useState(false);

  const today = dateKey();
  const counts = useMemo(() => (snap ? tileCounts(snap) : null), [snap]);
  if (!snap || !counts) return <Loading />;

  const my = snap.members[me];
  const myDay = my.daily[today] ?? emptyDay();
  const tile = snap.tiles[tracker.currentTileId];

  // 말풍선: 나와 관련된 최근 알림(6시간 이내) → 없으면 오늘 상태
  const recent = snap.events.find((e) => (e.target === me || e.actor === me) && Date.now() - e.at < 6 * 3600_000);
  // 동물 말풍선: 걷는 중이면 산책 상태, 아니면 오늘 걸음 수에 따라 바뀜
  void recent;
  const bubble = tracker.session.state === 'walking'
      ? '같이 걷는 중이야! 발도장 쾅쾅 👣'
      : tracker.session.state === 'paused'
        ? '잠깐 멈춰있는 상태야.'
        : stepLine(myDay.steps, goalOf(my));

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
  const streak = streakOf(my);
  const unread = useUnread(snap, me);
  const badgeReady = useBadgeReady(my, counts[me] ?? 0);

  const cheer = async (id: RoleId) => {
    if (!backend) return;
    setCheered(id);
    await backend.cheer(me, id);
    // 하루 1번 응원 보너스 +5코인
    const bk = `bdj_cheer_bonus_${me}`;
    if (localStorage.getItem(bk) !== today) {
      localStorage.setItem(bk, today);
      await backend.addCoins(me, 5).catch(() => undefined);
      setToast(`💌 ${snap.members[id].name}에게 응원을 보냈어요! 오늘의 응원 보너스 +5코인`);
    } else setToast(`💌 ${snap.members[id].name}에게 응원을 보냈어요!`);
    setTimeout(() => setToast(''), 2200);
    setTimeout(() => setCheered(null), 1200);
  };

  // 이번 주(월~일) 가족 합산 걸음
  const weekKeys = (() => {
    const d = new Date();
    const dow = (d.getDay() + 6) % 7; // 월=0
    return Array.from({ length: dow + 1 }, (_, i) => {
      const x = new Date(d);
      x.setDate(d.getDate() - dow + i);
      return dateKey(x);
    });
  })();
  const weekSum = sortedMembers(snap).reduce((s, m) => s + weekKeys.reduce((a, k) => a + (m.daily[k]?.steps ?? 0), 0), 0);
  const WEEK_GOAL = 100_000;
  const weekPct = Math.min(100, Math.round((weekSum / WEEK_GOAL) * 100));

  return (
    <div className="flex min-h-full flex-col bg-paper px-5 pb-6 pt-4">
      {toast && (
        <div className="pointer-events-none fixed inset-x-0 top-28 z-[2500] flex justify-center px-6">
          <div className="rounded-2xl bg-ink px-4 py-3 text-center text-[14px] font-bold text-white shadow-card">{toast}</div>
        </div>
      )}
      {/* 상단 바: 레벨 · 코인 · 알림 · 옷장 */}
      <div className="flex items-center justify-between">
        <LevelBar m={my} onClick={() => setProgOpen(true)} />
        <div className="flex items-center gap-2">
          <CoinBadge coins={my.coins} />
          <button onClick={() => setInboxOpen(true)} aria-label="알림" className="relative flex h-[42px] w-[42px] items-center justify-center rounded-2xl border-[1.5px] border-line bg-paper active:scale-95">
            <Bell size={20} />
            {unread > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#E5484D] px-1 text-[11px] font-black text-white">{unread > 9 ? '9+' : unread}</span>}
          </button>
          <button onClick={onCloset} aria-label="옷장" className="flex h-[42px] w-[42px] items-center justify-center rounded-2xl border-[1.5px] border-line bg-paper active:scale-95">
            <Shirt size={20} />
          </button>
        </div>
      </div>

      {/* 동물 무대: 제주 풍경 + 말풍선 + 동물 */}
      <div className="relative mt-3 h-[290px] overflow-hidden rounded-[28px]" onClick={onCloset}>
        <JejuScene />
        <div className="absolute inset-x-0 top-3 flex justify-center px-4">
          <AnimatePresence mode="wait">
            <motion.div
              key={bubble}
              initial={{ opacity: 0, y: 8, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6 }}
              className="relative max-w-[92%] rounded-2xl bg-white/95 px-4 py-2.5 text-center text-[15px] font-bold text-[#2B211E] shadow-[0_10px_24px_-12px_rgba(31,36,48,0.4)]"
            >
              {bubble}
              <span className="absolute -bottom-[6px] left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 bg-white/95" />
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="absolute inset-x-0 bottom-3 flex justify-center">
          <CharacterAvatar member={me} look={my.look} state={tracker.isMoving || tracker.session.state === 'walking' ? 'walking' : 'idle'} size={170} shadow={false} />
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onGoMap();
          }}
          className="absolute bottom-3 left-3 flex max-w-[60%] items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[11.5px] font-bold"
          style={{ color: footBadge.color }}
        >
          <MapPin size={12} /> <span className="truncate">{footBadge.text}</span>
        </button>
        <span className="absolute bottom-3 right-3 rounded-full bg-white/90 px-2.5 py-1 text-[11.5px] font-bold text-[#5B3F36]">👕 꾸미기</span>
      </div>

      {/* 오늘 걸음 + 목표 링 */}
      <div className="relative z-10 -mt-4 mx-2 rounded-[24px] bg-paper p-4 shadow-[0_14px_30px_-16px_rgba(31,36,48,0.35)]">
        <div className="flex items-center gap-4">
          <button onClick={() => setUnit(unit === 'steps' ? 'km' : 'steps')} className="min-w-0 flex-1 text-left">
            <span className="flex items-center gap-1 text-[13px] font-bold text-sub">
              오늘 {unit === 'steps' ? '걸음' : '거리'} <RefreshCw size={12} />
              {health.usesWatchSteps && <Watch size={12} />}
            </span>
            <span className="mt-0.5 flex items-end gap-1">
              <span className="text-[44px] font-black leading-none tracking-tighter text-ink">
                {unit === 'steps' ? <CountUp value={myDay.steps} /> : <CountUp value={myDay.meters / 1000} decimals={2} />}
              </span>
              <span className="mb-1 text-[16px] font-extrabold text-ink">{unit === 'steps' ? '걸음' : 'km'}</span>
            </span>
            <span className="mt-1 block text-[13px] font-semibold text-sub">
              목표 {fmtNum(goalOf(my))}걸음 · {cheerLine(myDay.steps, goalPct)}
            </span>
          </button>
          <Ring pct={goalPct} />
        </div>
        {tracker.session.state === 'idle' && (
          <button onClick={onStartWalk} className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-mint text-[16px] font-extrabold text-white shadow-[0_10px_20px_-10px_rgba(16,185,129,0.8)] active:scale-[0.98]">
            <Play size={18} fill="currentColor" /> 걷기 시작
          </button>
        )}
      </div>

      {/* 바로가기 타일 */}
      <div className="mt-3 grid grid-cols-4 gap-2">
        <Tile emoji="🔥" label={streak ? `${streak}일 연속` : '도장 달력'} onClick={onGoStats} />
        <Tile emoji="🏅" label="배지" dot={badgeReady > 0} onClick={() => setProgOpen(true)} />
        <Tile emoji="🎯" label="챌린지" dot={chReady} onClick={() => setChOpen(true)} />
        <Tile emoji="👑" label="땅 순위" onClick={() => setRankOpen(true)} />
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

      {/* 가족 협동 미션: 이번 주 합산 목표 */}
      <Card className="mt-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-[17px] font-extrabold tracking-tight text-ink">🤝 이번 주 가족 협동 미션</h3>
          <span className="text-[12px] font-bold text-sub">월~일 · 다 같이</span>
        </div>
        <div className="mt-2 flex items-end justify-between">
          <span className="text-[22px] font-black tracking-tight text-ink">
            {fmtNum(weekSum)}
            <span className="ml-1 text-[13px] font-bold text-sub">/ {fmtNum(WEEK_GOAL)}걸음</span>
          </span>
          <span className="text-[15px] font-extrabold text-mint-deep">{weekPct}%</span>
        </div>
        <div className="mt-2 h-3 overflow-hidden rounded-full bg-paper">
          <motion.div className="h-full rounded-full" style={{ background: 'linear-gradient(90deg,#10B981,#F5A524)' }} initial={{ width: 0 }} animate={{ width: `${Math.max(2, weekPct)}%` }} transition={{ duration: 0.9 }} />
        </div>
        <p className="mt-1.5 text-[12px] text-sub">{weekPct >= 100 ? '🎉 이번 주 가족 미션 성공! 모두 최고예요' : `앞으로 ${fmtNum(WEEK_GOAL - weekSum)}걸음 남았어요`}</p>
      </Card>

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

      <ProgressSheet open={progOpen} onClose={() => setProgOpen(false)} tiles={counts[me] ?? 0} />
      <InboxSheet open={inboxOpen} onClose={() => setInboxOpen(false)} />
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
