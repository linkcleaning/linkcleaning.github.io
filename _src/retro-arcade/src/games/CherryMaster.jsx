import React, { useState, useEffect, useRef, useCallback } from "react";
import { Coins, Play, Square, Hand, Dices, Volume2, VolumeX, Info, X, Plus, Home } from "lucide-react";
import { sfx } from "../shared/audio";
import { useWallet } from "../shared/wallet";

/* =========================================================
   CHERRY MASTER 8-LINE — 웹 이식판 v7
   (도트 과일 · LED 전광판 · 아크릴 버튼 · 네온 당첨선 · 릴별 STOP)
   ========================================================= */

// ---------- 심볼 / 배당 ----------
const SYMBOLS = ["cherry", "orange", "plum", "melon", "bell", "bar1", "bar2", "bar3", "seven"];
const WEIGHTS = { cherry: 16, orange: 16, plum: 14, melon: 11, bell: 10, bar1: 9, bar2: 6, bar3: 4, seven: 3 };
const PAY3 = { cherry: 20, orange: 10, plum: 14, melon: 20, bell: 20, bar1: 40, bar2: 60, bar3: 100, seven: 200 };
const ANY_BAR_PAY = 10;
const CHERRY_1 = 2;
const CHERRY_2 = 4;
const SYMBOL_NAME = {
  cherry: "체리", orange: "오렌지", plum: "자두", melon: "수박", bell: "종",
  bar1: "1BAR", bar2: "2BAR", bar3: "3BAR", seven: "7",
};

// 라인 정의 (셀 인덱스 0~8, 좌상단부터) — 가로 1,2,3 / 대각선 4,5 / 세로 6,7,8
const LINES = [
  [3, 4, 5], // 1: 가운데 가로
  [0, 1, 2], // 2: 위 가로
  [6, 7, 8], // 3: 아래 가로
  [0, 4, 8], // 4: 대각선 ↘
  [6, 4, 2],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
];

const STOP_ORDER = [0, 3, 6, 1, 4, 7, 2, 5, 8]; // 1번 릴(왼쪽) → 2번 → 3번
const LINE_COLORS = ["#ff2d55", "#ffe600", "#00e5ff", "#7dff4d", "#ff8a00", "#e040fb", "#4d9dff", "#ff5ec4"];
const MAX_BET = 64;
const BET_STEP = 8;
const BONUS_MIN_BET = 16;
const INIT_BONUS = { cherry: 5, bell: 3, bar1: 3, pool: 500 };
const POOL_BASE = 500;

const TOTAL_WEIGHT = Object.values(WEIGHTS).reduce((a, b) => a + b, 0);
const randomSymbol = () => {
  let r = Math.random() * TOTAL_WEIGHT;
  for (const s of SYMBOLS) {
    r -= WEIGHTS[s];
    if (r < 0) return s;
  }
  return "cherry";
};
const randomGrid = () => Array.from({ length: 9 }, randomSymbol);
const isBar = (s) => s === "bar1" || s === "bar2" || s === "bar3";

// 한 줄 판정 → { mult, kind }
function evalLine(cells) {
  const [a, b, c] = cells;
  if (a === b && b === c) return { mult: PAY3[a], kind: a, three: true };
  if (isBar(a) && isBar(b) && isBar(c)) return { mult: ANY_BAR_PAY, kind: "anybar", three: false };
  if (a === "cherry") {
    if (b === "cherry") return { mult: CHERRY_2, kind: "cherry", three: false };
    return { mult: CHERRY_1, kind: "cherry", three: false };
  }
  return { mult: 0, kind: null, three: false };
}

