import { useRef, useState } from 'react';
import { activeEvents } from '../data/events';
import Photo from './Photo';

/** 대표 사진 아래 이벤트 창 — 옆으로 넘겨 보기 */
export default function EventBanners({ onNewYear }: { onNewYear: () => void }) {
  const list = activeEvents();
  const [idx, setIdx] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  if (!list.length) return null;

  return (
    <div className="rise mb-5">
      <div className="mb-2 flex items-baseline justify-between px-1">
        <span className="h-serif text-[17px]">지금 진행 중인 이벤트</span>
        {list.length > 1 && <span className="tnum text-[12px] font-semibold text-mute">{idx + 1} / {list.length}</span>}
      </div>
      <div ref={box} className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4"
        onScroll={(e) => { const el = e.currentTarget; setIdx(Math.round(el.scrollLeft / (el.clientWidth * 0.88))); }}>
        {list.map((ev) => {
          const xmas = ev.theme === 'xmas';
          return (
            <article key={ev.id} className={`relative w-[88%] shrink-0 snap-start overflow-hidden rounded-[22px] text-white shadow-soft ${xmas ? 'bg-[linear-gradient(150deg,#5B1F24,#8E3B36_55%,#3E4A35)]' : 'bg-[linear-gradient(150deg,#2C221E,#5A4436_60%,#B08A5A)]'}`}>
              {/* 반짝이 장식 */}
              <div className="pointer-events-none absolute inset-0 opacity-50" style={{ backgroundImage: 'radial-gradient(circle at 12% 18%, rgba(255,255,255,.55) 0 1.2px, transparent 2px), radial-gradient(circle at 78% 12%, rgba(255,255,255,.45) 0 1px, transparent 2px), radial-gradient(circle at 62% 70%, rgba(255,255,255,.35) 0 1px, transparent 2px), radial-gradient(circle at 30% 85%, rgba(255,255,255,.4) 0 1.2px, transparent 2px)' }} />
              <div className="relative p-5">
                <div className="font-en text-[15px] italic text-[#F3D9B1]">{ev.eyebrow}</div>
                <h3 className="h-serif mt-0.5 text-[21px] leading-snug">{ev.title}</h3>
                {ev.badge && (
                  <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-[#F3D9B1] px-3 py-1 text-[12px] font-extrabold text-[#5B1F24]">
                    🎁 {ev.badge.text}{ev.daysLeft !== null && ev.daysLeft >= 0 && <span className="rounded-full bg-[#5B1F24] px-1.5 py-px text-[10.5px] text-[#F3D9B1]">D-{ev.daysLeft}</span>}
                  </div>
                )}
                {ev.photos.length > 0 ? (
                  <div className="mt-3.5 grid grid-cols-3 gap-1.5">
                    {ev.photos.map((src) => <Photo key={src} src={src} alt="" className="aspect-[3/4] w-full rounded-xl" />)}
                  </div>
                ) : (
                  <div className="mt-3.5 grid h-[110px] place-items-center rounded-2xl border border-white/15 bg-white/5">
                    <div className="text-center">
                      <div className="font-en text-[44px] font-semibold leading-none tracking-wide text-[#F3D9B1]">2027</div>
                      <div className="mt-1 text-[11.5px] font-semibold tracking-[.3em] text-white/70">NEW YEAR CAKE</div>
                    </div>
                  </div>
                )}
                <ul className="mt-3.5 space-y-1 text-[13px] text-white/90">
                  {ev.lines.map((l) => <li key={l} className="flex gap-1.5"><span className="text-[#F3D9B1]">·</span>{l}</li>)}
                </ul>
                <div className="mt-4 space-y-2">
                  {ev.cta.href
                    ? <a href={ev.cta.href} className="flex h-12 items-center justify-center rounded-2xl bg-white text-[15px] font-bold text-ink active:scale-[.98]">{ev.cta.label} →</a>
                    : <button type="button" onClick={onNewYear} className="flex h-12 w-full items-center justify-center rounded-2xl bg-white text-[15px] font-bold text-ink active:scale-[.98]">{ev.cta.label} →</button>}
                  {ev.sub && <a href={ev.sub.href} target="_blank" rel="noopener" className="flex h-11 items-center justify-center rounded-2xl border border-white/30 text-[13.5px] font-semibold text-white/90">{ev.sub.label}</a>}
                </div>
              </div>
            </article>
          );
        })}
      </div>
      {list.length > 1 && (
        <div className="mt-2.5 flex justify-center gap-1.5">
          {list.map((e, i) => <span key={e.id} className={`h-1.5 rounded-full transition-all ${i === idx ? 'w-5 bg-mocha' : 'w-1.5 bg-line'}`} />)}
        </div>
      )}
    </div>
  );
}
