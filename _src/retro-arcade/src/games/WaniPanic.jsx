import React, { useEffect, useRef, useState } from "react";
import { Home, Play, Timer } from "lucide-react";
import { sfx } from "../shared/audio";
import { useWallet } from "../shared/wallet";

/* =========================================================
   5호기 WANI PANIC — 광란의 악어 잡기
   참가비 10 · 30초 · 잡을 때마다 크레딧 실시간 지급
   ========================================================= */

const GAME_COST = 10;
const GAME_TIME = 30;
const FEVER_AT = 10;
const HOLES = 5;
const POINTS = { croc: 5, gold: 15, bomb: -10 };

const rand = (a, b) => a + Math.random() * (b - a);

// ---------- 악어 / 폭탄 그림 (SVG) ----------
function Croc({ gold, hit }) {
  const body = gold ? "#facc15" : "#22c55e";
  const dark = gold ? "#b45309" : "#15803d";
  const light = gold ? "#fef08a" : "#86efac";
  return (
    <svg viewBox="0 0 100 120" className="w-full h-full overflow-visible">
      {/* 주둥이 (위로 향함) */}
      <path d="M22 120 L22 48 Q22 6 50 4 Q78 6 78 48 L78 120 Z" fill={body} stroke="#052e16" strokeWidth="3" />
      {/* 등 비늘 */}
      {[30, 50, 70, 90].map((y) => (
        <rect key={y} x="44" y={y} width="12" height="7" rx="2" fill={dark} />
      ))}
      {/* 콧구멍 */}
      <ellipse cx="42" cy="16" rx="3" ry="4" fill="#052e16" />
      <ellipse cx="58" cy="16" rx="3" ry="4" fill="#052e16" />
      {/* 이빨 */}
      <path d="M22 50 L28 58 L32 50 L36 58 L40 50" fill="#fff" stroke="#052e16" strokeWidth="1.2" />
      <path d="M60 50 L64 58 L68 50 L72 58 L78 50" fill="#fff" stroke="#052e16" strokeWidth="1.2" />
      {/* 눈 */}
      {hit ? (
        <>
          <path d="M28 72 L40 82 M40 72 L28 82" stroke="#052e16" strokeWidth="4" strokeLinecap="round" />
          <path d="M60 72 L72 82 M72 72 L60 82" stroke="#052e16" strokeWidth="4" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="34" cy="76" r="10" fill="#fff" stroke="#052e16" strokeWidth="3" />
          <circle cx="66" cy="76" r="10" fill="#fff" stroke="#052e16" strokeWidth="3" />
          <circle cx="36" cy="78" r="4.5" fill="#111" />
          <circle cx="64" cy="78" r="4.5" fill="#111" />
          <path d="M23 64 L44 70" stroke="#052e16" strokeWidth="4" strokeLinecap="round" />
          <path d="M77 64 L56 70" stroke="#052e16" strokeWidth="4" strokeLinecap="round" />
        </>
      )}
      <ellipse cx="38" cy="30" rx="6" ry="10" fill={light} opacity=".6" />
      {gold && (
        <>
          <path d="M30 0 L36 -14 L44 -2 L50 -16 L56 -2 L64 -14 L70 0 Z" fill="#fde047" stroke="#92400e" strokeWidth="2" />
          <circle cx="50" cy="-6" r="3" fill="#ef4444" />
        </>
      )}
    </svg>
  );
}

function Bomb({ hit }) {
  return (
    <svg viewBox="0 0 100 120" className="w-full h-full overflow-visible">
      <path d="M58 22 Q70 6 82 10" stroke="#78350f" strokeWidth="4" fill="none" />
      {!hit && <circle cx="83" cy="9" r="6" fill="#fbbf24" className="animate-pulse" />}
      <rect x="44" y="18" width="16" height="12" fill="#374151" stroke="#111" strokeWidth="2" />
      <circle cx="50" cy="66" r="40" fill="#1f2937" stroke="#000" strokeWidth="3" />
      <ellipse cx="36" cy="48" rx="8" ry="12" fill="#4b5563" />
      {/* 해골 */}
      <path d="M33 64 Q33 44 50 44 Q67 44 67 64 L67 72 L60 72 L60 80 L40 80 L40 72 L33 72 Z" fill="#f3f4f6" />
      <circle cx="43" cy="62" r="5.5" fill="#1f2937" />
      <circle cx="57" cy="62" r="5.5" fill="#1f2937" />
      <path d="M50 67 L47 72 L53 72 Z" fill="#1f2937" />
      <path d="M44 76 L44 80 M50 76 L50 80 M56 76 L56 80" stroke="#1f2937" strokeWidth="2" />
    </svg>
  );
}

