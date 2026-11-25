import { useState } from 'react';
import Photo, { PhotoViewer } from './Photo';
import { HERO } from '../data/photos';

/** 대표 케이크 사진 — 자동으로 천천히 계속 흘러가요. 손가락을 대면 잠깐 멈추고, 누르면 크게 */
export default function HeroMarquee() {
  const [view, setView] = useState<number | null>(null);
  const [hold, setHold] = useState(false);
  const list = [...HERO, ...HERO];
  return (
    <div className="rise -mx-4 mb-5 overflow-hidden" onTouchStart={() => setHold(true)} onTouchEnd={() => setHold(false)} onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}>
      <div className="marquee flex w-max gap-2 pl-4" style={{ animationPlayState: hold || view !== null ? 'paused' : 'running' }}>
        {list.map((src, k) => (
          <button key={k} type="button" onClick={() => setView(k % HERO.length)} className="shrink-0 overflow-hidden rounded-[20px]" aria-label={`대표 케이크 사진 ${(k % HERO.length) + 1}`}>
            <Photo src={src} alt="" loading={k < 4 ? 'eager' : 'lazy'} className={`h-[200px] ${k % 3 === 0 ? 'w-[160px]' : 'w-[130px]'}`} />
          </button>
        ))}
      </div>
      {view !== null && <PhotoViewer photos={HERO} start={view} title="크림어스 케이크" onClose={() => setView(null)} />}
    </div>
  );
}
