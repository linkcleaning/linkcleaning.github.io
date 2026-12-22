import React from "react";
import { Lock, Play } from "lucide-react";
import { sfx } from "./shared/audio";

// ---------- 오락기 화면 미니 그림 ----------
function ScreenArt({ id }) {
  if (id === "cherry") {
    const cells = ["🍒", "🔔", "🍒", "🍉", "7", "🍊", "🍒", "🍑", "🍒"];
    return (
      <div className="grid grid-cols-3 gap-1 p-2 w-full h-full" style={{ background: "#062a2a" }}>
        {cells.map((c, i) => (
          <div key={i} className="bg-[#f4f4f0] border border-teal-400 flex items-center justify-center text-lg sm:text-xl leading-none">
            {c === "7" ? <span className="pixel text-red-600 text-sm" style={{ textShadow: "1px 1px 0 #facc15" }}>7</span> : c}
          </div>
        ))}
      </div>
    );
  }
  if (id === "stadium") {
    return (
      <div className="relative w-full h-full overflow-hidden" style={{ background: "linear-gradient(180deg,#030616 0%,#13235a 38%,#2f8a3c 38%,#287a34 100%)" }}>
        <div className="absolute left-1/2 -translate-x-1/2 top-[34%] w-[90%] h-[6%] bg-[#0b5d3b] border-t border-yellow-400" />
        <div className="absolute left-1/2 -translate-x-1/2 bottom-0 w-[70%] h-[40%] bg-[#b9824f]" style={{ clipPath: "polygon(50% 0, 100% 100%, 0 100%)" }} />
        <div className="absolute left-[46%] top-[52%] text-xl">⚾</div>
        <div className="absolute left-2 top-1 pixel text-[6px] text-yellow-300">HOME RUN!</div>
        <div className="absolute right-[12%] bottom-[8%] text-2xl">🏏</div>
      </div>
    );
  }
  if (id === "volley") {
    return (
      <div className="relative w-full h-full" style={{ background: "linear-gradient(180deg,#38bdf8,#bae6fd 60%,#fde68a 60%)" }}>
        <div className="absolute left-1/2 -translate-x-1/2 bottom-[40%] w-1 h-[30%] bg-white" />
        <div className="absolute left-[14%] bottom-[38%] w-8 h-6 rounded-t-full bg-red-500" />
        <div className="absolute right-[14%] bottom-[38%] w-8 h-6 rounded-t-full bg-green-500" />
        <div className="absolute left-[44%] top-[14%] text-xl">🏐</div>
      </div>
    );
  }
  if (id === "qix") {
    return (
      <div className="relative w-full h-full bg-black">
        <div className="absolute inset-1 border-2 border-pink-400" />
        <div className="absolute left-1 top-1 w-[55%] h-[45%] bg-gradient-to-br from-pink-500 to-purple-700 opacity-90" />
        <div className="absolute right-1 bottom-1 w-[35%] h-[40%] bg-gradient-to-br from-cyan-400 to-blue-700 opacity-90" />
        <div className="absolute left-[45%] top-[55%] w-6 h-6 border-2 border-yellow-300 rotate-45" />
        <div className="absolute right-2 top-2 pixel text-[7px] text-yellow-300">80%</div>
      </div>
    );
  }
  return (
    <div className="relative w-full h-full flex items-end justify-around pb-2" style={{ background: "linear-gradient(180deg,#14532d,#064e3b)" }}>
      {["🐊", "🐊", "🐊"].map((c, i) => (
        <span key={i} className="text-xl" style={{ transform: `translateY(${i === 1 ? -10 : 0}px)` }}>
          {c}
        </span>
      ))}
      <span className="absolute right-2 top-1 text-xl -rotate-12">🔨</span>
    </div>
  );
}

