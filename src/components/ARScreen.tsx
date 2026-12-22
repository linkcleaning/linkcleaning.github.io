// ───────────────────────────────────────────────
// AR 카메라 화면 (포켓몬고 기본 AR 방식)
//  · 휴대폰 뒤 카메라 화면 위에 몬스터/상자가 떠 있고, 폰을 돌리면 그 자리에 있는 것처럼 움직임
//  · 흔한 몬스터: 발도장 볼을 위로 쓸어 던져 잡기
//  · 희귀·전설: 몬스터를 톡톡 쳐서 싸우고(빨간 ! 뜨면 막기) 기절시킨 뒤 잡기
//  · 보물상자: 톡톡 두드려 열기
// ───────────────────────────────────────────────
import { AnimatePresence, motion } from 'framer-motion';
import { Shield, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { josa } from '../lib/game';
import { useFamily } from '../hooks/useFamily';
import { ITEMS, isOwned } from '../lib/items';
import { CATCH_RATE, markSpawn, RARITY_COLOR, RARITY_LABEL, Spawn, SPECIES_BY_ID } from '../lib/monsters';
import { roleOf } from '../lib/types';
import MonsterSvg, { ChestSvg } from './MonsterSvg';
import { Coin } from './ui';

/** 아이폰은 기울기 센서를 쓰려면 버튼을 누른 순간 허락을 받아야 해요 */
export async function requestMotion() {
  const D = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
  try {
    if (D && typeof D.requestPermission === 'function') await D.requestPermission();
  } catch {
    /* 거부해도 카메라·터치는 됨 */
  }
}

type Phase = 'battle' | 'catch' | 'chest' | 'win' | 'flee' | 'lose';
type Throw = { id: number; x0: number; y0: number; x1: number; y1: number; hit: boolean; nice: boolean };

const BALLS = 5;
const FOV = 60; // 화면 폭에 보이는 각도

export default function ARScreen({ spawn, onClose, onDex }: { spawn: Spawn | null; onClose: () => void; onDex: () => void }) {
  return <AnimatePresence>{spawn && <AR key={spawn.id} spawn={spawn} onClose={onClose} onDex={onDex} />}</AnimatePresence>;
}

function AR({ spawn, onClose, onDex }: { spawn: Spawn; onClose: () => void; onDex: () => void }) {
  const { snap, me, backend } = useFamily();
  const sp = spawn.species ? SPECIES_BY_ID[spawn.species] : null;
  const isChest = spawn.kind === 'chest';
  const [phase, setPhase] = useState<Phase>(isChest ? 'chest' : sp && sp.rarity !== 'common' ? 'battle' : 'catch');
  const [cam, setCam] = useState<'on' | 'off' | 'wait'>('wait');
  const videoRef = useRef<HTMLVideoElement>(null);
  const [size, setSize] = useState({ w: window.innerWidth, h: window.innerHeight });
  const [, frame] = useState(0);

  // 방향: 처음 바라본 쪽에 몬스터를 놓음
  const heading = useRef<number | null>(null);
  const tilt = useRef(80);
  const anchor = useRef<number | null>(null);
  const hasSensor = useRef(false);
  const t0 = useRef(performance.now());

  // 전투
  const [mHp, setMHp] = useState(sp?.hp ?? 0);
  const [myHp, setMyHp] = useState(100);
  const [warn, setWarn] = useState(false);
  const blocked = useRef(false);
  const [hits, setHits] = useState<{ id: number; x: number; y: number; t: string; crit: boolean }[]>([]);
  const [shake, setShake] = useState(false);
  const stunned = useRef(false);

  // 잡기
  const [balls, setBalls] = useState(BALLS);
  const [thr, setThr] = useState<Throw | null>(null);
  const [inBall, setInBall] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const drag = useRef<{ x: number; y: number; t: number } | null>(null);

  // 상자
  const [taps, setTaps] = useState(0);
  const [reward, setReward] = useState<{ coins: number; item?: string } | null>(null);

  // ── 카메라 ──
  useEffect(() => {
    let stream: MediaStream | null = null;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => null);
        }
        setCam('on');
      } catch {
        setCam('off');
      }
    })();
    return () => stream?.getTracks().forEach((t) => t.stop());
  }, []);

  // ── 기울기 센서 ──
  useEffect(() => {
    const on = (e: DeviceOrientationEvent & { webkitCompassHeading?: number }) => {
      const h = e.webkitCompassHeading ?? (e.alpha != null ? 360 - e.alpha : null);
      if (h == null) return;
      hasSensor.current = true;
      heading.current = h;
      if (e.beta != null) tilt.current = e.beta;
      if (anchor.current == null) anchor.current = h;
    };
    window.addEventListener('deviceorientation', on as EventListener);
    const onR = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onR);
    let raf = 0;
    const loop = () => {
      frame((x) => (x + 1) % 1e6);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      window.removeEventListener('deviceorientation', on as EventListener);
      window.removeEventListener('resize', onR);
      cancelAnimationFrame(raf);
    };
  }, []);

  // 화면 속 몬스터 위치
  const t = (performance.now() - t0.current) / 1000;
  const wander = phase === 'battle' ? 14 : 9;
  let mx = size.w / 2 + Math.sin(t / 1.6) * wander * (size.w / FOV);
  let my = size.h * 0.42 + Math.sin(t / 1.1) * 10;
  if (hasSensor.current && heading.current != null && anchor.current != null) {
    let d = anchor.current + Math.sin(t / 1.6) * wander - heading.current;
    d = ((d + 540) % 360) - 180;
    mx = size.w / 2 + d * (size.w / FOV);
    my = size.h * 0.42 + (tilt.current - 80) * (size.h / 70) + Math.sin(t / 1.1) * 10;
  }
  const offLeft = mx < -60;
  const offRight = mx > size.w + 60;
  const mSize = Math.min(size.w * 0.52, 230);

  // ── 전투: 몬스터의 공격 ──
  useEffect(() => {
    if (phase !== 'battle') return;
    const iv = setInterval(() => {
      blocked.current = false;
      setWarn(true);
      setTimeout(() => {
        setWarn(false);
        if (!blocked.current) {
          setMyHp((h) => Math.max(0, h - 18));
          setShake(true);
          setTimeout(() => setShake(false), 350);
          navigator.vibrate?.(120);
        }
      }, 900);
    }, 2600);
    return () => clearInterval(iv);
  }, [phase]);

  useEffect(() => {
    if (phase === 'battle' && myHp <= 0) {
      setPhase('lose');
      markSpawn(spawn.id);
      backend?.recordCatch(me, null, 5, null).catch(() => null);
    }
  }, [myHp, phase, backend, me, spawn.id]);

  useEffect(() => {
    if (phase === 'battle' && sp && mHp <= 0) {
      stunned.current = true;
      setMsg('기절했어요! 지금 볼을 던져 잡으세요!');
      setTimeout(() => setMsg(null), 1800);
      setPhase('catch');
    }
  }, [mHp, phase, sp]);

  const attack = (e: React.PointerEvent) => {
    if (phase !== 'battle') return;
    const crit = Math.random() < 0.2;
    const dmg = Math.round((8 + Math.random() * 6) * (crit ? 2 : 1));
    setMHp((h) => Math.max(0, h - dmg));
    const id = Date.now() + Math.random();
    setHits((x) => [...x, { id, x: e.clientX, y: e.clientY, t: crit ? `치명타! -${dmg}` : `-${dmg}`, crit }]);
    setTimeout(() => setHits((x) => x.filter((h) => h.id !== id)), 700);
    navigator.vibrate?.(20);
  };

  // ── 잡기: 볼 던지기 ──
  const finishWin = useCallback(
    async (coins: number) => {
      if (!sp) return;
      markSpawn(spawn.id);
      setPhase('win');
      await backend?.recordCatch(me, sp.id, coins, sp.rarity !== 'common' ? `${RARITY_LABEL[sp.rarity]} ${sp.name}` : null).catch(() => null);
    },
    [backend, me, sp, spawn.id],
  );

  const onBallDown = (e: React.PointerEvent) => {
    if (phase !== 'catch' || thr || inBall || balls <= 0) return;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, t: performance.now() };
  };
  const onBallUp = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d || phase !== 'catch') return;
    const dy = d.y - e.clientY;
    const dx = e.clientX - d.x;
    if (dy < 50) return; // 위로 쓸어야 던져짐
    const x1 = Math.max(20, Math.min(size.w - 20, size.w / 2 + dx * 2.2));
    const y1 = Math.max(80, size.h - 120 - dy * 2.4);
    // 도착 순간의 몬스터 위치와 비교
    const dist = Math.hypot(x1 - mx, y1 - my);
    const hit = dist < mSize * 0.38;
    const nice = dist < mSize * 0.18;
    setThr({ id: Date.now(), x0: size.w / 2, y0: size.h - 110, x1, y1, hit, nice });
    setBalls((b) => b - 1);
    setTimeout(() => {
      if (!hit) {
        setThr(null);
        setMsg('빗나갔어요!');
        setTimeout(() => setMsg(null), 900);
        return;
      }
      setInBall(true);
      if (nice) setMsg('나이스!');
      const rate = stunned.current ? 0.95 : Math.min(0.95, CATCH_RATE[sp!.rarity] * (nice ? 1.25 : 1));
      setTimeout(() => {
        setMsg(null);
        if (Math.random() < rate) {
          finishWin(sp!.coins + (stunned.current ? Math.round(sp!.coins * 0.5) : 0));
        } else {
          setInBall(false);
          setThr(null);
          setMsg('앗, 빠져나왔어요!');
          setTimeout(() => setMsg(null), 1000);
        }
      }, 2100);
    }, 560);
  };

  useEffect(() => {
    if (phase === 'catch' && balls <= 0 && !thr && !inBall) {
      setPhase('flee');
      markSpawn(spawn.id);
    }
  }, [balls, thr, inBall, phase, spawn.id]);

  // ── 상자 ──
  const tapChest = async () => {
    if (phase !== 'chest' || reward) return;
    navigator.vibrate?.(15);
    const n = taps + 1;
    setTaps(n);
    if (n >= 6 && snap && backend) {
      const my2 = snap.members[me];
      const g = roleOf(me).g;
      let item: string | undefined;
      if (Math.random() < 0.25) {
        const pool = ITEMS.filter((i) => i.price > 0 && i.price <= 150 && !isOwned(my2.owned, i.id) && (i.g === 'u' || i.g === g));
        item = pool.length ? pool[Math.floor(Math.random() * pool.length)].id : undefined;
      }
      const coins = 15 + Math.floor(Math.random() * 46);
      setReward({ coins, item });
      markSpawn(spawn.id);
      await backend.recordCatch(me, null, coins, null).catch(() => null);
      if (item) await backend.adminGiveItem(me, item).catch(() => null);
      setTimeout(() => setPhase('win'), 1200);
    }
  };

  const color = sp ? RARITY_COLOR[sp.rarity] : '#F59E0B';
  const dexCount = sp && snap ? snap.members[me]?.dex?.[sp.id] ?? 0 : 0;

  return (
    <motion.div className="fixed inset-0 z-[2400] overflow-hidden bg-black" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      {/* 배경: 카메라 / 카메라 없을 땐 그림 */}
      <video ref={videoRef} playsInline muted className={`absolute inset-0 h-full w-full object-cover ${cam === 'on' ? '' : 'hidden'}`} />
      {cam !== 'on' && <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg,#9FD8F5 0%,#CDEFFF 55%,#9ED99A 56%,#6CBF6A 100%)' }} />}
      <motion.div className="absolute inset-0" animate={shake ? { x: [0, -10, 10, -6, 0] } : { x: 0 }} transition={{ duration: 0.3 }}>
        {/* 몬스터 · 상자 */}
        {!inBall && phase !== 'win' && phase !== 'flee' && phase !== 'lose' && (
          <motion.div
            className="absolute"
            style={{ left: mx - mSize / 2, top: my - mSize / 2, width: mSize, height: mSize, touchAction: 'none' }}
            onPointerDown={isChest ? tapChest : attack}
            animate={isChest ? (taps ? { rotate: [0, -8, 8, 0] } : {}) : warn ? { scale: [1, 1.12, 1] } : { scale: 1 }}
            transition={{ duration: 0.3 }}
            key={isChest ? `c${taps}` : 'm'}
          >
            <div className="absolute bottom-[-6%] left-1/2 h-[10%] w-[55%] -translate-x-1/2 rounded-[50%] bg-black/25 blur-[3px]" />
            {isChest ? <ChestSvg open={!!reward} className="h-full w-full" /> : <MonsterSvg species={sp!.id} className="h-full w-full" />}
            {warn && <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-[44px] font-black text-[#FF3B3B] drop-shadow">!</div>}
          </motion.div>
        )}
        {/* 화면 밖에 있을 때 */}
        {(offLeft || offRight) && phase !== 'win' && (
          <div className={`absolute top-1/2 -translate-y-1/2 rounded-full bg-black/55 px-4 py-2 text-[14px] font-bold text-white ${offLeft ? 'left-3' : 'right-3'}`}>
            {offLeft ? '← 왼쪽으로 돌려 보세요' : '오른쪽으로 돌려 보세요 →'}
          </div>
        )}
      </motion.div>

      {/* 데미지 숫자 */}
      {hits.map((h) => (
        <motion.div key={h.id} className={`pointer-events-none absolute font-black ${h.crit ? 'text-[30px] text-[#FFD43B]' : 'text-[24px] text-white'}`} style={{ left: h.x - 30, top: h.y - 30, textShadow: '0 2px 6px rgba(0,0,0,0.5)' }} initial={{ y: 0, opacity: 1 }} animate={{ y: -60, opacity: 0 }} transition={{ duration: 0.7 }}>
          {h.t}
        </motion.div>
      ))}

      {/* 던진 볼 */}
      {thr && (
        <motion.div
          key={thr.id}
          className="pointer-events-none absolute h-16 w-16"
          initial={{ left: thr.x0 - 32, top: thr.y0 - 32, scale: 1, rotate: 0 }}
          animate={
            inBall
              ? { left: thr.x1 - 24, top: thr.y1 + 30, scale: 0.75, rotate: [0, -25, 25, -25, 25, 0] }
              : thr.hit
                ? { left: thr.x1 - 32, top: [thr.y0 - 32, Math.min(thr.y0, thr.y1) - 140, thr.y1 - 32], scale: 0.7, rotate: 540 }
                : { left: thr.x1 - 32, top: [thr.y0 - 32, Math.min(thr.y0, thr.y1) - 140, size.h + 60], scale: 0.6, rotate: 720 }
          }
          transition={inBall ? { duration: 2, times: [0, 0.2, 0.4, 0.6, 0.8, 1] } : { duration: 0.55, ease: 'easeOut' }}
        >
          <PawBall />
        </motion.div>
      )}

      {/* 위: 닫기 · 이름 · 체력 */}
      <div className="safe-top absolute inset-x-0 top-0 px-4 pt-3">
        <div className="flex items-center gap-2">
          <button onClick={onClose} className="flex h-11 w-11 items-center justify-center rounded-full bg-black/45 text-white" aria-label="닫기">
            <X size={22} />
          </button>
          <div className="flex-1 rounded-2xl bg-black/45 px-4 py-2 text-white">
            <div className="flex items-center gap-2">
              <span className="text-[16px] font-extrabold">{isChest ? '보물상자' : sp!.name}</span>
              {sp && <span className="rounded-full px-2 py-0.5 text-[10px] font-extrabold" style={{ background: color }}>{RARITY_LABEL[sp.rarity]}</span>}
              {cam === 'off' && <span className="ml-auto text-[10px] text-white/70">카메라 없이 보는 중</span>}
            </div>
            {phase === 'battle' && sp && (
              <div className="mt-1.5 space-y-1">
                <Bar label={sp.name} v={mHp} max={sp.hp} c="#FF5A5A" />
                <Bar label="나" v={myHp} max={100} c="#34D399" />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 안내 */}
      <AnimatePresence>
        {msg && (
          <motion.div className="pointer-events-none absolute inset-x-0 top-[30%] flex justify-center" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }}>
            <span className="rounded-full bg-black/60 px-5 py-2.5 text-[18px] font-black text-white">{msg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 아래 */}
      <div className="safe-bottom absolute inset-x-0 bottom-0 px-5 pb-6">
        {phase === 'battle' && (
          <div className="flex flex-col items-center gap-2">
            <p className="rounded-full bg-black/45 px-4 py-1.5 text-[13px] font-bold text-white">몬스터를 톡톡 쳐서 공격! 빨간 ! 가 뜨면 막기</p>
            <button
              onPointerDown={() => {
                if (warn) {
                  blocked.current = true;
                  setMsg('막았다!');
                  setTimeout(() => setMsg(null), 600);
                }
              }}
              className={`flex h-20 w-20 items-center justify-center rounded-full border-4 border-white text-white shadow-xl transition ${warn ? 'scale-110 bg-[#3B82F6]' : 'bg-black/40'}`}
            >
              <Shield size={34} />
            </button>
          </div>
        )}
        {phase === 'catch' && (
          <div className="flex flex-col items-center gap-2">
            <p className="rounded-full bg-black/45 px-4 py-1.5 text-[13px] font-bold text-white">
              볼을 위로 쓸어 던지세요 · 남은 볼 {balls}개{stunned.current ? ' · 기절!' : ''}
            </p>
            {!thr && balls > 0 && (
              <div className="h-20 w-20 touch-none" onPointerDown={onBallDown} onPointerUp={onBallUp}>
                <PawBall />
              </div>
            )}
          </div>
        )}
        {phase === 'chest' && !reward && <p className="mx-auto w-fit rounded-full bg-black/45 px-4 py-1.5 text-[13px] font-bold text-white">상자를 톡톡 두드려 열어요 ({taps}/6)</p>}
      </div>

      {/* 결과 */}
      <AnimatePresence>
        {(phase === 'win' || phase === 'flee' || phase === 'lose') && (
          <motion.div className="absolute inset-0 flex items-center justify-center bg-black/50 px-8" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <motion.div className="w-full max-w-sm rounded-[30px] bg-paper px-6 pb-6 pt-6 text-center" initial={{ scale: 0.7 }} animate={{ scale: 1 }} transition={{ type: 'spring', damping: 13 }}>
              {phase === 'win' && isChest && reward && (
                <>
                  <ChestSvg open className="mx-auto h-32 w-32" />
                  <div className="mt-2 text-[22px] font-black text-ink">상자를 열었어요!</div>
                  <div className="mt-2 flex items-center justify-center gap-2 text-[34px] font-black text-gold-deep">
                    <Coin size={30} />+{reward.coins}
                  </div>
                  {reward.item && <p className="mt-1 text-[14px] font-bold text-mint-deep">🎁 옷장 아이템도 들어 있었어요: {ITEMS.find((i) => i.id === reward.item)?.name}</p>}
                </>
              )}
              {phase === 'win' && sp && (
                <>
                  <MonsterSvg species={sp.id} className="mx-auto h-36 w-36" />
                  <div className="mt-1 text-[24px] font-black text-ink">{sp.name} 잡았다!</div>
                  <div className="mt-1 text-[13px] text-sub">{sp.desc}</div>
                  <div className="mt-3 flex items-center justify-center gap-2 text-[32px] font-black text-gold-deep">
                    <Coin size={28} />+{sp.coins + (stunned.current ? Math.round(sp.coins * 0.5) : 0)}
                  </div>
                  <div className="mt-1 text-[12px] font-bold" style={{ color }}>
                    도감 {RARITY_LABEL[sp.rarity]} · 지금까지 {dexCount}마리
                  </div>
                </>
              )}
              {phase === 'flee' && sp && (
                <>
                  <div className="text-[56px]">💨</div>
                  <div className="mt-2 text-[22px] font-black text-ink">{josa(sp.name)} 도망갔어요</div>
                  <p className="mt-1 text-[13px] text-sub">15분마다 새 몬스터가 나타나요. 다시 걸어 보세요!</p>
                </>
              )}
              {phase === 'lose' && sp && (
                <>
                  <div className="text-[56px]">😵</div>
                  <div className="mt-2 text-[22px] font-black text-ink">{sp.name}에게 졌어요</div>
                  <p className="mt-1 text-[13px] text-sub">빨간 ! 가 뜰 때 방패를 눌러 막아 보세요. 위로금 +5 코인</p>
                </>
              )}
              <div className="mt-5 flex gap-2">
                {sp && (
                  <button onClick={onDex} className="rounded-2xl bg-mist px-5 py-3.5 text-[15px] font-bold text-ink">
                    도감
                  </button>
                )}
                <button onClick={onClose} className="flex-1 rounded-2xl bg-ink py-3.5 text-[16px] font-bold text-white">
                  좋아요!
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function Bar({ label, v, max, c }: { label: string; v: number; max: number; c: string }) {
  return (
    <div className="flex items-center gap-2 text-[11px] font-bold">
      <span className="w-14 truncate">{label}</span>
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/25">
        <div className="h-full rounded-full transition-all" style={{ width: `${(v / max) * 100}%`, background: c }} />
      </div>
      <span className="w-8 text-right tabular-nums">{v}</span>
    </div>
  );
}

/** 발도장 볼 (발바닥 무늬 공) */
export function PawBall() {
  return (
    <svg viewBox="0 0 64 64" className="h-full w-full drop-shadow-lg">
      <defs>
        <radialGradient id="pbg" cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#5EEAD4" />
          <stop offset="100%" stopColor="#0F766E" />
        </radialGradient>
      </defs>
      <circle cx="32" cy="32" r="29" fill="url(#pbg)" stroke="#fff" strokeWidth="3" />
      <path d="M3 32 H61" stroke="#fff" strokeWidth="4" />
      <circle cx="32" cy="32" r="9" fill="#fff" stroke="#0F766E" strokeWidth="3" />
      <g fill="#FFE27A">
        <ellipse cx="32" cy="16" rx="5" ry="4" />
        <circle cx="25" cy="10" r="2" />
        <circle cx="30" cy="8" r="2" />
        <circle cx="35" cy="8" r="2" />
        <circle cx="40" cy="10" r="2" />
      </g>
    </svg>
  );
}