// ---------- 심볼 그래픽 ----------
// 원판 스타일: 초록 판 위에 B · (빨간 줄무늬 숫자) · R
function BarPlates({ n }) {
  const font = "'Press Start 2P', monospace";
  if (n === 1) {
    return (
      <svg viewBox="0 0 100 100" className="w-full h-full" shapeRendering="crispEdges">
        <rect x="4" y="30" width="92" height="40" fill="#111" />
        <rect x="7" y="33" width="86" height="34" fill="#5fd35f" />
        <rect x="7" y="33" width="86" height="4" fill="#a7f3a7" />
        <rect x="7" y="63" width="86" height="4" fill="#2f8f2f" />
        <text x="21" y="58" textAnchor="middle" fontFamily={font} fontSize="17" fill="#ffe600" stroke="#111" strokeWidth="1.5">B</text>
        <text x="79" y="58" textAnchor="middle" fontFamily={font} fontSize="17" fill="#ffe600" stroke="#111" strokeWidth="1.5">R</text>
        {/* 빨간 줄무늬 1 */}
        <path d="M44 14 H60 V86 H44 V30 L36 34 V22 Z" fill="#e11d2e" stroke="#111" strokeWidth="3" />
        <rect x="47" y="40" width="10" height="3" fill="#fff" />
        <rect x="47" y="54" width="10" height="3" fill="#fff" />
        <rect x="47" y="68" width="10" height="3" fill="#fff" />
      </svg>
    );
  }
  const h = n === 2 ? 30 : 24;
  const gap = 5;
  const total = n * h + (n - 1) * gap;
  const top = (100 - total) / 2;
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full" shapeRendering="crispEdges">
      {Array.from({ length: n }).map((_, i) => {
        const y = top + i * (h + gap);
        return (
          <g key={i}>
            <rect x="6" y={y} width="88" height={h} fill="#111" />
            <rect x="9" y={y + 3} width="82" height={h - 6} fill={n === 2 ? "#3b82f6" : "#e11d2e"} />
            <rect x="9" y={y + 3} width="82" height="3" fill="rgba(255,255,255,.5)" />
            <text x="50" y={y + h / 2 + 6} textAnchor="middle" fontFamily={font} fontSize={n === 2 ? 15 : 13} fill="#ffe600" stroke="#111" strokeWidth="1.2">
              BAR
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function SevenSymbol() {
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full" shapeRendering="crispEdges">
      <defs>
        <linearGradient id="g7" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff5a5a" />
          <stop offset="1" stopColor="#b80000" />
        </linearGradient>
      </defs>
      {/* 픽셀 '7' */}
      <path
        d="M18 14 H84 V30 L56 90 H34 L62 32 H18 Z"
        fill="#ffd400"
        stroke="#1a1a1a"
        strokeWidth="5"
        strokeLinejoin="miter"
      />
      <path d="M26 20 H76 V28 L50 84 H42 L68 26 H26 Z" fill="url(#g7)" />
      <rect x="28" y="21" width="20" height="3" fill="#ffb3b3" />
    </svg>
  );
}

// ---------- 도트(픽셀아트) 과일 — 16x16, 두꺼운 검은 테두리 ----------
const PX = {
  k: "#111111", r: "#ff2b2b", R: "#a50e1a", w: "#ffffff", g: "#3fd63a", G: "#137a22", l: "#b6ff7c",
  y: "#ffe600", Y: "#e08600", o: "#ff9417", O: "#c24a08", p: "#b44dff", P: "#5a1898", b: "#7a4416",
};
const PN = 16;
const pxBlank = () => Array.from({ length: PN }, () => Array(PN).fill("."));
const pxSet = (g, x, y, c) => {
  if (x >= 0 && y >= 0 && x < PN && y < PN) g[y][x] = c;
};
function pxBall(g, cx, cy, rx, ry, base, dark, hi = true, shade = 0.42) {
  for (let y = 0; y < PN; y++)
    for (let x = 0; x < PN; x++) {
      const dx = (x + 0.5 - cx) / rx;
      const dy = (y + 0.5 - cy) / ry;
      if (dx * dx + dy * dy > 1) continue;
      let c = base;
      if (dx * 0.55 + dy * 0.85 > shade) c = dark;
      if (hi && (dx + 0.42) ** 2 + (dy + 0.45) ** 2 < 0.07) c = "w";
      g[y][x] = c;
    }
}
function pxLine(g, x0, y0, x1, y1, c) {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    pxSet(g, x0, y0, c);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x0 += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y0 += sy;
    }
  }
}
function pxOutline(g) {
  const out = g.map((row) => row.slice());
  for (let y = 0; y < PN; y++)
    for (let x = 0; x < PN; x++) {
      if (g[y][x] !== ".") continue;
      let near = false;
      for (let j = -1; j <= 1 && !near; j++)
        for (let i = -1; i <= 1 && !near; i++) {
          const v = g[y + j] && g[y + j][x + i];
          if (v && v !== "." && v !== "k") near = true;
        }
      if (near) out[y][x] = "k";
    }
  return out;
}
function makeSprites() {
  const S = {};
  // 체리: 빨간 알 두 개 + 갈색 꼭지 + 초록 잎
  let g = pxBlank();
  pxLine(g, 5, 8, 9, 3, "b");
  pxLine(g, 11, 8, 9, 3, "b");
  pxBall(g, 11.6, 2.6, 2.6, 1.4, "g", "G", false, 0.2);
  pxBall(g, 4.3, 11.6, 3.3, 3.3, "r", "R");
  pxBall(g, 11.7, 11.6, 3.3, 3.3, "r", "R");
  S.cherry = pxOutline(g);
  // 오렌지
  g = pxBlank();
  pxBall(g, 8, 9.3, 6.3, 6, "o", "O");
  [[6, 7], [10, 9], [7, 12], [11, 12], [9, 6]].forEach(([x, y]) => g[y][x] === "o" && pxSet(g, x, y, "O"));
  pxBall(g, 10.6, 2.6, 2.7, 1.3, "g", "G", false, 0.2);
  pxSet(g, 8, 3, "b");
  S.orange = pxOutline(g);
  // 자두 (보라)
  g = pxBlank();
  pxBall(g, 8, 9.4, 5.7, 6.1, "p", "P");
  for (let y = 5; y <= 9; y++) if (g[y][8] === "p") pxSet(g, 8, y, "P");
  pxLine(g, 8, 3, 9, 1, "b");
  pxBall(g, 11.4, 2.4, 2.4, 1.2, "g", "G", false, 0.2);
  S.plum = pxOutline(g);
  // 수박 (초록 줄무늬)
  g = pxBlank();
  const mcx = 8, mcy = 8.6, mr = 6.6;
  for (let y = 0; y < PN; y++)
    for (let x = 0; x < PN; x++) {
      const dx = (x + 0.5 - mcx) / mr;
      const dy = (y + 0.5 - mcy) / mr;
      if (dx * dx + dy * dy > 1) continue;
      const half = Math.sqrt(Math.max(0.0001, 1 - dy * dy));
      const u = dx / half;
      let c = Math.floor((u + 1) * 3.5) % 2 === 0 ? "G" : "g";
      if ((dx + 0.42) ** 2 + (dy + 0.45) ** 2 < 0.06) c = "l";
      g[y][x] = c;
    }
  pxSet(g, 8, 1, "b");
  S.melon = pxOutline(g);
  // 종 (노랑)
  g = pxBlank();
  const hw = { 2: 1, 3: 2, 4: 2.6, 5: 3, 6: 3.3, 7: 3.6, 8: 3.9, 9: 4.2, 10: 4.7, 11: 5.6, 12: 6.3 };
  Object.entries(hw).forEach(([yy, w]) => {
    const y = +yy;
    for (let x = 0; x < PN; x++) {
      const d = x + 0.5 - 8;
      if (Math.abs(d) > w) continue;
      let c = "y";
      if (d > w * 0.3) c = "Y";
      if (y >= 4 && y <= 9 && Math.abs(d + w * 0.5) < 0.6) c = "w";
      if (y === 12) c = d > w * 0.4 ? "O" : "Y";
      g[y][x] = c;
    }
  });
  pxSet(g, 7, 1, "y");
  pxSet(g, 8, 1, "Y");
  pxBall(g, 8, 13.8, 1.5, 1.2, "Y", "O", false, 0.2);
  S.bell = pxOutline(g);
  return S;
}
const SPRITES = makeSprites();

function PixelSprite({ name, className = "w-full h-full" }) {
  const g = SPRITES[name];
  const rects = [];
  g.forEach((row, y) => {
    let x = 0;
    while (x < PN) {
      const c = row[x];
      let e = x;
      while (e + 1 < PN && row[e + 1] === c) e++;
      if (c !== ".") rects.push(<rect key={`${x}-${y}`} x={x} y={y} width={e - x + 1} height={1} fill={PX[c]} />);
      x = e + 1;
    }
  });
  return (
    <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
      {rects}
    </svg>
  );
}

// 안내판용 작은 도트 아이콘
const MiniSprite = ({ name }) => (
  <span className="inline-block align-middle w-[1.7em] h-[1.7em] -my-[0.3em]">
    <PixelSprite name={name} />
  </span>
);

function SymbolView({ s, fill = false }) {
  if (SPRITES[s]) {
    if (fill) return <PixelSprite name={s} />;
    return (
      <div className="select-none" style={{ width: "calc(var(--sym) * 1.08)", height: "calc(var(--sym) * 1.08)", filter: "drop-shadow(1px 2px 0 rgba(0,0,0,.35))" }}>
        <PixelSprite name={s} />
      </div>
    );
  }
  if (s === "seven") return <div className={fill ? "w-full h-full" : "w-[88%] aspect-square max-h-[88%]"}><SevenSymbol /></div>;
  const n = s === "bar1" ? 1 : s === "bar2" ? 2 : 3;
  return <div className={fill ? "w-full h-full" : "w-[94%] aspect-square max-h-[94%]"}><BarPlates n={n} /></div>;
}

// ---------- 7세그먼트 LED 전광판 ----------
const SEG_DIGITS = {
  0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abcdfg",
};
const segH = (y) => {
  const x0 = 2.4, x1 = 9.6, t = 1.05;
  return `${x0},${y} ${x0 + t},${y - t} ${x1 - t},${y - t} ${x1},${y} ${x1 - t},${y + t} ${x0 + t},${y + t}`;
};
const segV = (x, y0, y1) => {
  const t = 1.05;
  return `${x},${y0} ${x + t},${y0 + t} ${x + t},${y1 - t} ${x},${y1} ${x - t},${y1 - t} ${x - t},${y0 + t}`;
};
const SEGS = {
  a: segH(1.6), g: segH(10), d: segH(18.4),
  f: segV(1.7, 2.1, 9.6), b: segV(10.3, 2.1, 9.6), e: segV(1.7, 10.4, 17.9), c: segV(10.3, 10.4, 17.9),
};
function SevenSeg({ value, digits = 4, color = "#ff2a2a", className = "" }) {
  const str = String(Math.max(0, Math.floor(value))).slice(-digits).padStart(digits, " ");
  const W = 13;
  return (
    <svg viewBox={`0 0 ${digits * W} 20`} className={className} style={{ filter: `drop-shadow(0 0 2px ${color}) drop-shadow(0 0 5px ${color}88)` }} aria-label={String(value)}>
      {str.split("").map((ch, i) => {
        const lit = ch === " " ? "" : SEG_DIGITS[ch];
        return (
          <g key={i} transform={`translate(${i * W + 0.5},0) skewX(-6)`}>
            {Object.entries(SEGS).map(([k, pts]) => (
              <polygon key={k} points={pts} fill={color} opacity={lit.includes(k) ? 1 : 0.1} />
            ))}
          </g>
        );
      })}
    </svg>
  );
}
function LedPanel({ label, labelColor, value, digits, color, className = "", ledClass = "" }) {
  return (
    <div className={`rounded-md border-2 border-[#333] bg-black px-1.5 py-1 ${className}`} style={{ boxShadow: "inset 0 0 8px #000, 0 0 0 1px #000" }}>
      <div className="pixel text-[6px] sm:text-[8px] ls:text-[1.8dvh] leading-none" style={{ color: labelColor }}>
        {label}
      </div>
      <SevenSeg value={value} digits={digits} color={color} className={`block mt-1 ${ledClass}`} />
    </div>
  );
}

// ---------- 카드 (더블업) ----------
const RANK = ["", "A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
const SUITS = ["♠", "♥", "♦", "♣"];

function PlayingCard({ card, suit, flipping }) {
  if (!card) {
    return (
      <div
        className={`w-28 h-40 sm:w-32 sm:h-44 ls:w-[72px] ls:h-[100px] rounded-lg border-4 border-white shadow-[6px_6px_0_#000] flex items-center justify-center ${flipping ? "animate-cardflip" : ""}`}
        style={{
          background:
            "repeating-linear-gradient(45deg,#1d4ed8 0 8px,#1e3a8a 8px 16px)",
        }}
      >
        <div className="w-16 h-24 border-4 border-yellow-300 rounded flex items-center justify-center text-yellow-300 text-xl pixel">
          ?
        </div>
      </div>
    );
  }
  const red = suit === "♥" || suit === "♦";
  return (
    <div className="w-28 h-40 sm:w-32 sm:h-44 ls:w-[72px] ls:h-[100px] rounded-lg border-4 border-black bg-white shadow-[6px_6px_0_#000] relative animate-cardin">
      <div className={`absolute top-1.5 left-2 pixel text-base ${red ? "text-red-600" : "text-black"}`}>
        {RANK[card]}
        <div className="text-lg leading-none">{suit}</div>
      </div>
      <div className={`absolute inset-0 flex items-center justify-center text-6xl ${red ? "text-red-600" : "text-black"}`}>
        {suit}
      </div>
      <div className={`absolute bottom-1.5 right-2 pixel text-base rotate-180 ${red ? "text-red-600" : "text-black"}`}>
        {RANK[card]}
        <div className="text-lg leading-none">{suit}</div>
      </div>
    </div>
  );
}

// ---------- 공통 UI ----------
function _Lamps({ total, left, active, color }) {
  return (
    <div className="flex gap-1 justify-center mt-1">
      {Array.from({ length: total }).map((_, i) => {
        const on = active && i < left;
        return (
          <span
            key={i}
            className="w-2.5 h-2.5 sm:w-3 sm:h-3 border border-black"
            style={{
              background: on ? color : "#2a2a2a",
              boxShadow: on ? `0 0 6px ${color}` : "none",
            }}
          />
        );
      })}
    </div>
  );
}

const shade = (hex, amt) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v + amt * (amt > 0 ? 255 - v : v))));
  const rr = f(n >> 16), gg = f((n >> 8) & 255), bb = f(n & 255);
  return `#${((1 << 24) | (rr << 16) | (gg << 8) | bb).toString(16).slice(1)}`;
};

