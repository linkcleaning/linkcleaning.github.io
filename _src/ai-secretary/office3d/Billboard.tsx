import { useEffect, useRef } from 'react'

/* 모서리 곡면 3D 전광판 — 명동식 미디어아트. 사옥 그림의 검은 화면(두 면)에 맞춰 비틀어 그림.
   5장면 × 3.8초 무한 반복: 고래 3D → EK GROUP → 황금 용 3D → 링크클린 → 이케이클린 */
const L = { tl: [14.6, 22.9], tr: [50, 30.4], br: [50, 41.2], bl: [14.6, 33.9] }
const R = { tl: [50, 30.4], tr: [85.4, 22.9], br: [85.4, 33.9], bl: [50, 41.2] }
const SW = 1000, SH = 320, DUR = 3.8, FADE = 0.8, N = 5
const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) }
const ease = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : 1 - Math.pow(1 - x, 3))
const back = (x: number) => { x = Math.max(0, Math.min(1, x)); const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2) }
type C = CanvasRenderingContext2D

function star(s: C, x: number, y: number, r: number) { s.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? r * 0.28 : r; s.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) } s.closePath(); s.fill() }
function bigText(s: C, text: string, x: number, y: number, size: number, fill: string | CanvasGradient, glow: string) {
  s.save(); s.textAlign = 'center'; s.textBaseline = 'middle'; s.font = `900 ${size}px Pretendard, system-ui, sans-serif`
  s.shadowColor = glow; s.shadowBlur = size * 0.35; s.fillStyle = fill; s.fillText(text, x, y); s.shadowBlur = 0; s.fillText(text, x, y); s.restore()
}

