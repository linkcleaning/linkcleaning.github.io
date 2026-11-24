// ───────────────────────────────────────────────
// 가족 데이터 컨텍스트: 가족 코드 · '나는 누구' · 백엔드 선택(Firebase/데모)
// ───────────────────────────────────────────────
import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import { firebaseEnabled } from '../lib/firebaseConfig';
import { LocalBackend } from '../lib/localBackend';
import { createSharedBackend } from '../lib/sharedBackend';
import { FamilyBackend, RoleId, ROLE_ORDER, Snapshot } from '../lib/types';

interface FamilyCtx {
  familyId: string;
  setFamilyId: (id: string) => void;
  me: RoleId;
  setMe: (r: RoleId) => void;
  backend: FamilyBackend | null;
  practice: boolean;
  setPractice: (v: boolean) => void;
  snap: Snapshot | null;
  error: string | null;
}

const Ctx = createContext<FamilyCtx | null>(null);

const ls = {
  get: (k: string, d: string) => {
    try {
      return localStorage.getItem(k) ?? d;
    } catch {
      return d;
    }
  },
  set: (k: string, v: string) => {
    try {
      localStorage.setItem(k, v);
    } catch {
      /* noop */
    }
  },
};

export function FamilyProvider({ children }: { children: ReactNode }) {
  const [familyId, setFamilyIdState] = useState(() => ls.get('bdj_family', 'link-family'));
  const [me, setMeState] = useState<RoleId>(() => {
    const v = ls.get('bdj_me2', 'link');
    return ROLE_ORDER.includes(v) ? v : 'link';
  });
  const [practice, setPracticeState] = useState(() => ls.get('bdj_practice', '0') === '1');
  const [backend, setBackend] = useState<FamilyBackend | null>(null);
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let disposed = false;
    let b: FamilyBackend | null = null;
    let unsub: (() => void) | null = null;
    setSnap(null);
    (async () => {
      try {
        if (practice) {
          b = new LocalBackend(familyId);
        } else if (firebaseEnabled) {
          const { createFirebaseBackend } = await import('../lib/firebaseBackend');
          b = await createFirebaseBackend(familyId);
        } else {
          b = await createSharedBackend(familyId);
        }
        setError(null);
      } catch (e) {
        console.warn('가족 저장소 연결 실패 → 연습 모드로 전환', e);
        setError('인터넷이 불안정해서 가족 저장소에 연결하지 못했어요. 지금은 이 폰에서만 저장되는 연습 모드예요.');
        b = new LocalBackend(familyId);
      }
      if (disposed) {
        b.dispose();
        return;
      }
      setBackend(b);
      unsub = b.subscribe(setSnap);
    })();
    return () => {
      disposed = true;
      unsub?.();
      b?.dispose();
    };
  }, [familyId, practice]);

  const value = useMemo<FamilyCtx>(
    () => ({
      familyId,
      practice,
      setPractice: (v) => {
        ls.set('bdj_practice', v ? '1' : '0');
        setPracticeState(v);
      },
      setFamilyId: (id) => {
        const clean = id.trim().toLowerCase().replace(/[^a-z0-9가-힣_-]/g, '') || 'link-family';
        ls.set('bdj_family', clean);
        setFamilyIdState(clean);
      },
      me,
      setMe: (r) => {
        ls.set('bdj_me2', r);
        setMeState(r);
      },
      backend,
      snap,
      error,
    }),
    [familyId, me, backend, snap, error, practice],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useFamily() {
  const c = useContext(Ctx);
  if (!c) throw new Error('FamilyProvider 안에서 사용하세요');
  return c;
}
