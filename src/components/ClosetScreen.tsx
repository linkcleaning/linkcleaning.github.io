// ───────────────────────────────────────────────
// 미니미 꾸미기 (v23): 동물 종이인형 옷장 & 코인 상점
//  · 6종 제주 동물 중 하나 고르기 (무료, 언제든 바꾸기)
//  · 안 가진 옷: 누르면 미리 입어 보고 가격·[구매하기] (코인 부족하면 몇 개 더 필요한지)
//  · 가진 옷: 누르면 바로 입기 / 다시 누르면 벗기
//  · 가족 서버 + 이 폰(localStorage) 둘 다 저장
// ───────────────────────────────────────────────
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft } from 'lucide-react';
import { useRef, useState } from 'react';
import { useFamily } from '../hooks/useFamily';
import { ANIMALS, AnimalId, DOLL_ITEMS, DOLL_TABS, DollItem, DollSlot, withDoll } from '../lib/doll';
import { isOwned } from '../lib/items';
import type { Look } from '../lib/types';
import { AnimalDoll, DOLL_HEAD_VIEW } from './AnimalDoll';
import { Coin, CoinBadge } from './ui';

export default function ClosetScreen({ open, onClose }: { open: boolean; onClose: () => void }) {
  return <AnimatePresence>{open && <Closet onClose={onClose} />}</AnimatePresence>;
}

/** 이 폰에도 저장 (앱을 껐다 켜도, 서버가 늦어도 유지) */
export const dollKey = (me: string) => `bdj_doll_${me}`;
export function saveDollLocal(me: string, look: Look, owned: string[]) {
  try {
    const pick = ['animal', 'dhat', 'dtop', 'dbottom', 'dshoes', 'deyes', 'dbag', 'dhand', 'dollAt'] as const;
    const l: Record<string, unknown> = {};
    for (const k of pick) if (look[k] !== undefined) l[k] = look[k];
    localStorage.setItem(dollKey(me), JSON.stringify({ look: l, owned: owned.filter((id) => id.startsWith('d_')), at: look.dollAt ?? Date.now() }));
  } catch {
    /* 저장 공간 문제는 무시 */
  }
}

function thumbView(it: DollItem) {
  switch (it.slot) {
    case 'dhat':
      return it.style === 'gyulband' ? '40 -4 120 100' : '36 -8 128 100';
    case 'dtop':
      return '40 100 120 100';
    case 'dbottom':
      return it.style === 'dress' || it.style === 'overall' ? '40 104 120 120' : '44 150 112 76';
    case 'dshoes':
      return '62 192 76 40';
    case 'deyes':
      return '52 50 96 60';
    case 'dbag':
      return it.style === 'backpack' ? '50 104 100 90' : '70 108 90 90';
    case 'dhand':
      return it.style === 'umbrella' ? '96 44 104 136' : '30 128 54 60';
    default:
      return '0 0 200 230';
  }
}