export default function Billboard({ imgBase }: { imgBase: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const cv = ref.current!; const ctx = cv.getContext('2d')!
    const mk = () => { const c = document.createElement('canvas'); c.width = SW; c.height = SH; return [c, c.getContext('2d')!] as const }
    const [strip, st] = mk(), [bufA, a] = mk(), [bufB, b] = mk()
    const img = (n: string) => { const i = new Image(); i.src = imgBase + n; return i }
    const emblem = img('bb-ek-emblem.png'), lcLogo = img('bb-linkclean.png'), whale = img('bb-whale.jpg'), dragon = img('bb-dragon.jpg')
    let raf = 0, w = 0, h = 0; const t0 = performance.now()
    const resize = () => { const r = cv.getBoundingClientRect(); const d = Math.min(devicePixelRatio || 1, 2); w = r.width; h = r.height; cv.width = w * d; cv.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0) }
    const ro = new ResizeObserver(resize); ro.observe(cv); resize()
    let seen = true; const io = new IntersectionObserver((es) => { seen = es[0].isIntersecting }); io.observe(cv) // 화면에 없으면 멈춤(배터리)
    const P = (p: number[]) => [p[0] / 100 * w, p[1] / 100 * h]

    /* ── 장면들: s=그릴 곳, u=장면 안 시간(초), T=전체 시간 ── */
    const scenes: ((s: C, u: number, T: number) => void)[] = [
      // 일반 3D 광고 ① 고래 (꽉 차게, 천천히 다가가는 줌)
      (s, u) => { const im = whale; s.fillStyle = '#081426'; s.fillRect(0, 0, SW, SH)
        if (im.complete && im.naturalWidth) { const z = 1 + 0.09 * (u / DUR), dx = -1 * (u / DUR) * 40; s.drawImage(im, SW / 2 - SW * z / 2 + dx, SH / 2 - SH * z / 2, SW * z, SH * z) } },
      // ② EK GROUP 메인 (네이비/골드)
      (s, u) => {
        const g = s.createRadialGradient(500, 160, 20, 500, 160, 620); g.addColorStop(0, '#1C2B5A'); g.addColorStop(1, '#070B1C'); s.fillStyle = g; s.fillRect(0, 0, SW, SH)
        for (let i = 0; i < 70; i++) { const x = hash(i) * SW, y = (hash(i + 3) * SH - u * 40 * (0.5 + hash(i + 7))) % SH; s.globalAlpha = 0.3 + 0.7 * Math.abs(Math.sin(u * 4 + i)); s.fillStyle = '#FFD98A'; star(s, x, y < 0 ? y + SH : y, 2 + hash(i + 1) * 4) }
        s.globalAlpha = 1
        const k = back(u / 1.1), spin = Math.cos((1 - ease(u / 1.4)) * Math.PI * 3) // 회전하며 등장
        const gold = s.createLinearGradient(0, 90, 0, 230); gold.addColorStop(0, '#FFF6D0'); gold.addColorStop(.5, '#F2B233'); gold.addColorStop(1, '#A9630E')
        s.save(); s.translate(500, 150); s.scale(Math.max(0.02, Math.abs(spin)) * k, k)
        s.strokeStyle = gold; s.lineWidth = 9; s.beginPath(); s.arc(-255, 0, 62, 0.35, Math.PI * 2 - 0.35); s.stroke()
        bigText(s, 'EK', -255, 4, 64, gold, 'rgba(255,200,90,.8)'); bigText(s, 'GROUP', 95, 4, 118, gold, 'rgba(255,200,90,.8)'); s.restore()
        // 라이트 스윕
        const sx = -300 + ((u - 0.9) / 1.6) * 1700; if (u > 0.9) { s.save(); s.globalCompositeOperation = 'lighter'; const lg = s.createLinearGradient(sx - 70, 0, sx + 70, 0); lg.addColorStop(0, 'rgba(255,240,200,0)'); lg.addColorStop(.5, 'rgba(255,240,200,.55)'); lg.addColorStop(1, 'rgba(255,240,200,0)'); s.fillStyle = lg; s.transform(1, 0, -0.5, 1, 80, 0); s.fillRect(sx - 70, 0, 140, SH); s.restore() }
        s.globalAlpha = ease((u - 1.3) / 0.6); s.textAlign = 'center'; s.font = '700 30px Pretendard, system-ui, sans-serif'; s.fillStyle = '#F5DDB0'; s.fillText('깨끗함을 잇는 사람들', 500, 268); s.globalAlpha = 1
      },
      // 일반 3D 광고 ② 황금 용 (꽉 차게, 천천히 다가가는 줌)
      (s, u) => { const im = dragon; s.fillStyle = '#081426'; s.fillRect(0, 0, SW, SH)
        if (im.complete && im.naturalWidth) { const z = 1 + 0.09 * (u / DUR), dx = 1 * (u / DUR) * 40; s.drawImage(im, SW / 2 - SW * z / 2 + dx, SH / 2 - SH * z / 2, SW * z, SH * z) } },
      // ④ 링크클린 (민트/그린 + 비눗방울)
      (s, u) => {
        const g = s.createLinearGradient(0, 0, SW, SH); g.addColorStop(0, '#B8F2DC'); g.addColorStop(1, '#3FBF8F'); s.fillStyle = g; s.fillRect(0, 0, SW, SH)
        for (let i = 0; i < 38; i++) { const r = 8 + hash(i) * 30, x = hash(i + 5) * SW + Math.sin(u * 2 + i) * 14, y = SH + r - ((u * (70 + hash(i + 2) * 110) + hash(i + 8) * 200) % (SH + r * 2))
          const bg = s.createRadialGradient(x - r * .35, y - r * .35, 1, x, y, r); bg.addColorStop(0, 'rgba(255,255,255,.9)'); bg.addColorStop(.55, 'rgba(255,255,255,.08)'); bg.addColorStop(.85, 'rgba(180,255,240,.35)'); bg.addColorStop(1, 'rgba(255,200,255,.55)')
          s.fillStyle = bg; s.beginPath(); s.arc(x, y, r, 0, 7); s.fill() }
        const k = back(u / 0.9), k2 = back((u - 0.35) / 0.9)
        if (lcLogo.complete && lcLogo.naturalWidth) { s.save(); s.translate(250, 160); s.rotate((1 - ease(u / 1)) * -0.5 + Math.sin(u * 2.4) * 0.03); s.scale(k, k); s.shadowColor = 'rgba(0,80,50,.45)'; s.shadowBlur = 30; s.shadowOffsetY = 10; s.fillStyle = '#FFFFFF'; s.beginPath(); s.arc(0, 0, 128, 0, 7); s.fill(); s.shadowColor = 'transparent'; s.drawImage(lcLogo, -140, -140, 280, 280); s.restore() }
        s.save(); s.translate(720, 135); s.scale(k2, k2); bigText(s, '링크클린', 0, 0, 112, '#FFFFFF', 'rgba(0,110,70,.55)'); s.restore()
        s.globalAlpha = ease((u - 1.0) / 0.5); s.textAlign = 'center'; s.font = '700 30px Pretendard, system-ui, sans-serif'; s.fillStyle = '#0B5B40'; s.fillText('제주 입주·상가·특수청소', 720, 235); s.globalAlpha = 1
      },
      // ⑤ 이케이클린 (화이트/블루 + 스파클)
      (s, u) => {
        const g = s.createLinearGradient(0, 0, 0, SH); g.addColorStop(0, '#FFFFFF'); g.addColorStop(1, '#D6E9FF'); s.fillStyle = g; s.fillRect(0, 0, SW, SH)
        s.fillStyle = 'rgba(80,150,255,.9)'; for (let i = 0; i < 26; i++) { const tw = Math.max(0, Math.sin(u * 4 + i * 1.7)); star(s, hash(i + 70) * SW, hash(i + 80) * SH, 3 + tw * 11) }
        const x = 500 + (1 - ease(u / 1)) * 380 - ease((u - 3.1) / 0.7) * 380 // 매끄럽게 지나감
        if (emblem.complete && emblem.naturalWidth) { s.save(); s.shadowColor = 'rgba(40,90,200,.35)'; s.shadowBlur = 30; s.drawImage(emblem, x - 330, 45, 190, 190); s.restore() }
        bigText(s, '이케이클린', x + 95, 130, 100, '#1C3F8F', 'rgba(120,180,255,.6)')
        s.textAlign = 'center'; s.font = '700 28px Pretendard, system-ui, sans-serif'; s.fillStyle = '#35609F'; s.fillText('관공서·기업 청소 전문 여성기업', x + 95, 222)
      },
    ]

    const sprite = (im: HTMLImageElement, x: number, yFoot: number, hh: number, rot = 0) => {
      if (!im.complete || !im.naturalWidth) return; const ww = hh * im.naturalWidth / im.naturalHeight
      ctx.save(); ctx.translate(x, yFoot); ctx.rotate(rot); ctx.drawImage(im, -ww / 2, -hh, ww, hh); ctx.restore()
    }
    /* 곡면: 모서리를 둥글게 휘어 지나가는 곡선 (각 없음) */
    const bend = (u: number, K: number) => { const s2 = 2 * u - 1, g0 = Math.hypot(1, K); return (g0 - Math.hypot(s2, K)) / (g0 - K) }
    // 위 테두리는 액자 모서리를 따라 살짝만, 아래는 액자처럼 크게 둥글게
    const edge = (u: number) => ({ x: L.tl[0] + (R.tr[0] - L.tl[0]) * u, yt: L.tl[1] + (L.tr[1] - L.tl[1]) * bend(u, 0.07), yb: L.bl[1] + (L.br[1] - L.bl[1]) * bend(u, 0.24) })
    const NC = 140
    const curvePath = () => { ctx.beginPath(); for (let i = 0; i <= NC; i++) { const e = edge(i / NC), p = P([e.x, e.yt]); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]) } for (let i = NC; i >= 0; i--) { const e = edge(i / NC), p = P([e.x, e.yb]); ctx.lineTo(p[0], p[1]) } ctx.closePath() }
    const surface = () => {
      ctx.save(); curvePath(); ctx.clip()
      for (let i = 0; i < NC; i++) {
        const a = edge(i / NC), b = edge((i + 1) / NC)
        const tl = P([a.x, a.yt]), tr = P([b.x, b.yt]), bl = P([a.x, a.yb])
        const sw = SW / NC
        ctx.save(); ctx.transform((tr[0] - tl[0]) / sw, (tr[1] - tl[1]) / sw, (bl[0] - tl[0]) / SH, (bl[1] - tl[1]) / SH, tl[0], tl[1])
        const ew = Math.min(sw + 2, SW - i * sw); ctx.drawImage(strip, i * sw, 0, ew, SH, 0, 0, ew, SH); ctx.restore()
      }
      // 곡면 빛: 가운데 휘는 곳이 살짝 밝고 양끝은 어둡게 + 위쪽 유리 반사
      const l = P([L.tl[0], 0])[0], r = P([R.tr[0], 0])[0]
      const sg = ctx.createLinearGradient(l, 0, r, 0); sg.addColorStop(0, 'rgba(0,0,0,.22)'); sg.addColorStop(.42, 'rgba(255,255,255,0)'); sg.addColorStop(.5, 'rgba(255,255,255,.08)'); sg.addColorStop(.58, 'rgba(255,255,255,0)'); sg.addColorStop(1, 'rgba(0,0,0,.22)')
      ctx.fillStyle = sg; ctx.fillRect(0, 0, w, h)
      const top = P([50, L.tl[1]])[1], bot = P([50, L.br[1]])[1]
      const vg = ctx.createLinearGradient(0, top, 0, bot); vg.addColorStop(0, 'rgba(255,255,255,.10)'); vg.addColorStop(.3, 'rgba(255,255,255,0)'); vg.addColorStop(1, 'rgba(0,0,0,.16)')
      ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h); ctx.restore()
    }
    const face = (q: typeof L, sx: number) => {
      const tl = P(q.tl), tr = P(q.tr), bl = P(q.bl), br = P(q.br)
      ctx.save(); ctx.beginPath(); ctx.moveTo(tl[0], tl[1]); ctx.lineTo(tr[0], tr[1]); ctx.lineTo(br[0], br[1]); ctx.lineTo(bl[0], bl[1]); ctx.closePath(); ctx.clip()
      ctx.transform((tr[0] - tl[0]) / 500, (tr[1] - tl[1]) / 500, (bl[0] - tl[0]) / SH, (bl[1] - tl[1]) / SH, tl[0], tl[1])
      ctx.drawImage(strip, sx, 0, 500, SH, 0, 0, 500, SH); ctx.restore()
    }
    const glowEdge = (T: number) => { // 곡면 모서리를 따라 흐르는 빛
      const pts: number[][] = []; for (let i = 0; i <= NC; i += 4) { const e = edge(i / NC); pts.push(P([e.x, e.yt])) } for (let i = NC; i >= 0; i -= 4) { const e = edge(i / NC); pts.push(P([e.x, e.yb])) } pts.push(pts[0])
      const segs: number[] = []; let tot = 0; for (let i = 0; i < pts.length - 1; i++) { const d = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); segs.push(d); tot += d }
      const at = (dist: number) => { dist = ((dist % tot) + tot) % tot; for (let i = 0; i < segs.length; i++) { if (dist <= segs[i]) { const f = dist / segs[i]; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f] } dist -= segs[i] } return pts[0] }
      ctx.save(); ctx.globalCompositeOperation = 'lighter'
      for (const off of [0, 0.5]) for (let k = 0; k < 18; k++) { const p = at((T * 0.22 + off) * tot - k * 3); ctx.globalAlpha = (1 - k / 18) * 0.8; const rg = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], 9); rg.addColorStop(0, 'rgba(255,235,170,1)'); rg.addColorStop(1, 'rgba(255,180,80,0)'); ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(p[0], p[1], 9, 0, 7); ctx.fill() }
      ctx.restore()
    }

    const loop = () => {
      if (!seen || document.hidden) { raf = requestAnimationFrame(loop); return }
      const T = (performance.now() - t0) / 1000, idx = Math.floor(T / DUR) % N, u = T % DUR
      // 다음 장면으로: 원근감 있는 줌 + 페이드 (밀리는 슬라이드 없음)
      const draw = (c: C, i: number, uu: number) => { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; scenes[i](c, uu, T) }
      draw(a, idx, u)
      st.setTransform(1, 0, 0, 1, 0, 0); st.globalAlpha = 1; st.fillStyle = '#000'; st.fillRect(0, 0, SW, SH)
      if (u < FADE && T > DUR) {
        const k = ease(u / FADE), prev = (idx + N - 1) % N; draw(b, prev, DUR + u)
        const zoom = (c: HTMLCanvasElement, sc: number, al: number) => { st.globalAlpha = al; st.drawImage(c, SW / 2 - SW * sc / 2, SH / 2 - SH * sc / 2, SW * sc, SH * sc) }
        zoom(bufB, 1 + 0.35 * k, 1 - k); zoom(bufA, 0.82 + 0.18 * k, k)
      } else st.drawImage(bufA, 0, 0)
      st.globalAlpha = 1
      ctx.clearRect(0, 0, w, h); surface()
      // 화면 가장자리 어둡게(깊이감) + 유리 반사
      glowEdge(T)
      raf = requestAnimationFrame(loop)
    }
    loop()
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect() }
  }, [imgBase])
  return <canvas ref={ref} className="bv-billboard" aria-hidden="true" />
}
