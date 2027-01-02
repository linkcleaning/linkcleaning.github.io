import { useEffect, useState } from 'react'
import OfficeBoard from './OfficeBoard'
import Billboard from './Billboard'
import type { OfficeZoneId } from './officeData'

/* EK GROUP 사옥 — 모든 좌표는 그림 기준 % (9:16 고정 틀 안) */
type Bub = { at: [number, number]; img: string; w: number; words: string[]; tx?: number }
type Floor = { id: string; label: string; zone: OfficeZoneId | null; top: number; bottom: number; dot: [number, number]; depts: [string, number, number][]; bubbles: Bub[] }
const FLOORS: Floor[] = [
  { id: 'roof', label: '옥상 정원', zone: null, top: 10, bottom: 24, dot: [50, 22.6], depts: [['옥상 정원', 62, 19.5]],
    bubbles: [{ at: [78, 14.6], img: 'coffee', w: 70, words: ['커피 타임', '잠깐 휴식'], tx: 44 }] },
  { id: 'board', label: '전광판 — 대표실·미래전략실로', zone: 'hq', top: 21, bottom: 42, dot: [50, 20.6], depts: [], bubbles: [] },
  { id: 'f5', label: '링크클린·이케이클린·살림기록소', zone: 'companies', top: 41, bottom: 49, dot: [50, 49], depts: [['링크클린', 18, 40.6], ['이케이클린', 47, 43.4], ['살림기록소', 79, 40.6]],
    bubbles: [{ at: [26, 45.4], img: 'laptop', w: 72, words: ['블로그 글', '사진 고름'], tx: 42 }, { at: [62, 46.2], img: 'long-yellow', w: 86, words: ['견적 계산', '작업 중'] }] },
  { id: 'f4', label: '디자인실·키워드실', zone: 'gateway', top: 49, bottom: 57, dot: [50, 57], depts: [['디자인실', 20, 48.6], ['키워드·제목실', 62, 50.2]],
    bubbles: [{ at: [37, 49.2], img: 'spark', w: 66, words: ['시안 작업', '표지 작업'], tx: 44 }, { at: [78, 48.2], img: 'teal', w: 74, words: ['키워드', '제목 고름'] }] },
  { id: 'f3', label: '개발·앱·검수실·서버실', zone: 'gateway', top: 57, bottom: 65, dot: [50, 65], depts: [['개발·앱', 18, 56.8], ['검수실', 50, 60.6], ['서버실', 80, 55.8]],
    bubbles: [{ at: [32, 56.4], img: 'dots', w: 70, words: ['코드 작성', '배포 준비'], tx: 44 }, { at: [66, 58.6], img: 'thumb', w: 70, words: ['검수 중', '검수 통과'], tx: 44 }] },
  { id: 'f2', label: '운영본부·일감본부·카페', zone: 'support', top: 65, bottom: 74, dot: [50, 73.6], depts: [['운영본부', 18, 64.6], ['일감본부', 47, 67.6], ['미니 카페', 80, 64.4], ['휴게실', 17, 71.8]],
    bubbles: [{ at: [32, 64.6], img: 'bell', w: 70, words: ['문의 확인', '예약 정리'], tx: 44 }, { at: [62, 67.8], img: 'pink', w: 72, words: ['입찰 검토', '자료 정리'] }, { at: [83, 69.6], img: 'heart', w: 70, words: ['커피 타임', '잠깐 휴식'], tx: 44 }] },
  { id: 'f1', label: '방문객 라운지·안내 데스크', zone: 'support', top: 74, bottom: 90, dot: [50, 88], depts: [['안내 데스크', 52, 82.2], ['방문객 라운지', 20, 80.8]],
    bubbles: [{ at: [49, 77.2], img: 'blue2', w: 72, words: ['손님 안내', '택배 접수'] }, { at: [24, 79.2], img: 'yellow', w: 64, words: ['상담 중', '대기 중'] }] },
]