// 투명 아크릴 안에 전구가 들어온 듯한 볼록 버튼
function ArcadeButton({ onClick, disabled, color, glow, children, className = "", big = false }) {
  const lit = glow && !disabled;
  const light = shade(color, 0.55);
  const dark = shade(color, -0.55);
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`arc-btn pixel relative rounded-2xl p-[3px] sm:p-1 font-bold uppercase tracking-tight select-none ${className}`}
      style={{ background: "linear-gradient(180deg,#5a5a63 0%,#2a2a30 45%,#111114 100%)" }}
    >
      <span
        className={`arc-cap relative flex items-center justify-center gap-1.5 rounded-xl overflow-hidden ${lit ? "arc-lit" : ""} ${big ? "text-sm sm:text-lg py-3.5 ls:py-[3dvh] ls:text-[4dvh]" : "text-[8px] sm:text-xs ls:text-[2.9dvh] py-2.5 sm:py-3 ls:py-[2dvh]"}`}
        style={{
          color: lit ? "#1a1205" : "#2a2a2a",
          textShadow: lit ? `0 1px 0 ${light}` : "none",
          background: lit
            ? `radial-gradient(ellipse 85% 75% at 50% 38%, #ffffff 0%, ${light} 22%, ${color} 58%, ${dark} 100%)`
            : `radial-gradient(ellipse 85% 75% at 50% 38%, ${shade(color, -0.2)} 0%, ${shade(color, -0.45)} 55%, ${shade(color, -0.7)} 100%)`,
          boxShadow: lit
            ? `inset 0 -5px 9px rgba(0,0,0,.4), inset 0 2px 3px rgba(255,255,255,.85), 0 0 12px ${color}, 0 0 26px ${color}88`
            : "inset 0 -5px 9px rgba(0,0,0,.55), inset 0 2px 3px rgba(255,255,255,.25)",
          filter: disabled ? "saturate(.5) brightness(.75)" : "none",
        }}
      >
        {/* 아크릴 돔 반사광 */}
        <span className="pointer-events-none absolute left-[8%] right-[8%] top-[5%] h-[42%] rounded-[50%]" style={{ background: "linear-gradient(180deg, rgba(255,255,255,.75), rgba(255,255,255,0))", opacity: lit ? 0.9 : 0.35 }} />
        <span className="relative flex items-center justify-center gap-1.5">{children}</span>
      </span>
    </button>
  );
}

