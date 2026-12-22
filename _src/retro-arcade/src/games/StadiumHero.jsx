import React, { useEffect, useRef, useState, useCallback } from "react";
import { Home, Play, Zap } from "lucide-react";
import { sfx } from "../shared/audio";
import { useWallet } from "../shared/wallet";

/* =========================================================
   2호기 NEON STADIUM — 신야구 스타일 아케이드 야구
   · 타이틀 인트로 (네온 도시 + 입체 로고)
   · 타격 뷰: 포수 뒤 대각선 시점, S/B/O, 1루 PIP, 스코어보드
   · 필드 뷰: 조감도 구장, 2등신 수비/주루, 전광판
   · 1이닝(3아웃) 승부 · 참가비 20 · 안타 +10 / 2루타 +20 / 홈런 +50
   ========================================================= */

const GAME_COST = 20;
const REWARD = { single: 10, double: 20, homerun: 50 };

const W = 360;
const H = 480;
const CX = W / 2;

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
const PIXEL_FONT = "'Press Start 2P', monospace";

// ---------- 타격 뷰 원근 (포수 뒤, 약간 오른쪽 대각선) ----------
const HOR = 104;
const CAMX = 0.55;
const CAMZ = -6.2;
const CAMH = 3.0;
const FOC = 520;
const YAW = -0.05;
const pv = (X, Z, Hh = 0) => {
  const dx = X - CAMX;
  const dz = Z - CAMZ;
  const c = Math.cos(YAW);
  const s = Math.sin(YAW);
  const rx = dx * c - dz * s;
  const rz = dx * s + dz * c;
  const k = FOC / Math.max(rz, 0.6);
  return { x: CX + rx * k, y: HOR + (CAMH - Hh) * k, s: k };
};

// ---------- 필드 뷰 (조감도) ----------
const FS = 2.9; // 1m 당 픽셀
const HOME = { x: CX, y: 452 };
const fv = (X, Z) => ({ x: HOME.x + X * FS, y: HOME.y - Z * FS });
const BASES = [
  { X: 0, Z: 0 },
  { X: 19.4, Z: 19.4 },
  { X: 0, Z: 38.8 },
  { X: -19.4, Z: 19.4 },
  { X: 0, Z: 0 },
];
const FENCE = 100;
const FIELDERS = [
  { id: "P", X: 0, Z: 18.4 },
  { id: "C", X: 0, Z: -1.6 },
  { id: "1B", X: 17, Z: 24 },
  { id: "2B", X: 7, Z: 34 },
  { id: "SS", X: -8, Z: 34 },
  { id: "3B", X: -17, Z: 24 },
  { id: "LF", X: -32, Z: 74 },
  { id: "CF", X: 0, Z: 86 },
  { id: "RF", X: 32, Z: 74 },
];

const PITCHES = {
  fast: { name: "STRAIGHT", dur: [0.6, 0.72], win: 1.0 },
  curve: { name: "CURVE", dur: [0.86, 0.96], win: 1.1 },
  fire: { name: "FIRE BALL!!", dur: [0.42, 0.5], win: 0.78 },
  clone: { name: "PHANTOM BALL!", dur: [0.74, 0.84], win: 0.86 },
};

// ---------- 공통 그리기 도구 ----------
function poly(ctx, pts, fill, stroke, lw = 1) {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}
const arcPts = (fn, R, a0, a1, Hh = 0, n = 40) => {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    pts.push(fn(R * Math.sin(a), R * Math.cos(a), Hh));
  }
  return pts;
};
const circlePts = (fn, X0, Z0, r, n = 24) => {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pts.push(fn(X0 + r * Math.cos(a), Z0 + r * Math.sin(a)));
  }
  return pts;
};
function text3D(ctx, str, x, y, size, opts = {}) {
  ctx.save();
  ctx.font = `${size}px ${PIXEL_FONT}`;
  ctx.textAlign = "center";
  ctx.lineJoin = "round";
  const depth = opts.depth || 6;
  for (let i = depth; i > 0; i--) {
    ctx.fillStyle = i === depth ? "#12001f" : "#4c1d95";
    ctx.fillText(str, x + i * 0.9, y + i);
  }
  const g = ctx.createLinearGradient(0, y - size, 0, y + 2);
  (opts.colors || ["#fff3b0", "#ffb020", "#ff6a00", "#d9278f"]).forEach((c, i, a) => g.addColorStop(i / (a.length - 1), c));
  ctx.lineWidth = opts.stroke || 3;
  ctx.strokeStyle = "#2e0854";
  ctx.strokeText(str, x, y);
  ctx.fillStyle = g;
  ctx.fillText(str, x, y);
  ctx.fillStyle = "rgba(255,255,255,.45)";
  ctx.fillRect(x - ctx.measureText(str).width / 2 + 2, y - size + 2, ctx.measureText(str).width - 4, 2);
  ctx.restore();
}
function outlinedText(ctx, str, x, y, size, color, align = "center", lw = 4) {
  ctx.save();
  ctx.font = `${size}px ${PIXEL_FONT}`;
  ctx.textAlign = align;
  ctx.lineJoin = "round";
  ctx.lineWidth = lw;
  ctx.strokeStyle = "#000";
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  ctx.restore();
}

// ---------- 타이틀 배경 (네온 도시 + 관중석) ----------
function buildTitle(dpr) {
  const c = document.createElement("canvas");
  c.width = W * dpr;
  c.height = H * dpr;
  const ctx = c.getContext("2d");
  ctx.scale(dpr, dpr);
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.55);
  sky.addColorStop(0, "#05021a");
  sky.addColorStop(1, "#2b0b4f");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 80; i++) {
    ctx.fillStyle = `rgba(255,255,255,${rand(0.2, 0.9)})`;
    ctx.fillRect(rand(0, W), rand(0, H * 0.3), 1, 1);
  }
  // 빌딩
  const bld = [
    [0, 120, 46], [40, 92, 38], [74, 140, 30], [100, 70, 44], [140, 112, 36], [172, 60, 30],
    [198, 100, 40], [236, 84, 34], [266, 130, 30], [292, 76, 40], [328, 110, 34],
  ];
  bld.forEach(([x, top, w]) => {
    ctx.fillStyle = "#0c0820";
    ctx.fillRect(x, top, w, 260 - top);
    for (let yy = top + 6; yy < 250; yy += 8)
      for (let xx = x + 4; xx < x + w - 4; xx += 7)
        if (Math.random() < 0.45) {
          ctx.fillStyle = Math.random() < 0.7 ? "#ffd56b" : "#7dd3fc";
          ctx.globalAlpha = rand(0.4, 0.95);
          ctx.fillRect(xx, yy, 3, 4);
        }
    ctx.globalAlpha = 1;
  });
  // 네온 간판 (창작)
  const sign = (txt, x, y, col, size) => {
    ctx.save();
    ctx.font = `${size}px ${PIXEL_FONT}`;
    ctx.textAlign = "center";
    ctx.fillStyle = "#130a2a";
    const w = ctx.measureText(txt).width + 10;
    ctx.fillRect(x - w / 2, y - size - 4, w, size + 9);
    ctx.shadowColor = col;
    ctx.shadowBlur = 14;
    ctx.fillStyle = col;
    ctx.fillText(txt, x, y);
    ctx.fillText(txt, x, y);
    ctx.restore();
  };
  sign("NEON", 62, 108, "#ff4fd8", 10);
  sign("BOLT", 156, 102, "#22e1ff", 9);
  sign("ARCADE", 254, 76, "#ffe14d", 8);
  sign("1990", 316, 98, "#7dff8a", 9);
  // 조명탑
  [30, 330].forEach((x) => {
    ctx.fillStyle = "#222";
    ctx.fillRect(x - 1, 150, 2, 110);
    const g = ctx.createRadialGradient(x, 148, 2, x, 148, 70);
    g.addColorStop(0, "rgba(255,255,230,.9)");
    g.addColorStop(0.25, "rgba(255,255,200,.25)");
    g.addColorStop(1, "rgba(255,255,200,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - 70, 80, 140, 140);
    ctx.fillStyle = "#fffbe0";
    ctx.fillRect(x - 12, 142, 24, 10);
  });
  // 관중석 (내려다보는 시점)
  for (let r = 0; r < 14; r++) {
    const y = 260 + r * 11;
    ctx.fillStyle = r % 2 ? "#1d1b45" : "#24225a";
    ctx.fillRect(0, y, W, 11);
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = ["#ff6b6b", "#ffe066", "#7cf", "#fff", "#ff9ff3", "#7dff8a"][(Math.random() * 6) | 0];
      ctx.globalAlpha = rand(0.5, 1);
      ctx.fillRect(rand(0, W), y + rand(2, 8), 2, 2);
    }
  }
  ctx.globalAlpha = 1;
  // 그라운드 일부
  const gr = ctx.createLinearGradient(0, 414, 0, H);
  gr.addColorStop(0, "#2f9e44");
  gr.addColorStop(1, "#1e7b34");
  ctx.fillStyle = gr;
  ctx.fillRect(0, 414, W, H - 414);
  ctx.fillStyle = "#0b5d3b";
  ctx.fillRect(0, 408, W, 8);
  ctx.fillStyle = "#ffd400";
  ctx.fillRect(0, 407, W, 2);
  return c;
}

