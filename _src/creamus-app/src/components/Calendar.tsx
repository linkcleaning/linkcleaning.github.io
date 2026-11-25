import { useMemo, useState, type ReactNode } from 'react';
import { WD, parseYmd, ymd } from '../lib/format';

export type DayInfo = { disabled?: boolean; badge?: ReactNode; tone?: 'closed' | 'holiday' | 'muted' | 'normal' };

type Props = {
  selected?: string;
  onSelect: (date: string) => void;
  dayInfo: (date: string, d: Date) => DayInfo;
  minMonth?: Date;
  maxMonth?: Date;
  allowDisabledClick?: boolean;
};

export default function Calendar({ selected, onSelect, dayInfo, minMonth, maxMonth, allowDisabledClick }: Props) {
  const start = selected ? parseYmd(selected) : new Date();
  const [view, setView] = useState(new Date(start.getFullYear(), start.getMonth(), 1));
  const cells = useMemo(() => {
    const first = new Date(view.getFullYear(), view.getMonth(), 1);
    const days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
    const arr: (Date | null)[] = Array(first.getDay()).fill(null);
    for (let i = 1; i <= days; i++) arr.push(new Date(view.getFullYear(), view.getMonth(), i));
    while (arr.length % 7) arr.push(null);
    return arr;
  }, [view]);

  const monthKey = (d: Date) => d.getFullYear() * 12 + d.getMonth();
  const canPrev = !minMonth || monthKey(view) > monthKey(minMonth);
  const canNext = !maxMonth || monthKey(view) < monthKey(maxMonth);
  const today = ymd(new Date());

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <button type="button" disabled={!canPrev} onClick={() => setView(new Date(view.getFullYear(), view.getMonth() - 1, 1))}
          className="grid h-10 w-10 place-items-center rounded-full bg-cream text-[20px] disabled:opacity-25" aria-label="이전 달">‹</button>
        <div className="text-center">
          <div className="font-en text-[13px] italic tracking-widest text-rose">{view.toLocaleString('en', { month: 'long' })}</div>
          <div className="h-serif text-[19px]">{view.getFullYear()}년 {view.getMonth() + 1}월</div>
        </div>
        <button type="button" disabled={!canNext} onClick={() => setView(new Date(view.getFullYear(), view.getMonth() + 1, 1))}
          className="grid h-10 w-10 place-items-center rounded-full bg-cream text-[20px] disabled:opacity-25" aria-label="다음 달">›</button>
      </div>
      <div className="grid grid-cols-7 text-center text-[12px] font-semibold text-mute">
        {WD.map((w, i) => <div key={w} className={`pb-2 ${i === 0 ? 'text-[#C2564B]/80' : ''}`}>{w}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-y-1">
        {cells.map((d, i) => {
          if (!d) return <div key={i} />;
          const key = ymd(d);
          const info = dayInfo(key, d);
          const on = key === selected;
          const clickable = !info.disabled || allowDisabledClick;
          return (
            <button key={i} type="button" disabled={!clickable} onClick={() => onSelect(key)}
              className={`relative mx-auto flex h-[52px] w-full max-w-[52px] flex-col items-center justify-start rounded-2xl pt-1.5 transition
                ${on ? 'bg-ink text-cream' : info.tone === 'closed' ? 'bg-[#F6ECE8]' : ''}
                ${info.disabled && !on ? 'text-mute/40' : ''}`}>
              <span className={`tnum text-[15px] font-semibold ${key === today && !on ? 'underline decoration-rose decoration-2 underline-offset-4' : ''}`}>{d.getDate()}</span>
              {info.badge && <span className="mt-0.5 text-[9.5px] font-bold leading-none">{info.badge}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