// =========================================================
export default function CherryMaster({ onExit, standalone = false }) {
  const wallet = useWallet();
  const credit = wallet.credit;
  const { muted, setMuted } = wallet;
  const [bet, setBet] = useState(8);
  const [bonus, _setBonus] = useState(INIT_BONUS);
  const [grid, setGrid] = useState(() => randomGrid());
  const [display, setDisplay] = useState(grid);
  const [stopped, setStopped] = useState(Array(9).fill(true));
  const [peek, setPeek] = useState(() => Array.from({ length: 9 }, () => [randomSymbol(), randomSymbol()]));
  const [spinId, setSpinId] = useState(0);
  const [phase, setPhase] = useState("idle"); // idle | spinning | win | taking | double
  const [win, setWin] = useState(0);
  const [winLines, setWinLines] = useState([]);
  const [message, setMessage] = useState("");
  const [bonusFlash, setBonusFlash] = useState(null);
  const [showPay, setShowPay] = useState(false);
  const [dbl, setDbl] = useState(null);

  const bonusRef = useRef(INIT_BONUS);
  const timers = useRef({ cycle: null, stop: null, take: null });
  const spinRef = useRef({ result: null, stopped: Array(9).fill(true), fast: false, bet: 8, done: true });

  const setBonus = (v) => {
    bonusRef.current = v;
    _setBonus(v);
  };

  const bonusActive = bet >= BONUS_MIN_BET;
  const lineBet = bet / 8;

  // 폰트 & PWA 메타 주입
  useEffect(() => {
    if (!document.getElementById("press-start-font")) {
      const l = document.createElement("link");
      l.id = "press-start-font";
      l.rel = "stylesheet";
      l.href = "https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap";
      document.head.appendChild(l);
    }
    return () => {
      Object.values(timers.current).forEach((t) => {
        clearInterval(t);
        clearTimeout(t);
      });
    };
  }, []);


  const flashMessage = (m, ms = 1600) => {
    setMessage(m);
    clearTimeout(timers.current.msg);
    timers.current.msg = setTimeout(() => setMessage(""), ms);
  };

  // ---------- 코인 / 배팅 ----------
  const coinIn = () => {
    sfx.init();
    if (phase === "spinning" || phase === "double" || phase === "taking") return;
    sfx.coin();
    wallet.add(100);
    flashMessage("COIN +100");
  };

  const raiseBet = () => {
    sfx.init();
    if (phase !== "idle") return;
    const next = bet >= MAX_BET ? BET_STEP : bet + BET_STEP;
    setBet(next);
    sfx.bet();
    if (next === BONUS_MIN_BET) flashMessage("BONUS ON!");
  };

  // ---------- 판정 ----------
  const finishSpin = useCallback((result, spinBet) => {
    clearInterval(timers.current.cycle);
    const lb = spinBet / 8;
    const lines = [];
    let total = 0;
    let cherryHit = false;
    let cherryThree = false;
    let bellCount = 0;
    let bar1Count = 0;
    LINES.forEach((cells, idx) => {
      const r = evalLine(cells.map((c) => result[c]));
      if (r.mult > 0) {
        const amount = r.mult * lb;
        total += amount;
        lines.push({ idx, cells, amount, kind: r.kind });
        if (r.kind === "cherry") cherryHit = true;
        if (r.three && r.kind === "cherry") cherryThree = true;
        if (r.three && r.kind === "bell") bellCount++;
        if (r.three && r.kind === "bar1") bar1Count++;
      }
    });

    // 보너스 타워
    const awards = [];
    if (spinBet >= BONUS_MIN_BET) {
      const b = { ...bonusRef.current };
      if (cherryHit) {
        // 체리 3개 한 줄(1x 🍒🍒🍒)은 즉시 발동, 그 외 체리 당첨은 1회 차감
        b.cherry = cherryThree ? 0 : b.cherry - 1;
        if (b.cherry <= 0) {
          const v = spinBet * 20;
          awards.push({ name: "CHERRY BONUS", value: v });
          total += v;
          b.cherry = INIT_BONUS.cherry;
        }
      }
      if (bellCount > 0) {
        b.bell -= bellCount;
        if (b.bell <= 0) {
          awards.push({ name: "POOL TAKE", value: b.pool });
          total += b.pool;
          b.pool = POOL_BASE;
          b.bell = INIT_BONUS.bell;
        }
      }
      if (bar1Count > 0) {
        b.bar1 -= bar1Count;
        if (b.bar1 <= 0) {
          const v = spinBet * 50;
          awards.push({ name: "1BAR BONUS", value: v });
          total += v;
          b.bar1 = INIT_BONUS.bar1;
        }
      }
      setBonus(b);
    }

    setWinLines(lines);
    if (total > 0) {
      setWin(total);
      setPhase("win");
      if (awards.length) {
        setBonusFlash(awards);
        sfx.bonus();
        setTimeout(() => setBonusFlash(null), 2600);
      } else {
        sfx.win(total >= spinBet * 5);
      }
      lines.forEach((l, k) => sfx.tone(880 + k * 110, 0.07, { vol: 0.045, when: 0.05 + k * 0.22 }));
    } else {
      setWin(0);
      setPhase("idle");
      if (wallet.get() < BET_STEP) flashMessage("INSERT COIN", 2500);
    }
  }, []);

  // ---------- 릴 정지 체인 (1번→2번→3번 릴 순서, 각 릴은 위에서 아래로) ----------
  const stopCell = useCallback((i, quiet = false) => {
    const s = spinRef.current;
    if (s.stopped[i]) return false;
    s.stopped[i] = true;
    if (!quiet) sfx.stop();
    setStopped((prev) => {
      const n = [...prev];
      n[i] = true;
      return n;
    });
    setDisplay((prev) => {
      const n = [...prev];
      n[i] = s.result[i];
      return n;
    });
    return true;
  }, []);

  const checkDone = useCallback(() => {
    const s = spinRef.current;
    if (s.done || s.stopped.some((v) => !v)) return false;
    s.done = true;
    clearTimeout(timers.current.stop);
    clearInterval(timers.current.cycle);
    setTimeout(() => finishSpin(s.result, s.bet), 220);
    return true;
  }, [finishSpin]);

  const scheduleStop = useCallback(
    (delay) => {
      clearTimeout(timers.current.stop);
      timers.current.stop = setTimeout(() => {
        const s = spinRef.current;
        const i = STOP_ORDER.find((k) => !s.stopped[k]);
        if (i == null) return;
        stopCell(i);
        if (checkDone()) return;
        const next = STOP_ORDER.find((k) => !s.stopped[k]);
        const newReel = next % 3 !== i % 3;
        scheduleStop(s.fast ? 70 : newReel ? 260 : 130);
      }, delay);
    },
    [stopCell, checkDone]
  );

  // 원하는 릴(세로 줄)을 직접 멈춤
  const stopReel = useCallback(
    (col) => {
      const s = spinRef.current;
      if (s.done) return;
      sfx.init();
      const cells = [col, col + 3, col + 6].filter((i) => !s.stopped[i]);
      if (!cells.length) return;
      cells.forEach((i, k) => {
        stopCell(i, true);
        setTimeout(() => sfx.stop(), k * 55);
      });
      checkDone();
    },
    [stopCell, checkDone]
  );

  // ---------- 획득(TAKE) ----------
  const takeWin = (amount, after) => {
    if (amount <= 0) {
      after && after();
      return;
    }
    setPhase("taking");
    setWinLines([]);
    let remaining = amount;
    const step = Math.max(1, Math.ceil(amount / 24));
    clearInterval(timers.current.take);
    timers.current.take = setInterval(() => {
      const add = Math.min(step, remaining);
      remaining -= add;
      wallet.add(add);
      setWin(remaining);
      sfx.takeTick();
      if (remaining <= 0) {
        clearInterval(timers.current.take);
        setPhase("idle");
        after && after();
      }
    }, 35);
  };

  const doSpin = () => {
    if (wallet.get() < bet) {
      sfx.denied();
      flashMessage(wallet.get() < BET_STEP ? "INSERT COIN" : "CREDIT LOW - BET DOWN", 2000);
      return;
    }
    sfx.start();
    wallet.add(-bet);
    const b = bonusRef.current;
    setBonus({ ...b, pool: b.pool + Math.ceil(bet / 4) });
    const result = randomGrid();
    spinRef.current = { result, stopped: Array(9).fill(false), fast: false, bet, done: false };
    setGrid(result);
    setSpinId((n) => n + 1);
    setWinLines([]);
    setWin(0);
    setStopped(Array(9).fill(false));
    setPhase("spinning");
    clearInterval(timers.current.cycle);
    timers.current.cycle = setInterval(() => {
      const st = spinRef.current.stopped;
      setDisplay((prev) => prev.map((v, i) => (st[i] ? v : randomSymbol())));
      setPeek((prev) => prev.map((v, i) => (st[i] ? v : [randomSymbol(), randomSymbol()])));
      sfx.tick();
    }, 65);
    scheduleStop(750);
  };

  const startStop = () => {
    sfx.init();
    if (phase === "spinning") {
      // 즉시 정지: 남은 칸을 빠르게 탁탁탁
      const s = spinRef.current;
      if (!s.fast && !s.done) {
        s.fast = true;
        scheduleStop(20);
      }
      return;
    }
    if (phase === "taking" || phase === "double") return;
    if (phase === "win") {
      takeWin(win, () => setTimeout(doSpin, 120));
      return;
    }
    doSpin();
  };

  const take = () => {
    sfx.init();
    if (phase !== "win") return;
    takeWin(win);
  };

  // ---------- 더블업 ----------
  const openDouble = () => {
    sfx.init();
    if (phase !== "win" || win <= 0) return;
    sfx.flip();
    setPhase("double");
    setWinLines([]);
    setDbl({ amount: win, card: null, suit: null, result: null, guess: null, history: [], flipping: false });
  };

  const guess = (g) => {
    if (!dbl || dbl.card || dbl.flipping) return;
    sfx.flip();
    setDbl({ ...dbl, flipping: true, guess: g });
    setTimeout(() => {
      const card = 1 + Math.floor(Math.random() * 13);
      const suit = SUITS[Math.floor(Math.random() * 4)];
      const ok = (g === "BIG" && card >= 8) || (g === "SMALL" && card <= 6);
      const amount = ok ? dbl.amount * 2 : 0;
      if (ok) sfx.win(amount >= 1000);
      else sfx.lose();
      setDbl((d) => ({
        ...d,
        card,
        suit,
        result: ok ? "win" : "lose",
        amount,
        flipping: false,
        history: [card, ...d.history].slice(0, 8),
      }));
      setWin(amount);
      if (!ok) {
        setTimeout(() => {
          setDbl(null);
          setPhase("idle");
          setWin(0);
          if (wallet.get() < BET_STEP) flashMessage("INSERT COIN", 2500);
        }, 1800);
      }
    }, 550);
  };

  const doubleAgain = () => {
    if (!dbl || dbl.result !== "win") return;
    sfx.flip();
    setDbl({ ...dbl, card: null, suit: null, result: null, guess: null });
  };

  const doubleTake = () => {
    if (!dbl || dbl.result !== "win") return;
    const amt = dbl.amount;
    setDbl(null);
    setPhase("win");
    setTimeout(() => takeWin(amt), 50);
  };

  // ---------- 키보드 ----------
  const keyRef = useRef({});
  keyRef.current = { startStop, raiseBet, coinIn, take, openDouble, guess, doubleAgain, doubleTake, stopReel, phase, dbl };
  useEffect(() => {
    const onKey = (e) => {
      const k = keyRef.current;
      if (e.repeat) return;
      const key = e.key.toLowerCase();
      if (k.phase === "double") {
        if (key === "arrowup" || key === "b") k.guess("BIG");
        else if (key === "arrowdown" || key === "s") k.guess("SMALL");
        else if (key === "d") k.doubleAgain();
        else if (key === "t" || key === "enter") k.doubleTake();
        return;
      }
      if (key === " " || key === "enter") {
        e.preventDefault();
        k.startStop();
      } else if ((key === "1" || key === "2" || key === "3") && k.phase === "spinning") k.stopReel(Number(key) - 1);
      else if (key === "b") k.raiseBet();
      else if (key === "c") k.coinIn();
      else if (key === "t") k.take();
      else if (key === "d") k.openDouble();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // ---------- 렌더 ----------
  const winCells = new Set(winLines.flatMap((l) => l.cells));
  const winLineIdx = new Set(winLines.map((l) => l.idx));
  const pt = (i) => [50 + (i % 3) * 100, 50 + Math.floor(i / 3) * 100];

  const statusText =
    phase === "spinning"
      ? "GOOD LUCK!"
      : phase === "win"
      ? `WIN ${win}`
      : phase === "taking"
      ? "TAKING..."
      : phase === "double"
      ? "DOUBLE UP"
      : message || "PUSH START";

  const LineBadge = ({ n, style }) => {
    const lit = winLineIdx.has(n - 1) && phase === "win";
    const c = LINE_COLORS[n - 1];
    return (
      <div
        className={`absolute z-10 pixel w-5 h-5 sm:w-7 sm:h-7 ls:w-[6dvh] ls:h-[6dvh] flex items-center justify-center text-[8px] sm:text-[11px] ls:text-[2.56dvh] border-2 rounded-[3px] ${lit ? "animate-badge" : ""}`}
        style={{
          background: lit ? c : "#b9a3f0",
          borderColor: lit ? "#fff" : "#000",
          color: lit ? "#fff" : "#2e1065",
          textShadow: lit ? "0 0 4px #000, 1px 1px 0 #000" : "none",
          boxShadow: lit ? `0 0 8px ${c}, 0 0 18px ${c}, 0 0 30px ${c}` : "1px 1px 0 #000",
          ...style,
        }}
      >
        {n}
      </div>
    );
  };

  return (
    <div className={`slot-root ${standalone ? "min-h-[100dvh]" : "min-h-[calc(100dvh-56px)]"} w-full bg-[#020304] flex items-start sm:items-center justify-center p-1 sm:p-6 ls:p-0 ls:h-[100dvh] ls:min-h-0 ls:overflow-hidden select-none`} style={{ touchAction: "manipulation" }}>
      <style>{`
        .slot-root { --bo: -1.45rem; --sym: clamp(34px, 11.5vw, 96px); --peek: 70%; }
        @media (orientation: landscape) and (max-height: 560px) { .slot-root { --bo: -7dvh; --sym: 12.5dvh; --peek: 88%; } }
        @media (min-width: 640px) { .slot-root { --bo: -2.1rem; } }
        .pixel { font-family: 'Press Start 2P', 'Courier New', monospace; }
        @keyframes blink { 0%,49%{opacity:1} 50%,100%{opacity:0} }
        .animate-blink { animation: blink 1s steps(1) infinite; }
        @keyframes flicker { 0%{opacity:.97} 5%{opacity:.93} 10%{opacity:.98} 50%{opacity:.96} 100%{opacity:.97} }
        .crt-flicker { animation: flicker .15s infinite; }
        @keyframes lineblink { 0%,49%{opacity:1} 50%,100%{opacity:.25} }
        .animate-line { animation: lineblink .45s steps(1) infinite; }
        @keyframes badge { 0%,49%{filter:brightness(1.4)} 50%,100%{filter:brightness(.7)} }
        .animate-badge { animation: badge .35s steps(1) infinite; }
        @keyframes spinblur { 0%{transform:translateY(-30%);opacity:.5} 100%{transform:translateY(30%);opacity:1} }
        .animate-spinblur { animation: spinblur .065s linear infinite; filter: blur(1.2px); }
        @keyframes stopbounce { 0%{transform:translateY(-28%)} 42%{transform:translateY(10%)} 68%{transform:translateY(-4%)} 86%{transform:translateY(1.5%)} 100%{transform:translateY(0)} }
        .animate-stop { animation: stopbounce .3s cubic-bezier(.2,.8,.3,1); }
        @keyframes neondraw { from { stroke-dasharray: 100; stroke-dashoffset: 100 } to { stroke-dasharray: 100; stroke-dashoffset: 0 } }
        .neon-draw { stroke-dasharray: 100; stroke-dashoffset: 100; animation: neondraw .28s ease-out forwards; }
        @keyframes neonflash { 0%,55%{opacity:1} 70%{opacity:.35} 85%,100%{opacity:1} }
        .neon-line { animation: neonflash .7s linear infinite; }
        .reel-stop:not(:disabled):active { transform: translateY(2px); filter: brightness(1.2); }
        .arc-btn { box-shadow: 0 5px 0 #000, 0 6px 8px rgba(0,0,0,.5); transition: transform .06s, box-shadow .06s; }
        .arc-btn:not(:disabled):active { transform: translateY(4px); box-shadow: 0 1px 0 #000; }
        .arc-btn:not(:disabled):active .arc-cap { filter: brightness(1.15) !important; }
        @keyframes arclit { 0%,100%{filter:brightness(1)} 50%{filter:brightness(1.12)} }
        .arc-lit { animation: arclit 1.4s ease-in-out infinite; }
        @media (hover: none), (pointer: coarse) { .kbd-hint { display: none !important; } }
        .cherry-logo { color: #ffe600; text-shadow: 1px 1px 0 #e0102a, 2px 2px 0 #000; }
        @keyframes dimblink { 0%,49%{opacity:1} 50%,100%{opacity:.3} }
        .animate-dim { animation: dimblink 1s steps(1) infinite; }
        @keyframes cellwin { 0%,49%{box-shadow: inset 0 0 0 2px #ffe600, 0 0 8px #ff2d2d} 50%,100%{box-shadow: inset 0 0 0 2px #ff2d2d} }
        .animate-cellwin { animation: cellwin .45s steps(1) infinite; }
        @keyframes cardflip { 0%{transform:rotateY(0)} 100%{transform:rotateY(90deg)} }
        .animate-cardflip { animation: cardflip .5s ease-in forwards; }
        @keyframes cardin { 0%{transform:rotateY(90deg)} 100%{transform:rotateY(0)} }
        .animate-cardin { animation: cardin .25s ease-out; }
        @keyframes bonuspop { 0%{transform:scale(.3);opacity:0} 60%{transform:scale(1.1);opacity:1} 100%{transform:scale(1)} }
        .animate-bonuspop { animation: bonuspop .4s ease-out; }
        @keyframes rainbow { 0%{color:#ff3b3b} 25%{color:#ffe600} 50%{color:#3bff6b} 75%{color:#3bd5ff} 100%{color:#ff3bf5} }
        .animate-rainbow { animation: rainbow .6s linear infinite; }
        .scanlines { background: repeating-linear-gradient(0deg, rgba(0,0,0,.28) 0 1px, transparent 1px 3px); }
        .vignette { background: radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,.65) 100%); }
        .glow-cyan { text-shadow: 0 0 6px #22d3ee, 2px 2px 0 #000; }
        .glow-yellow { text-shadow: 0 0 6px #facc15, 2px 2px 0 #000; }
        .glow-red { text-shadow: 0 0 6px #ff2d2d, 2px 2px 0 #000; }
      `}</style>

      <div className="w-full max-w-[920px] ls:max-w-none ls:h-full ls:flex ls:flex-row">
        {/* 캐비닛 상단 마키 */}
        <div
          className="rounded-t-2xl border-4 border-black px-3 py-2 flex items-center justify-between ls:hidden"
          style={{ background: "linear-gradient(180deg,#3b0764,#1e1b4b)", boxShadow: "inset 0 0 18px #a21caf" }}
        >
          <div className="pixel text-[10px] sm:text-sm ls:text-[3.08dvh] animate-rainbow">★ CHERRY MASTER ★</div>
          <div className="flex gap-2">
            <button
              onClick={() => setShowPay(true)}
              className="p-1.5 rounded bg-black/50 border-2 border-cyan-400 text-cyan-300"
              aria-label="배당표"
            >
              <Info size={16} />
            </button>
            {onExit ? (
              <button
                onClick={() => { sfx.click(); onExit(); }}
                className="p-1.5 rounded bg-black/50 border-2 border-cyan-400 text-cyan-300"
                aria-label="로비"
              >
                <Home size={16} />
              </button>
            ) : (
              <button
                onClick={() => { sfx.init(); setMuted(!muted); }}
                className="p-1.5 rounded bg-black/50 border-2 border-cyan-400 text-cyan-300"
                aria-label="소리"
              >
                {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
              </button>
            )}
          </div>
        </div>

        {/* CRT 화면 */}
        <div className="relative border-x-4 border-black bg-[#111] p-1 sm:p-4 ls:flex-1 ls:min-w-0 ls:h-full ls:flex ls:border-y-4 ls:border-r-0 ls:rounded-l-2xl ls:p-1.5">
          <div
            className="relative overflow-hidden rounded-[14px] sm:rounded-[28px] border-[4px] sm:border-[6px] border-[#222] crt-flicker ls:flex-1 ls:h-full ls:rounded-[22px]"
            style={{ background: "#05080a", boxShadow: "inset 0 0 40px rgba(34,211,238,.25), 0 0 0 3px #000" }}
          >
            <div className="relative z-0 grid grid-cols-[minmax(0,0.78fr)_minmax(0,2.3fr)] sm:grid-cols-[minmax(0,1fr)_minmax(0,2.3fr)] ls:grid-cols-[minmax(0,1fr)_minmax(0,3.1fr)] gap-1.5 sm:gap-4 ls:gap-[2dvh] p-1.5 sm:p-4 ls:p-[2dvh] ls:h-full ls:grid-rows-[minmax(0,1fr)]">
              {/* ===== 좌측 보너스 타워 ===== */}
              <div className="flex flex-col gap-2 sm:gap-2.5 ls:gap-[1.3dvh] min-w-0 ls:min-h-0 ls:overflow-hidden">
                {/* 레트로 로고 */}
                <div className="text-center leading-none pt-0.5">
                  <div className="pixel cherry-logo text-[11px] sm:text-[20px] ls:text-[3.5dvh] tracking-tighter">CHERRY</div>
                  <div className="pixel text-[5px] sm:text-[8px] ls:text-[1.6dvh] text-cyan-300 mt-1 sm:mt-1.5 tracking-[0.18em]">8 LINE GAME</div>
                </div>

                {/* Cherry Bonus */}
                <div className={`rounded-sm border-2 overflow-hidden ${bonusActive ? "border-cyan-500" : "border-gray-700 opacity-50"}`}>
                  <div className="bg-red-600 border-b-2 border-black px-1.5 py-1 ls:py-0.5">
                    <div className="pixel text-[6px] sm:text-[10px] ls:text-[2.05dvh] text-yellow-300 truncate">Cherry Bonus</div>
                  </div>
                  <div className="px-1.5 py-1.5 ls:py-0.5 space-y-1.5 ls:space-y-0.5">
                    <div className="pixel text-[6px] sm:text-[9px] ls:text-[2.05dvh] text-white flex items-center gap-1">
                      LAST <span className="bg-yellow-300 text-black px-1">{bonus.cherry}</span> TIMES
                    </div>
                    <div className="pixel text-[6px] sm:text-[9px] ls:text-[2.05dvh] text-white flex items-center gap-0.5">
                      OF <MiniSprite name="cherry" /><MiniSprite name="cherry" />
                    </div>
                    <div className="pixel text-[6px] sm:text-[9px] ls:text-[2.05dvh] text-white flex items-center gap-0.5">
                      OR 1x<MiniSprite name="cherry" /><MiniSprite name="cherry" /><MiniSprite name="cherry" />
                    </div>
                    <div className="pixel text-[6px] sm:text-[9px] ls:text-[2.05dvh] text-yellow-300 text-right ls:hidden">= {Math.max(bet, 16) * 20}</div>
                  </div>
                </div>

                {/* MIN. BET 16 램프 */}
                <div
                  className={`rounded-sm border-2 text-center py-1.5 ls:py-[0.6dvh] px-1 ${bonusActive ? "border-red-500 bg-red-500/10" : "border-gray-700 bg-black/40"}`}
                  style={bonusActive ? { boxShadow: "0 0 8px rgba(239,68,68,.6), inset 0 0 6px rgba(239,68,68,.35)" } : undefined}
                >
                  <div className={`pixel text-[6px] sm:text-[9px] ls:text-[2.05dvh] leading-[1.7] ${bonusActive ? "text-white" : "text-gray-400 animate-dim"}`}>
                    MIN. BET <span className={bonusActive ? "text-red-400" : "text-red-700"}>16</span>
                    <br />
                    FOR ANY BONUS
                  </div>
                </div>

                {/* Bell Bonus */}
                <div className={`rounded-sm border-2 overflow-hidden ${bonusActive ? "border-cyan-500" : "border-gray-700 opacity-50"}`}>
                  <div className="bg-yellow-300 border-b-2 border-black px-1.5 py-1 ls:py-0.5">
                    <div className="pixel text-[6px] sm:text-[10px] ls:text-[2.05dvh] text-black truncate">Bell Bonus</div>
                    <div className="pixel text-[5px] sm:text-[7px] ls:text-[1.54dvh] text-black truncate mt-0.5">AND POOL TAKE</div>
                  </div>
                  <div className="px-1.5 py-1.5 ls:py-0.5 space-y-1.5 ls:space-y-0.5">
                    <div className="pixel text-[6px] sm:text-[9px] ls:text-[2.05dvh] text-white flex items-center gap-1">
                      LAST <span className="bg-yellow-300 text-black px-1">{bonus.bell}</span> TIMES
                    </div>
                    <div className="pixel text-[6px] sm:text-[9px] ls:text-[2.05dvh] text-white flex items-center gap-0.5">
                      OF <MiniSprite name="bell" /><MiniSprite name="bell" /><MiniSprite name="bell" />
                    </div>
                  </div>
                </div>

                {/* 1Bar Bonus */}
                <div className={`rounded-sm border-2 overflow-hidden ${bonusActive ? "border-cyan-500" : "border-gray-700 opacity-50"}`}>
                  <div className="bg-white border-b-2 border-black px-1.5 py-1 ls:py-0.5">
                    <div className="pixel text-[6px] sm:text-[10px] ls:text-[2.05dvh] text-black truncate">1 Bar Bonus</div>
                  </div>
                  <div className="px-1.5 py-1">
                    <div className="flex items-center gap-0.5">
                      <span className="pixel text-[6px] sm:text-[9px] ls:text-[2.05dvh] text-white">{bonus.bar1}x</span>
                      {[0, 1, 2].map((k) => (
                        <div key={k} className="w-5 h-5 sm:w-8 sm:h-8 ls:w-[6dvh] ls:h-[6dvh]"><BarPlates n={1} /></div>
                      ))}
                    </div>
                    <div className="pixel text-[6px] sm:text-[9px] ls:text-[2.05dvh] text-yellow-300 text-right mt-0.5 ls:hidden">= {Math.max(bet, 16) * 50}</div>
                  </div>
                </div>

                {/* CB + CREDIT (LED 전광판) */}
                <div className="mt-auto ls:shrink-0 space-y-1.5 ls:space-y-[0.8dvh]">
                  <div className="pixel text-[7px] sm:text-xs ls:text-[2.4dvh]"><span className="text-orange-400">CB</span> <span className="text-white ml-1">100</span></div>
                  <LedPanel label="CREDIT" labelColor="#f87171" value={credit} digits={6} color="#ff2a2a" ledClass="h-[16px] sm:h-[26px] ls:h-[5.2dvh] w-full" />
                </div>
              </div>

              {/* ===== 우측 메인 릴 ===== */}
              <div className="flex flex-col gap-2 sm:gap-3 ls:gap-1 min-w-0 ls:h-full ls:min-h-0">
                <div className="relative pl-6 pt-6 pb-6 sm:pl-9 sm:pt-9 sm:pb-9 pr-0.5 ls:pl-[7.5dvh] ls:pt-[7dvh] ls:pb-[5.5dvh] ls:pr-0 ls:flex-1 ls:min-h-0 ls:flex ls:justify-center">
                  <div
                    className="relative aspect-[3/4.4] sm:aspect-[1/1.12] ls:aspect-[1.6/1] ls:h-full ls:max-w-full ls:w-auto border-[3px] p-1 sm:p-1.5"
                    style={{
                      borderColor: "#2dd4bf",
                      background: "#062a2a",
                      boxShadow: "0 0 12px rgba(45,212,191,.45)",
                    }}
                  >
                    {/* 라인 배지: 좌측 2·1·3 / 상단 4·6·7·8 / 좌하단 5 */}
                    <LineBadge n={4} style={{ left: "var(--bo)", top: "var(--bo)" }} />
                    <LineBadge n={5} style={{ left: "var(--bo)", bottom: "var(--bo)" }} />
                    {[2, 1, 3].map((n, i) => (
                      <LineBadge key={n} n={n} style={{ left: "var(--bo)", top: `${16.667 + i * 33.333}%`, transform: "translateY(-50%)" }} />
                    ))}
                    {[6, 7, 8].map((n, i) => (
                      <LineBadge key={n} n={n} style={{ top: "var(--bo)", left: `${16.667 + i * 33.333}%`, transform: "translateX(-50%)" }} />
                    ))}

                    <div className="grid grid-cols-3 grid-rows-3 gap-1 sm:gap-2 w-full h-full">
                      {display.map((s, i) => (
                        <div
                          key={i}
                          className={`relative p-[3px] sm:p-[5px] ${winCells.has(i) && phase === "win" ? "animate-cellwin" : ""}`}
                          style={{ background: "#0f3d3a", border: "2px solid #2dd4bf" }}
                        >
                          <div className="relative w-full h-full overflow-hidden" style={{ background: "#f4f4f0", borderRadius: 3 }}>
                            <div
                              key={stopped[i] ? `s${i}-${spinId}` : `r${i}`}
                              className={`absolute inset-0 ${stopped[i] ? (phase === "spinning" || phase === "win" ? "animate-stop" : "") : "animate-spinblur"}`}
                            >
                              <div className="absolute inset-0 flex items-center justify-center" style={{ transform: "translateY(calc(var(--peek) * -1))" }}>
                                <SymbolView s={peek[i][0]} />
                              </div>
                              <div className="absolute inset-0 flex items-center justify-center">
                                <SymbolView s={s} />
                              </div>
                              <div className="absolute inset-0 flex items-center justify-center" style={{ transform: "translateY(var(--peek))" }}>
                                <SymbolView s={peek[i][1]} />
                              </div>
                            </div>
                            {/* 릴 곡면 음영 */}
                            <div
                              className="absolute inset-0 pointer-events-none"
                              style={{ background: "linear-gradient(180deg, rgba(0,0,0,.35) 0%, transparent 18%, transparent 82%, rgba(0,0,0,.35) 100%)" }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* 승리 라인 */}
                    {phase === "win" && winLines.length > 0 && (
                      <div className="absolute inset-1 sm:inset-1.5 pointer-events-none">
                      <svg className="block w-full h-full" viewBox="0 0 300 300" preserveAspectRatio="none" style={{ overflow: "hidden" }}>
                        <defs>
                          <filter id="neonGlow" x="-20%" y="-20%" width="140%" height="140%">
                            <feGaussianBlur stdDeviation="3.2" result="b" />
                            <feMerge>
                              <feMergeNode in="b" />
                              <feMergeNode in="b" />
                              <feMergeNode in="SourceGraphic" />
                            </feMerge>
                          </filter>
                        </defs>
                        {winLines.map((l, k) => {
                          const [x1, y1] = pt(l.cells[0]);
                          const [x2, y2] = pt(l.cells[2]);
                          const dx = (x2 - x1) * 0.13;
                          const dy = (y2 - y1) * 0.13;
                          const c = LINE_COLORS[l.idx];
                          const common = { x1: x1 - dx, y1: y1 - dy, x2: x2 + dx, y2: y2 + dy, pathLength: 100, strokeLinecap: "round", vectorEffect: "non-scaling-stroke" };
                          return (
                            <g key={l.idx} className="neon-line" style={{ animationDelay: `${0.05 + k * 0.22}s` }}>
                              <line {...common} stroke={c} strokeWidth="9" opacity=".55" filter="url(#neonGlow)" className="neon-draw" style={{ animationDelay: `${0.05 + k * 0.22}s` }} />
                              <line {...common} stroke={c} strokeWidth="4" className="neon-draw" style={{ animationDelay: `${0.05 + k * 0.22}s` }} />
                              <line {...common} stroke="#ffffff" strokeWidth="1.4" className="neon-draw" style={{ animationDelay: `${0.05 + k * 0.22}s` }} />
                            </g>
                          );
                        })}
                      </svg>
                      </div>
                    )}

                    {/* 릴별 STOP 버튼 (1·2·3번 릴) — 스핀 중에만, 각 릴 바로 아래 */}
                    {phase === "spinning" && (
                      <div className="absolute left-0 right-0 top-full mt-[3px] sm:mt-1 ls:mt-[0.5dvh] grid grid-cols-3 gap-1 sm:gap-2 px-1 sm:px-1.5 z-20">
                        {[0, 1, 2].map((c) => {
                          const done = stopped[c] && stopped[c + 3] && stopped[c + 6];
                          return (
                            <button
                              key={c}
                              disabled={done}
                              onPointerDown={(e) => {
                                e.preventDefault();
                                stopReel(c);
                              }}
                              className="reel-stop pixel rounded-md border-2 border-black h-[18px] sm:h-7 ls:h-[4.6dvh] text-[7px] sm:text-[10px] ls:text-[2.1dvh] text-black"
                              style={{
                                background: done
                                  ? "radial-gradient(ellipse at 50% 35%, #6b2a2a, #3a1010)"
                                  : "radial-gradient(ellipse 85% 80% at 50% 35%, #ffffff 0%, #ff8a8a 25%, #ff2222 60%, #8a0000 100%)",
                                boxShadow: done ? "inset 0 -3px 4px rgba(0,0,0,.5)" : "inset 0 -3px 4px rgba(0,0,0,.35), inset 0 1px 2px rgba(255,255,255,.8), 0 0 8px #ff2a2a",
                                color: done ? "#7a3a3a" : "#2a0000",
                              }}
                            >
                              STOP {c + 1}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* 보너스 팝업 */}
                    {bonusFlash && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/70 animate-bonuspop">
                        {bonusFlash.map((a) => (
                          <div key={a.name} className="text-center border-4 border-yellow-300 bg-red-700 px-3 py-2" style={{ boxShadow: "4px 4px 0 #000" }}>
                            <div className="pixel text-[10px] sm:text-sm ls:text-[3.08dvh] animate-rainbow">{a.name}!</div>
                            <div className="pixel text-sm sm:text-xl text-yellow-200 mt-1 glow-yellow">+{a.value}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* 당첨 라인 금액 */}
                  <div className="absolute left-6 sm:left-9 right-0 bottom-0 h-6 sm:h-9 ls:hidden flex items-center gap-1 overflow-hidden">
                    {phase === "win" &&
                      winLines.slice(0, 6).map((l) => (
                        <span key={l.idx} className="pixel text-[7px] sm:text-[10px] ls:text-[2.05dvh] text-yellow-300 bg-red-800 border border-yellow-400 px-1 py-0.5 whitespace-nowrap">
                          L{l.idx + 1}:{l.amount}
                        </span>
                      ))}
                    {phase === "win" && winLines.length > 6 && (
                      <span className="pixel text-[7px] sm:text-[10px] ls:text-[2.05dvh] text-yellow-300">+{winLines.length - 6}</span>
                    )}
                  </div>
                </div>

                {/* 하단 상태바 */}
                <div className="flex items-end justify-between gap-2 px-1 border-t-2 border-cyan-700/60 pt-2 ls:pt-[1dvh] ls:border-t-0">
                  <span
                    className={`pixel text-[8px] sm:text-base ls:text-[3.08dvh] truncate ${phase === "idle" && !message ? "animate-blink text-cyan-200 glow-cyan" : phase === "win" ? "text-yellow-300 glow-yellow" : "text-cyan-200 glow-cyan"}`}
                  >
                    {statusText}
                  </span>
                  <div className="flex gap-1.5 sm:gap-3 shrink-0">
                    <LedPanel label="POOL" labelColor="#7dd3fc" value={bonus.pool} digits={5} color="#ffd400" ledClass="h-[14px] sm:h-[24px] ls:h-[4.6dvh]" />
                    <LedPanel label="BET" labelColor="#f87171" value={bet} digits={2} color="#ff2a2a" ledClass="h-[14px] sm:h-[24px] ls:h-[4.6dvh]" />
                  </div>
                </div>
                <div className="flex justify-between pixel text-[6px] sm:text-[9px] ls:text-[2.05dvh] text-cyan-700 px-1 ls:hidden">
                  <span>LINE BET {lineBet} x 8</span>
                  <span>WIN {phase === "win" || phase === "taking" ? win : 0}</span>
                </div>
              </div>
            </div>

            {/* CRT 오버레이 */}
            <div className="pointer-events-none absolute inset-0 scanlines z-10" />
            <div className="pointer-events-none absolute inset-0 vignette z-10" />
            <div className="pointer-events-none absolute inset-0 z-10" style={{ background: "linear-gradient(180deg, rgba(255,255,255,.05), transparent 30%)" }} />
          </div>
        </div>

        {/* ===== 조작 패널 ===== */}
        <div
          className="rounded-b-2xl border-4 border-t-0 border-black p-3 sm:p-4 ls:w-[19dvw] ls:max-w-[170px] ls:shrink-0 ls:h-full ls:rounded-b-none ls:rounded-r-2xl ls:border-t-4 ls:border-l-0 ls:p-2 ls:flex ls:flex-col ls:justify-center"
          style={{ background: "linear-gradient(180deg,#27272a,#18181b)", boxShadow: "inset 0 4px 0 #3f3f46" }}
        >
          <div className="hidden ls:flex gap-2 justify-center mb-[2.5dvh]">
            {onExit && (
              <button onClick={() => { sfx.click(); onExit(); }} className="p-1.5 rounded bg-black/50 border-2 border-pink-400 text-pink-300" aria-label="로비">
                <Home size={16} />
              </button>
            )}
            <button onClick={() => setShowPay(true)} className="p-1.5 rounded bg-black/50 border-2 border-cyan-400 text-cyan-300" aria-label="배당표">
              <Info size={16} />
            </button>
            <button onClick={() => { sfx.init(); setMuted(!muted); }} className="p-1.5 rounded bg-black/50 border-2 border-cyan-400 text-cyan-300" aria-label="소리">
              {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
          </div>
          <div className="grid grid-cols-4 ls:grid-cols-1 gap-2 sm:gap-3 ls:gap-[2.2dvh]">
            <ArcadeButton onClick={coinIn} color="#22c55e" glow disabled={phase === "spinning" || phase === "double" || phase === "taking"}>
              <Coins size={14} /> <span>COIN IN</span>
            </ArcadeButton>
            <ArcadeButton onClick={raiseBet} color="#f97316" glow={phase === "idle"} disabled={phase !== "idle"}>
              <Plus size={14} /> <span>BET</span>
            </ArcadeButton>
            <ArcadeButton onClick={take} color="#facc15" glow={phase === "win"} disabled={phase !== "win"}>
              <Hand size={14} /> <span>TAKE</span>
            </ArcadeButton>
            <ArcadeButton onClick={openDouble} color="#a855f7" glow={phase === "win"} disabled={phase !== "win"}>
              <Dices size={14} /> <span className="leading-tight">DOUBLE<br className="sm:hidden ls:hidden" /> UP</span>
            </ArcadeButton>
          </div>
          <ArcadeButton
            onClick={startStop}
            big
            color={phase === "spinning" ? "#ef4444" : "#38bdf8"}
            glow
            disabled={phase === "taking" || phase === "double"}
            className="w-full mt-3 ls:mt-[2.5dvh]"
          >
            {phase === "spinning" ? <Square size={18} /> : <Play size={18} />}
            <span>{phase === "spinning" ? "STOP" : "START"}</span>
          </ArcadeButton>
          <div className="kbd-hint hidden sm:block mt-3 text-center text-[10px] sm:text-xs text-zinc-500 ls:hidden">
            키보드: Space 시작/정지 · 1·2·3 릴 STOP · B 배팅 · C 코인 · T 획득 · D 더블업
          </div>
        </div>
      </div>

      {/* ===== 더블업 모달 ===== */}
      {phase === "double" && dbl && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-3">
          <div
            className="relative w-full max-w-md border-4 border-cyan-400 p-4 sm:p-6 ls:p-2 text-center overflow-y-auto max-h-[96dvh]"
            style={{ background: "radial-gradient(circle at 50% 30%, #065f46, #022c22 70%)", boxShadow: "0 0 30px rgba(34,211,238,.5)" }}
          >
            <div className="pointer-events-none absolute inset-0 scanlines" />
            <div className="pixel text-sm sm:text-lg text-yellow-300 glow-yellow">DOUBLE UP</div>
            <div className="pixel text-[8px] sm:text-[10px] ls:text-[2.31dvh] text-cyan-200 mt-2 leading-relaxed">
              BIG 8~K · SMALL A~6 · 7 = HOUSE
            </div>
            <div className="mt-3 border-2 border-yellow-400 bg-black inline-block px-4 py-2">
              <div className="pixel text-[8px] text-yellow-500">WIN</div>
              <div className={`pixel text-lg sm:text-2xl mt-1 ${dbl.result === "lose" ? "text-red-500" : "text-yellow-300 glow-yellow"}`}>
                {dbl.amount}
              </div>
            </div>

            <div className="flex items-center justify-center gap-4 my-5 ls:my-1" style={{ perspective: "600px" }}>
              <div className="flex flex-col items-center gap-2">
                <div className="pixel text-[8px] text-cyan-300">DEALER</div>
                <PlayingCard card={dbl.card} suit={dbl.suit} flipping={dbl.flipping} />
              </div>
            </div>

            {dbl.result === "win" && (
              <div className="pixel text-sm text-yellow-300 animate-blink mb-3">YOU WIN! x2</div>
            )}
            {dbl.result === "lose" && <div className="pixel text-sm text-red-500 mb-3">YOU LOSE...</div>}

            {!dbl.result && (
              <div className="grid grid-cols-2 gap-3">
                <ArcadeButton onClick={() => guess("BIG")} color="#ef4444" glow big disabled={dbl.flipping}>
                  BIG
                </ArcadeButton>
                <ArcadeButton onClick={() => guess("SMALL")} color="#3b82f6" glow big disabled={dbl.flipping}>
                  SMALL
                </ArcadeButton>
              </div>
            )}
            {dbl.result === "win" && (
              <div className="grid grid-cols-2 gap-3">
                <ArcadeButton onClick={doubleAgain} color="#a855f7" glow big>
                  <Dices size={16} /> AGAIN
                </ArcadeButton>
                <ArcadeButton onClick={doubleTake} color="#facc15" glow big>
                  <Hand size={16} /> TAKE
                </ArcadeButton>
              </div>
            )}

            <div className="mt-4 flex items-center justify-center gap-1 flex-wrap min-h-[22px]">
              {dbl.history.map((c, i) => (
                <span
                  key={i}
                  className={`pixel text-[8px] px-1.5 py-1 border ${c >= 8 ? "bg-red-700 border-red-300 text-white" : c <= 6 ? "bg-blue-700 border-blue-300 text-white" : "bg-zinc-700 border-zinc-400 text-zinc-200"}`}
                >
                  {RANK[c]}
                </span>
              ))}
            </div>
            <div className="kbd-hint hidden sm:block text-[10px] text-cyan-200/70 mt-3 ls:hidden">키보드: ↑/B 빅 · ↓/S 스몰 · D 다시 · T 획득</div>
          </div>
        </div>
      )}

      {/* ===== 배당표 모달 ===== */}
      {showPay && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-3" onClick={() => setShowPay(false)}>
          <div
            className="relative w-full max-w-sm border-4 border-cyan-400 bg-[#05080a] p-4 overflow-y-auto max-h-[96dvh]"
            onClick={(e) => e.stopPropagation()}
            style={{ boxShadow: "0 0 30px rgba(34,211,238,.5)" }}
          >
            <button onClick={() => setShowPay(false)} className="absolute top-2 right-2 text-cyan-300" aria-label="닫기">
              <X size={18} />
            </button>
            <div className="pixel text-xs text-yellow-300 glow-yellow text-center mb-3">PAY TABLE (x LINE BET)</div>
            <div className="grid grid-cols-2 gap-1.5">
              {["seven", "bar3", "bar2", "bar1", "bell", "melon", "plum", "orange", "cherry"].map((s) => (
                <div key={s} className="flex items-center gap-2 border border-cyan-800 px-2 py-1">
                  <div className="w-9 h-9 flex items-center justify-center">
                    <SymbolView s={s} fill />
                  </div>
                  <div>
                    <div className="text-[10px] text-cyan-300">{SYMBOL_NAME[s]} x3</div>
                    <div className="pixel text-[10px] text-white">{PAY3[s]}</div>
                  </div>
                </div>
              ))}
              <div className="flex items-center gap-2 border border-cyan-800 px-2 py-1">
                <div className="text-[10px] text-cyan-300">ANY BAR x3</div>
                <div className="pixel text-[10px] text-white ml-auto">{ANY_BAR_PAY}</div>
              </div>
            </div>
            <div className="mt-3 text-[11px] leading-relaxed text-cyan-100/80 space-y-1">
              <p>체리는 줄의 첫 칸(좌·상단)부터 1개면 {CHERRY_1}, 2개면 {CHERRY_2}배.</p>
              <p>스핀 중 릴 아래 STOP 1·2·3으로 원하는 릴을 직접 멈출 수 있어요.</p>
              <p>배팅 16 이상이면 보너스 타워 점등: 체리 당첨 5회 → 체리 보너스, 종 3줄 3회 → POOL 획득, 1BAR 3줄 3회 → 1BAR 보너스.</p>
              <p>당첨 후 TAKE로 획득하거나 DOUBLE UP으로 2배 도전.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
