/**
 * 🏢 AI 오피스 (1/2 대표님 제공 코드 바탕) — 메인 화면 음성 브리핑 아래
 * - 층(구역) 탭으로 사무실 1곳씩 크게. 지시하면 맡은 층으로 자동 이동
 * - 대기: 직원·반려동물이 4초마다 사무실 안을 돌아다님 / 작업: 자기 책상에서 들썩 / 보고: 칠판에 카드 반짝
 * - 결재: items·onDecide 를 넘기면 실제 결재함, 안 넘기면 시연용 샘플
 * - 공개 저장소: 화면 글의 전화번호·주민번호 모양은 가림
 */
import { useEffect, useRef, useState } from 'react'
import { ApprovalItem, CharStatus, INITIAL_APPROVALS, OFFICE_MEMBERS, OFFICE_ZONES, OfficeZoneId, LANES, WALKERS } from './officeData'


const maskPrivacy = (text: string) =>
  text.replace(/\b\d{6}-?\d{7}\b/g, '●●●●●●-●●●●●●●').replace(/\b0\d{1,2}[-. ]?\d{3,4}[-. ]?\d{4}\b/g, '0●●-●●●●-●●●●')

export function detectZone(order: string): OfficeZoneId {
  const s = order.replace(/\s/g, '')
  if (/(디자인|썸네일|표지|키워드|제목|검수|오타)/.test(s)) return 'gateway'
  if (/(운영|입찰|지원사업|고객|콜백|영업|일감|앱|홈페이지|ai노출)/i.test(s)) return 'support'
  if (/(링크클린|이케이|살림|블로그|플레이스|sns|유튜브|쿠팡|스레드|인스타|매거진)/i.test(s)) return 'companies'
  return 'hq'
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const TAB: Record<OfficeZoneId, string> = { hq: '대표실·미래전략실', companies: '회사별 본부', gateway: '공용 관문', support: '공용 지원' }
const WORKS: Record<string, boolean> = { person: true, staff: true }
const SIZE: Record<string, number> = { person: 17, guard: 17, staff: 15, roam: 15, pet: 8 }

export default function OfficeBoard({ imgBase = './assets/office/', items, onDecide, onOrder, initialZone, board = true, onOpenKyeol, pending }: {
  initialZone?: OfficeZoneId; board?: boolean; onOpenKyeol?: () => void; pending?: number
  imgBase?: string
  items?: ApprovalItem[]
  onDecide?: (it: ApprovalItem, d: 'ok' | 'hold' | 'revise', note?: string) => Promise<void> | void
  onOrder?: (text: string, zone: OfficeZoneId) => Promise<void> | void
}) {
  const [approvals, setApprovals] = useState<ApprovalItem[]>(items && items.length ? items : INITIAL_APPROVALS)
  const [statuses, setStatuses] = useState<Record<string, CharStatus>>({})
  const [bubbles, setBubbles] = useState<Record<string, string>>({})
  const [, setTick] = useState(0)
  const [picked, setPicked] = useState<string | null>(null)
  const [zoneId, setZoneId] = useState<OfficeZoneId>(initialZone || 'hq')
  const [order, setOrder] = useState('')
  const [chiefSay, setChiefSay] = useState(board ? '오늘 핵심만 칠판에 올려 둘게요.' : '보고는 결재함에 올려 둘게요.')
  const [revise, setRevise] = useState<{ id: string; note: string } | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const [showAll, setShowAll] = useState(false)
  const [broken, setBroken] = useState<Record<string, boolean>>({})
  const busy = useRef(false)
  const lastX = useRef<Record<string, number>>({})
  const face = useRef<Record<string, boolean>>({})

  useEffect(() => { if (items && items.length) setApprovals(items) }, [items])
  /* 🐾 반려동물만 제자리 근처(좌우 5~7%)를 천천히 오감. 사람은 지정석 고정 (1/2 대표님) */
  const [petOff, setPetOff] = useState<Record<string, number>>({})
  useEffect(() => {
    const pets = OFFICE_MEMBERS.filter((m) => m.kind === 'pet')
    const ts = pets.map((m, i) => {
      let t: ReturnType<typeof setTimeout>
      const go = () => {
        setPetOff((p) => { const cur = p[m.id] || 0; const next = cur !== 0 ? 0 : (Math.random() < 0.5 ? -1 : 1) * (5 + Math.random() * 2); face.current[m.id] = next < cur; return { ...p, [m.id]: next } })
        t = setTimeout(go, 6000 + Math.random() * 4000)
      }
      t = setTimeout(go, 2000 + i * 900)
      return () => clearTimeout(t)
    })
    return () => ts.forEach((f) => f())
  }, [])


  /* 🚗 차선 걷기 엔진: 선을 따라 천천히, 모퉁이에선 감속, 오른쪽 차선 유지, 앞사람과 간격, 끝에서 4~5초 쉼 */
  const els = useRef<Record<string, HTMLDivElement | null>>({})
  const walk = useRef<Record<string, { s: number; dir: 1 | -1; rest: number; off: number; x: number; y: number; moving: boolean; left: boolean }>>({})
  const statusRef = useRef(statuses); statusRef.current = statuses
  useEffect(() => {
    const lanes = LANES[zoneId].map((pts) => { // 화면 비율(2:1) 기준 길이
      const seg: number[] = []; let tot = 0
      for (let i = 0; i < pts.length - 1; i++) { const d = Math.hypot(pts[i + 1][0] - pts[i][0], (pts[i + 1][1] - pts[i][1]) * 0.5); seg.push(d); tot += d }
      return { pts, seg, tot }
    })
    const at = (ln: typeof lanes[0], s: number) => { let d = Math.max(0, Math.min(ln.tot, s)); for (let i = 0; i < ln.seg.length; i++) { if (d <= ln.seg[i] || i === ln.seg.length - 1) { const f = Math.min(1, d / ln.seg[i]); const a = ln.pts[i], b = ln.pts[i + 1]; return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, dx: b[0] - a[0], dy: (b[1] - a[1]) * 0.5, i, f, toV: Math.min(d, ln.seg[i] - d) } } d -= ln.seg[i] } return { x: ln.pts[0][0], y: ln.pts[0][1], dx: 1, dy: 0, i: 0, f: 0, toV: 0 } }
    const ids = OFFICE_MEMBERS.filter((m) => m.zone === zoneId && WALKERS[m.id] && LANES[zoneId][WALKERS[m.id].lane]).map((m) => m.id)
    ids.forEach((id, k) => { if (!walk.current[id]) { const ln = lanes[WALKERS[id].lane]; walk.current[id] = { s: ln.tot * WALKERS[id].at, dir: k % 2 ? -1 : 1, rest: 1 + k * 1.3, off: 0, x: 0, y: 0, moving: false, left: false } } })
    let raf = 0, last = performance.now()
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now
      for (const id of ids) {
        const w = walk.current[id], ln = lanes[WALKERS[id].lane]
        const busy = (statusRef.current[id] || 'idle') !== 'idle'
        let moving = false
        if (!busy) {
          if (w.rest > 0) w.rest -= dt
          else {
            const p = at(ln, w.s)
            let v = 1.5 * (0.4 + 0.6 * Math.min(1, p.toV / 2.5)) // 모퉁이 감속
            for (const o of ids) { if (o === id || WALKERS[o].lane !== WALKERS[id].lane) continue; const ow = walk.current[o]; const gap = (ow.s - w.s) * w.dir; if (ow.dir === w.dir && gap > 0 && gap < 4) v *= Math.max(0, (gap - 2) / 2) } // 앞사람 간격
            w.s += v * dt * w.dir; moving = v > 0.05
            if (w.s >= ln.tot || w.s <= 0) { w.s = Math.max(0, Math.min(ln.tot, w.s)); w.dir = (w.dir * -1) as 1 | -1; w.rest = 4 + Math.random() } // 끝에서 쉼 후 되돌아감
          }
        }
        const p = at(ln, w.s)
        const len = Math.hypot(p.dx, p.dy) || 1
        w.off += ((w.dir * 0.4) - w.off) * Math.min(1, dt * 1.5) // 오른쪽 차선으로 부드럽게
        const nx = (-p.dy / len) * w.off, ny = (p.dx / len) * w.off
        w.x = p.x + nx; w.y = p.y + ny * 2
        if (moving) w.left = p.dx * w.dir < 0
        const el = els.current[id]
        if (el) {
          el.style.left = w.x + '%'; el.style.top = w.y + '%'; el.style.zIndex = String(10 + Math.round(w.y))
          if (moving !== w.moving) el.classList.toggle('is-moving', moving)
          const im = el.querySelector('img'); if (im) im.classList.toggle('flip', w.left)
        }
        w.moving = moving
      }
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [zoneId])

  const setGroup = (ids: string[], st: CharStatus, bubble?: string) => {
    setStatuses((p) => { const n = { ...p }; ids.forEach((i) => (n[i] = st)); return n })
    if (bubble !== undefined) setBubbles((p) => { const n = { ...p }; ids.forEach((i) => (n[i] = bubble)); return n })
  }

  async function handleOrder(raw?: string) {
    const text = (raw ?? order).trim()
    if (!text || busy.current) return
    busy.current = true
    setOrder('')
    const zone = detectZone(text)
    const team = OFFICE_MEMBERS.filter((m) => m.zone === zone && WORKS[m.kind || 'person'] && m.id !== 'han-jeongho').map((m) => m.id)
    setGroup(['han-jeongho'], 'working', '지시 받는 중...')
    setChiefSay(`"${maskPrivacy(text).slice(0, 26)}" 지시 받았습니다. ${TAB[zone]}에 맡길게요.`)
    try { await onOrder?.(text, zone) } catch { /* 화면은 계속 */ }
    await sleep(1000)
    setZoneId(zone)
    setGroup(['han-jeongho'], zone === 'hq' ? 'working' : 'idle', zone === 'hq' ? '직접 처리 중...' : '')
    setGroup(team, 'working', '작업 중...')
    await sleep(3600)
    setGroup(team, 'done', '')
    setGroup(['han-jeongho'], 'working', board ? '칠판에 올리는 중...' : '결재함에 올리는 중...')
    await sleep(800)
    const zt = OFFICE_ZONES.find((z) => z.id === zone)!
    setApprovals((p) => [{ id: `o-${Date.now()}`, zone, tag: zt.sub.split('·')[0].trim().split(' ')[0], title: `${maskPrivacy(text).slice(0, 32)} — 결과 보고`, detail: '지시 테스트로 올라온 보고 카드예요. 실제 연결 뒤에는 근무 결과가 들어와요.', priority: 1, fresh: true }, ...p.map((x) => ({ ...x, fresh: false, priority: x.priority + 1 }))])
    setChiefSay(board ? '보고 올렸습니다. 칠판 맨 위를 확인해 주세요.' : '보고 올렸습니다. 결재함을 확인해 주세요.')
    setGroup(['han-jeongho'], 'done', '')
    await sleep(1400)
    setGroup([...team, 'han-jeongho'], 'idle', '')
    busy.current = false
  }

  async function decide(it: ApprovalItem, d: 'ok' | 'hold' | 'revise', note?: string) {
    try { await onDecide?.(it, d, note) } catch { return }
    setApprovals((p) => p.map((x) => (x.id === it.id ? { ...x, decided: d, fresh: false } : x)))
    setRevise(null)
  }

  const sorted = [...approvals].sort((a, b) => Number(!!a.decided) - Number(!!b.decided) || a.priority - b.priority)
  const visible = showAll ? sorted : sorted.slice(0, 4)
  const left = pending ?? approvals.filter((a) => !a.decided).length
  const zone = OFFICE_ZONES.find((z) => z.id === zoneId)!
  const members = OFFICE_MEMBERS.filter((m) => m.zone === zoneId)
  const zoneBusy = (z: OfficeZoneId) => OFFICE_MEMBERS.some((m) => m.zone === z && statuses[m.id] === 'working')
  const chiefSt = statuses['han-jeongho'] || 'idle'

  return (
    <div className="ao-wrap">
      <header className="ao-head">
        <div><h2>🏢 AI 오피스</h2><p>대기 → 자유 이동 → 작업 → 결재 보고</p></div>
        <span className="ao-badge">미결재 {left}건</span>
      </header>

      <section className="ao-hq-panel">
        <div className="ao-chief">
          <div className={`ao-chief-pic ao-${chiefSt}`}>
            {broken.chief ? <span className="ao-fallback">한</span> : <img src={imgBase + 'char-han-jeongho.png'} alt="" onError={() => setBroken((p) => ({ ...p, chief: true }))} />}
            {chiefSt === 'done' && <span className="ao-check">✓</span>}
          </div>
          <div className="ao-chief-say"><b>비서실장 한정호</b><p>{chiefSay}</p></div>
        </div>

        {board ? (<>
        <div className="ao-board">
          <div className="ao-board-title"><span>오늘의 결재 칠판 📋 <em>({left}건 남음)</em></span><small>옆으로 넘겨 보기 ›</small></div>
          <ul className="ao-cards">
            {visible.map((it) => (
              <li key={it.id} className={`ao-card ${it.fresh ? 'is-fresh' : ''} ${it.decided ? 'is-done' : ''}`}>
                <button className="ao-card-head" onClick={() => setOpen(open === it.id ? null : it.id)}>
                  <span className="ao-tag">[{it.tag}]</span>
                  <span className="ao-title">{maskPrivacy(it.title)}</span>
                  <span className="ao-caret">{open === it.id ? '▲' : '▼'}</span>
                </button>
                {open === it.id && <p className="ao-detail">{maskPrivacy(it.detail)}</p>}
                {it.decided ? (
                  <p className={`ao-result r-${it.decided}`}>{it.decided === 'ok' ? '✓ 승인했어요' : it.decided === 'hold' ? '⏸ 보류했어요' : '✎ 수정 요청 보냈어요'}</p>
                ) : revise?.id === it.id ? (
                  <div className="ao-revise">
                    <input autoFocus value={revise.note} onChange={(e) => setRevise({ id: it.id, note: e.target.value })} placeholder="어떻게 고칠까요? 한 줄로" />
                    <button disabled={!revise.note.trim()} onClick={() => decide(it, 'revise', revise.note)}>보내기</button>
                    <button className="ghost" onClick={() => setRevise(null)}>취소</button>
                  </div>
                ) : (
                  <div className="ao-btns">
                    <button className="b-ok" onClick={() => decide(it, 'ok')}>승인</button>
                    <button className="b-hold" onClick={() => decide(it, 'hold')}>보류</button>
                    <button className="b-rev" onClick={() => setRevise({ id: it.id, note: '' })}>수정 요청</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
          {sorted.length > 4 && <button className="ao-more" onClick={() => setShowAll(!showAll)}>{showAll ? '핵심 4건만 보기' : `나머지 ${sorted.length - 4}건 더 보기`}</button>}
        </div>
        </>) : (
          <button type="button" className="ao-tokyeol" onClick={onOpenKyeol}><span>📋 결재함으로</span><b>미결재 {left}건 →</b></button>
        )}
        <form className="ao-order" onSubmit={(e) => { e.preventDefault(); handleOrder() }}>
          <input value={order} onChange={(e) => setOrder(e.target.value)} placeholder="비서실장에게 한마디 지시하기" />
          <button type="submit" disabled={!order.trim()}>지시</button>
        </form>
        <div className="ao-quick">
                    <button onClick={() => handleOrder('이케이클린 블로그 글 1편 준비해줘')}>📢 홍보</button>
          <button onClick={() => handleOrder('홈페이지·앱 점검해줘')}>💻 개발·앱</button>
          <button onClick={() => handleOrder('살림기록소 표지 디자인 검토해줘')}>✍️ 콘텐츠</button>
          <button onClick={() => handleOrder('오늘 고객 콜백 현황 정리해줘')}>💼 지원</button>
        </div>
      </section>

      <nav className="ao-tabs" aria-label="사무실 층">
        {OFFICE_ZONES.map((z) => (
          <button key={z.id} className={`${z.id === zoneId ? 'on' : ''} ${zoneBusy(z.id) ? 'busy' : ''}`} onClick={() => setZoneId(z.id)}>
            {TAB[z.id]}{zoneBusy(z.id) && <i />}
          </button>
        ))}
      </nav>

      <section className={`ao-zone ${zoneBusy(zoneId) ? 'is-busy' : ''}`}>
        <header className="ao-zone-head">
          <div><h3>{zone.title}</h3><p>{zone.sub}</p></div>
          <span className={`ao-pill ${zoneBusy(zoneId) ? 'on' : ''}`}>{zoneBusy(zoneId) ? '작업 중' : <>실시간 자율 근무 중 <i className="ao-dot" /></>}</span>
        </header>
        <div className="ao-stage" style={{ backgroundColor: zone.fallbackColor, backgroundImage: broken['bg-' + zone.id] ? 'none' : `url(${imgBase + zone.bg})` }}>
          <img src={imgBase + zone.bg} alt="" className="ao-probe" onError={() => setBroken((p) => ({ ...p, ['bg-' + zone.id]: true }))} />
          {zone.rooms.map((r) => <span key={r.label} className="ao-room" style={{ left: `${r.x}%`, top: `${r.y}%` }}>{r.label}</span>)}
          {members.map((m) => {
            const st = statuses[m.id] || 'idle'
            const kind = m.kind || 'person'
            const off = kind === 'pet' ? petOff[m.id] || 0 : 0
            const wk = walk.current[m.id]
            const x = wk && wk.x ? wk.x : m.seat.x + off, y = wk && wk.y ? wk.y : m.seat.y + (off ? 1 : 0)
            return (
              <div key={m.id} ref={(el) => { els.current[m.id] = el }} className={`ao-actor ao-${st} k-${kind} ${WALKERS[m.id] ? 'k-walker' : ''} ${wk?.moving ? 'is-moving' : ''} ${picked === m.id ? 'is-picked' : ''}`} onClick={() => setPicked(picked === m.id ? null : m.id)} style={{ left: `${x}%`, top: `${y}%`, zIndex: 10 + Math.round(y) }}>
                {st === 'working' && kind === 'person' && <span className="ao-bubble">{bubbles[m.id] || '작업 중...'}</span>}
                {st === 'done' && <span className="ao-check">✓</span>}
                {broken[m.id] ? <span className="ao-fallback">{kind === 'pet' ? '🐾' : m.name[0]}</span> : (
                  <img src={imgBase + m.img} alt={m.name} className={(wk ? wk.left : face.current[m.id]) ? 'flip' : ''} style={{ animationDelay: `-${(m.id.length * 0.37) % 3}s` }} onError={() => setBroken((p) => ({ ...p, [m.id]: true }))} />
                )}
                {kind !== 'pet' && <span className="ao-name">{kind === 'person' ? `${m.role.replace(/^(링크클린|이케이클린|살림기록소|운영본부|일감본부) /, '')} ${m.name}` : m.name}</span>}
              </div>
            )
          })}
        </div>
        <ul className="ao-roster">
          {members.filter((m) => (m.kind || 'person') !== 'pet').map((m) => (
            <li key={m.id} className={statuses[m.id] === 'working' ? 'on' : ''}><b>{m.name}</b> {m.role}</li>
          ))}
        </ul>
      </section>
    </div>
  )
}
