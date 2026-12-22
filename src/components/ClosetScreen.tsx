// ───────────────────────────────────────────────
// 옷장: 헤어 · 상의 · 하의 · 신발 · 소품을 골라 입고, 코인으로 사기
//  · 가진 아이템은 누르면 바로 입음, 안 가진 아이템은 미리 입어보고 '사기'
// ───────────────────────────────────────────────
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useFamily } from '../hooks/useFamily';
import { CAT_LABEL, Gender, isOwned, Item, ItemCat, ITEM_BY_ID, ITEMS, migrateLook, NONE_OF } from '../lib/items';
import { Look, PICS, roleOf } from '../lib/types';
import CharacterAvatar, { PartThumb, picOf, picUrl } from './CharacterAvatar';
import { Coin, CoinBadge } from './ui';

type Tab = 'pic' | 'my' | 'new' | ItemCat;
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
  const [gf, setGf] = useState<'all' | Gender>(() => roleOf(me).g);
  const my = snap?.members[me];

  const list = useMemo(() => {
    if (!my || tab === 'pic') return [];
    if (tab === 'my') {
      const worn = Object.values(my.look).map((id) => ITEM_BY_ID[id]).filter((i) => i && i.style !== 'none');
      const bought = my.owned.map((id) => ITEM_BY_ID[id]).filter((i) => i && !Object.values(my.look).includes(i.id));
      return [...worn, ...bought];
    }
    const byG = (i: Item) => gf === 'all' || i.g === 'u' || i.g === gf;
    if (tab === 'new') return ITEMS.filter((i) => i.isNew && byG(i));
    return ITEMS.filter((i) => i.cat === tab && byG(i)).sort((a, b) => (a.g === b.g ? 0 : a.g === gf ? -1 : b.g === gf ? 1 : 0));
  }, [tab, my, gf]);

  if (!snap || !my || !backend) return null;
  const preview: Look = trying ? { ...my.look, [trying.cat]: trying.id } : my.look;
  const flash = (t: string) => {
    setMsg(t);
    setTimeout(() => setMsg(''), 1600);
  };

  const pick = async (it: Item) => {
    if (isOwned(my.owned, it.id)) {
      setTrying(null);
      const cur = migrateLook(my.look);
      // 이미 입고 있는 모자·안경·목도리·소품을 다시 누르면 벗기
      const off = cur[it.cat as keyof Look] === it.id && NONE_OF[it.cat];
      await backend.updateMember(me, { look: { ...cur, [it.cat]: off || it.id } });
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
        <CharacterAvatar member={me} look={preview} size={210} shadow={false} noImage forceSvg={!!trying} state={trying ? 'walking' : 'idle'} />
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
        <div className="mb-4 flex items-center justify-between rounded-full bg-[#EEF0F2] py-1.5 pl-5 pr-1.5">
          <span className="text-[16px] font-extrabold text-ink">
            {tab === 'pic' ? '그림 캐릭터' : TABS.find((t) => t.id === tab)?.label}
            {tab !== 'pic' && <span className="ml-1.5 text-[13px] font-semibold text-sub">{list.length}</span>}
          </span>
          {tab !== 'my' && tab !== 'foot' && tab !== 'pic' && (
            <div className="flex gap-1">
              {([['all', '전체'], ['m', '남자'], ['f', '여자']] as const).map(([k, l]) => (
                <button
                  key={k}
                  onClick={() => setGf(k)}
                  className="rounded-full px-3 py-1.5 text-[13px] font-bold"
                  style={gf === k ? { background: k === 'm' ? '#3B82F6' : k === 'f' ? '#E9468F' : '#16181D', color: '#FFF' } : { color: '#8A90A0' }}
                >
                  {l}
                </button>
              ))}
            </div>
          )}
        </div>
        {tab === 'pic' && (
          <div className="grid grid-cols-3 gap-2.5">
            <button
              onClick={() => backend.updateMember(me, { look: { ...my.look, pic: 'none' } })}
              className="flex aspect-square flex-col items-center justify-center rounded-[18px] p-2 text-center text-[12px] font-bold leading-tight text-ink/80 active:scale-95"
              style={{ background: !picOf(my.look) ? '#D3EEE5' : '#FFFFFF' }}
            >
              <span className="mb-1 text-[26px]">👕</span>옷 입히기
              <br />
              캐릭터
            </button>
            {PICS.map((p) => (
              <button
                key={p}
                onClick={() => backend.updateMember(me, { look: { ...my.look, pic: p } })}
                className="flex aspect-square items-end justify-center overflow-hidden rounded-[18px] p-1.5 active:scale-95"
                style={{ background: my.look.pic === p ? '#D3EEE5' : '#FFFFFF' }}
              >
                <img src={picUrl(p)} alt="" className="h-full w-full object-contain" draggable={false} />
              </button>
            ))}
          </div>
        )}
        {tab !== 'pic' && picOf(my.look) && (
          <div className="mb-3 rounded-2xl bg-paper px-4 py-3 text-[13px] font-semibold leading-snug text-sub">
            지금은 그림 캐릭터라 옷이 안 보여요. 눌러서 입어 볼 수는 있고, 늘 보이게 하려면 ‘그림’ 탭에서 ‘옷 입히기 캐릭터’를 고르세요.
          </div>
        )}
        <div className="grid grid-cols-4 gap-2.5">
          {list.map((it) => {
            const worn = (migrateLook(my.look) as unknown as Record<string, string>)[it.cat] === it.id;
            const owned = isOwned(my.owned, it.id);
            const sel = trying?.id === it.id;
            return (
              <button
                key={it.id}
                onClick={() => pick(it)}
                className="relative flex aspect-[4/5] flex-col items-center justify-start rounded-[18px] px-1.5 pb-1.5 pt-2 transition active:scale-95"
                style={{ background: worn ? '#D3EEE5' : '#FFFFFF', boxShadow: sel ? 'inset 0 0 0 2.5px #F0C66B' : undefined }}
                title={it.name}
              >
                <div className="relative w-full flex-1">
                  <PartThumb item={it} />
                  {owned && it.price > 0 && !worn && (
                    <span className="absolute bottom-0 left-1/2 -translate-x-1/2 rounded-full bg-paper/95 px-1.5 py-0.5 text-[10px] font-extrabold text-mint-deep shadow-sm">보유</span>
                  )}
                  {!owned && (
                    <span className="absolute bottom-0 left-1/2 flex -translate-x-1/2 items-center gap-0.5 rounded-full bg-paper/95 px-1.5 py-0.5 text-[10px] font-extrabold text-gold-deep shadow-sm">
                      <Coin size={10} />
                      {it.price}
                    </span>
                  )}
                </div>
                <span className="mt-1 line-clamp-2 w-full text-center text-[10px] font-semibold leading-[1.2] text-ink/80">{it.name}</span>
                {it.g !== 'u' && (
                  <span className="absolute left-1.5 top-1.5 rounded-md px-1 text-[9px] font-extrabold text-white" style={{ background: it.g === 'm' ? '#3B82F6' : '#E9468F' }}>
                    {it.g === 'm' ? '남' : '여'}
                  </span>
                )}
                {it.isNew && !owned && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#E5484D]" />}
                {worn && it.style !== 'none' && <span className="absolute right-1 top-1 rounded-full bg-mint px-1.5 py-[1px] text-[9px] font-extrabold text-white">착용</span>}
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
