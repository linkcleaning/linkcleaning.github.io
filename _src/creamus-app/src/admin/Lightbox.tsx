import { useEffect, useRef, useState } from 'react';
import type { PhotoRef } from '../types';
import { usePhotoUrl } from './usePhoto';
import { storage } from '../services/storageService';
import { downloadBlob } from '../lib/share';

type Props = { photos: PhotoRef[]; start: number; orderId: string; onClose: () => void };

export default function Lightbox({ photos, start, orderId, onClose }: Props) {
  const [i, setI] = useState(start);
  const p = photos[i];
  const url = usePhotoUrl(p?.id);
  const touch = useRef<number | null>(null);
  const prev = () => setI((x) => (x - 1 + photos.length) % photos.length);
  const next = () => setI((x) => (x + 1) % photos.length);

  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); if (e.key === 'ArrowLeft') prev(); if (e.key === 'ArrowRight') next(); };
    window.addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  });

  async function download() {
    const b = await storage.getPhoto(p.id);
    if (b) downloadBlob(b, `${orderId}-사진${i + 1}.jpg`);
  }

  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-[#1A1412]">
      <div className="flex items-center justify-between px-4 pb-2 pt-[max(14px,env(safe-area-inset-top))] text-cream">
        <button type="button" onClick={onClose} className="grid h-11 w-11 place-items-center rounded-full bg-white/10 text-[20px]" aria-label="닫기">✕</button>
        <div className="tnum text-[14px] font-semibold">{i + 1} / {photos.length}</div>
        <button type="button" onClick={download} className="rounded-full bg-white/10 px-4 py-2.5 text-[13.5px] font-semibold">⬇︎ 저장</button>
      </div>
      <div
        className="relative flex flex-1 items-center justify-center overflow-hidden"
        onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => {
          if (touch.current === null) return;
          const dx = e.changedTouches[0].clientX - touch.current;
          if (Math.abs(dx) > 50) (dx > 0 ? prev : next)();
          touch.current = null;
        }}
      >
        {url ? <img src={url} alt={`참고 사진 ${i + 1}`} className="max-h-full max-w-full object-contain" style={{ touchAction: 'pinch-zoom' }} />
          : <div className="text-cream/60">사진을 불러오는 중…</div>}
        {photos.length > 1 && (
          <>
            <button type="button" onClick={prev} className="absolute left-2 grid h-12 w-12 place-items-center rounded-full bg-black/30 text-[26px] text-white" aria-label="이전 사진">‹</button>
            <button type="button" onClick={next} className="absolute right-2 grid h-12 w-12 place-items-center rounded-full bg-black/30 text-[26px] text-white" aria-label="다음 사진">›</button>
          </>
        )}
      </div>
      <div className="safe-b px-5 pt-3 text-cream">
        <div className="text-[12px] text-cream/50">{p.width}×{p.height}</div>
        <div className="mt-1 min-h-[44px] text-[16px] leading-relaxed">{p.memo ? `“${p.memo}”` : <span className="text-cream/40">메모 없음</span>}</div>
      </div>
    </div>
  );
}
