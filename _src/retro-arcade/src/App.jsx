import React, { useEffect, useState } from "react";
import { Coins, DoorOpen, Volume2, VolumeX } from "lucide-react";
import { WalletProvider, useWallet } from "./shared/wallet";
import { sfx } from "./shared/audio";
import Lobby, { ComingSoon } from "./Lobby";
import CherryMaster from "./games/CherryMaster";
import StadiumHero from "./games/StadiumHero";
import MonsterVolley from "./games/MonsterVolley";
import GalsQix from "./games/GalsQix";
import WaniPanic from "./games/WaniPanic";

/* =========================================================
   RETRO ARCADE 1990 — 종합 오락실 플랫폼
   새 게임 추가: games/에 컴포넌트를 만들고 아래 GAMES에
   component를 넣고 status를 "ready"로 바꾸면 끝.
   ========================================================= */
const GAMES = [
  {
    id: "cherry",
    no: 1,
    title: "CHERRY MASTER",
    desc: "8라인 슬롯머신 · 보너스 타워 · 더블업",
    color: "#e11d48",
    color2: "#9f1239",
    status: "ready",
    component: CherryMaster,
  },
  {
    id: "stadium",
    no: 2,
    title: "NEON STADIUM",
    desc: "신야구 스타일 · 불꽃·분신 마구 · 3아웃 승부",
    color: "#2563eb",
    color2: "#1e3a8a",
    status: "ready",
    component: StadiumHero,
  },
  {
    id: "volley",
    no: 3,
    title: "MONSTER VOLLEY",
    desc: "1대1 슬라이딩 배구 · 5점 선취승",
    color: "#f59e0b",
    color2: "#b45309",
    status: "ready",
    component: MonsterVolley,
  },
  {
    id: "qix",
    no: 4,
    title: "GALS QIX",
    desc: "80% 영역 땅따먹기 · 목숨 3개",
    color: "#db2777",
    color2: "#831843",
    status: "ready",
    component: GalsQix,
  },
  {
    id: "wani",
    no: 5,
    title: "WANI PANIC",
    desc: "광란의 악어 잡기 · 30초 승부",
    color: "#16a34a",
    color2: "#14532d",
    status: "ready",
    component: WaniPanic,
  },
];

const readHash = () => {
  const h = (window.location.hash || "").replace("#", "");
  return GAMES.some((g) => g.id === h) ? h : "lobby";
};

// ---------- 공통 헤더 ----------
function Header({ screen, onLobby }) {
  const { credit, coinIn, muted, setMuted } = useWallet();
  const inGame = screen !== "lobby";
  return (
    <header
      className={`sticky top-0 z-40 h-14 flex items-center gap-2 px-2 sm:px-4 border-b-2 border-pink-500/60 ${screen === "cherry" ? "ls:hidden" : "ls:h-11"}`}
      style={{ background: "linear-gradient(180deg,#1a0b2e,#0d0518)", boxShadow: "0 0 18px rgba(236,72,153,.35)" }}
    >
      <button onClick={onLobby} className="pixel text-[9px] sm:text-xs text-pink-400 leading-tight text-left shrink-0" style={{ textShadow: "0 0 8px #ec4899" }}>
        RETRO
        <br />
        ARCADE
      </button>
      <div className="flex-1" />
      <div className="flex items-center gap-1.5 bg-black border-2 border-green-500 rounded-md px-2 py-1" style={{ boxShadow: "0 0 10px rgba(34,197,94,.4)" }}>
        <span className="pixel text-[7px] sm:text-[9px] text-green-500">CREDIT</span>
        <span className="pixel text-[10px] sm:text-sm text-green-300 tabular-nums min-w-[3.5em] text-right">{credit}</span>
      </div>
      <button
        onClick={coinIn}
        className="pixel flex items-center gap-1 text-[8px] sm:text-[10px] text-black bg-yellow-400 border-2 border-black rounded-md px-2 py-1.5 active:translate-y-0.5"
        style={{ boxShadow: "0 3px 0 #000" }}
      >
        <Coins size={13} /> <span className="hidden min-[400px]:inline">COIN</span> +100
      </button>
      <button
        onClick={() => {
          sfx.init();
          setMuted(!muted);
          if (muted) setTimeout(() => sfx.click(), 30);
        }}
        className="p-1.5 rounded-md border-2 border-cyan-400 text-cyan-300 bg-black/40"
        aria-label="사운드"
      >
        {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
      </button>
      {inGame && (
        <button
          onClick={onLobby}
          className="pixel flex items-center gap-1 text-[8px] sm:text-[10px] text-pink-200 border-2 border-pink-500 rounded-md px-2 py-1.5 bg-pink-500/10"
          aria-label="로비로 나가기"
        >
          <DoorOpen size={14} /> <span className="hidden sm:inline">LOBBY</span>
        </button>
      )}
    </header>
  );
}

function Arcade() {
  const [screen, setScreen] = useState(readHash);

  useEffect(() => {
    const onHash = () => setScreen(readHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [screen]);

  const open = (id) => {
    window.location.hash = id;
  };
  const toLobby = () => {
    sfx.click();
    if (window.location.hash) {
      history.pushState("", document.title, window.location.pathname + window.location.search);
    }
    setScreen("lobby");
  };

  const game = GAMES.find((g) => g.id === screen);
  let body;
  if (!game) body = <Lobby games={GAMES} onOpen={open} />;
  else if (game.status === "ready" && game.component) {
    const C = game.component;
    body = <C key={game.id} onExit={toLobby} />;
  } else body = <ComingSoon game={game} onExit={toLobby} />;

  return (
    <div className="min-h-[100dvh] text-white select-none" style={{ background: "#05030d" }}>
      <Header screen={screen} onLobby={toLobby} />
      <main>{body}</main>
    </div>
  );
}

export default function App() {
  return (
    <WalletProvider>
      <Arcade />
    </WalletProvider>
  );
}
