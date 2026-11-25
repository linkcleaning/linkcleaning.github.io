// ───────────────────────────────────────────────
// 오늘의 걷기 횟수 보상
//  · ▶ 누르고 5분 + 200m 걸으면 1회 → 1회 +20 · 2회 +30 · 3회 +50
//  · 1회 채운 뒤 1시간 지나야 다음 회차 (하루 여러 번 나가서 걷게)
// ───────────────────────────────────────────────
import { AnimatePresence, motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useFamily } from '../hooks/useFamily';
import type { Tracker } from '../hooks/useTerritoryTracker';
import { RUN_DAY_COINS, RUN_KM_COINS, WALK_GAP_MS, WALK_MIN_M, WALK_MIN_MS, WALK_REWARDS, walksToday } from '../lib/game';
import { Coin } from './ui';

export function useWalkReward(tracker: Tracker) {
  const { backend, me } = useFamily();
  const [won, setWon] = useState<Won | null>(null);
  const busy = useRef(false);
  const ref = useRef(tracker);
  ref.current = tracker;

  useEffect(() => {
    const t = setInterval(async () => {
      const s = ref.current.session;
      if (!backend || busy.current || s.state !== 'walking') return;
      busy.current = true;
      try {
        // 달리기: 1km마다 +20, 오늘 첫 1km +50
        const km = Math.floor(s.meters / 1000);
        if (s.mode === 'run' && km > s.kmPaid) {
          const n = km - s.kmPaid;
          ref.current.markKmPaid(km);
          await backend.addCoins(me, n * RUN_KM_COINS);
          const first = await backend.claimRunDay(me).catch(() => false);
          setWon({
            emoji: '🏃',
            title: `${km}km 달리기 성공!`,
            coins: n * RUN_KM_COINS + (first ? RUN_DAY_COINS : 0),
            sub: first ? `오늘 첫 1km 보너스 +${RUN_DAY_COINS} 포함! 1km 더 달리면 +${RUN_KM_COINS}` : `1km 더 달리면 +${RUN_KM_COINS}`,
          });
        } else if (!s.rewarded) {
          const ms = s.elapsedMs + (s.runningSince ? Date.now() - s.runningSince : 0);
          if (ms >= WALK_MIN_MS && s.meters >= WALK_MIN_M) {
            const r = await backend.claimWalk(me);
            if (r) {
              ref.current.markRewarded();
              setWon({
                emoji: s.mode === 'run' ? '🏃' : '🚶',
                title: `오늘 ${r.n}번째 ${s.mode === 'run' ? '운동' : '걷기'} 완료!`,
                coins: r.coins,
                sub: r.n < WALK_REWARDS.length ? `1시간 뒤 또 나가면 +${WALK_REWARDS[r.n]}!` : '오늘 횟수 보상을 다 받았어요. 최고예요!',
              });
            }
          }
        }
      } catch {
        /* 다음에 다시 */
      }
      busy.current = false;
    }, 4000);
    return () => clearInterval(t);
  }, [backend, me]);

  return { won, close: () => setWon(null) };
}

