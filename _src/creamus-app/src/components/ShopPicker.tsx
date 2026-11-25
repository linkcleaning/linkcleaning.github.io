import { useMemo, useState } from 'react';
import { SHOP_GALLERY } from '../data/extras';
import Photo, { PhotoViewer } from './Photo';

/** 크림어스 실제 케이크 사진에서 '이 디자인처럼' 고르기 (최대 3장) */
export default function ShopPicker({ catId, picks, onChange }: { catId: string | null; picks: string[]; onChange: (p: string[]) => void }) {
  const [all, setAll] = useState(false);
  const [view, setView] = useState<number | null>(null);
  const list = useMemo(() => {
    const mine = SHOP_GALLERY.filter((p) => p.catId === catId);
    const rest = SHOP_GALLERY.filter((p) => p.catId !== catId);
    return all ? [...mine, ...rest] : mine.length ? mine : rest.slice(0, 6);
  }, [catId, all]);
  const toggle = (tag: string) => onChange(picks.includes(tag) ? picks.filter((t) => t !== tag) : picks.length >= 3 ? picks : [...picks, tag]);

  return (
    <div>
      <div className="grid grid-cols-3 gap-2">
        {list.map((p, i) => {
          const on = picks.includes(p.tag);
          return (
            <div key={p.tag} className={`relative overflow-hidden rounded-2xl ring-offset-2 transition ${on ? 'ring-[3px] ring-mocha' : ''}`}>
              <button type="button" onClick={() => toggle(p.tag)} className="block w-full" aria-label={`${p.tag} 디자인 ${on ? '빼기' : '고르기'}`}>
                <Photo src={p.src} alt="" className="aspect-[4/5] w-full" />
                <span className={`absolute left-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full text-[12px] font-bold shadow ${on ? 'bg-mocha text-white' : 'bg-white/85 text-transparent'}`}>✓</span>
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/55 to-transparent px-2 pb-1.5 pt-4 text-left text-[11px] font-bold text-white">{p.tag}</span>
              </button>
              <button type="button" onClick={() => setView(i)} className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-black/35 text-[12px] text-white" aria-label="크게 보기">⤢</button>
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex items-center justify-between">
        <span className="text-[12.5px] text-mute">{picks.length ? `고른 디자인: ${picks.join(', ')}` : '마음에 드는 사진을 눌러 주세요 (최대 3장)'}</span>
        <button type="button" onClick={() => setAll((v) => !v)} className="shrink-0 text-[12.5px] font-bold text-mocha underline underline-offset-4">{all ? '이 종류만 보기' : '전체 사진 보기'}</button>
      </div>
      {view !== null && <PhotoViewer photos={list.map((p) => p.src)} start={view} title={list[view]?.tag} onClose={() => setView(null)} />}
    </div>
  );
}
