import { AnimatePresence, motion } from 'framer-motion';
import { BarChart3, Home, Map as MapIcon, Pause, Play, UserRound, X } from 'lucide-react';
import { ReactNode, useEffect, useState } from 'react';
import type { Session } from '../hooks/useTerritoryTracker';

export type TabId = 'home' | 'map' | 'stats' | 'my';

export const APP_VERSION = 'v26';

export function BottomNav({ tab, onChange }: { tab: TabId; onChange: (t: TabId) => void }) {
  const items: { id: TabId; label: string; icon: typeof Home }[] = [
    { id: 'home', label: '홈', icon: Home },
    { id: 'map', label: '발자국 지도', icon: MapIcon },
    { id: 'stats', label: '기록', icon: BarChart3 },
    { id: 'my', label: 'MY', icon: UserRound },
  ];
  return (
    <nav className="safe-bottom z-[1200] border-t border-line bg-paper">
      <div className="mx-auto grid max-w-md grid-cols-4">
        {items.map(({ id, label, icon: Icon }) => {
          const on = tab === id;
          return (
            <button key={id} onClick={() => onChange(id)} className="relative flex flex-col items-center gap-1 pb-2 pt-3">
              <Icon size={24} strokeWidth={on ? 2.4 : 1.8} className={on ? 'text-mint' : 'text-sub'} fill={on && (id === 'home' || id === 'my') ? 'currentColor' : 'none'} />
              <span className={`text-[11px] ${on ? 'font-bold text-mint' : 'text-sub'}`}>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[2000] flex items-end justify-center bg-ink/30" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div
            className="safe-bottom max-h-[82dvh] w-full max-w-md overflow-y-auto rounded-t-[28px] bg-paper px-5 pt-3"
            initial={{ y: 400 }}
            animate={{ y: 0 }}
            exit={{ y: 400 }}
            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line" />
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display font-extrabold tracking-tight text-[22px] text-ink">{title}</h2>
              <button onClick={onClose} className="rounded-full bg-cloud p-2 text-sub">
                <X size={18} />
              </button>
            </div>
            <div className="pb-6">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-[24px] bg-mist p-5 ${className}`}>{children}</div>;
}

/** 금화 (입체 동전) */
export function Coin({ size = 22 }: { size?: number }) {
  return (
    <span
      className="inline-block shrink-0 rounded-full"
      style={{
        width: size,
        height: size,
        background: 'radial-gradient(circle at 35% 30%, #FFE7A3 0%, #FBBF24 45%, #D97706 100%)',
        boxShadow: 'inset 0 -2px 0 rgba(146,64,14,0.35), inset 0 0 0 2px rgba(255,255,255,0.25)',
      }}
    />
  );
}

export function CoinBadge({ coins }: { coins: number }) {
  return (
    <div className="flex h-[46px] items-center gap-2 rounded-2xl border-[1.5px] border-line bg-paper px-4">
      <Coin size={22} />
      <span className="text-[18px] font-extrabold text-gold-deep">{coins.toLocaleString()}</span>
    </div>
  );
}

export function OutlineBtn({ children, onClick, label }: { children: ReactNode; onClick: () => void; label?: string }) {
  return (
    <button onClick={onClick} aria-label={label} className="flex h-[46px] min-w-[46px] items-center justify-center gap-1.5 rounded-2xl border-[1.5px] border-line bg-paper px-3.5 text-[15px] font-extrabold text-ink active:scale-95">
      {children}
    </button>
  );
}

export function PageTitle({ children }: { children: ReactNode }) {
  return <h1 className="py-4 text-center text-[19px] font-extrabold text-ink">{children}</h1>;
}

export function fmtDuration(ms: number) {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

/** 하단 검은 산책 바 (모든 탭 공통) */
export function WalkBar({ session, onPlay, onPause, onFinish, onOpen }: { session: Session; onPlay: () => void; onPause: () => void; onFinish: () => void; onOpen: () => void }) {
  const [, tick] = useState(0);
  useEffect(() => {
    if (session.state !== 'walking') return;
    const t = setInterval(() => tick((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, [session.state]);
  const ms = session.elapsedMs + (session.runningSince ? Date.now() - session.runningSince : 0);
  const label = session.state === 'walking' ? (session.mode === 'run' ? '달리는 중' : '걷는 중') : session.state === 'paused' ? '일시정지 중' : '걷기·달리기';
  const dist = session.meters >= 1000 ? `${(session.meters / 1000).toFixed(2)}km` : `${Math.round(session.meters)}m`;
  return (
    <div className="relative bg-paper px-4 pb-2 pt-1">
      {/* 본문이 바 밑으로 뚝 잘려 보이지 않게 살짝 흐리게 */}
      <div className="pointer-events-none absolute inset-x-0 -top-5 h-5 bg-gradient-to-t from-paper to-transparent" />
      <div onClick={onOpen} className={`flex ${session.state === 'idle' ? 'h-[50px]' : 'h-[60px]'} cursor-pointer items-center gap-3 rounded-[20px] bg-[#16181D] pl-5 pr-2 text-white shadow-[0_10px_24px_-10px_rgba(0,0,0,0.5)]`}>
        <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${session.state === 'walking' ? (session.mode === 'run' ? 'animate-pulse bg-[#F97316]' : 'animate-pulse bg-mint') : 'bg-white/40'}`} />
        <span className="shrink-0 text-[15px] font-bold">{label}</span>
        <span className="text-[17px] font-extrabold tabular-nums">{fmtDuration(ms)}</span>
        <span className="truncate text-[15px] font-semibold text-white/70">
          {dist} <span className="mx-1 text-white/25">|</span> {Math.round(session.steps).toLocaleString()}걸음
        </span>
        <div className="ml-auto flex shrink-0 items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          {session.state === 'paused' && (
            <button onClick={onFinish} className="flex h-11 items-center justify-center rounded-xl bg-white/10 px-3 text-[13px] font-bold active:scale-95">
              종료
            </button>
          )}
          <button
            onClick={session.state === 'walking' ? onPause : onPlay}
            aria-label={session.state === 'walking' ? '일시정지' : '산책 시작'}
            className={`flex ${session.state === 'idle' ? 'h-9 w-9' : 'h-11 w-11'} items-center justify-center rounded-xl bg-white text-[#16181D] active:scale-95`}
          >
            {session.state === 'walking' ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" className="ml-0.5" />}
          </button>
        </div>
      </div>
    </div>
  );
}

export function fmtNum(n: number) {
  return Math.round(n).toLocaleString();
}

export function fmtKm(m: number) {
  return (m / 1000).toFixed(m >= 10000 ? 1 : 2);
}

/** 맨 위로: 화면이 길어지면 오른쪽 아래(걷기 바 위)에 발바닥 버튼 */
export function TopButton({ show, onClick }: { show: boolean; onClick: () => void }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.button
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.6 }}
          onClick={onClick}
          aria-label="맨 위로"
          style={{ bottom: 'calc(140px + max(env(safe-area-inset-bottom), var(--sab, 0px)))' }}
          className="pointer-events-auto absolute left-1/2 z-[900] flex h-9 -translate-x-1/2 items-center gap-1 rounded-full bg-[#2B211E]/90 px-4 text-[13px] font-extrabold text-white shadow-[0_10px_20px_-8px_rgba(0,0,0,0.5)] active:scale-95"
        >
          <span className="text-[11px]">▲</span> 맨 위로
        </motion.button>
      )}
    </AnimatePresence>
  );
}