function Closet({ onClose }: { onClose: () => void }) {
  const { snap, me, backend } = useFamily();
  const [tab, setTab] = useState(DOLL_TABS[0].id);
  const [trying, setTrying] = useState<DollItem | null>(null);
  const [done, setDone] = useState<DollItem | null>(null);
  const [busy, setBusy] = useState(false);
  const spinning = useRef(false);
  const [msg, setMsg] = useState('');
  const [gacha, setGacha] = useState<null | 'spin' | { item: DollItem | null; refund: number }>(null);
  const my = snap?.members[me];
  if (!snap || !my || !backend) return null;

  const look = withDoll(my.look, me);
  const preview: Look = trying ? { ...look, [trying.slot]: trying.id } : look;
  const owned = my.owned ?? [];
  const tabDef = DOLL_TABS.find((t) => t.id === tab)!;
  const list = DOLL_ITEMS.filter((i) => tabDef.slots.includes(i.slot));

  const flash = (t: string) => {
    setMsg(t);
    setTimeout(() => setMsg(''), 1800);
  };

  const save = async (next: Look) => {
    const withAt = { ...next, dollAt: Date.now() };
    saveDollLocal(me, withAt, owned);
    await backend.updateMember(me, { look: withAt });
  };

  const pickAnimal = async (a: AnimalId) => {
    setTrying(null);
    if (look.animal === a) return;
    await save({ ...look, animal: a });
    flash(`${ANIMALS.find((x) => x.id === a)!.name}${ANIMALS.find((x) => x.id === a)!.emoji} 변신!`);
  };

  const tapItem = async (it: DollItem) => {
    if (isOwned(owned, it.id)) {
      setTrying(null);
      const worn = look[it.slot as DollSlot] === it.id;
      await save({ ...look, [it.slot]: worn ? 'none' : it.id });
      return;
    }
    setTrying(trying?.id === it.id ? null : it);
  };

  const buy = async () => {
    if (!trying || busy) return;
    setBusy(true);
    const ok = await backend.buyItem(me, trying.id).catch(() => false);
    setBusy(false);
    if (ok) {
      saveDollLocal(me, { ...look, [trying.slot]: trying.id, dollAt: Date.now() }, [...owned, trying.id]);
      setDone(trying);
      setTrying(null);
      setTimeout(() => setDone(null), 1900);
    } else flash('코인이 부족하거나 연결이 불안정해요');
  };

  const short = trying ? Math.max(0, trying.price - my.coins) : 0;

  // 행운 뽑기: 30코인 → 아직 없는 옷·소품 하나 (다 모았으면 15코인 돌려받기)
  const freeKey = `bdj_free_gacha_${me}`;
  const today = new Date().toLocaleDateString('sv-SE');
  const free = (() => {
    try {
      return localStorage.getItem(freeKey) !== today;
    } catch {
      return false;
    }
  })();
  const GACHA = free ? 0 : 30;
  const spin = async () => {
    if (gacha || spinning.current) return;
    spinning.current = true;
    setTimeout(() => (spinning.current = false), 3000);
    if (my.coins < GACHA) return flash(`코인 ${GACHA - my.coins}개가 더 필요해요`);
    if (free) {
      try {
        localStorage.setItem(freeKey, today);
      } catch {
        /* 무시 */
      }
    }
    setTrying(null);
    setGacha('spin');
    const pool = DOLL_ITEMS.filter((i) => i.price > 0 && !owned.includes(i.id));
    await new Promise((r) => setTimeout(r, 1300));
    try {
      if (!pool.length) {
        if (GACHA) await backend.addCoins(me, -GACHA + 15);
        else await backend.addCoins(me, 5);
        setGacha({ item: null, refund: GACHA ? 15 : 5 });
        return;
      }
      const item = pool[Math.floor(Math.random() * pool.length)];
      if (GACHA) await backend.addCoins(me, -GACHA);
      const nextOwned = [...owned, item.id];
      const nextLook = { ...look, [item.slot]: item.id, dollAt: Date.now() };
      saveDollLocal(me, nextLook, nextOwned);
      await backend.updateMember(me, { owned: nextOwned, look: nextLook });
      setGacha({ item, refund: 0 });
    } catch {
      setGacha(null);
      flash('연결이 불안정해요. 잠시 후 다시 돌려 주세요');
    }
  };

  return (
    <motion.div
      className="safe-top fixed inset-0 z-[1800] mx-auto flex max-w-md flex-col bg-[#FBF6EC]"
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', damping: 30, stiffness: 300 }}
    >
      {/* 헤더 */}
      <div className="flex items-center justify-between px-5 pt-3">
        <button onClick={onClose} className="flex h-[46px] w-[46px] items-center justify-center rounded-2xl border-[1.5px] border-[#E8DCC8] bg-white text-ink active:scale-95" aria-label="뒤로">
          <ChevronLeft size={24} />
        </button>
        <h1 className="text-[19px] font-extrabold text-[#5B3F36]">미니미 꾸미기</h1>
        <CoinBadge coins={my.coins} />
      </div>

      {/* 행운 뽑기 */}
      <div className="px-4 pt-3">
        <button
          onClick={spin}
          className="flex w-full items-center gap-3 rounded-2xl px-4 py-2.5 text-left active:scale-[0.99]"
          style={{ background: 'linear-gradient(100deg,#FFE3B3,#FFC9D6)', boxShadow: '0 8px 18px -10px rgba(233,70,143,0.6)' }}
        >
          <motion.span className="text-[28px]" animate={gacha === 'spin' ? { rotate: [0, -20, 20, -20, 20, 0] } : { rotate: [0, -6, 6, 0] }} transition={{ duration: gacha === 'spin' ? 0.6 : 2.4, repeat: Infinity }}>
            🎁
          </motion.span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-extrabold text-[#5B3F36]">{free ? '행운 뽑기 · 오늘 무료 1회!' : '행운 뽑기 · 30코인'}</span>
            <span className="block text-[11.5px] font-semibold text-[#8A6A5E]">{free ? '매일 한 번은 공짜! 아직 없는 옷·소품이 랜덤으로' : my.coins >= GACHA ? '아직 없는 옷·소품 중 하나가 랜덤으로!' : `코인 ${GACHA - my.coins}개만 더 모으면 돌릴 수 있어요`}</span>
          </span>
          <span className="rounded-xl bg-white/80 px-3 py-2 text-[13px] font-extrabold text-[#E9468F]">{gacha === 'spin' ? '두근두근…' : '돌리기'}</span>
        </button>
      </div>

      {/* 미리보기 */}
      <div className="relative flex h-[220px] shrink-0 items-end justify-center">
        <div className="absolute bottom-3 h-7 w-40 rounded-[50%] bg-[#EDE2CF]" />
        <motion.div className="relative h-[205px] w-[178px]" animate={{ y: [0, -4, 0] }} transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}>
          <AnimalDoll look={preview} />
        </motion.div>
        {trying && <div className="absolute left-5 top-3 rounded-full bg-[#FFE7B8] px-3 py-1 text-[12px] font-bold text-[#9A6A12]">입어 보는 중</div>}
        <AnimatePresence>
          {done && (
            <motion.div
              className="absolute inset-x-6 top-6 z-20 rounded-2xl bg-[#5B3F36] px-4 py-3 text-center text-white shadow-lg"
              initial={{ opacity: 0, y: -10, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <div className="text-[22px]">🎉✨</div>
              <div className="text-[15px] font-extrabold">구매 완료! 내 옷장에 저장되었습니다</div>
              <div className="text-[12px] text-white/70">{done.name} · 바로 입었어요</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* 동물 고르기 */}
      <div className="no-scrollbar flex shrink-0 gap-2 overflow-x-auto px-4 pb-3">
        {ANIMALS.map((an) => {
          const on = look.animal === an.id;
          return (
            <button key={an.id} onClick={() => pickAnimal(an.id)} className="flex w-[64px] shrink-0 flex-col items-center gap-1 active:scale-95">
              <span className="flex h-[58px] w-[58px] items-center justify-center overflow-hidden rounded-full bg-white" style={{ boxShadow: on ? '0 0 0 3px #F5862B' : '0 0 0 1.5px #E8DCC8' }}>
                <span className="mt-2 h-[54px] w-[54px]">
                  <AnimalDoll look={{ ...look, animal: an.id }} only="head" viewBox={DOLL_HEAD_VIEW} clip />
                </span>
              </span>
              <span className={`whitespace-nowrap text-center text-[10px] leading-tight tracking-tight ${on ? 'font-extrabold text-[#5B3F36]' : 'font-semibold text-[#9B8B80]'}`}>{an.name.replace('돌하르방 ', '하르방 ')}</span>
            </button>
          );
        })}
      </div>

      {/* 탭 */}
      <div className="flex shrink-0 gap-2 px-4 pb-3">
        {DOLL_TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className="flex-1 rounded-full py-2.5 text-[14px] font-extrabold transition"
            style={tab === t.id ? { background: '#5B3F36', color: '#FFF' } : { background: '#F1E7D6', color: '#9B8B80' }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* 목록 */}
      <div className="flex-1 overflow-y-auto border-t border-[#EADFCB] px-4 pb-32 pt-3">
        <div className="grid grid-cols-3 gap-2.5">
          {list.map((it) => {
            const own = isOwned(owned, it.id);
            const worn = look[it.slot] === it.id;
            const sel = trying?.id === it.id;
            return (
              <button
                key={it.id}
                onClick={() => tapItem(it)}
                className="relative flex flex-col items-center rounded-[18px] bg-white px-1.5 pb-2 pt-1.5 transition active:scale-95"
                style={{ boxShadow: sel ? 'inset 0 0 0 2.5px #F5862B' : worn ? 'inset 0 0 0 2.5px #10B981' : 'inset 0 0 0 1.5px #EFE5D3', outline: 'none' }}
              >
                <div className="h-[78px] w-full">
                  <AnimalDoll look={{ animal: look.animal, [it.slot]: it.id } as unknown as Look} only={it.slot} viewBox={thumbView(it)} faint clip />
                </div>
                <span className="mt-0.5 line-clamp-1 w-full text-center text-[12px] font-bold text-[#5B3F36]">{it.name}</span>
                {worn ? (
                  <span className="mt-1 rounded-full bg-mint px-2 py-0.5 text-[10.5px] font-extrabold text-white">착용 중</span>
                ) : own ? (
                  <span className="mt-1 rounded-full bg-[#E6F4EE] px-2 py-0.5 text-[10.5px] font-extrabold text-mint-deep">보유 · 입기</span>
                ) : (
                  <span className="mt-1 flex items-center gap-0.5 rounded-full bg-[#FFF2D6] px-2 py-0.5 text-[11px] font-extrabold text-[#9A6A12]">
                    <Coin size={11} />
                    {it.price}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <p className="mt-4 text-center text-[11px] text-[#B0A296]">입고 있는 옷을 한 번 더 누르면 벗어요 · 걷기 보상(+20·+30·+50)으로 코인을 모아요</p>
      </div>

      {/* 구매 바 */}
      <AnimatePresence>
        {trying && (
          <motion.div className="safe-bottom absolute inset-x-0 bottom-0 px-4 pb-3" initial={{ y: 140 }} animate={{ y: 0 }} exit={{ y: 140 }}>
            <div className="rounded-[22px] bg-[#2B211E] p-3 pl-5 text-white shadow-[0_10px_24px_-10px_rgba(0,0,0,0.5)]">
              <div className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[16px] font-bold">{trying.name}</div>
                  <div className="flex items-center gap-1 text-[13px] text-white/70">
                    <Coin size={13} /> {trying.price}코인 · 내 코인 {my.coins}
                  </div>
                </div>
                <button onClick={() => setTrying(null)} className="h-11 rounded-xl bg-white/10 px-3 text-[13px] font-bold">
                  취소
                </button>
                <button
                  onClick={buy}
                  disabled={!!short || busy}
                  className="flex h-11 items-center gap-1 rounded-xl px-4 text-[15px] font-extrabold disabled:opacity-100"
                  style={short ? { background: 'rgba(255,255,255,0.12)', color: 'rgba(255,255,255,0.45)' } : { background: '#F5932B', color: '#FFFFFF' }}
                >
                  구매하기
                </button>
              </div>
              {short > 0 && <div className="mt-2 rounded-xl bg-[#E5484D]/20 px-3 py-1.5 text-[13px] font-bold text-[#FFB4B6]">코인 {short}개가 더 필요해요 · 조금만 더 걸어 볼까요? 👣</div>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 뽑기 결과 */}
      <AnimatePresence>
        {gacha && gacha !== 'spin' && (
          <motion.div className="absolute inset-0 z-30 flex items-center justify-center bg-black/40 px-8" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setGacha(null)}>
            <motion.div className="w-full max-w-[300px] rounded-[28px] bg-[#FBF6EC] p-5 text-center" initial={{ scale: 0.6, rotate: -8 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', damping: 12 }} onClick={(e) => e.stopPropagation()}>
              {gacha.item ? (
                <>
                  <div className="text-[13px] font-extrabold text-[#E9468F]">✨ 행운 뽑기 결과 ✨</div>
                  <div className="mx-auto mt-2 h-[150px] w-[150px] rounded-full bg-white p-2">
                    <AnimalDoll look={{ ...look, [gacha.item.slot]: gacha.item.id }} />
                  </div>
                  <div className="mt-3 text-[20px] font-black text-[#5B3F36]">{gacha.item.name}</div>
                  <div className="mt-1 text-[13px] text-[#8A6A5E]">
                    {gacha.item.price}코인짜리가 나왔어요! {gacha.item.price >= 60 ? '대박 🎉' : ''} 바로 입혀 줬어요
                  </div>
                </>
              ) : (
                <>
                  <div className="text-[40px]">🏆</div>
                  <div className="mt-1 text-[18px] font-black text-[#5B3F36]">옷장을 전부 모았어요!</div>
                  <div className="mt-1 text-[13px] text-[#8A6A5E]">더 나올 게 없어서 {gacha.refund}코인을 드렸어요</div>
                </>
              )}
              <button onClick={() => setGacha(null)} className="mt-4 w-full rounded-2xl bg-[#5B3F36] py-3 text-[15px] font-bold text-white">
                좋아요!
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {msg && (
        <div className="pointer-events-none absolute inset-x-0 top-1/3 flex justify-center">
          <div className="rounded-2xl bg-[#2B211E] px-4 py-2.5 text-[14px] font-bold text-white">{msg}</div>
        </div>
      )}
    </motion.div>
  );
}
