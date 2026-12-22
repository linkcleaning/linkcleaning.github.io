import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { sfx } from "./audio";

// =========================================================
//  통합 코인 지갑 — 모든 게임이 같은 CREDIT을 공유
//  LocalStorage에 자동 저장 (저장이 막힌 환경에서도 동작)
// =========================================================
const KEY_CREDIT = "retro-arcade-1990:credit";
const KEY_MUTED = "retro-arcade-1990:muted";
const INITIAL_CREDIT = 1000;

const load = (key, fallback) => {
  try {
    const v = localStorage.getItem(key);
    return v === null ? fallback : JSON.parse(v);
  } catch (e) {
    return fallback;
  }
};
const save = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    /* 저장 불가 환경 무시 */
  }
};

const WalletContext = createContext(null);

export function WalletProvider({ children }) {
  const [credit, setCredit] = useState(() => {
    const c = Number(load(KEY_CREDIT, INITIAL_CREDIT));
    return Number.isFinite(c) && c >= 0 ? Math.floor(c) : INITIAL_CREDIT;
  });
  const [muted, setMuted] = useState(() => !!load(KEY_MUTED, false));
  const ref = useRef(credit);

  useEffect(() => {
    save(KEY_CREDIT, credit);
  }, [credit]);

  useEffect(() => {
    sfx.muted = muted;
    save(KEY_MUTED, muted);
  }, [muted]);

  const api = useMemo(
    () => ({
      get: () => ref.current,
      // 증감 (음수 가능). 0 미만으로는 내려가지 않음
      add: (delta) => {
        ref.current = Math.max(0, ref.current + delta);
        setCredit(ref.current);
        return ref.current;
      },
      // 차감 시도: 부족하면 false
      spend: (amount) => {
        if (ref.current < amount) return false;
        ref.current -= amount;
        setCredit(ref.current);
        return true;
      },
      coinIn: () => {
        ref.current += 100;
        setCredit(ref.current);
        sfx.init();
        sfx.coin();
      },
    }),
    []
  );

  const value = useMemo(() => ({ ...api, credit, muted, setMuted }), [api, credit, muted]);
  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallet() {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWallet must be used inside WalletProvider");
  return ctx;
}
