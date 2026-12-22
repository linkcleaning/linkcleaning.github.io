import React, { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUp, Flame, Home, Play } from "lucide-react";
import { sfx } from "../shared/audio";
import { useWallet } from "../shared/wallet";

/* =========================================================
   3호기 MONSTER VOLLEY — 1대1 슬라이딩 배구
   5점 선취승 · 참가비 20 · 승리 +100
   ========================================================= */

const GAME_COST = 20;
const WIN_REWARD = 100;
const WIN_SCORE = 5;

const W = 432;
const H = 304;
const GROUND = 262;
const NET_X = W / 2;
const NET_TOP = 172;
const NET_HW = 4;
const PR = 28; // 몬스터 반지름
const BR = 15; // 공 반지름
const P_GRAV = 0.9;
const JUMP_V = -15.5;
const B_GRAV = 0.42;
const B_MAX = 21;
const STEP = 1 / 60;

const rand = (a, b) => a + Math.random() * (b - a);

function makePlayer(side) {
  return {
    side, // -1 = 왼쪽(플레이어), 1 = 오른쪽(AI)
    x: side < 0 ? 90 : W - 90,
    y: GROUND - PR,
    vy: 0,
    vx: 0,
    facing: side < 0 ? 1 : -1,
    spike: 0,
    slide: 0,
    cool: 0,
    squash: 0,
  };
}

function makeBall(serverSide) {
  return { x: serverSide < 0 ? 90 : W - 90, y: 70, vx: 0, vy: 0, fire: false, spin: 0, trail: [] };
}

// ---------- 그리기 ----------
function drawBeach(ctx, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, 170);
  sky.addColorStop(0, "#38bdf8");
  sky.addColorStop(1, "#bae6fd");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, 170);
  // 해
  ctx.fillStyle = "#fff7ae";
  ctx.beginPath();
  ctx.arc(360, 46, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,247,174,.35)";
  ctx.beginPath();
  ctx.arc(360, 46, 32, 0, Math.PI * 2);
  ctx.fill();
  // 구름
  ctx.fillStyle = "#fff";
  [[(t * 8) % (W + 80) - 40, 40], [((t * 5 + 220) % (W + 80)) - 40, 70]].forEach(([x, y]) => {
    ctx.fillRect(x, y, 44, 8);
    ctx.fillRect(x + 8, y - 6, 26, 6);
  });
  // 바다
  ctx.fillStyle = "#0ea5e9";
  ctx.fillRect(0, 150, W, 34);
  ctx.fillStyle = "#38bdf8";
  for (let i = 0; i < 12; i++) {
    const x = ((i * 47 + t * 20) % (W + 40)) - 20;
    ctx.fillRect(x, 158 + (i % 3) * 8, 18, 2);
  }
  // 모래
  const sand = ctx.createLinearGradient(0, 184, 0, H);
  sand.addColorStop(0, "#fde68a");
  sand.addColorStop(1, "#f59e0b");
  ctx.fillStyle = sand;
  ctx.fillRect(0, 184, W, H - 184);
  ctx.fillStyle = "rgba(180,83,9,.25)";
  for (let i = 0; i < 70; i++) ctx.fillRect((i * 97) % W, 190 + ((i * 53) % (H - 195)), 2, 2);
  // 코트 라인
  ctx.fillStyle = "rgba(255,255,255,.75)";
  ctx.fillRect(0, GROUND, W, 2);
}

function drawNet(ctx) {
  ctx.fillStyle = "#e5e7eb";
  ctx.fillRect(NET_X - NET_HW, NET_TOP, NET_HW * 2, GROUND - NET_TOP);
  ctx.fillStyle = "#9ca3af";
  for (let y = NET_TOP + 6; y < GROUND; y += 8) ctx.fillRect(NET_X - NET_HW, y, NET_HW * 2, 1);
  ctx.fillStyle = "#ef4444";
  ctx.fillRect(NET_X - NET_HW - 1, NET_TOP - 4, NET_HW * 2 + 2, 6);
}

