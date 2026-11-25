import { useEffect, useState, type ImgHTMLAttributes } from 'react';

/** 카카오 사진은 referrer 없이 불러야 보여요. 못 불러오면 은은한 빈 칸으로 */
export default function Photo({ className = '', ...rest }: ImgHTMLAttributes<HTMLImageElement>) {
  const [bad, setBad] = useState(false);
  const [loaded, setLoaded] = useState(false);
  if (bad) return <div className={`bg-[linear-gradient(135deg,#F3E6E0,#FAF7F2)] ${className}`} aria-hidden="true" />;
  return (
    <img
      {...rest}
      referrerPolicy="no-referrer"
      loading={rest.loading || 'lazy'}
      decoding="async"
      onLoad={() => setLoaded(true)}
      onError={() => setBad(true)}
      className={`bg-blush object-cover transition-opacity duration-500 ${loaded ? 'opacity-100' : 'opacity-0'} ${className}`}
    />
  );
}

/** 사진 크게 보기 (넘겨 보기) */
export function PhotoViewer({ photos, start, title, onClose }: { photos: string[]; start: number; title?: string; onClose: () => void }) {
  const [i, setI] = useState(start);
  const [x0, setX0] = useState<number | null>(null);
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', k); };
  }, [onClose]);
  const go = (d: number) => setI((v) => (v + d + photos.length) % photos.length);
  return (
    <div className="fixed inset-0 z-[90] flex flex-col bg-[#1A1412]/95 backdrop-blur" onClick={onClose}>
      <div className="flex items-center justify-between px-4 pb-2 pt-[max(14px,env(safe-area-inset-top))] text-cream" onClick={(e) => e.stopPropagation()}>
        <div className="text-[14px] font-semibold">{title}</div>
        <button type="button" onClick={onClose} className="grid h-11 w-11 place-items-center rounded-full bg-white/10 text-[18px]" aria-label="닫기">✕</button>
      </div>
      <div className="relative flex flex-1 items-center justify-center px-3" onClick={(e) => e.stopPropagation()}
        onTouchStart={(e) => setX0(e.touches[0].clientX)}
        onTouchEnd={(e) => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 45) go(dx > 0 ? -1 : 1); setX0(null); }}>
        <img src={photos[i]} referrerPolicy="no-referrer" alt="" className="max-h-full max-w-full rounded-2xl object-contain" />
      </div>
      <div className="safe-b flex justify-center gap-1.5 pt-3" onClick={(e) => e.stopPropagation()}>
        {photos.map((_, k) => <button key={k} type="button" onClick={() => setI(k)} className={`h-1.5 rounded-full transition-all ${k === i ? 'w-5 bg-cream' : 'w-1.5 bg-cream/35'}`} aria-label={`${k + 1}번 사진`} />)}
      </div>
    </div>
  );
}
