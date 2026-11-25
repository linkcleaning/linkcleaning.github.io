import { useEffect, useState } from 'react';

/** 아래로 내려가면 오른쪽 아래에 '맨 위로' 버튼 */
export default function ScrollTop({ bottom = 112 }: { bottom?: number }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const on = () => setShow(window.scrollY > 500);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  return (
    <div className="pointer-events-none fixed inset-x-0 z-[45]" style={{ bottom: `calc(${bottom}px + env(safe-area-inset-bottom))` }}>
      <div className="mx-auto flex max-w-[480px] justify-end px-4">
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="맨 위로"
          className={`grid h-12 w-12 place-items-center rounded-full border border-line bg-white/95 text-ink shadow-soft backdrop-blur transition-all duration-300 ${show ? 'pointer-events-auto translate-y-0 opacity-100' : 'translate-y-3 opacity-0'}`}
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
        </button>
      </div>
    </div>
  );
}