function drawMonster(ctx, p, t, isAI) {
  const onGround = p.y >= GROUND - PR - 0.5;
  // 그림자
  const sh = Math.max(0.4, 1 - (GROUND - PR - p.y) / 200);
  ctx.fillStyle = `rgba(0,0,0,${0.25 * sh})`;
  ctx.beginPath();
  ctx.ellipse(p.x, GROUND + 2, PR * sh, 5 * sh, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(p.x, p.y);
  if (p.slide > 0) {
    ctx.translate(0, PR * 0.45);
    ctx.rotate(p.facing * 1.25);
  }
  const f = p.facing;
  const bob = onGround && !p.slide ? Math.sin(t * 10 + (isAI ? 1 : 0)) * 1.2 : 0;
  const sq = p.squash > 0 ? 1 + p.squash * 0.02 : 1;
  ctx.scale(sq, 1 / sq);
  ctx.translate(0, bob);

  // 더듬이 (끝에 주황 방울)
  const antenna = (dx, phase) => {
    const sway = Math.sin(t * 6 + phase) * 4;
    ctx.strokeStyle = "#a16207";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(dx, -PR * 0.8);
    ctx.quadraticCurveTo(dx + sway * 0.5, -PR - 8, dx + sway, -PR - 16);
    ctx.stroke();
    ctx.fillStyle = "#fb923c";
    ctx.strokeStyle = "#9a3412";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(dx + sway, -PR - 18, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  };
  antenna(-9, 0);
  antenna(9, 1.7);
  // 몸 (말랑한 젤리형)
  ctx.fillStyle = "#fde047";
  ctx.strokeStyle = "#a16207";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-PR, PR * 0.55);
  ctx.quadraticCurveTo(-PR * 1.05, -PR * 0.95, 0, -PR * 0.92);
  ctx.quadraticCurveTo(PR * 1.05, -PR * 0.95, PR, PR * 0.55);
  ctx.quadraticCurveTo(PR * 0.95, PR * 0.95, 0, PR * 0.95);
  ctx.quadraticCurveTo(-PR * 0.95, PR * 0.95, -PR, PR * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // 등 무늬 (주황 점)
  ctx.fillStyle = "#f59e0b";
  [[-f * 16, -6, 4], [-f * 21, 6, 3], [-f * 12, 14, 3.5]].forEach(([x, y, r]) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  });
  // 하이라이트
  ctx.fillStyle = "rgba(255,255,255,.55)";
  ctx.beginPath();
  ctx.ellipse(-f * 8, -PR * 0.6, 7, 4, -0.4 * f, 0, Math.PI * 2);
  ctx.fill();
  // 큰 눈 (바라보는 방향)
  [f * 4, f * 17].forEach((ex) => {
    ctx.fillStyle = "#fff";
    ctx.strokeStyle = "#422006";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(ex, -8, 6, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#1e1b4b";
    ctx.beginPath();
    ctx.arc(ex + f * 2, -7, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.fillRect(ex + f * 2 - 1, -10, 2, 2);
  });
  // 입 (덧니 하나)
  ctx.fillStyle = "#7c2d12";
  ctx.beginPath();
  ctx.moveTo(f * 3, 5);
  ctx.quadraticCurveTo(f * 11, 15, f * 20, 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.fillRect(f * 9 - 1.5, 5, 3, 3.5);
  // 팔 (스파이크 시 위로)
  ctx.fillStyle = "#facc15";
  if (p.spike > 0) {
    ctx.save();
    ctx.translate(f * 18, -14);
    ctx.rotate(f * -0.9);
    ctx.fillRect(-3, -16, 7, 16);
    ctx.restore();
  } else {
    ctx.fillRect(f * 16 - 3, 6, 7, 6);
  }
  // 발
  ctx.fillStyle = "#fb923c";
  ctx.beginPath();
  ctx.ellipse(-10, PR * 0.9, 7, 4, 0, 0, Math.PI * 2);
  ctx.ellipse(10, PR * 0.9, 7, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // AI 표시 머리띠
  if (isAI) {
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(-PR * 0.78, -PR * 0.62, PR * 1.56, 4);
  } else {
    ctx.fillStyle = "#2563eb";
    ctx.fillRect(-PR * 0.78, -PR * 0.62, PR * 1.56, 4);
  }
  ctx.restore();
}

function drawBall(ctx, b) {
  // 그림자
  const h = GROUND - b.y;
  const s = Math.max(0.3, 1 - h / 260);
  ctx.fillStyle = `rgba(0,0,0,${0.2 * s})`;
  ctx.beginPath();
  ctx.ellipse(b.x, GROUND + 2, BR * s, 4 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  // 잔상 (불꽃)
  b.trail.forEach((tp, i) => {
    const k = (i + 1) / b.trail.length;
    if (b.fire) {
      ctx.fillStyle = `rgba(255,${Math.round(80 + 140 * k)},0,${0.55 * k})`;
      ctx.beginPath();
      ctx.arc(tp.x, tp.y, BR * (0.5 + 0.6 * k), 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = `rgba(255,255,255,${0.18 * k})`;
      ctx.beginPath();
      ctx.arc(tp.x, tp.y, BR * 0.8 * k, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.spin);
  if (b.fire) {
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, BR * 2);
    g.addColorStop(0, "rgba(255,240,150,.9)");
    g.addColorStop(1, "rgba(255,80,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, BR * 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#1f2937";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, BR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "#ef4444";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(-BR * 0.9, 0, BR * 0.95, -0.9, 0.9);
  ctx.stroke();
  ctx.strokeStyle = "#2563eb";
  ctx.beginPath();
  ctx.arc(BR * 0.9, 0, BR * 0.95, Math.PI - 0.9, Math.PI + 0.9);
  ctx.stroke();
  ctx.restore();
}

// =========================================================
export default function MonsterVolley({ onExit }) {
  const wallet = useWallet();
  const walletRef = useRef(wallet);
  walletRef.current = wallet;

  const canvasRef = useRef(null);
  const input = useRef({ left: false, right: false, up: false, down: false, jumpPress: false, spikePress: false });
  const G = useRef(null);
  const [hud, setHud] = useState({ phase: "ready", p: 0, ai: 0, result: null });
  const hudRef = useRef(hud);
  const pushHud = (patch) => {
    hudRef.current = { ...hudRef.current, ...patch };
    setHud(hudRef.current);
  };
  const [notice, setNotice] = useState("");

  const newRally = (serverSide) => {
    const g = G.current;
    g.p1 = makePlayer(-1);
    g.p2 = makePlayer(1);
    g.ball = makeBall(serverSide);
    g.state = "ready";
    g.timer = 1.0;
    g.msg = "READY";
  };

  const resetGame = () => {
    G.current = { p1: null, p2: null, ball: null, state: "idle", timer: 0, msg: "", shake: 0, particles: [], t: 0, acc: 0 };
    newRally(-1);
    G.current.state = "idle";
  };
  if (!G.current) resetGame();
  if (typeof window !== "undefined") window.__volley = G;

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
    newRally(-1);
    pushHud({ phase: "playing", p: 0, ai: 0, result: null });
  };

  // ---------- 물리 한 스텝 (1/60초) ----------
  const stepPlayer = (p, ctl) => {
    const onGround = p.y >= GROUND - PR - 0.01;
    if (p.cool > 0) p.cool--;
    if (p.squash > 0) p.squash--;
    if (p.spike > 0) p.spike--;
    if (p.slide > 0) {
      p.slide--;
      p.x += p.vx;
      p.vx *= 0.93;
    } else {
      let dir = 0;
      if (ctl.left) dir -= 1;
      if (ctl.right) dir += 1;
      p.x += dir * (ctl.speed || 6);
      if (dir) p.facing = dir;
      if (ctl.jump && onGround) {
        p.vy = JUMP_V;
        sfx.jump();
      }
      if (ctl.spike) {
        if (!onGround) {
          p.spike = 14;
        } else {
          // 슬라이딩(다이빙 리시브)
          const d = dir || p.facing;
          p.facing = d;
          p.slide = 26;
          p.vx = d * 9;
          sfx.slide();
        }
      }
    }
    // 중력
    p.vy += P_GRAV;
    p.y += p.vy;
    if (p.y >= GROUND - PR) {
      if (p.vy > 4) p.squash = 6;
      p.y = GROUND - PR;
      p.vy = 0;
    }
    // 코트 범위
    const minX = p.side < 0 ? PR : NET_X + NET_HW + PR;
    const maxX = p.side < 0 ? NET_X - NET_HW - PR : W - PR;
    p.x = Math.max(minX, Math.min(maxX, p.x));
    if (p.slide === 0 && p.side > 0 && !ctl.left && !ctl.right) p.facing = -1;
    if (p.slide === 0 && p.side < 0 && !ctl.left && !ctl.right) p.facing = 1;
  };

  const collide = (p, ctl) => {
    const g = G.current;
    const b = g.ball;
    const hx = p.x;
    const hy = p.slide > 0 ? p.y + PR * 0.3 : p.y - 4;
    const dx = b.x - hx;
    const dy = b.y - hy;
    const dist = Math.hypot(dx, dy);
    if (dist >= PR + BR || p.cool > 0) return;
    const nx = dx / (dist || 1);
    const ny = dy / (dist || 1);
    const onGround = p.y >= GROUND - PR - 0.01;
    const toward = -p.side; // 상대 코트 방향
    if (p.spike > 0 && !onGround) {
      // 강스파이크!
      b.vx = toward * rand(15, 18);
      b.vy = ctl.up ? -5 : ctl.down ? 11 : rand(5, 8);
      if (b.y > NET_TOP - 10) b.vy = Math.min(b.vy, 2) - 6; // 너무 낮으면 넘길 수 있게
      b.fire = true;
      p.spike = 0;
      g.shake = 0.25;
      sfx.spike();
      for (let i = 0; i < 18; i++)
        g.particles.push({ x: b.x, y: b.y, vx: rand(-4, 4), vy: rand(-4, 4), life: 1, col: Math.random() < 0.5 ? "#ff7a00" : "#ffe14d" });
    } else if (p.slide > 0) {
      b.vx = toward * rand(1.5, 3.5);
      b.vy = -12.5;
      b.fire = false;
      sfx.bump();
    } else {
      // 머리 각도에 따라 포물선
      const speed = Math.max(10.5, Math.min(14, Math.hypot(b.vx, b.vy) * 0.7 + 6));
      b.vx = nx * speed + toward * 1.6;
      b.vy = Math.min(-7.5, ny * speed - 3);
      b.fire = false;
      sfx.bump();
    }
    b.x = hx + nx * (PR + BR + 1);
    b.y = hy + ny * (PR + BR + 1);
    p.cool = 8;
  };

  // AI 판단
  const aiControl = (p) => {
    const g = G.current;
    const b = g.ball;
    // 낙하 지점 예측
    let x = b.x;
    let y = b.y;
    let vx = b.vx;
    let vy = b.vy;
    for (let i = 0; i < 240 && y < GROUND - PR * 2.2; i++) {
      vy += B_GRAV;
      x += vx;
      y += vy;
      if (x < BR) {
        x = BR;
        vx = Math.abs(vx);
      } else if (x > W - BR) {
        x = W - BR;
        vx = -Math.abs(vx);
      }
    }
    const ballMine = x > NET_X;
    const target = ballMine ? x + 13 : W - 110;
    const diff = target - p.x;
    const ctl = { left: diff < -5, right: diff > 5, jump: false, spike: false, speed: 5.2, up: false, down: Math.random() < 0.5 };
    const onGround = p.y >= GROUND - PR - 0.01;
    const dxb = Math.abs(b.x - p.x);
    if (onGround && b.x > NET_X && dxb < 45 && b.y < p.y - 70 && b.y > p.y - 170 && b.vy > -2 && Math.random() < 0.09) ctl.jump = true;
    if (!onGround && p.spike === 0 && Math.hypot(b.x - p.x, b.y - p.y) < 75 && b.y < p.y && Math.random() < 0.18) ctl.spike = true;
    // 급할 때 다이빙
    if (onGround && ballMine && Math.abs(diff) > 55 && b.vy > 3 && y - b.y < 120 && Math.random() < 0.05) {
      ctl.spike = true;
      ctl.left = diff < 0;
      ctl.right = diff > 0;
    }
    return ctl;
  };

  const step = () => {
    const g = G.current;
    g.t += STEP;
    if (g.shake > 0) g.shake = Math.max(0, g.shake - STEP);
    g.particles = g.particles.filter((pt) => {
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.vy += 0.15;
      pt.life -= 0.04;
      return pt.life > 0;
    });
    const inp = input.current;
    const humanCtl = {
      left: inp.left,
      right: inp.right,
      up: inp.up,
      down: inp.down,
      jump: inp.jumpPress || inp.up,
      spike: inp.spikePress,
    };
    inp.jumpPress = false;
    inp.spikePress = false;

    if (g.state === "idle") return;
    if (g.state === "ready" || g.state === "point" || g.state === "over") {
      g.timer -= STEP;
      if (g.state !== "over") {
        stepPlayer(g.p1, g.state === "ready" ? humanCtl : {});
        stepPlayer(g.p2, {});
      }
      if (g.state === "point") {
        const b = g.ball;
        b.vy += B_GRAV;
        b.y = Math.min(GROUND - BR, b.y + b.vy);
        b.vx *= 0.9;
        b.x += b.vx;
      }
      if (g.timer <= 0) {
        if (g.state === "ready") {
          g.state = "play";
          g.msg = "";
        } else if (g.state === "point") {
          const h = hudRef.current;
          if (h.p >= WIN_SCORE || h.ai >= WIN_SCORE) {
            const win = h.p >= WIN_SCORE;
            g.state = "over";
            g.msg = win ? "YOU WIN!" : "YOU LOSE";
            if (win) {
              walletRef.current.add(WIN_REWARD);
              sfx.victory();
            } else sfx.gameOver();
            pushHud({ phase: "over", result: win ? "win" : "lose" });
          } else {
            newRally(g.lastScorer);
          }
        }
      }
      return;
    }

    // 플레이 중
    stepPlayer(g.p1, humanCtl);
    const aiCtl = aiControl(g.p2);
    stepPlayer(g.p2, aiCtl);

    const b = g.ball;
    b.vy += B_GRAV;
    const sp = Math.hypot(b.vx, b.vy);
    if (sp > B_MAX) {
      b.vx *= B_MAX / sp;
      b.vy *= B_MAX / sp;
    }
    b.x += b.vx;
    b.y += b.vy;
    b.spin += b.vx * 0.05;
    b.trail.push({ x: b.x, y: b.y });
    if (b.trail.length > (b.fire ? 10 : 5)) b.trail.shift();
    if (b.fire && Math.random() < 0.8)
      g.particles.push({ x: b.x + rand(-5, 5), y: b.y + rand(-5, 5), vx: rand(-1, 1), vy: rand(-2, 0), life: 0.6, col: Math.random() < 0.5 ? "#ff5a1f" : "#ffd23f" });

    // 벽 / 천장
    if (b.x < BR) {
      b.x = BR;
      b.vx = Math.abs(b.vx) * 0.9;
    } else if (b.x > W - BR) {
      b.x = W - BR;
      b.vx = -Math.abs(b.vx) * 0.9;
    }
    if (b.y < BR) {
      b.y = BR;
      b.vy = Math.abs(b.vy) * 0.6;
    }
    // 네트
    if (Math.abs(b.x - NET_X) < BR + NET_HW && b.y > NET_TOP - BR) {
      if (b.y < NET_TOP + 2 && b.vy > 0) {
        b.y = NET_TOP - BR;
        b.vy = -Math.abs(b.vy) * 0.75;
        b.vx += b.x < NET_X ? -0.8 : 0.8;
      } else {
        const s = b.x < NET_X ? -1 : 1;
        b.x = NET_X + s * (BR + NET_HW + 0.5);
        b.vx = s * Math.abs(b.vx) * 0.7;
      }
      b.fire = false;
    }
    collide(g.p1, humanCtl);
    collide(g.p2, aiCtl);

    // 바닥 → 득점
    if (b.y >= GROUND - BR) {
      b.y = GROUND - BR;
      b.vy = -Math.abs(b.vy) * 0.35;
      const leftLanded = b.x < NET_X;
      g.lastScorer = leftLanded ? 1 : -1;
      g.state = "point";
      g.timer = 1.4;
      g.shake = b.fire ? 0.35 : 0.12;
      for (let i = 0; i < 14; i++) g.particles.push({ x: b.x, y: GROUND, vx: rand(-3, 3), vy: rand(-4, -1), life: 1, col: "#fcd34d" });
      sfx.whistle();
      const h = hudRef.current;
      if (leftLanded) {
        pushHud({ ai: h.ai + 1 });
        g.msg = "AI POINT";
        setTimeout(() => sfx.pointLose(), 350);
      } else {
        pushHud({ p: h.p + 1 });
        g.msg = "NICE!";
        setTimeout(() => sfx.pointGet(), 350);
      }
      b.fire = false;
    }
  };

  // ---------- 루프 ----------
  useEffect(() => {
    const canvas = canvasRef.current;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext("2d");
    let raf;
    let last = performance.now();
    const loop = (now) => {
      const g = G.current;
      g.acc += Math.min(0.1, (now - last) / 1000);
      last = now;
      while (g.acc >= STEP) {
        step();
        g.acc -= STEP;
      }
      // 그리기
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.save();
      if (g.shake > 0) ctx.translate(rand(-1, 1) * g.shake * 24, rand(-1, 1) * g.shake * 24);
      drawBeach(ctx, g.t);
      drawNet(ctx);
      drawMonster(ctx, g.p1, g.t, false);
      drawMonster(ctx, g.p2, g.t, true);
      drawBall(ctx, g.ball);
      g.particles.forEach((pt) => {
        ctx.globalAlpha = Math.max(0, pt.life);
        ctx.fillStyle = pt.col;
        ctx.fillRect(pt.x - 2, pt.y - 2, 4, 4);
      });
      ctx.globalAlpha = 1;
      ctx.restore();

      // 점수판
      const h = hudRef.current;
      ctx.textAlign = "center";
      ctx.font = "26px 'Press Start 2P', monospace";
      ctx.lineWidth = 5;
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#1e3a8a";
      ctx.fillStyle = "#fff";
      ctx.strokeText(String(h.p), 40, 42);
      ctx.fillText(String(h.p), 40, 42);
      ctx.strokeStyle = "#7f1d1d";
      ctx.strokeText(String(h.ai), W - 40, 42);
      ctx.fillText(String(h.ai), W - 40, 42);
      ctx.font = "7px 'Press Start 2P', monospace";
      ctx.fillStyle = "#1e3a8a";
      ctx.fillText("YOU", 40, 56);
      ctx.fillStyle = "#7f1d1d";
      ctx.fillText("CPU", W - 40, 56);
      ctx.fillStyle = "rgba(0,0,0,.35)";
      ctx.fillText(`FIRST TO ${WIN_SCORE}`, W / 2, 14);

      if (g.msg && g.state !== "idle") {
        ctx.font = "20px 'Press Start 2P', monospace";
        ctx.lineWidth = 6;
        ctx.strokeStyle = "#000";
        ctx.strokeText(g.msg, W / 2, 112);
        ctx.fillStyle = g.msg === "YOU WIN!" || g.msg === "NICE!" ? ["#ffe600", "#ff3bf5", "#3bd5ff"][Math.floor(now / 120) % 3] : g.msg === "READY" ? "#fff" : "#fca5a5";
        ctx.fillText(g.msg, W / 2, 112);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---------- 키보드 ----------
  useEffect(() => {
    const down = (e) => {
      const i = input.current;
      const k = e.key;
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(k)) e.preventDefault();
      if (k === "ArrowLeft" || k === "a") i.left = true;
      if (k === "ArrowRight" || k === "d") i.right = true;
      if (k === "ArrowDown" || k === "s") i.down = true;
      if (e.repeat) return;
      if (k === "ArrowUp" || k === "w") i.jumpPress = true;
      if (k === " " || k === "Enter") {
        if (hudRef.current.phase !== "playing") startGame();
        else i.spikePress = true;
      }
    };
    const up = (e) => {
      const i = input.current;
      const k = e.key;
      if (k === "ArrowLeft" || k === "a") i.left = false;
      if (k === "ArrowRight" || k === "d") i.right = false;
      if (k === "ArrowDown" || k === "s") i.down = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---------- 터치 버튼 ----------
  const hold = (key) => ({
    onPointerDown: (e) => {
      e.preventDefault();
      sfx.init();
      e.currentTarget.setPointerCapture && e.currentTarget.setPointerCapture(e.pointerId);
      input.current[key] = true;
    },
    onPointerUp: () => (input.current[key] = false),
    onPointerCancel: () => (input.current[key] = false),
    onPointerLeave: () => (input.current[key] = false),
    onContextMenu: (e) => e.preventDefault(),
  });
  const press = (key) => ({
    onPointerDown: (e) => {
      e.preventDefault();
      sfx.init();
      input.current[key] = true;
    },
    onContextMenu: (e) => e.preventDefault(),
  });

  const playing = hud.phase === "playing";
  const btn = "pixel select-none rounded-2xl border-4 border-black text-black flex items-center justify-center gap-1 active:translate-y-1 active:shadow-none";

  const leftPad = (
    <div className="flex gap-2 ls:flex-col">
      <button {...hold("left")} className={`${btn} w-16 h-16 ls:w-[17dvh] ls:h-[17dvh] sm:w-20 sm:h-20`} style={{ background: "#38bdf8", boxShadow: "0 5px 0 #000" }} aria-label="왼쪽">
        <ArrowLeft size={26} />
      </button>
      <button {...hold("right")} className={`${btn} w-16 h-16 ls:w-[17dvh] ls:h-[17dvh] sm:w-20 sm:h-20`} style={{ background: "#38bdf8", boxShadow: "0 5px 0 #000" }} aria-label="오른쪽">
        <ArrowRight size={26} />
      </button>
    </div>
  );
  const rightPad = (
    <div className="flex gap-2 ls:flex-col">
      <button {...press("jumpPress")} className={`${btn} w-16 h-16 ls:w-[17dvh] ls:h-[17dvh] sm:w-20 sm:h-20 text-[8px] flex-col`} style={{ background: "#4ade80", boxShadow: "0 5px 0 #000" }}>
        <ArrowUp size={22} />
        JUMP
      </button>
      <button {...press("spikePress")} className={`${btn} w-16 h-16 ls:w-[17dvh] ls:h-[17dvh] sm:w-20 sm:h-20 text-[7px] flex-col`} style={{ background: "#fb923c", boxShadow: "0 5px 0 #000" }}>
        <Flame size={22} />
        SPIKE
      </button>
    </div>
  );

  return (
    <div className="w-full flex flex-col ls:flex-row items-center justify-center gap-3 p-2 sm:p-4 ls:p-2 ls:h-[calc(100dvh-44px)]" style={{ touchAction: "none" }}>
      <div className="hidden ls:flex flex-col items-center gap-2">
        {leftPad}
        <button onClick={() => { sfx.click(); onExit && onExit(); }} className="pixel text-[8px] text-pink-300 border-2 border-pink-500 rounded-lg px-2 py-1.5 flex items-center gap-1">
          <Home size={12} /> LOBBY
        </button>
      </div>

      <div
        className="relative rounded-xl border-4 border-black overflow-hidden w-full max-w-[720px] ls:w-auto ls:max-w-none ls:h-full aspect-[432/304]"
        style={{ boxShadow: "0 0 0 3px #b45309, 0 0 30px rgba(251,191,36,.35)" }}
      >
        <canvas ref={canvasRef} className="block w-full h-full" />
        <div className="pointer-events-none absolute inset-0" style={{ background: "repeating-linear-gradient(0deg, rgba(0,0,0,.08) 0 1px, transparent 1px 3px)" }} />
        {!playing && (
          <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center text-center p-3 gap-2">
            <div className="pixel text-base sm:text-2xl text-yellow-300" style={{ textShadow: "0 0 10px #facc15, 3px 3px 0 #000" }}>
              MONSTER VOLLEY
            </div>
            {hud.phase === "over" ? (
              <div className={`pixel text-sm ${hud.result === "win" ? "text-yellow-300" : "text-red-300"}`}>
                {hud.result === "win" ? `YOU WIN!  +${WIN_REWARD} COIN` : "YOU LOSE..."} ({hud.p} : {hud.ai})
              </div>
            ) : (
              <div className="text-[12px] text-amber-100 leading-relaxed">
                {GAME_COST} 크레딧 · {WIN_SCORE}점 선취승 · 승리 시 +{WIN_REWARD}
                <br />
                점프 중 SPIKE = 불꽃 강스파이크 · 땅에서 SPIKE = 슬라이딩
              </div>
            )}
            <button
              onClick={startGame}
              className="pixel mt-1 px-5 py-3 rounded-xl border-4 border-black text-black text-xs active:translate-y-1"
              style={{ background: "#facc15", boxShadow: "0 5px 0 #000, 0 0 18px #facc15" }}
            >
              <span className="flex items-center gap-2">
                <Play size={16} /> {hud.phase === "over" ? "REMATCH" : "START"} ({GAME_COST})
              </span>
            </button>
            {notice && <div className="text-[12px] text-red-300">{notice}</div>}
          </div>
        )}
      </div>

      <div className="hidden ls:flex flex-col items-center gap-2">{rightPad}</div>

      {/* 세로 화면 조작부 */}
      <div className="w-full max-w-[720px] flex items-center justify-between ls:hidden px-1">
        {leftPad}
        {rightPad}
      </div>
      <div className="text-center text-[11px] text-zinc-500 ls:hidden">키보드: ← → 이동 · ↑ 점프 · Space 스파이크/슬라이딩</div>
    </div>
  );
}