// ---------- 타격 뷰 배경 ----------
function buildPitchBG(dpr) {
  const c = document.createElement("canvas");
  c.width = W * dpr;
  c.height = H * dpr;
  const ctx = c.getContext("2d");
  ctx.scale(dpr, dpr);
  const sky = ctx.createLinearGradient(0, 0, 0, 70);
  sky.addColorStop(0, "#3b82f6");
  sky.addColorStop(1, "#93c5fd");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, 80);
  // 관중석
  for (let r = 0; r < 9; r++) {
    const y = 22 + r * 9;
    ctx.fillStyle = r % 2 ? "#5b6478" : "#6b7489";
    ctx.fillRect(0, y, W, 9);
    for (let i = 0; i < 70; i++) {
      ctx.fillStyle = ["#ef4444", "#facc15", "#fff", "#60a5fa", "#f472b6", "#a3e635"][(Math.random() * 6) | 0];
      ctx.globalAlpha = rand(0.5, 1);
      ctx.fillRect(rand(0, W), y + rand(1, 6), 2, 2);
    }
  }
  ctx.globalAlpha = 1;
  // 땅 (파울지역)
  ctx.fillStyle = "#2e8b3a";
  ctx.fillRect(0, 100, W, H - 100);
  // 펜스
  const wallTop = arcPts(pv, FENCE, -70, 70, 3.2, 50);
  const wallBot = arcPts(pv, FENCE, -70, 70, 0, 50).reverse();
  poly(ctx, [...wallTop, ...wallBot], "#155e3a");
  ctx.strokeStyle = "#ffd400";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  wallTop.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.stroke();
  // 페어 지역 잔디 (가로 줄무늬)
  const fair = [pv(0, 0), ...arcPts(pv, FENCE - 0.5, -45, 45, 0, 50)];
  ctx.save();
  poly(ctx, fair, "#3fae49");
  ctx.clip();
  for (let z = 0; z < FENCE; z += 6) {
    const a = pv(-80, z);
    const b = pv(-80, z + 3);
    ctx.fillStyle = "#4cbf55";
    ctx.fillRect(0, Math.min(a.y, b.y), W, Math.abs(a.y - b.y));
  }
  ctx.restore();
  // 내야 흙
  poly(ctx, [pv(0, -2), ...arcPts(pv, 28, -45, 45, 0, 40)], "#c6864a");
  poly(ctx, [pv(0, 2.4), pv(11.8, 14.2), pv(0, 26.2), pv(-11.8, 14.2)], "#3fae49");
  // 베이스 라인
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 1.3;
  [[BASES[0], BASES[1]], [BASES[1], BASES[2]], [BASES[2], BASES[3]], [BASES[3], BASES[0]]].forEach(([a, b]) => {
    const p = pv(a.X, a.Z);
    const q = pv(b.X, b.Z);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(q.x, q.y);
    ctx.stroke();
  });
  // 파울 라인 연장
  [-1, 1].forEach((d) => {
    const p = pv(d * 19.4, 19.4);
    const q = pv(d * 70.7, 70.7);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(q.x, q.y);
    ctx.stroke();
  });
  // 마운드
  poly(ctx, circlePts(pv, 0, 18.4, 2.8, 28), "#b8743d");
  poly(ctx, [pv(-0.3, 18.3), pv(0.3, 18.3), pv(0.3, 18.5), pv(-0.3, 18.5)], "#fff");
  // 베이스 (빨간 포인트)
  BASES.slice(1, 4).forEach((b) => {
    poly(ctx, [pv(b.X, b.Z - 0.35), pv(b.X + 0.35, b.Z), pv(b.X, b.Z + 0.35), pv(b.X - 0.35, b.Z)], "#fff");
    const p = pv(b.X, b.Z);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(p.x - 1, p.y - 1, 2, 2);
  });
  // 홈 주변
  poly(ctx, circlePts(pv, 0, 0.2, 4, 32), "#c6864a");
  ctx.strokeStyle = "rgba(255,255,255,.9)";
  ctx.lineWidth = 1.6;
  [-1, 1].forEach((d) => poly(ctx, [pv(d * 0.45, -0.9), pv(d * 1.6, -0.9), pv(d * 1.6, 0.9), pv(d * 0.45, 0.9)], null, "rgba(255,255,255,.9)", 1.6));
  poly(ctx, [pv(-0.22, 0.25), pv(0.22, 0.25), pv(0.22, 0), pv(0, -0.22), pv(-0.22, 0)], "#fff", "#888", 1);
  return c;
}

// ---------- 필드 뷰 배경 (조감도) ----------
function buildFieldBG(dpr) {
  const c = document.createElement("canvas");
  c.width = W * dpr;
  c.height = H * dpr;
  const ctx = c.getContext("2d");
  ctx.scale(dpr, dpr);
  // 관중석
  ctx.fillStyle = "#4b5468";
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = ["#ef4444", "#facc15", "#fff", "#60a5fa", "#f472b6", "#a3e635"][(Math.random() * 6) | 0];
    ctx.globalAlpha = rand(0.4, 0.9);
    ctx.fillRect(rand(0, W), rand(0, 200), 2, 2);
  }
  ctx.globalAlpha = 1;
  const fn = (X, Z) => fv(X, Z);
  // 파울 지역
  poly(ctx, [fv(-200, -20), ...arcPts(fn, FENCE + 6, -80, 80, 0, 60), fv(200, -20)], "#2e8b3a");
  // 펜스
  const outer = arcPts(fn, FENCE + 3, -60, 60, 0, 60);
  const inner = arcPts(fn, FENCE, -60, 60, 0, 60).reverse();
  poly(ctx, [...outer, ...inner], "#145a36");
  // 페어 잔디: 가로 줄무늬
  ctx.save();
  poly(ctx, [fv(0, 0), ...arcPts(fn, FENCE, -45, 45, 0, 60)], "#47b84f");
  ctx.clip();
  for (let y = 0; y < H; y += 16) {
    ctx.fillStyle = "#5cc964";
    ctx.fillRect(0, y, W, 8);
  }
  ctx.restore();
  // 워닝 트랙
  ctx.strokeStyle = "#b67a45";
  ctx.lineWidth = 6;
  ctx.beginPath();
  arcPts(fn, FENCE - 3, -45, 45, 0, 60).forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.stroke();
  // 내야 흙 (베이스 주변)
  BASES.slice(0, 4).forEach((b) => poly(ctx, circlePts(fn, b.X, b.Z, 3.6, 18), "#c6864a"));
  poly(ctx, circlePts(fn, 0, 18.4, 3, 18), "#c6864a");
  // 흰색 마름모 다이아몬드
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  BASES.forEach((b, i) => {
    const p = fv(b.X, b.Z);
    if (i) ctx.lineTo(p.x, p.y);
    else ctx.moveTo(p.x, p.y);
  });
  ctx.stroke();
  // 파울 라인
  ctx.lineWidth = 1.5;
  [-1, 1].forEach((d) => {
    const p = fv(0, 0);
    const q = fv(d * 70.7, 70.7);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(q.x, q.y);
    ctx.stroke();
  });
  // 베이스 + 빨간 포인트
  BASES.slice(1, 4).forEach((b) => {
    const p = fv(b.X, b.Z);
    ctx.fillStyle = "#fff";
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-4, -4, 8, 8);
    ctx.restore();
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
  });
  const hp = fv(0, 0);
  ctx.fillStyle = "#fff";
  ctx.fillRect(hp.x - 4, hp.y - 3, 8, 6);
  ctx.fillStyle = "#ef4444";
  ctx.fillRect(hp.x - 1.5, hp.y - 1.5, 3, 3);
  const md = fv(0, 18.4);
  ctx.fillStyle = "#fff";
  ctx.fillRect(md.x - 3, md.y - 1, 6, 2);
  return c;
}

