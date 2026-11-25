import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';

const Ctx = createContext<(msg: string) => void>(() => undefined);
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<string | null>(null);
  const [last, setLast] = useState('');
  const t = useRef<number>();
  const show = useCallback((m: string) => {
    setMsg(m); setLast(m);
    window.clearTimeout(t.current);
    t.current = window.setTimeout(() => setMsg(null), 2300);
  }, []);
  return (
    <Ctx.Provider value={show}>
      {children}
      {last && <div className={`pointer-events-none fixed inset-x-0 bottom-28 z-[80] flex justify-center px-6 transition-all duration-300 ${msg ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'}`}>
        <div className="rounded-full bg-ink/90 px-5 py-3 text-[14px] font-medium text-cream shadow-lg backdrop-blur">{msg || last}</div>
      </div>}
    </Ctx.Provider>
  );
}
