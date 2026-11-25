import { useRef } from 'react';

/** 로고 — 5번 연속으로 톡톡 누르면 사장님 화면으로 */
export default function Logo({ onSecret }: { onSecret?: () => void }) {
  const taps = useRef<number[]>([]);
  const tap = () => {
    const now = Date.now();
    taps.current = [...taps.current.filter((t) => now - t < 1600), now];
    if (taps.current.length >= 5) { taps.current = []; onSecret?.(); }
  };
  return (
    <button type="button" onClick={tap} className="select-none text-left" aria-label="크림어스">
      <div className="font-en text-[30px] font-semibold leading-none tracking-[0.02em] text-ink">
        Cream<span className="italic text-rose">us</span>
      </div>
      <div className="mt-1 text-[11px] font-semibold tracking-[0.28em] text-mute">크림어스 · 광안리</div>
    </button>
  );
}
