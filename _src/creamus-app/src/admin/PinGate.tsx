import { useEffect, useState } from 'react';
import { storage } from '../services/storageService';

export default function PinGate({ onOk, onExit }: { onOk: () => void; onExit: () => void }) {
  const [pin, setPin] = useState('');
  const [real, setReal] = useState<string | null>(null);
  const [shake, setShake] = useState(false);
  useEffect(() => { storage.getSettings().then((s) => setReal(s.pin)); }, []);
  useEffect(() => {
    if (pin.length < 4 || real === null) return;
    if (pin === real) { sessionStorage.setItem('creamus.admin', '1'); onOk(); }
    else { setShake(true); setTimeout(() => { setShake(false); setPin(''); }, 450); }
  }, [pin, real, onOk]);

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'];
  return (
    <div className="flex min-h-[100dvh] flex-col items-center px-8 pt-[max(48px,env(safe-area-inset-top))]">
      <button type="button" onClick={onExit} className="self-start text-[14px] font-semibold text-mute">‹ 주문 화면으로</button>
      <div className="mt-12 font-en text-[28px] font-semibold">Cream<span className="italic text-rose">us</span></div>
      <h1 className="h-serif mt-2 text-[20px]">사장님 관리</h1>
      <p className="mt-1 text-[13px] text-mute">비밀번호 4자리를 눌러 주세요</p>
      <div className={`mt-8 flex gap-4 transition-transform ${shake ? 'translate-x-3' : ''}`}>
        {[0, 1, 2, 3].map((i) => <span key={i} className={`h-3.5 w-3.5 rounded-full transition ${shake ? 'bg-[#C2564B]' : i < pin.length ? 'bg-ink' : 'bg-line'}`} />)}
      </div>
      <div className="mt-10 grid w-full max-w-[300px] grid-cols-3 gap-3">
        {keys.map((k, i) => k === '' ? <div key={i} /> : (
          <button key={i} type="button" onClick={() => setPin((p) => (k === '⌫' ? p.slice(0, -1) : (p + k).slice(0, 4)))}
            className="h-16 rounded-2xl bg-white text-[24px] font-semibold shadow-soft active:bg-blush">{k}</button>
        ))}
      </div>
    </div>
  );
}