// ---------- 캐릭터: 타격 뷰 ----------
function drawPitcher(ctx, windup) {
  const p = pv(0, 18.4);
  const k = 1.15;
  const u = (v) => v * p.s * k;
  const w = windup == null ? 0 : Math.min(windup, 1.2);
  const kick = w > 0.3 && w < 0.85 ? Math.sin(((w - 0.3) / 0.55) * Math.PI) : 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.fillStyle = "rgba(0,0,0,.3)";
  ctx.beginPath();
  ctx.ellipse(0, 0, u(0.5), u(0.13), 0, 0, Math.PI * 2);
  ctx.fill();
  // 다리 (줄무늬 바지)
  ctx.fillStyle = "#f1f5f9";
  ctx.fillRect(-u(0.22), -u(0.95), u(0.18), u(0.95));
  ctx.fillRect(u(0.04), -u(0.95) - u(0.35) * kick, u(0.18), u(0.95) - u(0.25) * kick);
  // 줄무늬 유니폼
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(-u(0.28), -u(1.6), u(0.56), u(0.72));
  ctx.fillStyle = "#1d4ed8";
  for (let i = 0; i < 5; i++) ctx.fillRect(-u(0.28) + i * u(0.13), -u(1.6), Math.max(1, u(0.035)), u(0.72));
  ctx.fillRect(-u(0.22), -u(0.95) - 0, Math.max(1, u(0.03)), u(0.95));
  // 머리 + 모자
  ctx.fillStyle = "#f2c197";
  ctx.fillRect(-u(0.13), -u(1.88), u(0.26), u(0.28));
  ctx.fillStyle = "#1d4ed8";
  ctx.fillRect(-u(0.15), -u(1.95), u(0.3), u(0.11));
  // 팔
  let ang;
  if (windup == null) ang = 1.4;
  else if (w < 0.6) ang = 1.4 - (w / 0.6) * 4.2;
  else if (w < 1) ang = -2.8 + ((w - 0.6) / 0.4) * 4.6;
  else ang = 1.8;
  ctx.save();
  ctx.translate(u(0.24), -u(1.52));
  ctx.rotate(ang);
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(0, -u(0.06), u(0.58), u(0.12));
  if (windup != null && w < 0.98) {
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(u(0.6), 0, Math.max(1.2, u(0.07)), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = "#7c2d12";
  ctx.fillRect(-u(0.44), -u(1.46), u(0.2), u(0.2));
  ctx.restore();
}

function drawUmpire2B(ctx, t) {
  const p = pv(-1.6, 33);
  const u = (v) => v * p.s * 1.1;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.fillStyle = "rgba(0,0,0,.3)";
  ctx.beginPath();
  ctx.ellipse(0, 0, u(0.4), u(0.1), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#374151";
  ctx.fillRect(-u(0.2), -u(0.85), u(0.16), u(0.85));
  ctx.fillRect(u(0.04), -u(0.85), u(0.16), u(0.85));
  ctx.fillStyle = "#111827";
  ctx.fillRect(-u(0.28), -u(1.55), u(0.56), u(0.72));
  ctx.fillStyle = "#f2c197";
  ctx.fillRect(-u(0.12), -u(1.82), u(0.24), u(0.26));
  ctx.fillStyle = "#111827";
  ctx.fillRect(-u(0.14), -u(1.88), u(0.28), u(0.1));
  ctx.restore();
}

function drawCatcher(ctx, mitX, mitH, popped) {
  const base = pv(0, -1.05);
  const u = (v) => v * base.s;
  ctx.save();
  ctx.translate(base.x, base.y);
  ctx.fillStyle = "rgba(0,0,0,.3)";
  ctx.beginPath();
  ctx.ellipse(0, 0, u(0.6), u(0.13), 0, 0, Math.PI * 2);
  ctx.fill();
  // 쪼그려 앉은 다리
  ctx.fillStyle = "#cbd5e1";
  ctx.beginPath();
  ctx.ellipse(-u(0.28), -u(0.25), u(0.22), u(0.28), 0, 0, Math.PI * 2);
  ctx.ellipse(u(0.28), -u(0.25), u(0.22), u(0.28), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(-u(0.42), -u(0.08), u(0.25), u(0.08));
  ctx.fillRect(u(0.17), -u(0.08), u(0.25), u(0.08));
  // 등 (유니폼 + 프로텍터 끈)
  ctx.fillStyle = "#1e3a8a";
  ctx.beginPath();
  ctx.ellipse(0, -u(0.62), u(0.4), u(0.36), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = u(0.05);
  ctx.beginPath();
  ctx.moveTo(-u(0.3), -u(0.85));
  ctx.lineTo(u(0.3), -u(0.4));
  ctx.moveTo(u(0.3), -u(0.85));
  ctx.lineTo(-u(0.3), -u(0.4));
  ctx.stroke();
  ctx.fillStyle = "#facc15";
  ctx.font = `${Math.round(u(0.22))}px ${PIXEL_FONT}`;
  ctx.textAlign = "center";
  ctx.fillText("2", 0, -u(0.52));
  // 헬멧
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.ellipse(0, -u(1.02), u(0.2), u(0.19), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#334155";
  ctx.fillRect(-u(0.2), -u(1.05), u(0.4), u(0.05));
  ctx.restore();
  // 미트
  const m = pv(mitX, -0.25, mitH);
  const mr = m.s * 0.17;
  ctx.fillStyle = "#92400e";
  ctx.beginPath();
  ctx.arc(m.x, m.y, mr, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = popped ? "#fde68a" : "#451a03";
  ctx.lineWidth = 2;
  ctx.stroke();
  // 팔
  ctx.strokeStyle = "#1e3a8a";
  ctx.lineWidth = base.s * 0.12;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(base.x - base.s * 0.32, base.y - base.s * 0.75);
  ctx.lineTo(m.x, m.y + mr * 0.6);
  ctx.stroke();
}

// 우측 하단: 빨간 헬멧, 파란 방망이, 듬직한 4번 타자 (뒷모습)
function drawBatter(ctx, swing, t) {
  const base = pv(0.98, 0.15);
  const u = (v) => v * base.s;
  const twist = swing == null ? 0 : Math.min(1, swing * 1.3);
  const breathe = swing == null ? Math.sin(t * 3) * u(0.01) : 0;
  ctx.save();
  ctx.translate(base.x, base.y);
  ctx.fillStyle = "rgba(0,0,0,.32)";
  ctx.beginPath();
  ctx.ellipse(0, 0, u(0.62), u(0.16), 0, 0, Math.PI * 2);
  ctx.fill();
  // 다리 (넓게 벌림)
  ctx.fillStyle = "#e5e7eb";
  ctx.fillRect(-u(0.5), -u(0.9), u(0.3), u(0.9));
  ctx.fillRect(u(0.2), -u(0.9), u(0.3), u(0.9));
  ctx.fillStyle = "#b91c1c";
  ctx.fillRect(-u(0.5), -u(0.45), u(0.3), u(0.07));
  ctx.fillRect(u(0.2), -u(0.45), u(0.3), u(0.07));
  ctx.fillStyle = "#111827";
  ctx.fillRect(-u(0.55), -u(0.1), u(0.38), u(0.1));
  ctx.fillRect(u(0.17), -u(0.1), u(0.38), u(0.1));
  // 엉덩이
  ctx.fillStyle = "#e5e7eb";
  ctx.beginPath();
  ctx.ellipse(0, -u(0.9), u(0.52), u(0.22), 0, 0, Math.PI * 2);
  ctx.fill();
  // 듬직한 몸통 (뒷모습)
  ctx.save();
  ctx.translate(0, -u(1.0) + breathe);
  ctx.transform(1, 0, 0.12 * twist, 1, 0, 0);
  ctx.fillStyle = "#f8fafc";
  ctx.beginPath();
  ctx.ellipse(0, -u(0.38), u(0.6), u(0.5), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // 등번호 4
  ctx.fillStyle = "#dc2626";
  ctx.font = `${Math.round(u(0.42))}px ${PIXEL_FONT}`;
  ctx.textAlign = "center";
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#7f1d1d";
  ctx.strokeText("4", 0, -u(0.22));
  ctx.fillText("4", 0, -u(0.22));
  ctx.fillStyle = "#dc2626";
  ctx.fillRect(-u(0.5), -u(0.86), u(1.0), u(0.05));
  // 굵은 목 + 빨간 헬멧
  ctx.fillStyle = "#e0a877";
  ctx.fillRect(-u(0.14), -u(1.0), u(0.28), u(0.14));
  ctx.fillStyle = "#dc2626";
  ctx.beginPath();
  ctx.ellipse(0, -u(1.1), u(0.26), u(0.23), 0, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(-u(0.26), -u(1.12), u(0.52), u(0.12));
  ctx.fillStyle = "#991b1b";
  ctx.fillRect(u(0.12), -u(1.06), u(0.22), u(0.1)); // 귀가리개
  ctx.fillStyle = "rgba(255,255,255,.55)";
  ctx.fillRect(-u(0.12), -u(1.28), u(0.1), u(0.05));
  ctx.restore();
  // 파란 방망이 (왼쪽 타석 → 오른쪽 어깨에서 왼쪽으로 스윙)
  const hx = -u(0.4) - u(0.3) * twist;
  const hy = -u(1.62) + u(0.38) * twist;
  let ang;
  if (swing == null) ang = (-62 * Math.PI) / 180;
  else ang = ((-62 - ease(Math.min(1, swing)) * 178) * Math.PI) / 180;
  ctx.strokeStyle = "#f8fafc";
  ctx.lineWidth = u(0.16);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-u(0.45), -u(1.68));
  ctx.lineTo(hx, hy);
  ctx.moveTo(u(0.35), -u(1.68));
  ctx.lineTo(hx + u(0.05), hy + u(0.04));
  ctx.stroke();
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(ang);
  if (swing != null && swing < 1) {
    ctx.fillStyle = "rgba(147,197,253,.28)";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, u(1.0), 0, 1.1);
    ctx.closePath();
    ctx.fill();
  }
  const bg = ctx.createLinearGradient(0, -u(0.06), 0, u(0.06));
  bg.addColorStop(0, "#93c5fd");
  bg.addColorStop(0.5, "#2563eb");
  bg.addColorStop(1, "#1e3a8a");
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(0, -u(0.03));
  ctx.lineTo(u(0.98), -u(0.065));
  ctx.lineTo(u(0.98), u(0.065));
  ctx.lineTo(0, u(0.03));
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#111";
  ctx.fillRect(-u(0.05), -u(0.035), u(0.16), u(0.07));
  ctx.restore();
  ctx.fillStyle = "#dc2626";
  ctx.fillRect(hx - u(0.08), hy - u(0.07), u(0.16), u(0.14));
  ctx.restore();
}

// ---------- 2등신 도트 선수 (필드 뷰) ----------
function drawChibi(ctx, x, y, team, moving, t, facing = 1, label) {
  const step = moving ? Math.sin(t * 22) : 0;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.fillStyle = "rgba(0,0,0,.3)";
  ctx.beginPath();
  ctx.ellipse(0, 1, 5, 2, 0, 0, Math.PI * 2);
  ctx.fill();
  const cap = team === "bat" ? "#dc2626" : "#1d4ed8";
  const body = team === "bat" ? "#f8fafc" : "#e0f2fe";
  // 다리
  ctx.fillStyle = "#374151";
  ctx.fillRect(-3, -4 + (step > 0 ? -1 : 0), 2, 4);
  ctx.fillRect(1, -4 + (step < 0 ? -1 : 0), 2, 4);
  // 몸
  ctx.fillStyle = body;
  ctx.fillRect(-4, -9, 8, 6);
  if (team !== "bat") {
    ctx.fillStyle = "#1d4ed8";
    ctx.fillRect(-2, -9, 1, 6);
    ctx.fillRect(1, -9, 1, 6);
  } else {
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(-4, -6, 8, 1);
  }
  // 큰 머리 (2등신)
  ctx.fillStyle = "#f2c197";
  ctx.beginPath();
  ctx.arc(0, -14, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = cap;
  ctx.beginPath();
  ctx.arc(0, -15, 5, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(facing > 0 ? 1 : -6, -16, 5, 2);
  ctx.fillStyle = "#111";
  ctx.fillRect(facing > 0 ? 1 : -2, -14, 1, 2);
  ctx.restore();
  if (label) {
    ctx.font = `5px ${PIXEL_FONT}`;
    ctx.textAlign = "center";
    ctx.fillStyle = "#fff";
    ctx.fillText(label, x, y + 8);
  }
}

// ---------- 팀 엠블럼 (창작) ----------
function drawEmblem(ctx, x, y, kind) {
  ctx.save();
  ctx.translate(x, y);
  if (kind === "C") {
    // 붉은 페넌트 + 별
    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.moveTo(-14, -12);
    ctx.lineTo(14, -12);
    ctx.lineTo(14, 6);
    ctx.lineTo(0, 14);
    ctx.lineTo(-14, 6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#facc15";
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 ? 3.5 : 8;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
  } else {
    // 파란 줄무늬 방패
    ctx.fillStyle = "#1d4ed8";
    ctx.beginPath();
    ctx.moveTo(-13, -12);
    ctx.lineTo(13, -12);
    ctx.lineTo(13, 2);
    ctx.lineTo(0, 14);
    ctx.lineTo(-13, 2);
    ctx.closePath();
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = "#fff";
    for (let i = -12; i < 14; i += 6) ctx.fillRect(i, -12, 2, 28);
    ctx.restore();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

// =========================================================
export default function StadiumHero({ onExit }) {
  const wallet = useWallet();
  const walletRef = useRef(wallet);
  walletRef.current = wallet;

  const canvasRef = useRef(null);
  const bgRef = useRef({});
  const G = useRef(null);
  const [hud, setHud] = useState({ phase: "title", runs: 0, hits: 0, hr: 0, earned: 0, outs: 0 });
  const hudRef = useRef(hud);
  const pushHud = (patch) => {
    hudRef.current = { ...hudRef.current, ...patch };
    setHud(hudRef.current);
  };
  const [notice, setNotice] = useState("");

  const newG = () => ({
    scene: "title",
    t: 0,
    st: "idle", // 타격뷰 상태: idle | windup | flight | result
    stT: 0,
    count: { s: 0, b: 0, o: 0 },
    bases: [false, false, false], // 1루, 2루, 3루
    runs: 0,
    pitch: null,
    swing: null,
    flash: 0,
    shake: 0,
    hitstop: 0,
    banner: null,
    particles: [],
    field: null,
    pitcherER: (rand(1.8, 3.4)).toFixed(2),
    pitchLabel: "",
  });
  if (!G.current) G.current = newG();
  if (typeof window !== "undefined") window.__stadium = G; // 테스트용

  const setBanner = (text, color, dur = 1.2) => {
    G.current.banner = { text, color, t: 0, dur };
  };

  // ---------- 게임 시작 ----------
  const startGame = () => {
    sfx.init();
    if (!walletRef.current.spend(GAME_COST)) {
      sfx.denied();
      setNotice(`크레딧이 부족해요 (${GAME_COST} 필요) — COIN +100을 눌러주세요`);
      setTimeout(() => setNotice(""), 2500);
      return;
    }
    sfx.enter();
    const g = newG();
    g.scene = "pitch";
    g.st = "result";
    g.stT = 0;
    g.nextIn = 1.2;
    G.current = g;
    setBanner("PLAY BALL!", "#ffe14d", 1.2);
    pushHud({ phase: "playing", runs: 0, hits: 0, hr: 0, earned: 0, outs: 0 });
  };

  // ---------- 투구 ----------
  const newPitch = () => {
    const r = Math.random();
    const type = r < 0.38 ? "fast" : r < 0.62 ? "curve" : r < 0.82 ? "fire" : "clone";
    const def = PITCHES[type];
    const strike = Math.random() < 0.68;
    const tx = strike ? rand(-0.2, 0.2) : rand(0.32, 0.55) * (Math.random() < 0.5 ? -1 : 1);
    const th = strike ? rand(0.55, 1.05) : Math.random() < 0.5 ? rand(0.25, 0.4) : rand(1.2, 1.4);
    return {
      type,
      dur: rand(def.dur[0], def.dur[1]),
      el: 0,
      tx,
      th,
      inZone: Math.abs(tx) <= 0.25 && th >= 0.5 && th <= 1.1,
      dir: Math.random() < 0.5 ? -1 : 1,
      swung: false,
      done: false,
    };
  };
  const pitchPos = (p, t) => {
    const te = clamp(t, 0, 1.3);
    const Z = lerp(17.8, 0, te);
    let X = lerp(0.15, p.tx, Math.min(te, 1));
    let Hh = lerp(1.9, p.th, Math.min(te, 1));
    if (te > 1) {
      X = p.tx;
      Hh = p.th - (te - 1) * 0.6;
    }
    const k = Math.min(te, 1);
    if (p.type === "curve") {
      X += 0.8 * p.dir * Math.sin(Math.PI * k);
      Hh += 0.5 * Math.sin(Math.PI * k);
    }
    return { X, Z: te > 1 ? -(te - 1) * 3 : Z, H: Hh };
  };

  // ---------- 볼카운트 처리 ----------
  const nextBatter = () => {
    G.current.count.s = 0;
    G.current.count.b = 0;
  };
  const addOut = (label) => {
    const g = G.current;
    g.count.o++;
    nextBatter();
    pushHud({ outs: g.count.o });
    setBanner(label, "#fca5a5", 1.3);
    sfx.strike();
    if (g.count.o >= 3) {
      g.endAfter = true;
    }
  };
  const walk = () => {
    const g = G.current;
    const b = g.bases;
    let scored = 0;
    if (b[0]) {
      if (b[1]) {
        if (b[2]) scored = 1;
        b[2] = true;
      }
      b[1] = true;
    }
    b[0] = true;
    if (scored) {
      g.runs += scored;
      pushHud({ runs: g.runs });
    }
    nextBatter();
    setBanner("FOUR BALLS", "#86efac", 1.3);
    sfx.pointGet();
  };

  const callPitch = (p) => {
    const g = G.current;
    sfx.mitt();
    g.mitPop = 0.25;
    if (p.swung || p.inZone) {
      g.count.s++;
      if (g.count.s >= 3) {
        addOut("STRIKE OUT!");
      } else {
        setBanner(p.swung ? "SWING!" : "STRIKE!", "#fde047", 0.9);
        sfx.strike();
      }
    } else {
      g.count.b++;
      if (g.count.b >= 4) walk();
      else {
        setBanner("BALL", "#86efac", 0.9);
        sfx.countdown();
      }
    }
    g.st = "result";
    g.stT = 0;
    g.nextIn = 1.1;
  };

  // ---------- 스윙 ----------
  const swing = useCallback(() => {
    sfx.init();
    const g = G.current;
    if (hudRef.current.phase !== "playing" || g.scene !== "pitch") return;
    if (g.swing != null && g.swing < 1) return;
    g.swing = 0;
    if (g.st !== "flight" || !g.pitch || g.pitch.swung) {
      sfx.swingWhiff();
      return;
    }
    const p = g.pitch;
    p.swung = true;
    const err = p.el - p.dur;
    const win = 0.12 * PITCHES[p.type].win;
    let q = Math.abs(err) / win;
    if (!p.inZone) q += 0.28; // 볼은 치기 어려움
    if (q >= 1) {
      sfx.swingWhiff();
      return;
    }
    let kind;
    if (q < 0.2) kind = "homerun";
    else if (q < 0.42) kind = "double";
    else if (q < 0.68) kind = "single";
    else if (q < 0.84) kind = Math.random() < 0.5 ? "flyout" : "groundout";
    else kind = "foul";
    const side = clamp(err / win, -1, 1); // 빠르면 당겨침(좌타자 → 오른쪽)
    g.hitstop = 0.12;
    g.flash = 0.18;
    g.shake = kind === "foul" ? 0.12 : 0.3;
    if (kind === "foul") {
      sfx.foulTick();
      g.pitch.done = true;
      g.pitch.fouled = true;
      if (g.count.s < 2) g.count.s++;
      setBanner("FOUL", "#fca5a5", 0.9);
      g.st = "result";
      g.stT = 0;
      g.nextIn = 1.0;
      return;
    }
    sfx.batHit(kind === "homerun" ? 1.25 : 1);
    g.pendingHit = { kind, side };
  }, []);

  // ---------- 필드 뷰 준비 ----------
  const setupField = (kind, side) => {
    const g = G.current;
    // 좌타자: 빨리 치면 우익 방향(+X)
    let ang;
    let dist;
    let peak;
    let dur;
    let catcher = null;
    if (kind === "homerun") {
      ang = side * 30 + rand(-6, 6);
      dist = rand(135, 155);
      peak = 40;
      dur = 2.3;
    } else if (kind === "double") {
      ang = (Math.random() < 0.5 ? -1 : 1) * rand(14, 22) + side * 6;
      dist = rand(78, 92);
      peak = 16;
      dur = 1.7;
    } else if (kind === "single") {
      ang = side * 22 + rand(-12, 12);
      dist = rand(48, 60);
      peak = 7;
      dur = 1.2;
    } else if (kind === "flyout") {
      const of = FIELDERS[6 + ((Math.random() * 3) | 0)];
      const a = (Math.atan2(of.X, of.Z) * 180) / Math.PI;
      ang = a + rand(-4, 4);
      dist = Math.hypot(of.X, of.Z) + rand(-6, 6);
      peak = 30;
      dur = 2.1;
      catcher = of.id;
    } else {
      // 땅볼 아웃
      const inf = FIELDERS[2 + ((Math.random() * 4) | 0)];
      const a = (Math.atan2(inf.X, inf.Z) * 180) / Math.PI;
      ang = a + rand(-3, 3);
      dist = Math.hypot(inf.X, inf.Z) - 2;
      peak = 1.2;
      dur = 0.85;
      catcher = inf.id;
    }
    ang = clamp(ang, -42, 42);
    const r = (ang * Math.PI) / 180;
    const land = { X: Math.sin(r) * dist, Z: Math.cos(r) * dist };
    // 공을 쫓는 수비수
    let chaserId = catcher;
    if (!chaserId) {
      let best = Infinity;
      FIELDERS.forEach((f) => {
        if (f.id === "C" || f.id === "P") return;
        const d = Math.hypot(f.X - land.X, f.Z - land.Z);
        if (d < best) {
          best = d;
          chaserId = f.id;
        }
      });
    }
    const gain = kind === "homerun" ? 4 : kind === "double" ? 2 : kind === "single" ? 1 : 0;
    // 주자 이동 계획
    const runners = [];
    g.bases.forEach((on, i) => {
      if (on) runners.push({ pos: i + 1, target: gain ? Math.min(4, i + 1 + gain) : i + 1, batter: false });
    });
    runners.push({ pos: 0, target: gain ? gain : 1, batter: true, out: gain === 0 });
    g.field = {
      kind,
      land,
      peak,
      dur,
      t: 0,
      ball: { X: 0, Z: 0, H: 1 },
      fielders: FIELDERS.map((f) => ({ ...f, x: f.X, z: f.Z, moving: false })),
      chaserId,
      runners,
      landed: false,
      settled: false,
      throwT: null,
      endT: null,
      hrFlag: false,
      gain,
    };
    g.scene = "field";
    g.swing = null;
  };

  const settleHit = () => {
    const g = G.current;
    const f = g.field;
    const h = hudRef.current;
    const reward = REWARD[f.kind] || 0;
    if (reward) walletRef.current.add(reward); // 통합 크레딧 즉시 지급
    const label = { homerun: "HOME RUN!!", double: "2 BASE HIT!", single: "HIT!" }[f.kind];
    const color = { homerun: "#ffe14d", double: "#7dff8a", single: "#7dd3fc" }[f.kind];
    setBanner(`${label} +${reward}`, color, f.kind === "homerun" ? 2.6 : 1.6);
    if (f.kind === "homerun") {
      sfx.homerun();
      g.fireworks = 2.6;
    } else sfx.hitJingle(f.kind === "double" ? 2 : 1);
    pushHud({
      hits: h.hits + 1,
      hr: h.hr + (f.kind === "homerun" ? 1 : 0),
      earned: h.earned + reward,
    });
    f.settled = true;
  };

  const finishField = () => {
    const g = G.current;
    const f = g.field;
    // 주자 상태 반영
    const nb = [false, false, false];
    let scored = 0;
    f.runners.forEach((r) => {
      if (r.out) return;
      if (r.target >= 4) scored++;
      else if (r.target >= 1) nb[r.target - 1] = true;
    });
    if (f.gain === 0) {
      // 아웃: 기존 주자는 그대로
      g.bases.forEach((on, i) => (nb[i] = nb[i] || on));
    }
    g.bases = nb;
    if (scored) {
      g.runs += scored;
      pushHud({ runs: g.runs });
    }
    nextBatter();
    g.field = null;
    g.scene = "pitch";
    g.st = "result";
    g.stT = 0;
    g.nextIn = 0.6;
    if (g.count.o >= 3) g.endAfter = true;
  };

  // ---------- 메인 루프 ----------
  useEffect(() => {
    const canvas = canvasRef.current;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext("2d");
    const build = () => {
      bgRef.current = { title: buildTitle(dpr), pitch: buildPitchBG(dpr), field: buildFieldBG(dpr) };
    };
    build();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(build);

    let raf;
    let last = performance.now();
    const loop = (now) => {
      let dt = Math.min(0.05, (now - last) / 1000);
      const raw = dt;
      last = now;
      const g = G.current;
      g.t += raw;
      if (g.hitstop > 0) {
        g.hitstop -= raw;
        dt = 0;
        if (g.hitstop <= 0 && g.pendingHit) {
          const ph = g.pendingHit;
          g.pendingHit = null;
          setupField(ph.kind, ph.side);
        }
      }
      if (g.shake > 0) g.shake = Math.max(0, g.shake - raw);
      if (g.flash > 0) g.flash = Math.max(0, g.flash - raw);
      if (g.mitPop > 0) g.mitPop = Math.max(0, g.mitPop - raw);
      if (g.banner) {
        g.banner.t += raw;
        if (g.banner.t > g.banner.dur) g.banner = null;
      }
      if (g.swing != null && g.swing < 1) g.swing = Math.min(1, g.swing + dt / 0.16);
      if (g.fireworks > 0) {
        g.fireworks -= raw;
        if (Math.random() < 0.25) {
          const fx = rand(30, W - 30);
          const fy = rand(20, 120);
          const col = ["#ff3b3b", "#ffe600", "#3bff6b", "#3bd5ff", "#ff3bf5"][(Math.random() * 5) | 0];
          for (let i = 0; i < 24; i++) {
            const a = (i / 24) * Math.PI * 2;
            g.particles.push({ x: fx, y: fy, vx: Math.cos(a) * rand(30, 70), vy: Math.sin(a) * rand(30, 70), life: 1, col, grav: 40 });
          }
        }
      }
      g.particles = g.particles.filter((pt) => {
        pt.life -= raw * (pt.grav < 0 ? 2.2 : 0.9);
        pt.x += pt.vx * raw;
        pt.y += pt.vy * raw;
        pt.vy += (pt.grav || 0) * raw;
        return pt.life > 0;
      });

      // ===== 업데이트: 타격 뷰 =====
      if (g.scene === "pitch" && dt > 0) {
        g.stT += dt;
        if (g.st === "result" && g.stT >= g.nextIn) {
          if (g.endAfter) {
            g.scene = "over";
            sfx.gameOver();
            pushHud({ phase: "over" });
          } else {
            g.st = "windup";
            g.stT = 0;
            g.pitch = newPitch();
            g.swing = null;
            g.pitchLabel = "";
          }
        } else if (g.st === "windup" && g.stT >= 0.9) {
          g.st = "flight";
          g.stT = 0;
          const p = g.pitch;
          g.pitchLabel = PITCHES[p.type].name;
          sfx.pitchWhoosh(p.dur);
          if (p.type === "fire") sfx.tone(160, 0.5, { type: "sawtooth", vol: 0.05, slide: 700 });
          if (p.type === "clone") [0, 0.12, 0.24].forEach((w) => sfx.tone(660, 0.1, { type: "triangle", vol: 0.04, when: w, slide: 990 }));
        } else if (g.st === "flight") {
          const p = g.pitch;
          p.el += dt;
          if (p.type === "fire") {
            const pos = pitchPos(p, p.el / p.dur);
            const sp = pv(pos.X, pos.Z, pos.H);
            for (let i = 0; i < 3; i++)
              g.particles.push({ x: sp.x + rand(-2, 2), y: sp.y + rand(-2, 2), vx: rand(-20, 20), vy: rand(-40, -10), life: 0.5, col: Math.random() < 0.5 ? "#ff3d00" : "#ffd23f", grav: -30, size: Math.max(2, sp.s * 0.13) });
          }
          if (!p.done && !g.pendingHit && p.el >= p.dur + 0.14) {
            p.done = true;
            callPitch(p);
          }
        }
      }

      // ===== 업데이트: 필드 뷰 =====
      if (g.scene === "field" && dt > 0) {
        const f = g.field;
        f.t += dt;
        const k = clamp(f.t / f.dur, 0, 1);
        if (!f.landed) {
          f.ball.X = f.land.X * k;
          f.ball.Z = f.land.Z * k;
          f.ball.H = 1 + 4 * f.peak * k * (1 - k);
          if (f.kind === "homerun" && !f.hrFlag && Math.hypot(f.ball.X, f.ball.Z) >= FENCE) {
            f.hrFlag = true;
            settleHit();
          }
          if (k >= 1) {
            f.landed = true;
            if (f.kind === "flyout" || f.kind === "groundout") {
              sfx.mitt();
              setBanner(f.kind === "flyout" ? "CATCH! OUT" : "OUT!", "#fca5a5", 1.3);
              if (f.kind === "groundout") f.throwT = 0;
              g.count.o++;
              pushHud({ outs: g.count.o });
              sfx.strike();
              f.endT = f.kind === "groundout" ? 1.2 : 1.1;
            } else if (f.kind !== "homerun") {
              settleHit();
              f.rollV = { X: f.land.X * 0.12, Z: f.land.Z * 0.12 };
            }
          }
        } else if (f.kind === "single" || f.kind === "double") {
          // 바운드 후 굴러감 → 수비수가 잡으면 2루로 송구
          const ch = f.fielders.find((x) => x.id === f.chaserId);
          if (f.throwT == null) {
            f.ball.X += f.rollV.X * dt;
            f.ball.Z += f.rollV.Z * dt;
            f.rollV.X *= 0.96;
            f.rollV.Z *= 0.96;
            f.ball.H = Math.max(0, f.ball.H - dt * 3);
            if (Math.hypot(ch.x - f.ball.X, ch.z - f.ball.Z) < 1.5) f.throwT = 0;
          }
        }
        if (f.throwT != null) {
          f.throwT += dt;
          const ch = f.fielders.find((x) => x.id === f.chaserId);
          const tgt = f.kind === "groundout" ? BASES[1] : BASES[2];
          const tk = clamp(f.throwT / 0.45, 0, 1);
          f.ball.X = lerp(ch.x, tgt.X, tk);
          f.ball.Z = lerp(ch.z, tgt.Z, tk);
          f.ball.H = 1.5 + Math.sin(tk * Math.PI) * 2;
        }
        // 수비수 이동
        f.fielders.forEach((fd) => {
          let tx = fd.X;
          let tz = fd.Z;
          if (fd.id === f.chaserId) {
            if (f.landed && f.throwT == null) {
              tx = f.ball.X;
              tz = f.ball.Z;
            } else if (!f.landed) {
              tx = f.land.X;
              tz = f.land.Z;
            } else {
              tx = fd.x;
              tz = fd.z;
            }
          } else if (f.kind === "groundout" && fd.id === "1B") {
            tx = BASES[1].X;
            tz = BASES[1].Z;
          } else if (fd.id === "SS" || fd.id === "2B") {
            tx = fd.X * 0.4;
            tz = lerp(fd.Z, BASES[2].Z, 0.5);
          }
          const dx = tx - fd.x;
          const dz = tz - fd.z;
          const d = Math.hypot(dx, dz);
          const sp = (fd.id === f.chaserId ? (f.kind === "flyout" || f.kind === "groundout" ? Math.max(9, d / Math.max(0.2, f.dur - f.t)) : 7.5) : 6) * dt * 1.6;
          fd.moving = d > 0.3;
          if (d > 0.01) {
            const m = Math.min(1, sp / d);
            fd.x += dx * m;
            fd.z += dz * m;
            fd.face = dx >= 0 ? 1 : -1;
          }
        });
        // 주자 이동 (베이스 경로 따라)
        let allDone = true;
        f.runners.forEach((r) => {
          if (r.out && f.landed && r.batter && r.pos > 0.25) {
            r.gone = true;
            return;
          }
          const speed = 1.15 * dt;
          if (r.pos < r.target) {
            r.pos = Math.min(r.target, r.pos + speed);
            allDone = false;
          }
          if (r.out && !f.landed && r.pos < 0.9) {
            r.pos = Math.min(0.9, r.pos + speed * 0.3);
          }
        });
        if (f.kind === "homerun") {
          if (f.t > f.dur + 2.6 && allDone && !f.endT) f.endT = 0.4;
          if (f.t > f.dur && !f.hrFlag) {
            f.hrFlag = true;
            settleHit();
          }
        } else if ((f.kind === "single" || f.kind === "double") && f.settled && allDone && !f.endT) {
          f.endT = 0.8;
        }
        if (f.endT != null) {
          f.endT -= dt;
          if (f.endT <= 0) finishField();
        }
      }

      // ===== 그리기 =====
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.save();
      if (g.shake > 0) ctx.translate(rand(-1, 1) * g.shake * 20, rand(-1, 1) * g.shake * 20);
      const bg = bgRef.current;

      if (g.scene === "title" || g.scene === "over") {
        ctx.drawImage(bg.title, 0, 0, W, H);
        // 네온 깜빡임
        if (Math.floor(now / 700) % 5 === 0) {
          ctx.fillStyle = "rgba(0,0,0,.35)";
          ctx.fillRect(130, 86, 52, 22);
        }
        // 서치라이트
        ctx.save();
        ctx.globalAlpha = 0.12;
        ctx.fillStyle = "#fff";
        [30, 330].forEach((x, i) => {
          const a = Math.sin(now / 1400 + i * 2) * 0.5;
          ctx.beginPath();
          ctx.moveTo(x, 148);
          ctx.lineTo(x + Math.sin(a - 0.08) * 400, 148 - Math.cos(a - 0.08) * 400);
          ctx.lineTo(x + Math.sin(a + 0.08) * 400, 148 - Math.cos(a + 0.08) * 400);
          ctx.closePath();
          ctx.fill();
        });
        ctx.restore();
        // 입체 로고 (창작)
        const bob = Math.sin(now / 500) * 3;
        ctx.save();
        ctx.translate(CX, 186 + bob);
        ctx.transform(1, 0, -0.18, 1, 0, 0);
        text3D(ctx, "NEON", 0, -30, 18, { depth: 5, colors: ["#e9d5ff", "#c084fc", "#7c3aed"] });
        text3D(ctx, "STADIUM", 0, 10, 30, { depth: 8 });
        ctx.restore();
        ctx.fillStyle = "#ffd400";
        ctx.font = `7px ${PIXEL_FONT}`;
        ctx.textAlign = "center";
        ctx.fillText("SUPER BASEBALL ACTION", CX, 226);
        if (g.scene === "title" && Math.floor(now / 500) % 2) outlinedText(ctx, "PUSH START", CX, 252, 10, "#fff");
        ctx.fillStyle = "rgba(255,255,255,.6)";
        ctx.font = `6px ${PIXEL_FONT}`;
        ctx.fillText("© 1990 RETRO ARCADE", CX, 470);
      } else if (g.scene === "pitch") {
        ctx.drawImage(bg.pitch, 0, 0, W, H);
        drawUmpire2B(ctx, g.t);
        drawPitcher(ctx, g.st === "windup" ? g.stT / 0.9 : g.st === "flight" ? 1.1 : null);
        // 공
        const p = g.pitch;
        let mitX = p ? p.tx : 0;
        let mitH = p ? p.th : 0.8;
        if (!p || g.st === "windup") {
          mitX = 0;
          mitH = 0.8;
        }
        if (p && g.st === "flight" && !p.fouled) {
          const k = p.el / p.dur;
          const draws = [];
          const pos = pitchPos(p, k);
          if (p.type === "clone" && k < 0.92) {
            const spread = 0.75 * (1 - k);
            draws.push({ ...pos, X: pos.X - spread, ghost: true });
            draws.push({ ...pos, X: pos.X + spread, ghost: true });
          }
          draws.push({ ...pos, ghost: false });
          draws.forEach((b) => {
            if (b.Z < -2.6) return;
            const sp = pv(b.X, b.Z, b.H);
            const gp = pv(b.X, b.Z, 0);
            const r = Math.max(1.8, sp.s * 0.075);
            ctx.globalAlpha = b.ghost ? 0.45 + 0.35 * Math.sin(now / 30) : 1;
            ctx.fillStyle = "rgba(0,0,0,.25)";
            ctx.beginPath();
            ctx.ellipse(gp.x, gp.y, r, r * 0.35, 0, 0, Math.PI * 2);
            ctx.fill();
            if (p.type === "fire") {
              const gl = ctx.createRadialGradient(sp.x, sp.y, 0, sp.x, sp.y, r * 3.2);
              gl.addColorStop(0, "rgba(255,240,140,1)");
              gl.addColorStop(0.35, "rgba(255,70,0,.75)");
              gl.addColorStop(1, "rgba(200,0,0,0)");
              ctx.fillStyle = gl;
              ctx.beginPath();
              ctx.arc(sp.x, sp.y, r * 3.2, 0, Math.PI * 2);
              ctx.fill();
            }
            if (p.type === "clone") {
              ctx.fillStyle = "rgba(167,139,250,.5)";
              ctx.beginPath();
              ctx.arc(sp.x, sp.y, r * 1.8, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.fillStyle = p.type === "fire" ? "#fff3c4" : "#fff";
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "#dc2626";
            ctx.lineWidth = Math.max(0.6, r * 0.2);
            ctx.beginPath();
            ctx.arc(sp.x - r * 0.3, sp.y, r * 0.7, -0.9, 0.9);
            ctx.stroke();
            ctx.globalAlpha = 1;
          });
        }
        // 스트라이크 존 가이드
        if (g.st === "windup" || g.st === "flight") {
          const a = pv(-0.25, 0, 1.1);
          const b = pv(0.25, 0, 0.5);
          ctx.strokeStyle = "rgba(255,255,255,.25)";
          ctx.setLineDash([3, 3]);
          ctx.lineWidth = 1;
          ctx.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y);
          ctx.setLineDash([]);
        }
        drawCatcher(ctx, mitX, mitH, g.mitPop > 0);
        drawBatter(ctx, g.swing, g.t);

        // ----- UI: 좌측 상단 구종 -----
        if (g.pitchLabel && g.st === "flight") {
          const col = p.type === "fire" ? "#ff7a1a" : p.type === "clone" ? "#c4b5fd" : "#fff";
          outlinedText(ctx, g.pitchLabel, 8, 22, 8, col, "left", 3);
        }
        // ----- UI: 우측 상단 PIP (1루 주자) -----
        const px = W - 102;
        const py = 6;
        const pw = 96;
        const ph = 70;
        ctx.fillStyle = "#000";
        ctx.fillRect(px - 3, py - 3, pw + 6, ph + 6);
        ctx.save();
        ctx.beginPath();
        ctx.rect(px, py, pw, ph);
        ctx.clip();
        ctx.fillStyle = "#47b84f";
        ctx.fillRect(px, py, pw, ph);
        for (let y = py; y < py + ph; y += 10) {
          ctx.fillStyle = "#5cc964";
          ctx.fillRect(px, y, pw, 5);
        }
        ctx.fillStyle = "#c6864a";
        ctx.beginPath();
        ctx.ellipse(px + 62, py + 46, 26, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px + 96, py + 70);
        ctx.lineTo(px + 62, py + 46);
        ctx.lineTo(px + 10, py + 10);
        ctx.stroke();
        ctx.save();
        ctx.translate(px + 62, py + 46);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = "#fff";
        ctx.fillRect(-4, -4, 8, 8);
        ctx.restore();
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(px + 61, py + 45, 2, 2);
        drawChibi(ctx, px + 76, py + 40, "field", false, g.t, -1);
        if (g.bases[0]) {
          const lead = 10 + Math.sin(g.t * 2.2) * 4 + (g.st === "flight" ? 6 : 0);
          drawChibi(ctx, px + 62 - lead, py + 46 - lead * 0.7, "bat", true, g.t * 0.6, -1);
        }
        ctx.restore();
        ctx.strokeStyle = "#22c55e";
        ctx.lineWidth = 3;
        ctx.strokeRect(px - 1.5, py - 1.5, pw + 3, ph + 3);
        ctx.fillStyle = "#22c55e";
        ctx.font = `6px ${PIXEL_FONT}`;
        ctx.textAlign = "left";
        ctx.fillText(g.bases[0] ? "1B RUNNER" : "1B", px + 3, py + ph - 3);
        // 2·3루 표시 (작은 다이아몬드)
        const dx0 = px - 22;
        const dy0 = py + 14;
        [[0, -8, 1], [-8, 0, 2], [8, 0, 0]].forEach(([ox, oy, bi]) => {
          ctx.save();
          ctx.translate(dx0 + ox, dy0 + oy);
          ctx.rotate(Math.PI / 4);
          ctx.fillStyle = g.bases[bi] ? "#facc15" : "rgba(0,0,0,.45)";
          ctx.fillRect(-3.5, -3.5, 7, 7);
          ctx.strokeStyle = "#fff";
          ctx.lineWidth = 1;
          ctx.strokeRect(-3.5, -3.5, 7, 7);
          ctx.restore();
        });

        // ----- UI: 좌측 하단 S/B/O + 타자 능력치 -----
        const bx = 6;
        const by = H - 98;
        ctx.fillStyle = "rgba(0,0,30,.82)";
        ctx.fillRect(bx, by, 120, 92);
        ctx.strokeStyle = "#3b82f6";
        ctx.lineWidth = 3;
        ctx.strokeRect(bx + 1.5, by + 1.5, 117, 89);
        const rows = [
          ["S", g.count.s, 2, "#facc15"],
          ["B", g.count.b, 3, "#4ade80"],
          ["O", g.count.o, 2, "#ef4444"],
        ];
        rows.forEach(([lab, n, max, col], i) => {
          const yy = by + 18 + i * 15;
          ctx.font = `9px ${PIXEL_FONT}`;
          ctx.fillStyle = "#fff";
          ctx.textAlign = "left";
          ctx.fillText(lab, bx + 9, yy);
          for (let j = 0; j < max; j++) {
            ctx.fillStyle = j < n ? col : "#1f2937";
            ctx.beginPath();
            ctx.arc(bx + 34 + j * 14, yy - 4, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "#000";
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        });
        ctx.font = `6px ${PIXEL_FONT}`;
        ctx.fillStyle = "#facc15";
        ctx.fillText("4 BIG-T", bx + 9, by + 66);
        ctx.fillStyle = "#e5e7eb";
        ctx.fillText(".342  HR 38", bx + 9, by + 80);

        // ----- UI: 우측 하단 ER + 스코어보드 -----
        const sx = W - 98;
        const sy = H - 82;
        outlinedText(ctx, `ER.${g.pitcherER}`, W - 8, sy - 8, 7, "#7dd3fc", "right", 3);
        ctx.fillStyle = "rgba(0,0,0,.85)";
        ctx.fillRect(sx, sy, 92, 76);
        ctx.strokeStyle = "#e5e7eb";
        ctx.lineWidth = 2;
        ctx.strokeRect(sx + 1, sy + 1, 90, 74);
        ctx.font = `8px ${PIXEL_FONT}`;
        ctx.textAlign = "left";
        [["INN", "1", "#facc15"], ["C", String(g.runs), "#f87171"], ["G", "0", "#60a5fa"]].forEach(([a, b, c], i) => {
          const yy = sy + 20 + i * 21;
          ctx.fillStyle = c;
          ctx.fillText(a, sx + 8, yy);
          ctx.fillStyle = "#fff";
          ctx.textAlign = "right";
          ctx.fillText(b, sx + 84, yy);
          ctx.textAlign = "left";
        });
      } else if (g.scene === "field" && g.field) {
        const f = g.field;
        ctx.drawImage(bg.field, 0, 0, W, H);
        // 수비수
        f.fielders.forEach((fd) => {
          const p = fv(fd.x, fd.z);
          drawChibi(ctx, p.x, p.y, "field", fd.moving, g.t, fd.face || 1);
        });
        // 주자
        f.runners.forEach((r) => {
          if (r.gone) return;
          const i0 = Math.floor(Math.min(r.pos, 3.999));
          const k = r.pos - i0;
          const a = BASES[i0];
          const b = BASES[Math.min(4, i0 + 1)];
          const p = fv(lerp(a.X, b.X, k), lerp(a.Z, b.Z, k));
          drawChibi(ctx, p.x, p.y, "bat", r.pos < r.target || (r.out && !f.landed), g.t, b.X - a.X >= 0 ? 1 : -1);
        });
        // 공 (그림자 + 높이)
        const gp = fv(f.ball.X, f.ball.Z);
        const hpx = f.ball.H * 1.6;
        const r = 2.2 + f.ball.H * 0.07;
        ctx.fillStyle = "rgba(0,0,0,.35)";
        ctx.beginPath();
        ctx.ellipse(gp.x, gp.y, 2.5, 1.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.strokeStyle = "#111";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(gp.x, gp.y - hpx, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // 상단 전광판 오버레이
        ctx.fillStyle = "rgba(0,0,0,.7)";
        ctx.fillRect(CX - 92, 8, 184, 46);
        ctx.strokeStyle = "#facc15";
        ctx.lineWidth = 2;
        ctx.strokeRect(CX - 92, 8, 184, 46);
        drawEmblem(ctx, CX - 70, 31, "C");
        drawEmblem(ctx, CX + 70, 31, "G");
        const runsNow = g.runs + f.runners.filter((x) => !x.out && x.pos >= 4).length;
        const scoreTxt = `${runsNow} - 0`;
        ctx.save();
        ctx.font = `20px ${PIXEL_FONT}`;
        ctx.textAlign = "center";
        const sg = ctx.createLinearGradient(0, 18, 0, 44);
        sg.addColorStop(0, "#fff176");
        sg.addColorStop(0.5, "#ffb020");
        sg.addColorStop(1, "#ff5a00");
        ctx.lineWidth = 4;
        ctx.lineJoin = "round";
        ctx.strokeStyle = "#3b0d0d";
        ctx.strokeText(scoreTxt, CX, 42);
        ctx.fillStyle = sg;
        ctx.fillText(scoreTxt, CX, 42);
        ctx.restore();
      }

      // 파티클
      g.particles.forEach((pt) => {
        ctx.globalAlpha = Math.max(0, Math.min(1, pt.life));
        ctx.fillStyle = pt.col;
        const s = pt.size || 2;
        ctx.fillRect(pt.x - s / 2, pt.y - s / 2, s, s);
      });
      ctx.globalAlpha = 1;
      ctx.restore();

      // 번쩍 플래시
      if (g.flash > 0) {
        ctx.fillStyle = `rgba(255,255,255,${Math.min(0.85, g.flash * 5)})`;
        ctx.fillRect(0, 0, W, H);
      }

      // 배너
      if (g.banner && (g.scene === "pitch" || g.scene === "field")) {
        const t = g.banner.t;
        const sc = t < 0.12 ? 0.4 + (t / 0.12) * 0.8 : 1.2 - Math.min(0.2, (t - 0.12) * 0.6);
        ctx.save();
        ctx.translate(CX, g.scene === "field" ? 250 : 236);
        ctx.scale(sc, sc);
        const isHR = g.banner.text.startsWith("HOME");
        outlinedText(ctx, g.banner.text, 0, 0, 15, isHR ? ["#ff3b3b", "#ffe600", "#3bff6b", "#3bd5ff", "#ff3bf5"][Math.floor(now / 80) % 5] : g.banner.color, "center", 5);
        ctx.restore();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 키보드
  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat) return;
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        if (hudRef.current.phase === "playing") swing();
        else startGame();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [swing]);

  const playing = hud.phase === "playing";

  return (
    <div className="w-full flex flex-col ls:flex-row items-center ls:items-stretch justify-center gap-3 ls:gap-3 p-2 sm:p-4 ls:p-2 ls:h-[calc(100dvh-44px)]" style={{ touchAction: "manipulation" }}>
      <div
        className="relative rounded-xl border-4 border-black overflow-hidden w-full max-w-[460px] ls:w-auto ls:max-w-none ls:h-full aspect-[3/4] sm:max-h-[calc(100dvh-230px)] sm:w-auto sm:h-[calc(100dvh-230px)]"
        style={{ boxShadow: "0 0 0 3px #7c3aed, 0 0 30px rgba(249,115,22,.35)" }}
        onPointerDown={(e) => {
          if (playing) {
            e.preventDefault();
            swing();
          }
        }}
      >
        <canvas ref={canvasRef} className="block w-full h-full" style={{ imageRendering: "pixelated" }} />
        <div className="pointer-events-none absolute inset-0" style={{ background: "repeating-linear-gradient(0deg, rgba(0,0,0,.1) 0 1px, transparent 1px 3px)" }} />

        {!playing && (
          <div className="absolute inset-x-0 bottom-[8%] flex flex-col items-center justify-end text-center p-3 gap-2">
            {hud.phase === "over" ? (
              <div className="pixel text-[10px] leading-loose text-white bg-black/75 border-2 border-orange-400 px-4 py-2">
                GAME SET · 3 OUT
                <br />
                RUN {hud.runs} · HIT {hud.hits} · HR {hud.hr}
                <br />
                <span className="text-yellow-300">+{hud.earned} COIN</span>
              </div>
            ) : (
              <div className="text-[12px] text-orange-100 leading-relaxed bg-black/60 rounded px-3 py-2">
                {GAME_COST} 크레딧 · 아웃 3개까지 타격
                <br />
                안타 +{REWARD.single} · 2루타 +{REWARD.double} · 홈런 +{REWARD.homerun}
                <br />
                <span className="text-orange-300/90">불꽃 마구 · 분신 마구 주의!</span>
              </div>
            )}
            <button
              onClick={(e) => {
                e.stopPropagation();
                startGame();
              }}
              className="pixel px-5 py-3 rounded-xl border-4 border-black text-black text-xs sm:text-sm active:translate-y-1"
              style={{ background: "linear-gradient(180deg,#fdba74,#f97316)", boxShadow: "0 5px 0 #000, 0 0 18px #f97316" }}
            >
              <span className="flex items-center gap-2">
                <Play size={16} /> {hud.phase === "over" ? "PLAY AGAIN" : "START"} ({GAME_COST})
              </span>
            </button>
            {notice && <div className="text-[12px] text-red-300 bg-black/70 px-2 rounded">{notice}</div>}
          </div>
        )}
      </div>

      <div className="w-full max-w-[460px] ls:w-[200px] ls:max-w-none flex flex-col gap-2 ls:justify-center">
        <div className="grid grid-cols-3 ls:grid-cols-1 gap-2">
          {[
            ["OUT", `${hud.outs}/3`, "text-red-300"],
            ["RUN / HR", `${hud.runs} / ${hud.hr}`, "text-yellow-300"],
            ["EARNED", `+${hud.earned}`, "text-green-300"],
          ].map(([k, v, c]) => (
            <div key={k} className="bg-black border-2 border-violet-800 rounded px-2 py-1.5 text-center ls:flex ls:justify-between ls:items-center">
              <div className="pixel text-[7px] text-violet-400">{k}</div>
              <div className={`pixel text-xs mt-1 ls:mt-0 ${c}`}>{v}</div>
            </div>
          ))}
        </div>
        <button
          onPointerDown={(e) => {
            e.preventDefault();
            if (playing) swing();
            else startGame();
          }}
          className="pixel w-full rounded-2xl border-4 border-black py-5 ls:py-6 text-lg sm:text-xl text-black active:translate-y-1 active:shadow-none select-none"
          style={{
            background: playing ? "linear-gradient(180deg,#f87171,#dc2626)" : "linear-gradient(180deg,#fdba74,#f97316)",
            boxShadow: `0 7px 0 #000, 0 0 22px ${playing ? "#ef4444" : "#f97316"}`,
          }}
        >
          <span className="flex items-center justify-center gap-2">
            <Zap size={22} /> {playing ? "SWING!" : "START"}
          </span>
        </button>
        <div className="text-center text-[11px] text-zinc-500 ls:hidden">화면 터치 또는 Space 키로도 스윙 · 볼은 치지 말고 골라내기!</div>
        <button
          onClick={() => {
            sfx.click();
            onExit && onExit();
          }}
          className="hidden ls:flex items-center justify-center gap-2 pixel text-[9px] text-pink-300 border-2 border-pink-500 rounded-lg py-2"
        >
          <Home size={14} /> LOBBY
        </button>
      </div>
    </div>
  );
}
