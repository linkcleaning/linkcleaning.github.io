// ───────────────────────────────────────────────
// 옷장: 헤어 · 상의 · 하의 · 신발 · 소품을 골라 입고, 코인으로 사기
//  · 가진 아이템은 누르면 바로 입음, 안 가진 아이템은 미리 입어보고 '사기'
// ───────────────────────────────────────────────
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useFamily } from '../hooks/useFamily';
import { CAT_LABEL, isOwned, Item, ItemCat, ITEM_BY_ID, ITEMS } from '../lib/items';
import { Look } from '../lib/types';
import CharacterAvatar, { PartThumb } from './CharacterAvatar';
import { Coin, CoinBadge } from './ui';

type Tab = 'my' | 'new' | ItemCat;
const TABS: { id: Tab; label: string }[] = [
  { id: 'my', label: 'My' },
  { id: 'new', label: 'New' },
  ...(Object.keys(CAT_LABEL) as ItemCat[]).map((c) => ({ id: c as Tab, label: CAT_LABEL[c] })),
];

export default function ClosetScreen({ open, onClose }: { open: boolean; onClose: () => void }) {
  return <AnimatePresence>{open && <Closet onClose={onClose} />}</AnimatePresence>;
}

function Closet({ onClose }: { onClose: () => void }) {
  const { snap, me, backend } = useFamily();
  const [tab, setTab] = useState<Tab>('my');
  const [trying, setTrying] = useState<Item | null>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const my = snap?.members[me];

  const list = useMemo(() => {
    if (!my) return [];
    if (tab === 'my') {
      const worn = Object.values(my.look).map((id) => ITEM_BY_ID[id]).filter((i) => i && i.style !== 'none');
      const bought = my.owned.map((id) => ITEM_BY_ID[id]).filter((i) => i && !Object.values(my.look).includes(i.id));
      return [...worn, ...bought];
    }
    if (tab === 'new') return ITEMS.filter((i) => i.isNew);
    return ITEMS.filter((i) => i.cat === tab);
  }, [tab, my]);

  if (!snap || !my || !backend) return null;
  const preview: Look = trying ? { ...my.look, [trying.cat]: trying.id } : my.look;
  const flash = (t: string) => {
    setMsg(t);
    setTimeout(() => setMsg(''), 1600);
  };

  const pick = async (it: Item) => {
    if (isOwned(my.owned, it.id)) {
      setTrying(null);
      await backend.updateMember(me, { look: { ...my.look, [it.cat]: it.id } });
    } else {
      setTrying(it);
    }
  };

  const buy = async () => {
    if (!trying || busy) return;
    setBusy(true);
    const ok = await backend.buyItem(me, trying.id).catch(() => false);
    setBusy(false);
    if (ok) {
      flash(`${trying.name} 득템! 🎉`);
      setTrying(null);
    } else flash('코인이 부족하거나 연결이 불안정해요');
  };

  const short = trying ? Math.max(0, trying.price - my.coins) : 0;

  return (
    <motion.div
      className="safe-top fixed inset-0 z-[1800] mx-auto flex max-w-md flex-col bg-paper"
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', damping: 30, stiffness: 300 }}
    >
      {/* 헤더 */}
      <div className="flex items-center justify-between px-5 pt-3">
        <button onClick={onClose} className="flex h-[46px] w-[46px] items-center justify-center rounded-2xl border-[1.5px] border-line text-ink active:scale-95" aria-label="뒤로">
          <ChevronLeft size={24} />
        </button>
        <h1 className="text-[19px] font-extrabold text-ink">옷장</h1>
        <CoinBadge coins={my.coins} />
      </div>

      {/* 미리보기 */}
      <div className="relative flex h-[300px] shrink-0 items-center justify-center">
        <div className="absolute bottom-[34px] h-9 w-48 rounded-[50%] bg-[#E6F0EC]" />
        <CharacterAvatar member={me} look={preview} size={210} shadow={false} noImage state={trying ? 'walking' : 'idle'} />
        {trying && (
          <div className="absolute left-5 top-4 rounded-full bg-gold-soft px-3 py-1 text-[12px] font-bold text-gold-deep">입어보는 중</div>
        )}
      </div>

      {/* 탭 */}
      <div className="no-scrollbar flex shrink-0 gap-2.5 overflow-x-auto px-5 pb-3">
        {TABS.map((t) => {
          const on = tab === t.id;
          const isNewTab = t.id === 'new';
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className="shrink-0 rounded-full px-6 py-3 text-[16px] font-extrabold transition"
              style={
                on
                  ? isNewTab
                    ? { background: '#F0C66B', color: '#1F2430', boxShadow: '0 6px 18px -4px rgba(240,198,107,0.8)' }
                    : { background: '#16181D', color: '#FFFFFF' }
                  : isNewTab
                    ? { background: '#FBEBC4', color: '#8A6A1B' }
                    : { background: '#F2F3F5', color: '#9097A3' }
              }
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* 목록 */}
      <div className="flex-1 overflow-y-auto border-t border-line bg-mist px-5 pb-28 pt-4">
        <div className="mb-4 rounded-full bg-[#EEF0F2] py-2.5 text-center text-[16px] font-extrabold text-ink">
          {TABS.find((t) => t.id === tab)?.label}
          <span className="ml-1.5 text-[13px] font-semibold text-sub">{list.length}</span>
        </div>
        <div className="grid grid-cols-4 gap-2.5">
          {list.map((it) => {
            const worn = my.look[it.cat] === it.id;
            const owned = isOwned(my.owned, it.id);
            const sel = trying?.id === it.id;
            return (
              <button
                key={it.id}
                onClick={() => pick(it)}
                className="relative flex aspect-square flex-col items-center justify-center rounded-[18px] p-2 transition active:scale-95"
                style={{ background: worn ? '#D3EEE5' : '#FFFFFF', boxShadow: sel ? 'inset 0 0 0 2.5px #F0C66B' : undefined }}
                title={it.name}
              >
                <PartThumb item={it} />
                {!owned && (
                  <span className="absolute bottom-1.5 flex items-center gap-0.5 rounded-full bg-paper/90 px-1.5 py-0.5 text-[10px] font-extrabold text-gold-deep shadow-sm">
                    <Coin size={10} />
                    {it.price}
                  </span>
                )}
                {it.isNew && !owned && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#E5484D]" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* 구매 바 */}
      <AnimatePresence>
        {trying && (
          <motion.div
            className="safe-bottom absolute inset-x-0 bottom-0 px-4 pb-3"
            initial={{ y: 120 }}
            animate={{ y: 0 }}
            exit={{ y: 120 }}
          >
            <div className="flex items-center gap-3 rounded-[20px] bg-[#16181D] py-2 pl-5 pr-2 text-white shadow-[0_10px_24px_-10px_rgba(0,0,0,0.5)]">
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px] font-bold">{trying.name}</div>
                <div className="text-[12px] text-white/60">{short ? `코인 ${short}개 더 모으면 살 수 있어요` : `${CAT_LABEL[trying.cat]} · 사면 바로 입어요`}</div>
              </div>
              <button onClick={() => setTrying(null)} className="h-11 rounded-xl bg-white/10 px-3 text-[13px] font-bold">
                벗기
              </button>
              <button
                onClick={buy}
                disabled={!!short || busy}
                className="flex h-11 items-center gap-1.5 rounded-xl bg-white px-4 text-[15px] font-extrabold text-[#16181D] disabled:opacity-40"
              >
                <Coin size={16} /> {trying.price} 사기
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {msg && (
        <div className="pointer-events-none absolute inset-x-0 top-[330px] flex justify-center">
          <div className="rounded-full bg-ink px-4 py-2 text-[13px] font-bold text-white">{msg}</div>
        </div>
      )}
    </motion.div>
  );
}