function hhmm(t: number) {
  const d = new Date(t);
  return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** 홈 카드 */
export function WalkCountCard({ onStart }: { onStart: () => void }) {
  const { snap, me } = useFamily();
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((x) => x + 1), 30000);
    return () => clearInterval(t);
  }, []);
  const my = snap?.members[me];
  if (!my) return null;
  const w = walksToday(my);
  const done = w.count >= WALK_REWARDS.length;
  const waitUntil = w.lastAt ? w.lastAt + WALK_GAP_MS : 0;
  const waiting = !done && waitUntil > Date.now();
  const next = WALK_REWARDS[w.count];

  return (
    <div className="mt-7 rounded-[22px] bg-mist p-4">
      <div className="flex items-center justify-between">
        <span className="text-[16px] font-extrabold text-ink">🚶 오늘의 걷기</span>
        <span className="text-[12px] font-bold text-sub">
          {w.count}/{WALK_REWARDS.length}회
        </span>
      </div>
      <div className="mt-3 flex items-center gap-2">
        {WALK_REWARDS.map((c, i) => {
          const ok = i < w.count;
          return (
            <div key={i} className="flex flex-1 flex-col items-center gap-1">
              <div
                className="flex h-12 w-full items-center justify-center gap-1 rounded-2xl text-[15px] font-black"
                style={ok ? { background: '#10B981', color: '#fff' } : i === w.count ? { background: '#FFF5D9', color: '#C27C05', boxShadow: 'inset 0 0 0 2px #F2C14E' } : { background: '#fff', color: '#A8AEB8' }}
              >
                {ok ? <Check size={18} strokeWidth={3} /> : <Coin size={15} />}
                {ok ? '' : `+${c}`}
              </div>
              <span className={`text-[11px] font-bold ${ok ? 'text-mint-deep' : 'text-sub'}`}>{i + 1}회차</span>
            </div>
          );
        })}
      </div>
      <button onClick={onStart} disabled={done || waiting} className="mt-3 w-full rounded-xl bg-paper py-2.5 text-[13px] font-bold text-ink disabled:text-sub">
        {done
          ? '오늘 3번 다 걸었어요! 내일 또 만나요 🎉'
          : waiting
            ? `다음 걷기는 ${hhmm(waitUntil)}부터 · 잠깐 쉬어요`
            : `▶ 걷기 시작 · 5분·200m 걸으면 +${next}`}
      </button>
    </div>
  );
}

/** 걷는 중 화면 아래 카드에 넣는 진행 줄 */
export function WalkProgressLine({ tracker }: { tracker: Tracker }) {
  const { snap, me } = useFamily();
  const my = snap?.members[me];
  if (!my) return null;
  const s = tracker.session;
  const w = walksToday(my);
  if (s.rewarded) return <div className="mt-2 text-[12px] font-bold text-mint-deep">✓ 이번 걷기 횟수 보상 받았어요 (오늘 {w.count}회)</div>;
  if (w.count >= WALK_REWARDS.length) return null;
  const waitUntil = w.lastAt ? w.lastAt + WALK_GAP_MS : 0;
  if (waitUntil > Date.now()) return <div className="mt-2 text-[12px] font-semibold text-sub">다음 횟수 보상은 {hhmm(waitUntil)}부터예요</div>;
  const ms = s.elapsedMs + (s.runningSince ? Date.now() - s.runningSince : 0);
  const pct = Math.min(1, ms / WALK_MIN_MS) * 0.5 + Math.min(1, s.meters / WALK_MIN_M) * 0.5;
  return (
    <div className="mt-2">
      <div className="flex justify-between text-[12px] font-semibold text-sub">
        <span>
          {w.count + 1}회차 · {Math.min(5, Math.floor(ms / 60000))}/5분 · {Math.min(WALK_MIN_M, Math.round(s.meters))}/{WALK_MIN_M}m
        </span>
        <span className="font-extrabold text-gold-deep">+{WALK_REWARDS[w.count]}</span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-mist">
        <div className="h-full rounded-full bg-gold transition-all" style={{ width: `${pct * 100}%` }} />
      </div>
    </div>
  );
}

export type Won = { emoji: string; title: string; coins: number; sub: string };

export function WalkWon({ won, onClose }: { won: Won | null; onClose: () => void }) {
  return (
    <AnimatePresence>
      {won && (
        <motion.div className="fixed inset-0 z-[2300] flex items-center justify-center bg-ink/45 px-8" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div
            className="w-full max-w-sm rounded-[30px] bg-paper px-6 pb-6 pt-8 text-center"
            initial={{ scale: 0.7 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', damping: 13 }}
            onClick={(e) => e.stopPropagation()}
          >
            <motion.div className="text-[64px] leading-none" animate={{ y: [0, -8, 0] }} transition={{ repeat: Infinity, duration: 1 }}>
              {won.emoji}
            </motion.div>
            <div className="mt-3 text-[22px] font-black text-ink">{won.title}</div>
            <div className="mt-3 flex items-center justify-center gap-2 text-[36px] font-black text-gold-deep">
              <Coin size={32} />+{won.coins}
            </div>
            <p className="mt-2 text-[13px] text-sub">{won.sub}</p>
            <button onClick={onClose} className="mt-5 w-full rounded-2xl bg-ink py-3.5 text-[16px] font-bold text-white">
              좋아요!
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
