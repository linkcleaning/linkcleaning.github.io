import { useState } from 'react';
import { activeEvents } from '../data/events';
import Photo from './Photo';

/** 대표 사진 아래 작은 이벤트 띠 — 옆으로 넘겨 보기 */
export default function EventBanners({ onNewYear }: { onNewYear: () => void }) {
  const list = activeEvents();
  const [idx, setIdx] = useState(0);
  if (!list.length) return null;

  return (
    <div className="rise mb-5">
      <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-4"
        onScroll={(e) => { const el = e.currentTarget; setIdx(Math.round(el.scrollLeft / (el.clientWidth * 0.86))); }}>
        {list.map((ev) => {
          const xmas = ev.theme === 'xmas';
          const go = ev.cta.href ? undefined : onNewYear;
          const Main = (props: { children: React.ReactNode }) => ev.cta.href
            ? <a href={ev.cta.href} className="flex min-w-0 flex-1 items-center gap-3">{props.children}</a>
            : <button type="button" onClick={go} className="flex min-w-0 flex-1 items-center gap-3 text-left">{props.children}</button>;
          return (
            <article key={ev.id} className={`relative flex w-[86%] shrink-0 snap-start items-center gap-2 overflow-hidden rounded-[18px] p-2.5 pr-3 text-white shadow-soft ${xmas ? 'bg-[linear-gradient(120deg,#5B1F24,#8E3B36)]' : 'bg-[linear-gradient(120deg,#2C221E,#6A5140)]'}`}>
              <Main>
                {ev.photos[0]
                  ? <Photo src={ev.photos[0]} alt="" className="h-[68px] w-[56px] shrink-0 rounded-xl" />
                  : <div className="grid h-[68px] w-[56px] shrink-0 place-items-center rounded-xl border border-white/15 bg-white/5 font-en text-[19px] font-semibold text-[#F3D9B1]">2027</div>}
                <div className="min-w-0">
                  <div className="truncate font-en text-[12.5px] italic text-[#F3D9B1]">{ev.eyebrow}</div>
                  <div className="truncate text-[15px] font-bold leading-tight">{ev.title}</div>
                  <div className="mt-1 truncate text-[11.5px] text-white/80">
                    {ev.badge ? <span className="mr-1 rounded-full bg-[#F3D9B1] px-1.5 py-px font-extrabold text-[#5B1F24]">{ev.badge.text}{ev.daysLeft !== null && ev.daysLeft >= 0 ? ` D-${ev.daysLeft}` : ''}</span> : ev.lines[0]}
                  </div>
                </div>
              </Main>
              <div className="flex shrink-0 flex-col items-end gap-1">
                {ev.cta.href
                  ? <a href={ev.cta.href} className="rounded-full bg-white px-2.5 py-1.5 text-[12px] font-bold text-ink">{ev.cta.label} ›</a>
                  : <button type="button" onClick={onNewYear} className="rounded-full bg-white px-2.5 py-1.5 text-[12px] font-bold text-ink">{ev.cta.label} ›</button>}
                {ev.sub && <a href={ev.sub.href} target="_blank" rel="noopener" className="px-1 text-[11px] font-semibold text-white/75 underline underline-offset-2">{ev.sub.label}</a>}
              </div>
            </article>
          );
        })}
      </div>
      {list.length > 1 && (
        <div className="mt-2 flex justify-center gap-1.5">
          {list.map((e, i) => <span key={e.id} className={`h-1.5 rounded-full transition-all ${i === idx ? 'w-4 bg-mocha' : 'w-1.5 bg-line'}`} />)}
        </div>
      )}
    </div>
  );
}