// =========================================================
export default function WaniPanic({ onExit }) {
  const wallet = useWallet();
  const walletRef = useRef(wallet);
  walletRef.current = wallet;

  const [phase, setPhase] = useState("ready"); // ready | count | playing | over
  const [count, setCount] = useState(3);
  const [timeLeft, setTimeLeft] = useState(GAME_TIME);
  const [holes, setHoles] = useState(() => Array.from({ length: HOLES }, () => null));
  const [stats, setStats] = useState({ croc: 0, gold: 0, bomb: 0, earned: 0, combo: 0, best: 0 });
  const [effects, setEffects] = useState([]); // {id, hole, text, color}
  const [shake, setShake] = useState(0);
  const [redFlash, setRedFlash] = useState(false);
  const [notice, setNotice] = useState("");

  const S = useRef({ holes: Array(HOLES).fill(null), end: 0, nextSpawn: 0, fever: false, running: false, id: 0, stats: null });
  const raf = useRef(0);

  const fever = phase === "playing" && timeLeft <= FEVER_AT;

  const startGame = () => {
    sfx.init();
    if (!walletRef.current.spend(GAME_COST)) {
      sfx.denied();
      setNotice(`크레딧이 부족해요 (${GAME_COST} 필요) — COIN +100을 눌러주세요`);
      setTimeout(() => setNotice(""), 2500);
      return;
    }
    sfx.enter();
    S.current.holes = Array(HOLES).fill(null);
    S.current.stats = { croc: 0, gold: 0, bomb: 0, earned: 0, combo: 0, best: 0 };
    setStats(S.current.stats);
    setHoles([...S.current.holes]);
    setTimeLeft(GAME_TIME);
    setEffects([]);
    setPhase("count");
    setCount(3);
    let c = 3;
    sfx.countdown();
    const iv = setInterval(() => {
      c--;
      if (c > 0) {
        setCount(c);
        sfx.countdown();
      } else {
        clearInterval(iv);
        setCount(0);
        sfx.tone(1500, 0.25, { vol: 0.06 });
        begin();
      }
    }, 700);
  };

  const begin = () => {
    const s = S.current;
    s.running = true;
    s.fever = false;
    s.end = performance.now() + GAME_TIME * 1000;
    s.nextSpawn = performance.now() + 300;
    setPhase("playing");
    const tick = (now) => {
      if (!s.running) return;
      const left = Math.max(0, (s.end - now) / 1000);
      setTimeLeft(left);
      const isFever = left <= FEVER_AT;
      if (isFever && !s.fever) {
        s.fever = true;
        sfx.fever();
      }
      const speed = isFever ? 2 : 1;
      // 시간 지난 것 숨기기
      let changed = false;
      s.holes = s.holes.map((h) => {
        if (h && !h.hit && now > h.until) {
          changed = true;
          if (h.kind !== "bomb") s.stats.combo = 0;
          return null;
        }
        if (h && h.hit && now > h.until) {
          changed = true;
          return null;
        }
        return h;
      });
      // 새로 튀어나오기
      if (now >= s.nextSpawn) {
        const free = s.holes.map((h, i) => (h ? -1 : i)).filter((i) => i >= 0);
        const maxUp = isFever ? 4 : 3;
        const upCount = HOLES - free.length;
        if (free.length && upCount < maxUp) {
          const i = free[(Math.random() * free.length) | 0];
          const r = Math.random();
          const kind = r < 0.14 ? "gold" : r < 0.33 ? "bomb" : "croc";
          const stay = (kind === "gold" ? rand(650, 850) : rand(900, 1300)) / speed;
          s.id++;
          s.holes[i] = { id: s.id, kind, until: now + stay, hit: false };
          changed = true;
          sfx.popUp();
        }
        s.nextSpawn = now + rand(380, 760) / speed;
      }
      if (changed) setHoles([...s.holes]);
      if (left <= 0) {
        s.running = false;
        s.holes = Array(HOLES).fill(null);
        setHoles([...s.holes]);
        setPhase("over");
        sfx.timeUp();
        return;
      }
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  };

  useEffect(
    () => () => {
      S.current.running = false;
      cancelAnimationFrame(raf.current);
    },
    []
  );

  const addEffect = (hole, text, color) => {
    const id = Math.random().toString(36).slice(2);
    setEffects((e) => [...e, { id, hole, text, color }]);
    setTimeout(() => setEffects((e) => e.filter((x) => x.id !== id)), 700);
  };

  const whack = (i) => {
    sfx.init();
    const s = S.current;
    if (!s.running) return;
    const h = s.holes[i];
    addEffect(i, null, null); // 망치 이펙트
    if (!h || h.hit) {
      sfx.tone(160, 0.05, { type: "triangle", vol: 0.04 });
      return;
    }
    h.hit = true;
    h.until = performance.now() + 260;
    const pts = POINTS[h.kind];
    walletRef.current.add(pts); // 실시간 크레딧 반영
    const st = { ...s.stats };
    st[h.kind]++;
    st.earned += pts;
    if (h.kind === "bomb") {
      st.combo = 0;
      sfx.explode();
      setShake(14);
      setRedFlash(true);
      setTimeout(() => setRedFlash(false), 180);
      addEffect(i, `${pts}`, "#f87171");
    } else {
      st.combo++;
      st.best = Math.max(st.best, st.combo);
      if (h.kind === "gold") sfx.goldBonk();
      else sfx.bonk();
      setShake(h.kind === "gold" ? 9 : 6);
      addEffect(i, `+${pts}`, h.kind === "gold" ? "#fde047" : "#86efac");
    }
    setTimeout(() => setShake(0), 160);
    s.stats = st;
    setStats(st);
    setHoles([...s.holes]);
  };

  // 키보드 1~5
  useEffect(() => {
    const onKey = (e) => {
      const n = parseInt(e.key, 10);
      if (n >= 1 && n <= HOLES) whack(n - 1);
      if ((e.key === " " || e.key === "Enter") && (phase === "ready" || phase === "over")) {
        e.preventDefault();
        startGame();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const shakeStyle = shake ? { animation: "wani-shake .16s linear", "--amp": `${shake}px` } : undefined;

  return (
    <div className="w-full flex flex-col items-center justify-center p-2 sm:p-4 ls:p-2 ls:h-[calc(100dvh-44px)] gap-2" style={{ touchAction: "manipulation" }}>
      <style>{`
        @keyframes wani-hammer { 0%{transform:translate(30%,-60%) rotate(-50deg);opacity:1} 40%{transform:translate(0,-20%) rotate(10deg);opacity:1} 100%{transform:translate(0,-20%) rotate(0deg);opacity:0} }
        .wani-hammer { animation: wani-hammer .35s ease-out forwards; }
        @keyframes wani-pop { 0%{transform:translate(-50%,0) scale(.6);opacity:0} 20%{opacity:1;transform:translate(-50%,-20px) scale(1.2)} 100%{transform:translate(-50%,-70px) scale(1);opacity:0} }
        .wani-pop { animation: wani-pop .7s ease-out forwards; }
        @keyframes wani-star { 0%{transform:scale(.3);opacity:1} 100%{transform:scale(1.6);opacity:0} }
        .wani-star { animation: wani-star .35s ease-out forwards; }
        @keyframes fever-bg { 0%,100%{filter:hue-rotate(0deg) brightness(1.1)} 50%{filter:hue-rotate(40deg) brightness(1.35)} }
        .fever-bg { animation: fever-bg .5s linear infinite; }
        @keyframes wani-shake { 0%{translate:0 0} 20%{translate:var(--amp) calc(var(--amp) * -.6)} 40%{translate:calc(var(--amp) * -1) calc(var(--amp) * .5)} 60%{translate:calc(var(--amp) * .7) var(--amp)} 80%{translate:calc(var(--amp) * -.5) calc(var(--amp) * -.4)} 100%{translate:0 0} }
      `}</style>

      {/* 상단 정보 */}
      <div className="w-full max-w-[720px] grid grid-cols-3 gap-2">
        <div className="bg-black border-2 border-green-700 rounded px-2 py-1.5 text-center">
          <div className="pixel text-[7px] text-green-600">TIME</div>
          <div className={`pixel text-sm mt-1 flex items-center justify-center gap-1 ${fever ? "text-red-400 blink-slow" : "text-white"}`}>
            <Timer size={14} /> {timeLeft.toFixed(1)}
          </div>
        </div>
        <div className="bg-black border-2 border-green-700 rounded px-2 py-1.5 text-center">
          <div className="pixel text-[7px] text-green-600">CATCH</div>
          <div className="pixel text-sm mt-1 text-green-300">
            {stats.croc + stats.gold}
            <span className="text-[8px] text-yellow-300"> ({stats.gold}★)</span>
          </div>
        </div>
        <div className="bg-black border-2 border-green-700 rounded px-2 py-1.5 text-center">
          <div className="pixel text-[7px] text-green-600">EARNED</div>
          <div className={`pixel text-sm mt-1 ${stats.earned >= 0 ? "text-yellow-300" : "text-red-400"}`}>
            {stats.earned >= 0 ? "+" : ""}
            {stats.earned}
          </div>
        </div>
      </div>

      {/* 게임 판 */}
      <div
        className={`relative w-full max-w-[720px] rounded-2xl border-4 border-black overflow-hidden ls:flex-1 ls:min-h-0 ${fever ? "fever-bg" : ""}`}
        style={{ ...shakeStyle, background: "linear-gradient(180deg,#7c2d12,#431407)", boxShadow: `0 0 0 3px #16a34a, 0 0 30px ${fever ? "rgba(239,68,68,.6)" : "rgba(34,197,94,.35)"}` }}
      >
        {/* 간판 */}
        <div className="flex items-center justify-between px-3 py-2 border-b-4 border-black" style={{ background: "linear-gradient(180deg,#16a34a,#14532d)" }}>
          <div className="pixel text-[10px] sm:text-sm text-yellow-300" style={{ textShadow: "2px 2px 0 #000" }}>
            WANI PANIC
          </div>
          {fever ? (
            <div className="pixel text-[10px] sm:text-sm text-red-300 blink-slow" style={{ textShadow: "0 0 8px #ef4444" }}>
              FEVER TIME x2!
            </div>
          ) : (
            <div className="pixel text-[8px] text-green-200">🐊+5 · 👑+15 · 💀-10</div>
          )}
        </div>

        {/* 늪 + 구멍 */}
        <div className="relative px-2 sm:px-4 pt-10 pb-6 ls:pt-3 ls:pb-2" style={{ background: "radial-gradient(ellipse at 50% 0%, #166534, #052e16 80%)" }}>
          <div className="grid grid-cols-5 gap-1.5 sm:gap-3">
            {Array.from({ length: HOLES }).map((_, i) => {
              const h = holes[i];
              const up = !!h;
              return (
                <button
                  key={i}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    whack(i);
                  }}
                  className="relative aspect-[1/2] sm:aspect-[3/4] ls:aspect-auto ls:h-[34dvh] select-none"
                  aria-label={`구멍 ${i + 1}`}
                >
                  {/* 악어가 올라오는 창 */}
                  <div className="absolute left-[6%] right-[6%] bottom-[16%] top-0 overflow-hidden">
                    <div
                      className="absolute left-0 right-0 bottom-0 h-full transition-transform ease-out"
                      style={{
                        transform: `translateY(${up && !(h && h.hit) ? "6%" : up ? "45%" : "105%"})`,
                        transitionDuration: up ? "110ms" : "160ms",
                      }}
                    >
                      {h && (h.kind === "bomb" ? <Bomb hit={h.hit} /> : <Croc gold={h.kind === "gold"} hit={h.hit} />)}
                    </div>
                  </div>
                  {/* 구멍 테두리 */}
                  <div className="absolute left-0 right-0 bottom-[6%] h-[22%] rounded-[50%] border-4 border-black" style={{ background: "radial-gradient(ellipse at 50% 30%, #000 45%, #1c1917 70%)", boxShadow: "inset 0 6px 0 #292524" }} />
                  <div className="absolute left-0 right-0 bottom-0 h-[14%] rounded-b-[50%]" style={{ background: "#7c2d12", borderLeft: "4px solid #000", borderRight: "4px solid #000", borderBottom: "4px solid #000" }} />
                  {/* 번호 */}
                  <div className="absolute left-1/2 -translate-x-1/2 bottom-[1%] pixel text-[8px] text-yellow-200">{i + 1}</div>

                  {/* 이펙트 */}
                  {effects
                    .filter((ef) => ef.hole === i)
                    .map((ef) =>
                      ef.text ? (
                        <div key={ef.id} className="wani-pop absolute left-1/2 top-[30%] pixel text-sm sm:text-lg pointer-events-none" style={{ color: ef.color, textShadow: "2px 2px 0 #000" }}>
                          {ef.text}
                        </div>
                      ) : (
                        <React.Fragment key={ef.id}>
                          <div className="wani-star absolute left-[10%] top-[25%] w-[80%] aspect-square pointer-events-none">
                            <svg viewBox="0 0 100 100">
                              <path d="M50 0 L61 35 L98 35 L68 57 L79 92 L50 71 L21 92 L32 57 L2 35 L39 35 Z" fill="#fde047" opacity=".9" />
                            </svg>
                          </div>
                          <div className="wani-hammer absolute left-[20%] top-[5%] text-4xl sm:text-5xl pointer-events-none" style={{ transformOrigin: "80% 80%" }}>
                            🔨
                          </div>
                        </React.Fragment>
                      )
                    )}
                </button>
              );
            })}
          </div>
        </div>

        {redFlash && <div className="absolute inset-0 bg-red-600/45 pointer-events-none" />}

        {/* 대기 / 카운트 / 결과 */}
        {phase !== "playing" && (
          <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center text-center p-3 gap-2">
            {phase === "count" ? (
              <div className="pixel text-5xl text-yellow-300" style={{ textShadow: "0 0 18px #facc15, 4px 4px 0 #000" }}>
                {count || "GO!"}
              </div>
            ) : (
              <>
                <div className="pixel text-lg sm:text-2xl text-green-300" style={{ textShadow: "0 0 10px #22c55e, 3px 3px 0 #000" }}>
                  WANI PANIC
                </div>
                {phase === "over" ? (
                  <div className="pixel text-[10px] leading-loose text-white bg-black/60 border-2 border-green-500 px-4 py-2">
                    TIME UP!
                    <br />
                    🐊 {stats.croc} · 👑 {stats.gold} · 💀 {stats.bomb}
                    <br />
                    BEST COMBO {stats.best}
                    <br />
                    <span className={stats.earned >= 0 ? "text-yellow-300" : "text-red-400"}>
                      {stats.earned >= 0 ? "+" : ""}
                      {stats.earned} COIN
                    </span>
                  </div>
                ) : (
                  <div className="text-[12px] text-green-100 leading-relaxed">
                    {GAME_COST} 크레딧 · {GAME_TIME}초
                    <br />
                    악어 +5 · 황금 악어 +15 · 폭탄 해골 -10
                    <br />
                    <span className="text-red-300">마지막 {FEVER_AT}초는 FEVER TIME (속도 2배)</span>
                  </div>
                )}
                <button
                  onClick={startGame}
                  className="pixel mt-1 px-5 py-3 rounded-xl border-4 border-black text-black text-xs active:translate-y-1"
                  style={{ background: "#4ade80", boxShadow: "0 5px 0 #000, 0 0 18px #22c55e" }}
                >
                  <span className="flex items-center gap-2">
                    <Play size={16} /> {phase === "over" ? "PLAY AGAIN" : "START"} ({GAME_COST})
                  </span>
                </button>
                {notice && <div className="text-[12px] text-red-300">{notice}</div>}
              </>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center gap-3">
        <div className="text-center text-[11px] text-zinc-500">구멍을 터치하거나 숫자키 1~5로 뿅!</div>
        <button
          onClick={() => {
            sfx.click();
            onExit && onExit();
          }}
          className="hidden ls:flex pixel text-[8px] text-pink-300 border-2 border-pink-500 rounded-lg px-2 py-1 items-center gap-1"
        >
          <Home size={12} /> LOBBY
        </button>
      </div>
    </div>
  );
}
