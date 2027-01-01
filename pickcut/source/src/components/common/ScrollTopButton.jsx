// ═════════════════════════════════════════════════════════════
// ScrollTopButton.jsx — '맨 위로' 버튼
// 사진 목록을 한 화면 반쯤 내리면 왼쪽 아래에 나타나고,
// 누르면 부드럽게 맨 위로 올라갑니다. (오른쪽 ＋ 버튼과 겹치지 않게 왼쪽)
// ═════════════════════════════════════════════════════════════
import { useEffect, useState } from 'react';

export default function ScrollTopButton({ targetRef }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const el = targetRef.current;
    if (!el) return;
    const onScroll = () => setShow(el.scrollTop > el.clientHeight * 0.5);
    onScroll();
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, [targetRef]);

  return (
    <button
      onClick={() => targetRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="맨 위로"
      className={`absolute bottom-[calc(env(safe-area-inset-bottom)+26px)] left-5 z-30 grid h-11 w-11 place-items-center rounded-full border border-line bg-panel/95 text-mark shadow-lg backdrop-blur transition-all duration-200 active:scale-95
        ${show ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0'}`}
    >
      {/* 위쪽 화살표 (앱의 빨강 포인트색) */}
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 19V5" />
        <path d="M5 12l7-7 7 7" />
      </svg>
    </button>
  );
}
