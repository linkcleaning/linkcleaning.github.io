import React, { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Heart, Home, Play } from "lucide-react";
import { sfx } from "../shared/audio";
import { useWallet } from "../shared/wallet";

/* =========================================================
   4호기 GALS QIX — 80% 영역 땅따먹기
   참가비 20 · 클리어 +150 · 목숨 3
   ========================================================= */

const GAME_COST = 20;
const CLEAR_REWARD = 150;
const TARGET = 80;
const LIVES = 3;

const GW = 100; // 격자 가로 칸
const GH = 124; // 격자 세로 칸
const CELL = 3;
const W = GW * CELL; // 300
const H = GH * CELL; // 372
const MOVE_EVERY = 2; // 프레임당 이동 간격(60fps 기준)

const EMPTY = 0;
const CLAIMED = 1;
const TRAIL = 2;

const rand = (a, b) => a + Math.random() * (b - a);
const idx = (x, y) => y * GW + x;

// ---------- 숨겨진 네온 일러스트 ----------
function buildArt(dpr) {
  const c = document.createElement("canvas");
  c.width = W * dpr;
  c.height = H * dpr;
  const ctx = c.getContext("2d");
  ctx.scale(dpr, dpr);
  // 하늘
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.62);
  sky.addColorStop(0, "#12002b");
  sky.addColorStop(0.5, "#5b0a6b");
  sky.addColorStop(1, "#ff4f8b");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  // 별
  for (let i = 0; i < 70; i++) {
    ctx.fillStyle = `rgba(255,255,255,${rand(0.3, 1)})`;
    ctx.fillRect(rand(0, W), rand(0, H * 0.4), 1.5, 1.5);
  }
  // 줄무늬 태양
  const sunY = H * 0.47;
  const sunR = 72;
  const sg = ctx.createLinearGradient(0, sunY - sunR, 0, sunY + sunR);
  sg.addColorStop(0, "#ffe66d");
  sg.addColorStop(0.6, "#ff7b54");
  sg.addColorStop(1, "#ff2e88");
  ctx.save();
  ctx.beginPath();
  ctx.arc(W / 2, sunY, sunR, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = sg;
  ctx.fillRect(W / 2 - sunR, sunY - sunR, sunR * 2, sunR * 2);
  for (let i = 0; i < 7; i++) {
    const y = sunY + 6 + i * 10;
    ctx.fillStyle = "#5b0a6b";
    ctx.fillRect(W / 2 - sunR, y, sunR * 2, 2 + i * 0.9);
  }
  ctx.restore();
  ctx.shadowColor = "#ff4fd8";
  ctx.shadowBlur = 25;
  ctx.strokeStyle = "rgba(255,120,220,.5)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(W / 2, sunY, sunR + 3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  // 산
  ctx.fillStyle = "#2a0845";
  ctx.beginPath();
  ctx.moveTo(0, H * 0.62);
  [[0.08, 0.5], [0.2, 0.57], [0.3, 0.46], [0.42, 0.6], [0.58, 0.55], [0.7, 0.44], [0.84, 0.56], [1, 0.48]].forEach(([x, y]) => ctx.lineTo(W * x, H * y));
  ctx.lineTo(W, H * 0.62);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#ff4fd8";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // 바닥 그리드
  const gy = H * 0.62;
  const floor = ctx.createLinearGradient(0, gy, 0, H);
  floor.addColorStop(0, "#1a0033");
  floor.addColorStop(1, "#000");
  ctx.fillStyle = floor;
  ctx.fillRect(0, gy, W, H - gy);
  ctx.strokeStyle = "#22d3ee";
  ctx.shadowColor = "#22d3ee";
  ctx.shadowBlur = 6;
  ctx.lineWidth = 1;
  for (let i = 0; i < 12; i++) {
    const t = i / 11;
    const y = gy + (H - gy) * t * t;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  for (let i = -10; i <= 10; i++) {
    ctx.beginPath();
    ctx.moveTo(W / 2 + i * 6, gy);
    ctx.lineTo(W / 2 + i * 60, H);
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
  // 야자수 실루엣
  const palm = (x, s) => {
    ctx.fillStyle = "#0b0016";
    ctx.beginPath();
    ctx.moveTo(x, H * 0.66);
    ctx.quadraticCurveTo(x + 8 * s, H * 0.5, x + 4 * s, H * 0.38);
    ctx.lineTo(x + 8 * s, H * 0.38);
    ctx.quadraticCurveTo(x + 14 * s, H * 0.5, x + 7 * s, H * 0.66);
    ctx.fill();
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI + (i / 5) * Math.PI;
      ctx.beginPath();
      ctx.moveTo(x + 6 * s, H * 0.38);
      ctx.quadraticCurveTo(x + 6 * s + Math.cos(a) * 30 * s, H * 0.38 + Math.sin(a) * 14 * s - 10, x + 6 * s + Math.cos(a) * 46 * s, H * 0.38 + 18 * s);
      ctx.lineTo(x + 6 * s + Math.cos(a) * 40 * s, H * 0.38 + 20 * s);
      ctx.quadraticCurveTo(x + 6 * s + Math.cos(a) * 26 * s, H * 0.38 + Math.sin(a) * 10 * s, x + 6 * s, H * 0.39);
      ctx.fill();
    }
  };
  palm(18, 1.1);
  palm(W - 52, 0.95);
  // 네온 간판 글씨
  ctx.textAlign = "center";
  ctx.font = "20px 'Press Start 2P', monospace";
  ctx.shadowColor = "#00e5ff";
  ctx.shadowBlur = 16;
  ctx.fillStyle = "#b9fbff";
  ctx.fillText("NEON", W / 2, H * 0.18);
  ctx.shadowColor = "#ff2fd1";
  ctx.fillStyle = "#ffd0f5";
  ctx.font = "16px 'Press Start 2P', monospace";
  ctx.fillText("NIGHT 1990", W / 2, H * 0.25);
  ctx.shadowBlur = 0;
  // 스포츠카 실루엣
  const cy = H * 0.86;
  ctx.fillStyle = "#ff2e88";
  ctx.shadowColor = "#ff2e88";
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 62, cy);
  ctx.lineTo(W / 2 - 58, cy - 14);
  ctx.lineTo(W / 2 - 24, cy - 18);
  ctx.lineTo(W / 2 - 8, cy - 30);
  ctx.lineTo(W / 2 + 26, cy - 30);
  ctx.lineTo(W / 2 + 44, cy - 18);
  ctx.lineTo(W / 2 + 62, cy - 14);
  ctx.lineTo(W / 2 + 64, cy);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#22d3ee";
  ctx.fillRect(W / 2 - 4, cy - 27, 26, 9);
  ctx.fillStyle = "#111";
  [W / 2 - 38, W / 2 + 38].forEach((x) => {
    ctx.beginPath();
    ctx.arc(x, cy, 9, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = "#ffe66d";
  ctx.fillRect(W / 2 + 56, cy - 12, 6, 4);
  return c;
}

// =========================================================
export default function GalsQix({ onExit }) {
  const wallet = useWallet();
  const walletRef = useRef(wallet);
  walletRef.current = wallet;

  const canvasRef = useRef(null);
  const artRef = useRef(null);
  const maskRef = useRef(null);
  const input = useRef({ dir: null, keys: [] });
  const G = useRef(null);
  const [hud, setHud] = useState({ phase: "ready", pct: 0, lives: LIVES, result: null });
  const hudRef = useRef(hud);
  const pushHud = (patch) => {
    hudRef.current = { ...hudRef.current, ...patch };
    setHud(hudRef.current);
  };
  const [notice, setNotice] = useState("");

  const makeEnemies = () => [
    { kind: "boss", x: GW / 2, y: GH / 2, vx: rand(0.35, 0.5) * (Math.random() < 0.5 ? -1 : 1), vy: rand(0.35, 0.5) * (Math.random() < 0.5 ? -1 : 1), r: 5, rot: 0 },
    { kind: "mini", x: GW * 0.3, y: GH * 0.3, vx: 0.7, vy: 0.55, r: 1.6, rot: 0 },
    { kind: "mini", x: GW * 0.7, y: GH * 0.7, vx: -0.6, vy: -0.7, r: 1.6, rot: 0 },
  ];

  const resetGame = () => {
    const grid = new Uint8Array(GW * GH);
    for (let x = 0; x < GW; x++) {
      grid[idx(x, 0)] = CLAIMED;
      grid[idx(x, GH - 1)] = CLAIMED;
    }
    for (let y = 0; y < GH; y++) {
      grid[idx(0, y)] = CLAIMED;
      grid[idx(GW - 1, y)] = CLAIMED;
    }
    G.current = {
      grid,
      player: { x: Math.floor(GW / 2), y: GH - 1 },
      drawing: false,
      trail: [],
      trailStart: null,
      enemies: makeEnemies(),
      frame: 0,
      state: "idle",
      timer: 0,
      flash: 0,
      shake: 0,
      particles: [],
      reveal: 0,
      lastPct: 0,
    };
    maskDirty();
  };

  const maskDirty = () => {
    if (G.current) G.current.maskDirty = true;
  };

  if (!G.current) resetGame();
  if (typeof window !== "undefined") window.__qix = G;

  const interiorTotal = (GW - 2) * (GH - 2);
  const calcPct = () => {
    const g = G.current;
    let c = 0;
    for (let y = 1; y < GH - 1; y++) for (let x = 1; x < GW - 1; x++) if (g.grid[idx(x, y)] === CLAIMED) c++;
    return (c / interiorTotal) * 100;
  };

  const startGame = () => {
    sfx.init();
    if (!walletRef.current.spend(GAME_COST)) {
      sfx.denied();
      setNotice(`크레딧이 부족해요 (${GAME_COST} 필요) — COIN +100을 눌러주세요`);
      setTimeout(() => setNotice(""), 2500);
      return;
    }
    sfx.enter();
    resetGame();
    G.current.state = "play";
    pushHud({ phase: "playing", pct: 0, lives: LIVES, result: null });
  };

  // ---------- 영역 점령 ----------
  const closeShape = () => {
    const g = G.current;
    const grid = g.grid;
    g.trail.forEach(([x, y]) => (grid[idx(x, y)] = CLAIMED));
    g.trail = [];
    g.drawing = false;
    // 보스가 있는 영역만 남기고 나머지 빈칸 점령
    const boss = g.enemies[0];
    const keep = new Uint8Array(GW * GH);
    const sx = Math.round(boss.x);
    const sy = Math.round(boss.y);
    const stack = [];
    const seed = (x, y) => {
      if (x < 0 || y < 0 || x >= GW || y >= GH) return;
      const i = idx(x, y);
      if (grid[i] !== EMPTY || keep[i]) return;
      keep[i] = 1;
      stack.push(i);
    };
    // 보스 중심 주변에서 빈칸 찾기
    for (let r = 0; r <= 6 && stack.length === 0; r++)
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) seed(sx + dx, sy + dy);
    while (stack.length) {
      const i = stack.pop();
      const x = i % GW;
      const y = (i / GW) | 0;
      seed(x + 1, y);
      seed(x - 1, y);
      seed(x, y + 1);
      seed(x, y - 1);
    }
    let gained = 0;
    for (let i = 0; i < grid.length; i++) {
      if (grid[i] === EMPTY && !keep[i]) {
        grid[i] = CLAIMED;
        gained++;
      }
    }
    // 점령된 칸에 갇힌 작은 방해꾼은 보스 위치로 재배치
    g.enemies.forEach((e, k) => {
      if (k === 0) return;
      if (grid[idx(Math.round(e.x), Math.round(e.y))] !== EMPTY) {
        e.x = boss.x;
        e.y = boss.y;
        g.particles.push(...burst(e.x * CELL, e.y * CELL, "#ff5a5a", 14));
      }
    });
    maskDirty();
    const pct = calcPct();
    sfx.claim(gained / interiorTotal);
    g.flash = 0.15;
    pushHud({ pct });
    if (pct >= TARGET) {
      g.state = "clear";
      g.timer = 0;
      walletRef.current.add(CLEAR_REWARD);
      sfx.victory();
      pushHud({ phase: "over", result: "clear", pct });
    }
  };

  const burst = (x, y, col, n) =>
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      const s = rand(0.8, 2.5);
      return { x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, col };
    });

  const loseLife = () => {
    const g = G.current;
    sfx.death();
    g.shake = 0.4;
    g.particles.push(...burst(g.player.x * CELL, g.player.y * CELL, "#ffffff", 24));
    // 선 지우고 출발점으로
    g.trail.forEach(([x, y]) => (g.grid[idx(x, y)] = EMPTY));
    g.trail = [];
    g.drawing = false;
    if (g.trailStart) g.player = { ...g.trailStart };
    g.trailStart = null;
    maskDirty();
    const lives = hudRef.current.lives - 1;
    pushHud({ lives });
    if (lives <= 0) {
      g.state = "dead";
      setTimeout(() => sfx.gameOver(), 400);
      pushHud({ phase: "over", result: "lose", lives: 0 });
    } else {
      g.state = "respawn";
      g.timer = 1.0;
    }
  };

  // ---------- 업데이트 ----------
  const update = () => {
    const g = G.current;
    g.frame++;
    if (g.shake > 0) g.shake = Math.max(0, g.shake - 1 / 60);
    if (g.flash > 0) g.flash = Math.max(0, g.flash - 1 / 60);
    g.particles = g.particles.filter((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.03;
      return p.life > 0;
    });
    if (g.state === "clear") {
      g.reveal = Math.min(1, g.reveal + 0.02);
      if (Math.random() < 0.2) g.particles.push(...burst(rand(20, W - 20), rand(20, H / 2), ["#ff3bf5", "#3bd5ff", "#ffe600"][(Math.random() * 3) | 0], 18));
      return;
    }
    if (g.state === "respawn") {
      g.timer -= 1 / 60;
      if (g.timer <= 0) g.state = "play";
    }
    if (g.state !== "play" && g.state !== "respawn") return;

    // 적 이동 (점령된 칸에 튕김)
    g.enemies.forEach((e) => {
      const speedUp = e.kind === "boss" ? 1 + hudRef.current.pct / 160 : 1 + hudRef.current.pct / 200;
      const solid = (x, y) => {
        const cx = Math.round(x);
        const cy = Math.round(y);
        if (cx <= 0 || cy <= 0 || cx >= GW - 1 || cy >= GH - 1) return true;
        return g.grid[idx(cx, cy)] === CLAIMED;
      };
      const nx = e.x + e.vx * speedUp;
      const ny = e.y + e.vy * speedUp;
      const sxr = Math.sign(e.vx) * e.r;
      const syr = Math.sign(e.vy) * e.r;
      if (solid(nx + sxr, e.y)) e.vx = -e.vx * rand(0.9, 1.1);
      else e.x = nx;
      if (solid(e.x, ny + syr)) e.vy = -e.vy * rand(0.9, 1.1);
      else e.y = ny;
      // 속도 범위 유지
      const sp = Math.hypot(e.vx, e.vy);
      const target = e.kind === "boss" ? 0.6 : 0.9;
      e.vx *= target / sp;
      e.vy *= target / sp;
      if (Math.random() < 0.01) {
        const a = Math.atan2(e.vy, e.vx) + rand(-0.6, 0.6);
        e.vx = Math.cos(a) * target;
        e.vy = Math.sin(a) * target;
      }
      e.rot += 0.08;
      // 갇혔을 때 안전장치
      if (solid(e.x, e.y)) {
        e.x = g.enemies[0].x;
        e.y = g.enemies[0].y;
      }
    });

    if (g.state !== "play") return;

    // 플레이어 이동
    if (g.frame % MOVE_EVERY === 0) {
      const dir = input.current.dir;
      if (dir) {
        const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir];
        const nx = g.player.x + d[0];
        const ny = g.player.y + d[1];
        if (nx >= 0 && ny >= 0 && nx < GW && ny < GH) {
          const cell = g.grid[idx(nx, ny)];
          if (!g.drawing) {
            if (cell === CLAIMED) {
              g.player = { x: nx, y: ny };
            } else if (cell === EMPTY) {
              g.drawing = true;
              g.trailStart = { ...g.player };
              g.player = { x: nx, y: ny };
              g.grid[idx(nx, ny)] = TRAIL;
              g.trail.push([nx, ny]);
              sfx.drawTick();
            }
          } else {
            if (cell === EMPTY) {
              g.player = { x: nx, y: ny };
              g.grid[idx(nx, ny)] = TRAIL;
              g.trail.push([nx, ny]);
              if (g.trail.length % 3 === 0) sfx.drawTick();
            } else if (cell === CLAIMED) {
              g.player = { x: nx, y: ny };
              closeShape();
            }
            // TRAIL(자기 선)으로는 이동 불가
          }
        }
      }
    }

    // 충돌: 적 ↔ 그리는 선 / 플레이어
    if (g.drawing) {
      for (const e of g.enemies) {
        const rr = e.r + 0.8;
        const x0 = Math.floor(e.x - rr);
        const x1 = Math.ceil(e.x + rr);
        const y0 = Math.floor(e.y - rr);
        const y1 = Math.ceil(e.y + rr);
        let hit = false;
        for (let y = y0; y <= y1 && !hit; y++)
          for (let x = x0; x <= x1 && !hit; x++) {
            if (x < 0 || y < 0 || x >= GW || y >= GH) continue;
            if (g.grid[idx(x, y)] === TRAIL && Math.hypot(x - e.x, y - e.y) <= rr) hit = true;
          }
        if (hit || Math.hypot(g.player.x - e.x, g.player.y - e.y) <= rr) {
          loseLife();
          break;
        }
      }
    }
  };

  // ---------- 그리기 ----------
  useEffect(() => {
    const canvas = canvasRef.current;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext("2d");
    artRef.current = buildArt(dpr);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => (artRef.current = buildArt(dpr)));
    const mask = document.createElement("canvas");
    mask.width = W;
    mask.height = H;
    maskRef.current = mask;

    const redrawMask = () => {
      const g = G.current;
      const m = mask.getContext("2d");
      m.clearRect(0, 0, W, H);
      m.fillStyle = "#06020f";
      for (let y = 0; y < GH; y++) {
        let run = -1;
        for (let x = 0; x <= GW; x++) {
          const empty = x < GW && g.grid[idx(x, y)] !== CLAIMED;
          if (empty && run < 0) run = x;
          if (!empty && run >= 0) {
            m.fillRect(run * CELL, y * CELL, (x - run) * CELL, CELL);
            run = -1;
          }
        }
      }
      // 미점령 지역 격자 무늬
      m.globalCompositeOperation = "source-atop";
      m.fillStyle = "rgba(120,60,200,.12)";
      for (let x = 0; x < W; x += 12) m.fillRect(x, 0, 1, H);
      for (let y = 0; y < H; y += 12) m.fillRect(0, y, W, 1);
      m.globalCompositeOperation = "source-over";
      g.maskDirty = false;
    };

    let raf;
    let last = performance.now();
    let acc = 0;
    const loop = (now) => {
      acc += Math.min(0.1, (now - last) / 1000);
      last = now;
      while (acc >= 1 / 60) {
        update();
        acc -= 1 / 60;
      }
      const g = G.current;
      if (g.maskDirty) redrawMask();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.save();
      if (g.shake > 0) ctx.translate(rand(-1, 1) * g.shake * 14, rand(-1, 1) * g.shake * 14);
      ctx.drawImage(artRef.current, 0, 0, W, H);
      ctx.globalAlpha = 1 - g.reveal;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(mask, 0, 0, W, H);
      ctx.globalAlpha = 1;

      // 점령 경계선 (네온)
      if (g.reveal < 1) {
        ctx.fillStyle = "#38f9ff";
        for (let y = 0; y < GH; y++)
          for (let x = 0; x < GW; x++) {
            if (g.grid[idx(x, y)] !== CLAIMED) continue;
            const edge =
              (x > 0 && g.grid[idx(x - 1, y)] === EMPTY) ||
              (x < GW - 1 && g.grid[idx(x + 1, y)] === EMPTY) ||
              (y > 0 && g.grid[idx(x, y - 1)] === EMPTY) ||
              (y < GH - 1 && g.grid[idx(x, y + 1)] === EMPTY) ||
              x === 0 ||
              y === 0 ||
              x === GW - 1 ||
              y === GH - 1;
            if (edge) ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
          }
      }
      // 그리는 중인 선
      ctx.fillStyle = Math.floor(now / 80) % 2 ? "#ffe600" : "#ff3b3b";
      g.trail.forEach(([x, y]) => ctx.fillRect(x * CELL, y * CELL, CELL, CELL));

      // 적
      g.enemies.forEach((e) => {
        const px = e.x * CELL + CELL / 2;
        const py = e.y * CELL + CELL / 2;
        if (e.kind === "boss") {
          const r = e.r * CELL;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(Math.sin(e.rot) * 0.3);
          ctx.fillStyle = "#a21caf";
          ctx.shadowColor = "#f0abfc";
          ctx.shadowBlur = 12;
          ctx.beginPath();
          for (let i = 0; i < 16; i++) {
            const a = (i / 16) * Math.PI * 2;
            const rr = i % 2 ? r * 0.75 : r * 1.15;
            ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
          }
          ctx.closePath();
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.fillStyle = "#fff";
          ctx.beginPath();
          ctx.arc(-r * 0.32, -r * 0.15, r * 0.25, 0, Math.PI * 2);
          ctx.arc(r * 0.32, -r * 0.15, r * 0.25, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#111";
          ctx.beginPath();
          ctx.arc(-r * 0.28 + e.vx * 2, -r * 0.12 + e.vy * 2, r * 0.11, 0, Math.PI * 2);
          ctx.arc(r * 0.36 + e.vx * 2, -r * 0.12 + e.vy * 2, r * 0.11, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#fef08a";
          ctx.beginPath();
          ctx.moveTo(-r * 0.4, r * 0.3);
          for (let i = 0; i <= 4; i++) ctx.lineTo(-r * 0.4 + i * r * 0.2, r * (i % 2 ? 0.48 : 0.3));
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        } else {
          const r = e.r * CELL + Math.sin(e.rot * 3) * 1.2;
          ctx.fillStyle = "#ff3b3b";
          ctx.shadowColor = "#ff8a8a";
          ctx.shadowBlur = 10;
          ctx.beginPath();
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2 + e.rot;
            const rr = i % 2 ? r * 0.5 : r * 1.3;
            ctx.lineTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr);
          }
          ctx.closePath();
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      });

      // 플레이어 (다이아몬드 마커)
      if (g.state !== "clear" && !(g.state === "respawn" && Math.floor(now / 100) % 2)) {
        const px = g.player.x * CELL + CELL / 2;
        const py = g.player.y * CELL + CELL / 2;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = g.drawing ? "#ffe600" : "#ffffff";
        ctx.shadowColor = g.drawing ? "#ffe600" : "#38f9ff";
        ctx.shadowBlur = 10;
        ctx.fillRect(-4, -4, 8, 8);
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "#111";
        ctx.lineWidth = 1.2;
        ctx.strokeRect(-4, -4, 8, 8);
        ctx.restore();
      }

      g.particles.forEach((p) => {
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.col;
        ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
      });
      ctx.globalAlpha = 1;
      ctx.restore();

      if (g.flash > 0) {
        ctx.fillStyle = `rgba(255,255,255,${g.flash * 2})`;
        ctx.fillRect(0, 0, W, H);
      }

      // 상단 점령률
      const pct = hudRef.current.pct;
      ctx.fillStyle = "rgba(0,0,0,.6)";
      ctx.fillRect(6, 6, W - 12, 18);
      ctx.fillStyle = pct >= TARGET ? "#ffe600" : "#ff3bf5";
      ctx.fillRect(8, 8, ((W - 16) * Math.min(100, pct)) / 100, 14);
      ctx.fillStyle = "#fff";
      ctx.fillRect(8 + ((W - 16) * TARGET) / 100, 6, 2, 18);
      ctx.font = "8px 'Press Start 2P', monospace";
      ctx.textAlign = "left";
      ctx.lineWidth = 3;
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#000";
      const label = `${pct.toFixed(1)}% / ${TARGET}%`;
      ctx.strokeText(label, 12, 19);
      ctx.fillText(label, 12, 19);

      if (g.state === "clear") {
        ctx.textAlign = "center";
        ctx.font = "18px 'Press Start 2P', monospace";
        ctx.lineWidth = 6;
        ctx.strokeText("STAGE CLEAR!", W / 2, H / 2 - 40);
        ctx.fillStyle = ["#ffe600", "#ff3bf5", "#3bd5ff"][Math.floor(now / 120) % 3];
        ctx.fillText("STAGE CLEAR!", W / 2, H / 2 - 40);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---------- 키보드 ----------
  useEffect(() => {
    const map = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right" };
    const down = (e) => {
      const d = map[e.key];
      if (d) {
        e.preventDefault();
        const ks = input.current.keys.filter((k) => k !== d);
        ks.push(d);
        input.current.keys = ks;
        input.current.dir = d;
      } else if ((e.key === " " || e.key === "Enter") && hudRef.current.phase !== "playing") {
        e.preventDefault();
        startGame();
      }
    };
    const up = (e) => {
      const d = map[e.key];
      if (!d) return;
      input.current.keys = input.current.keys.filter((k) => k !== d);
      input.current.dir = input.current.keys[input.current.keys.length - 1] || null;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pad = (d) => ({
    onPointerDown: (e) => {
      e.preventDefault();
      sfx.init();
      e.currentTarget.setPointerCapture && e.currentTarget.setPointerCapture(e.pointerId);
      input.current.dir = d;
    },
    onPointerUp: () => {
      if (input.current.dir === d) input.current.dir = null;
    },
    onPointerCancel: () => {
      if (input.current.dir === d) input.current.dir = null;
    },
    onContextMenu: (e) => e.preventDefault(),
  });

  const playing = hud.phase === "playing";
  const pb = "select-none rounded-xl border-4 border-black text-black flex items-center justify-center active:translate-y-1 active:shadow-none w-16 h-16 ls:w-[16dvh] ls:h-[16dvh]";
  const padStyle = { background: "#f472b6", boxShadow: "0 5px 0 #000" };

  const dpad = (
    <div className="grid grid-cols-3 gap-1.5">
      <div />
      <button {...pad("up")} className={pb} style={padStyle} aria-label="위">
        <ArrowUp size={26} />
      </button>
      <div />
      <button {...pad("left")} className={pb} style={padStyle} aria-label="왼쪽">
        <ArrowLeft size={26} />
      </button>
      <div className="w-16 h-16 ls:w-[16dvh] ls:h-[16dvh] rounded-full bg-zinc-800 border-4 border-black" />
      <button {...pad("right")} className={pb} style={padStyle} aria-label="오른쪽">
        <ArrowRight size={26} />
      </button>
      <div />
      <button {...pad("down")} className={pb} style={padStyle} aria-label="아래">
        <ArrowDown size={26} />
      </button>
      <div />
    </div>
  );

  return (
    <div className="w-full flex flex-col ls:flex-row items-center justify-center gap-3 p-2 sm:p-4 ls:p-2 ls:h-[calc(100dvh-44px)]" style={{ touchAction: "none" }}>
      <div
        className="relative rounded-xl border-4 border-black overflow-hidden w-full max-w-[380px] ls:w-auto ls:max-w-none ls:h-full aspect-[300/372] sm:w-auto sm:h-[calc(100dvh-300px)] sm:max-w-none"
        style={{ boxShadow: "0 0 0 3px #db2777, 0 0 30px rgba(236,72,153,.45)" }}
      >
        <canvas ref={canvasRef} className="block w-full h-full" style={{ imageRendering: "pixelated" }} />
        {!playing && (
          <div className="absolute inset-0 bg-black/65 flex flex-col items-center justify-center text-center p-4 gap-3">
            <div className="pixel text-lg sm:text-2xl text-pink-300" style={{ textShadow: "0 0 10px #ec4899, 3px 3px 0 #000" }}>
              GALS QIX
            </div>
            {hud.phase === "over" ? (
              <div className={`pixel text-[11px] leading-loose ${hud.result === "clear" ? "text-yellow-300" : "text-red-300"}`}>
                {hud.result === "clear" ? `STAGE CLEAR!  +${CLEAR_REWARD} COIN` : "GAME OVER"}
                <br />
                점령률 {hud.pct.toFixed(1)}%
              </div>
            ) : (
              <div className="text-[12px] text-pink-100 leading-relaxed">
                {GAME_COST} 크레딧 · 목숨 {LIVES}개 · {TARGET}% 점령 시 +{CLEAR_REWARD}
                <br />
                테두리에서 안쪽으로 선을 그어 다시 테두리에 닿으면 점령!
                <br />
                <span className="text-pink-300/80">선을 긋는 중 몬스터에 닿으면 목숨 -1</span>
              </div>
            )}
            <button
              onClick={startGame}
              className="pixel mt-1 px-5 py-3 rounded-xl border-4 border-black text-black text-xs active:translate-y-1"
              style={{ background: "#f472b6", boxShadow: "0 5px 0 #000, 0 0 18px #ec4899" }}
            >
              <span className="flex items-center gap-2">
                <Play size={16} /> {hud.phase === "over" ? "PLAY AGAIN" : "START"} ({GAME_COST})
              </span>
            </button>
            {notice && <div className="text-[12px] text-red-300">{notice}</div>}
          </div>
        )}
      </div>

      <div className="flex flex-col items-center gap-3 ls:justify-center">
        <div className="flex items-center gap-4">
          <div className="flex gap-1">
            {Array.from({ length: LIVES }).map((_, i) => (
              <Heart key={i} size={20} className={i < hud.lives ? "text-red-500 fill-red-500" : "text-zinc-700"} />
            ))}
          </div>
          <div className="pixel text-xs text-pink-300">{hud.pct.toFixed(1)}%</div>
        </div>
        {dpad}
        <div className="text-center text-[11px] text-zinc-500 ls:hidden">키보드 방향키로도 이동</div>
        <button
          onClick={() => {
            sfx.click();
            onExit && onExit();
          }}
          className="hidden ls:flex pixel text-[8px] text-pink-300 border-2 border-pink-500 rounded-lg px-3 py-1.5 items-center gap-1"
        >
          <Home size={12} /> LOBBY
        </button>
      </div>
    </div>
  );
}