// ---------- 오락기 캐비닛 카드 ----------
function Cabinet({ game, onOpen }) {
  const ready = game.status === "ready";
  return (
    <button
      onClick={() => {
        if (ready) sfx.enter();
        else sfx.click();
        onOpen(game.id);
      }}
      className="group relative flex flex-col items-stretch text-left transition-transform hover:-translate-y-1 active:translate-y-0.5"
    >
      {/* 마키 */}
      <div
        className="relative rounded-t-xl border-4 border-black px-2 py-2 text-center"
        style={{ background: `linear-gradient(180deg, ${game.color}, ${game.color2})`, boxShadow: ready ? `0 0 18px ${game.color}` : "none" }}
      >
        <div className="pixel text-[7px] text-black/70">{game.no}호기</div>
        <div className="pixel text-[9px] sm:text-[10px] text-white leading-tight mt-1" style={{ textShadow: "2px 2px 0 #000" }}>
          {game.title}
        </div>
      </div>
      {/* 본체 + 화면 */}
      <div className="border-x-4 border-black bg-[#18181b] px-2 pt-2 pb-3">
        <div className={`relative aspect-[4/3] rounded-md overflow-hidden border-[3px] border-[#333] ${ready ? "screen-glow" : "grayscale-[60%] brightness-75"}`}>
          <ScreenArt id={game.id} />
          <div className="pointer-events-none absolute inset-0" style={{ background: "repeating-linear-gradient(0deg, rgba(0,0,0,.18) 0 1px, transparent 1px 3px)" }} />
          {!ready && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="pixel text-[9px] bg-yellow-400 text-black px-2 py-1 -rotate-12 border-2 border-black" style={{ boxShadow: "2px 2px 0 #000" }}>
                준비중
              </div>
            </div>
          )}
        </div>
        <div className="text-[11px] text-zinc-400 mt-2 leading-snug min-h-[2.4em]">{game.desc}</div>
      </div>
      {/* 조작 패널 */}
      <div className="rounded-b-xl border-4 border-t-0 border-black bg-gradient-to-b from-zinc-700 to-zinc-900 px-3 py-2 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-red-500 border border-black" />
          <span className="w-3 h-3 rounded-full bg-yellow-400 border border-black" />
          <span className="w-3 h-3 rounded-full bg-sky-400 border border-black" />
        </div>
        {ready ? (
          <span className="pixel text-[8px] text-green-300 flex items-center gap-1 blink-slow">
            <Play size={10} /> PLAY
          </span>
        ) : (
          <span className="pixel text-[8px] text-zinc-400 flex items-center gap-1">
            <Lock size={10} /> SOON
          </span>
        )}
      </div>
    </button>
  );
}

export default function Lobby({ games, onOpen }) {
  return (
    <div className="relative min-h-[calc(100dvh-56px)] overflow-hidden">
      {/* 바닥 네온 그리드 */}
      <div className="pointer-events-none absolute left-[-50%] right-[-50%] bottom-[-30%] h-[60%] floor-grid opacity-40" />
      <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse at 50% 0%, rgba(168,85,247,.35), transparent 60%)" }} />

      <div className="relative max-w-5xl mx-auto px-3 sm:px-6 py-5 sm:py-8">
        {/* 네온 간판 */}
        <div className="text-center mb-5 sm:mb-8">
          <div
            className="pixel neon-flicker text-2xl sm:text-4xl text-pink-400"
            style={{ textShadow: "0 0 6px #f472b6, 0 0 18px #ec4899, 0 0 36px #db2777" }}
          >
            RETRO ARCADE
          </div>
          <div className="pixel text-xl sm:text-3xl text-cyan-300 mt-2" style={{ textShadow: "0 0 6px #67e8f9, 0 0 18px #06b6d4" }}>
            1990
          </div>
          <div className="mt-3 text-xs sm:text-sm text-purple-200/80">추억의 동네 오락실 · 코인 하나로 5대의 오락기를 즐기세요</div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          {games.map((g) => (
            <Cabinet key={g.id} game={g} onOpen={onOpen} />
          ))}
        </div>

        <div className="mt-6 text-center pixel text-[8px] text-yellow-300/80 blink-slow">INSERT COIN · PRESS START</div>
      </div>
    </div>
  );
}

export function ComingSoon({ game, onExit }) {
  return (
    <div className="min-h-[calc(100dvh-56px)] flex items-center justify-center p-4">
      <div className="w-full max-w-sm text-center">
        <div className="rounded-t-xl border-4 border-black py-3" style={{ background: `linear-gradient(180deg, ${game.color}, ${game.color2})` }}>
          <div className="pixel text-[9px] text-black/70">{game.no}호기</div>
          <div className="pixel text-sm text-white mt-1" style={{ textShadow: "2px 2px 0 #000" }}>
            {game.title}
          </div>
        </div>
        <div className="border-x-4 border-b-4 border-black rounded-b-xl bg-[#18181b] p-4">
          <div className="relative aspect-[4/3] rounded overflow-hidden border-4 border-[#333] grayscale-[50%]">
            <ScreenArt id={game.id} />
            <div className="absolute inset-0 bg-black/55 flex flex-col items-center justify-center gap-2">
              <div className="pixel text-base text-yellow-300 blink-slow">COMING SOON</div>
              <div className="text-sm text-white">곧 이어서 들어올 오락기예요</div>
            </div>
          </div>
          <div className="text-sm text-zinc-300 mt-3">{game.desc}</div>
          <button
            onClick={() => {
              sfx.click();
              onExit();
            }}
            className="pixel mt-4 w-full py-3 rounded-xl border-4 border-black text-black text-xs"
            style={{ background: "#f472b6", boxShadow: "0 5px 0 #000" }}
          >
            로비로 돌아가기
          </button>
        </div>
      </div>
    </div>
  );
}