/* 말풍선 글씨: 타닥타닥 쳤다가 … 하고 지우고 다음 말로 (바쁘게) */
function Typing({ words, seed }: { words: string[]; seed: number }) {
  const [s, setS] = useState({ w: seed % words.length, n: 0, phase: 'type' as 'type' | 'hold' | 'del', dots: 0 })
  useEffect(() => {
    const word = words[s.w]
    let ms = 260 + ((seed * 37) % 80)
    let next = s
    if (s.phase === 'type') next = s.n < word.length ? { ...s, n: s.n + 1 } : { ...s, phase: 'hold', dots: 0 }
    else if (s.phase === 'hold') { ms = 700; next = s.dots < 4 ? { ...s, dots: s.dots + 1 } : { ...s, phase: 'del' } }
    else { ms = 150; next = s.n > 0 ? { ...s, n: s.n - 1 } : { w: (s.w + 1) % words.length, n: 0, phase: 'type', dots: 0 } }
    const t = setTimeout(() => setS(next), ms)
    return () => clearTimeout(t)
  }, [s, words, seed])
  return <>{words[s.w].slice(0, s.n)}{s.phase === 'hold' ? '.'.repeat(s.dots % 4) : <i className="bv-caret" />}</>
}

export default function BuildingView({ imgBase = './assets/office/', mode = 'full', onExpand, onBack, onOpenKyeol, pending, onOrder }: { imgBase?: string; mode?: 'card' | 'full'; onExpand?: () => void; onBack?: () => void; onOpenKyeol?: () => void; pending?: number; onOrder?: (text: string, zone: OfficeZoneId) => Promise<void> | void }) {
  const [tick, setTick] = useState(0)
  const [zoom, setZoom] = useState<Floor | null>(null)
  const [open, setOpen] = useState<OfficeZoneId | null>(null)
  useEffect(() => { const t = setInterval(() => setTick((n) => n + 1), 7000); return () => clearInterval(t) }, [])
  const active = FLOORS[tick % FLOORS.length].id

  const pick = (f: Floor) => { if (mode === 'card' || !f.zone || zoom) return; setZoom(f); setTimeout(() => setOpen(f.zone), 650) }
  const back = () => { setOpen(null); setTimeout(() => setZoom(null), 30) }

  if (open) return (
    <div className="bv-floor">
      <button className="bv-back" onClick={back}>← 사옥으로</button>
      <OfficeBoard imgBase={imgBase} initialZone={open} board={false} onOpenKyeol={onOpenKyeol} pending={pending} onOrder={onOrder} />
    </div>
  )

  return (
    <div className={`bv-wrap bv-${mode}`} onClick={mode === 'card' ? onExpand : undefined} role={mode === 'card' ? 'button' : undefined} aria-label={mode === 'card' ? 'EK GROUP 사옥 들어가기' : undefined}>
      {mode === 'full' && onBack && <button className="bv-back" onClick={onBack}>← 메인</button>}
            <div className="bv-frame">
        <div className={`bv-stage ${zoom ? 'is-zoom' : ''}`} style={zoom ? { transformOrigin: `50% ${(zoom.top + zoom.bottom) / 2}%` } : undefined}>
          <img className="bv-bg" src={imgBase + 'building.jpg'} alt="EK GROUP 사옥" />
          <Billboard imgBase={imgBase} />
          {FLOORS.map((f) => <button key={f.id} className={`bv-hit ${f.zone ? '' : 'no-go'}`} style={{ top: `${f.top}%`, height: `${f.bottom - f.top}%` }} onClick={() => pick(f)} aria-label={f.label} />)}
          {FLOORS.map((f) => (
            <div key={f.id + 'o'} className="bv-over">
              <span className={`bv-dot ${active === f.id ? 'is-on' : ''}`} style={{ left: `${f.dot[0]}%`, top: `${f.dot[1]}%` }} />
              
            </div>
          ))}
          {FLOORS.flatMap((f, fi) => f.bubbles.map((b, bi) => {
            const k = FLOORS.slice(0, fi).reduce((n, g) => n + g.bubbles.length, 0) + bi
            const show = (tick + k) % 3 === 0
            return (
              <span key={f.id + bi} className={`bv-bubble ${show ? 'is-on' : ''}`} style={{ left: `${b.at[0]}%`, top: `${b.at[1]}%`, width: Math.max(Math.round(b.w * 0.48), Math.max(...b.words.map((w) => w.length)) * 7 + (b.tx ? 20 : 12)), animationDelay: `-${(k * 0.7) % 3}s` }}>
                <img src={imgBase + 'bub-' + b.img + '.png'} alt="" />
                <span className="bv-txt" style={{ left: `${b.tx ?? 50}%` }}>{show && <Typing words={b.words} seed={k} />}</span>
              </span>
            )
          }))}
        </div>
      </div>
      {mode === 'card' && <span className="bv-enter">사옥 들어가기 ›</span>}
    </div>
  )
}
