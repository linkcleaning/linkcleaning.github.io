import { won } from '../lib/format';
import type { PriceLine } from '../lib/draft';
import { useState } from 'react';

type Props = { label: string; total: number; lines: PriceLine[]; cta: string; onNext: () => void; onBack?: () => void; disabled?: boolean };

export default function StickyBar({ label, total, lines, cta, onNext, onBack, disabled }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <div className="fixed inset-x-0 bottom-0 z-40">
      <div className="mx-auto max-w-[480px] px-3">
        {open && lines.length > 0 && (
          <div className="rise mb-2 rounded-[20px] border border-line bg-white/95 p-4 shadow-soft backdrop-blur">
            <div className="mb-2 text-[12px] font-semibold tracking-wider text-mute">예상 견적 내역</div>
            {lines.map((l, i) => (
              <div key={i} className="flex justify-between py-1 text-[14px]"><span>{l.label}</span><span className="tnum font-semibold">{i === 0 ? '' : '+'}{won(l.amount)}원</span></div>
            ))}
            <p className="mt-2 border-t border-line pt-2 text-[12px] text-mute">디자인·꽃 풍성함에 따라 상담 후 최종 금액을 안내드려요.</p>
          </div>
        )}
        <div className="safe-b rounded-t-[26px] border border-b-0 border-line bg-white/95 px-4 pt-3.5 shadow-[0_-8px_30px_-12px_rgba(44,34,30,.25)] backdrop-blur">
          <div className="flex items-center gap-3">
            {onBack && (
              <button type="button" onClick={onBack} className="flex h-[54px] shrink-0 items-center gap-0.5 rounded-2xl bg-blush px-3.5 text-[15px] font-bold" aria-label="이전 단계">
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>이전
              </button>
            )}
            <button type="button" onClick={() => setOpen((v) => !v)} className="min-w-0 flex-1 text-left">
              <div className="truncate text-[12px] font-medium text-mute">{label}{lines.length > 0 && <span className="ml-1 text-rose">{open ? '▾' : '▸'} 내역</span>}</div>
              <div className="tnum text-[24px] font-extrabold leading-tight tracking-tight">{won(total)}<span className="ml-0.5 text-[14px] font-semibold text-mute">원~</span></div>
            </button>
            <button type="button" disabled={disabled} onClick={onNext} className="h-[54px] shrink-0 rounded-2xl bg-ink px-6 text-[16px] font-bold text-cream transition active:scale-[.97] disabled:opacity-40">
              {cta}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
