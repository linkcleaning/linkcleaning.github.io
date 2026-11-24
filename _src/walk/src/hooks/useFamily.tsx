// ───────────────────────────────────────────────
// 가족 데이터 컨텍스트: 가족 코드 · '나는 누구' · 백엔드 선택(Firebase/데모)
// ───────────────────────────────────────────────
import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import { firebaseEnabled } from '../lib/firebaseConfig';
import { LocalBackend } from '../lib/localBackend';
import { FamilyBackend, RoleId, Snapshot } from '../lib/types';

interface FamilyCtx {
  familyId: string;
  setFamilyId: (id: string) => void;
  me: RoleId;
  setMe: (r: RoleId) => void;
  backend: FamilyBackend | null;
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
  const [familyId, setFamilyIdState] = useState(() => ls.get('bdj_family', 'our-family'));
  const [me, setMeState] = useState<RoleId>(() => ls.get('bdj_me', 'dad') as RoleId);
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
        if (firebaseEnabled) {
          const { createFirebaseBackend } = await import('../lib/firebaseBackend');
          b = await createFirebaseBackend(familyId);
        } else {
          b = new LocalBackend(familyId);
        }
        setError(null);
      } catch (e) {
        console.warn('Firebase 연결 실패 → 데모 모드로 전환', e);
        setError('가족 서버(Firebase) 연결에 실패해서 이 기기 데모 모드로 실행 중이에요.');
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
  }, [familyId]);

  const value = useMemo<FamilyCtx>(
    () => ({
      familyId,
      setFamilyId: (id) => {
        const clean = id.trim().toLowerCase().replace(/[^a-z0-9가-힣_-]/g, '') || 'our-family';
        ls.set('bdj_family', clean);
        setFamilyIdState(clean);
      },
      me,
      setMe: (r) => {
        ls.set('bdj_me', r);
        setMeState(r);
      },
      backend,
      snap,
      error,
    }),
    [familyId, me, backend, snap, error],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useFamily() {
  const c = useContext(Ctx);
  if (!c) throw new Error('FamilyProvider 안에서 사용하세요');
  return c;
}
