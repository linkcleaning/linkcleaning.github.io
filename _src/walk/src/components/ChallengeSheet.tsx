// ───────────────────────────────────────────────
// 주간 챌린지: 5분(≈500걸음) 이상 걸은 날마다 한 칸씩 채우기
//  · 1·3회차 +10, 2회차 +30, 4회차 +50 코인, 5회차 선물(옷장 아이템)
//  · 매주 월요일 0시에 새로 시작
// ───────────────────────────────────────────────
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useFamily } from '../hooks/useFamily';
import { loadMinutes } from '../hooks/useTerritoryTracker';
import { CHALLENGE_REWARDS, challengeDays, claimedThisWeek, weekKey, weekStart } from '../lib/game';
import { ITEMS, ITEM_BY_ID, isOwned } from '../lib/items';
import { roleOf } from '../lib/types';
import { HeadSvg } from './CharacterAvatar';
import { Coin } from './ui';

const WD = ['일', '월', '화', '수', '목', '금', '토'];

function useCountdown() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const end = weekStart();
  end.setDate(end.getDate() + 7);
  const ms = Math.max(0, end.getTime() - now);
  const d = Math.floor(ms / 86400000);
  const h = Math.floor((ms % 86400000) / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const p = (n: number) => String(n).padStart(2, '0');
  return { text: `${d}일 ${p(h)}:${p(m)}:${p(s)}`, end };
}

/** 홈 버튼의 빨간 점용 */
export function useChallengeReady() {
  const { snap, me } = useFamily();
  if (!snap) return false;
  const m = snap.members[me];
  return challengeDays(m, loadMinutes()) > claimedThisWeek(m);
}

export default function ChallengeSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return <AnimatePresence>{open && <Panel onClose={onClose} />}</AnimatePresence>;
}

function Panel({ onClose }: { onClose: () => void }) {
  const { snap, me, backend } = useFamily();
  const { text, end } = useCountdown();
  const [toast, setToast] = useState('');
  const busy = useRef(false);
  const my = snap?.members[me];
  const done = my ? challengeDays(my, loadMinutes()) : 0;
  const claimed = my ? claimedThisWeek(my) : 0;

  // 열면 받을 보상을 자동으로 받기
  useEffect(() => {
    if (!my || !backend || busy.current || done <= claimed) return;
    busy.current = true;
    (async () => {
      for (let r = claimed + 1; r <= done; r++) {
        const rw = CHALLENGE_REWARDS[r - 1];
        let itemId: string | null = null;
        let coins = rw.coins;
        if (rw.gift) {
          const pool = ITEMS.filter((i) => i.price > 0 && i.price <= 300 && !isOwned(my.owned, i.id) && (i.g === 'u' || i.g === roleOf(me).g));
          itemId = pool.length ? pool[Math.floor(Math.random() * pool.length)].id : null;
          if (!itemId) coins = 150;
        }
        const ok = await backend.claimChallenge(me, weekKey(), r, coins, itemId).catch(() => false);
        if (ok) {
          setToast(itemId ? `${r}회차 달성! 선물: ${ITEM_BY_ID[itemId].name} 🎁` : `${r}회차 달성! +${coins} 코인`);
          await new Promise((res) => setTimeout(res, 1400));
        }
      }
      setToast('');
      busy.current = false;
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done, claimed]);

  if (!snap || !my) return null;
  const color = roleOf(me).color;
  // 위 3개 · 아래 2개 (오른쪽에서 꺾여 내려오는 길)
  const pos = [
    { x: 18, y: 0 },
    { x: 50, y: 0 },
    { x: 82, y: 0 },
    { x: 66, y: 1 },
    { x: 34, y: 1 },
  ];

  return (
    <motion.div className="fixed inset-0 z-[2000] flex items-center justify-center bg-ink/45 px-5" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div
        className="relative w-full max-w-md overflow-hidden rounded-[32px] px-5 pb-10 pt-6"
        style={{ background: 'linear-gradient(180deg,#EEF8F3 0%,#CFEBDD 100%)' }}
        initial={{ scale: 0.92, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
      >
        <button onClick={onClose} className="absolute left-5 top-5 p-1 text-sub" aria-label="닫기">
          <X size={26} />
        </button>
        <h2 className="mt-6 text-center text-[30px] font-black tracking-tight text-ink">주간 챌린지</h2>
        <p className="mt-1 text-center text-[15px] font-semibold text-sub">
          <b style={{ color: '#0FA968' }}>5분 이상</b> 걷는 날마다 한 칸씩 채워져요
        </p>
        <div className="mt-7 text-center text-[42px] font-black tabular-nums tracking-tight text-ink">{text}</div>
        <div className="text-center text-[14px] font-semibold text-sub">
          {end.getMonth() + 1}/{end.getDate()}({WD[end.getDay()]}) 00:00까지
        </div>

        {/* 길 + 5칸 */}
        <div className="relative mx-auto mt-10 h-[300px] w-full">
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            <path d="M18 15 L82 15 Q98 40 66 67 L34 67" fill="none" stroke="#FFFFFF" strokeOpacity="0.85" strokeWidth="5" vectorEffect="non-scaling-stroke" style={{ strokeWidth: 16 }} />
          </svg>
          {pos.map((p, i) => {
            const r = i + 1;
            const isDone = r <= done;
            const rw = CHALLENGE_REWARDS[i];
            return (
              <div key={i} className="absolute flex -translate-x-1/2 flex-col items-center" style={{ left: `${p.x}%`, top: p.y ? 156 : 0 }}>
                <motion.div
                  className="relative flex h-[92px] w-[92px] items-center justify-center rounded-full"
                  style={{
                    background: isDone ? '#FFFFFF' : 'rgba(255,255,255,0.75)',
                    border: isDone ? `3px solid ${color}` : '3px dashed #A8AEB8',
                    boxShadow: isDone ? `0 8px 18px -8px ${color}` : undefined,
                  }}
                  initial={false}
                  animate={isDone ? { scale: [1, 1.08, 1] } : { scale: 1 }}
                  transition={{ duration: 0.5 }}
                >
                  {rw.gift ? (
                    <span className="text-[44px]" style={{ filter: isDone ? 'none' : 'grayscale(1) opacity(0.55)' }}>
                      🎁
                    </span>
                  ) : (
                    <div className="h-[70px] w-[70px]" style={{ filter: isDone ? 'none' : 'grayscale(1) opacity(0.5)' }}>
                      <HeadSvg look={my.look} />
                    </div>
                  )}
                  {!rw.gift && rw.coins >= 30 && (
                    <span className="absolute -right-6 -top-3 flex items-center gap-1 rounded-full border-2 border-[#F2DDA8] bg-[#FFF8E6] px-2 py-0.5 text-[15px] font-extrabold text-gold-deep">
                      <Coin size={16} />×{rw.coins}
                    </span>
                  )}
                  {r <= claimed && <span className="absolute -bottom-1 right-0 rounded-full bg-mint px-1.5 text-[10px] font-bold text-white">받음</span>}
                </motion.div>
                <span className={`mt-2 text-[16px] font-bold ${isDone ? 'text-ink' : 'text-sub'}`}>{r}회차</span>
              </div>
            );
          })}
        </div>
        <p className="text-center text-[12px] text-sub">이번 주 {done}/5일 · 하루 500걸음(약 5분) 이상 걸으면 한 칸</p>

        <AnimatePresence>
          {toast && (
            <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-x-6 bottom-4 rounded-2xl bg-ink px-4 py-3 text-center text-[14px] font-bold text-white">
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}
