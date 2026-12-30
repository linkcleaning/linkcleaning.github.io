import { useEffect, useMemo, useState } from 'react';
import type { Ledger } from '../store';
import { MAINT_LABEL, OTHER_LABEL, PURPOSE_LABEL, type Entry, type TripLog, type Vehicle } from '../types';
import { TripRow, unclassified } from './Trips';
import {
  addMonths, consumables, officialCheck, daysBetween, effUnit, entriesOf, fmt, fuelSegments, monthSum, thisYm, todayStr, unitOf, weekday, wonShort, ymLabel, ymOf,
} from '../calc';
import { ILeft, IRight, IX, KindImg, MaintIcon } from './icons';
import { NumField, Sheet } from './common';
import { EffDial } from './EffDial';

export type Kind = Entry['kind'];

export function useVehicleData(ledger: Ledger, v?: Vehicle) {
  return useMemo(() => {
    if (!v) return null;
    const entries = entriesOf(v.id, ledger.fuel, ledger.maint, ledger.other);
    const fuelMine = ledger.fuel.filter((l) => l.vehicleId === v.id);
    const seg = fuelSegments(fuelMine);
    return { entries, seg, fuelMine };
  }, [ledger.fuel, ledger.maint, ledger.other, v]);
}

export function EntryRow({ e, v, onOpen }: { e: Entry; v: Vehicle; onOpen: (e: Entry) => void }) {
  let title = '';
  let sub = '';
  if (e.kind === 'fuel') {
    const l = e.log;
    title = l.stationName || '주유';
    sub = [`${fmt(l.volume, 1)}${unitOf(v)}`, l.unitPrice ? `${fmt(l.unitPrice)}원` : '', l.calculatedEfficiency > 0 ? `연비 ${fmt(l.calculatedEfficiency, 1)}` : '', !l.isFullTank ? '부분 주유' : '']
      .filter(Boolean)
      .join(' · ');
  } else if (e.kind === 'maint') {
    title = e.log.itemName || MAINT_LABEL[e.log.category];
    sub = [e.log.shopName, e.log.odometer ? `${fmt(e.log.odometer)}km` : ''].filter(Boolean).join(' · ') || '정비';
  } else {
    title = OTHER_LABEL[e.log.category];
    sub = e.log.memo || '기타 지출';
  }
  return (
    <button className="row" onClick={() => onOpen(e)}>
      {e.kind === 'maint' ? (
        <span className="ico mimg">
          <MaintIcon cat={e.log.category} size={30} />
        </span>
      ) : (
        <span className="ico mimg">
          <KindImg kind={e.kind} size={30} />
        </span>
      )}
      <span className="row-main">
        <span className="row-title" style={{ display: 'block' }}>
          {title}
        </span>
        <span className="row-sub" style={{ display: 'block' }}>
          {sub}
        </span>
      </span>
      <span className="row-amt">
        {fmt(e.cost)}
        <small>원</small>
      </span>
    </button>
  );
}

/* ───────────────── 홈 ───────────────── */
export function upcoming(v: Vehicle) {
  const today = todayStr();
  const out: { label: string; date: string; days: number; note?: string }[] = [];
  if (v.inspectionDate) out.push({ label: '자동차 정기검사', date: v.inspectionDate, days: daysBetween(today, v.inspectionDate), note: '검사 유효기간 끝나는 날 앞뒤 31일 안에 받아요' });
  if (v.insuranceDate) out.push({ label: '자동차보험 만기', date: v.insuranceDate, days: daysBetween(today, v.insuranceDate), note: '만기 전에 갱신 견적 비교' });
  const y = Number(today.slice(0, 4));
  const m = Number(today.slice(5, 7));
  // 자동차세 정기분: 6월·12월
  const taxMonth = m <= 6 ? 6 : 12;
  const taxDate = `${y}-${String(taxMonth).padStart(2, '0')}-30`;
  const dt = daysBetween(today, taxDate);
  if (dt <= 45) out.push({ label: `${taxMonth}월 자동차세 (정기분)`, date: taxDate, days: dt, note: '위택스·스마트위택스에서 납부' });
  if (m === 1) out.push({ label: '자동차세 연납 신청 달', date: `${y}-01-31`, days: daysBetween(today, `${y}-01-31`), note: '1월에 한 번에 내면 할인 [할인율 확인]' });
  return out.filter((x) => x.days >= -30).sort((a, b) => a.days - b.days);
}

/** 최근 주유 간격(중앙값, 일) */
function fuelGap(dates: string[]) {
  const u = [...new Set(dates)].sort().slice(-8);
  if (u.length < 3) return 0;
  const gaps = u.slice(1).map((d, i) => daysBetween(u[i], d)).filter((g) => g > 0).sort((x, y) => x - y);
  if (gaps.length < 2) return 0;
  return gaps[Math.floor(gaps.length / 2)];
}

type Flag = { key: string; tone: 'warn' | 'ok'; title: string; sub: string; go?: string; onTap?: () => void; rank: number };

/** 스플릿 플랩(넘김) 숫자판 */
function Flip({ text, unit, size = 'm', accentLast, label }: { text: string; unit?: string; size?: 'l' | 'm'; accentLast?: boolean; label?: string }) {
  const chars = text.split('');
  return (
    <div className={`flip flip-${size}`} role="img" aria-label={label ?? `${text}${unit ?? ''}`}>
      {chars.map((c, i) => {
        const narrow = c === ',' || c === '.';
        return (
          <span key={`${i}-${c}`} className={`ft${narrow ? ' sep' : ''}${accentLast && i === chars.length - 1 ? ' hot' : ''}`} style={{ animationDelay: `${i * 45}ms` }}>
            <b>{c}</b>
          </span>
        );
      })}
      {unit ? (
        <span className="ft unit-t">
          <b>{unit}</b>
        </span>
      ) : null}
    </div>
  );
}

const man = (n: number) => `${fmt(n / 10000, n % 10000 ? 1 : 0)}만`;

function BudgetRing({ used, budget, onTap }: { used: number; budget?: number; onTap: () => void }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const pct = budget ? used / budget : 0;
  return (
    <button className="bring" onClick={onTap} aria-label="월 예산 정하기">
      <svg viewBox="0 0 84 84" width="84" height="84">
        <circle cx="42" cy="42" r={r} fill="none" stroke="currentColor" strokeOpacity=".22" strokeWidth="9" strokeDasharray={budget ? undefined : '4 5'} />
        {budget ? <circle cx="42" cy="42" r={r} fill="none" stroke={pct > 1 ? 'var(--accent)' : 'currentColor'} strokeWidth="9" strokeLinecap="round" strokeDasharray={`${Math.min(1, pct) * c} ${c}`} transform="rotate(-90 42 42)" /> : null}
        {budget ? (
          <>
            <text x="42" y="44" textAnchor="middle" fill="currentColor" fontSize="17" fontWeight="800">{Math.round(pct * 100)}%</text>
            <text x="42" y="58" textAnchor="middle" fill="currentColor" fontSize="9" opacity=".8">예산 {man(budget)}</text>
          </>
        ) : (
          <>
            <text x="42" y="40" textAnchor="middle" fill="currentColor" fontSize="11.5" fontWeight="700">월 예산</text>
            <text x="42" y="55" textAnchor="middle" fill="currentColor" fontSize="11.5" fontWeight="700">정하기</text>
          </>
        )}
      </svg>
    </button>
  );
}


export function Home({ ledger, v, onOpen, onAdd, goRecords, goManage, goReport, editVehicle }: { ledger: Ledger; v: Vehicle; onOpen: (e: Entry) => void; onAdd: (t: 'fuel' | 'maint') => void; goRecords: () => void; goManage: () => void; goReport: () => void; editVehicle: () => void }) {
  const d = useVehicleData(ledger, v)!;
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [budgetText, setBudgetText] = useState<number | ''>(ledger.settings.budget || '');
  const ym = thisYm();
  const cur = monthSum(ym, d.entries, d.seg.segments);
  const prev = monthSum(addMonths(ym, -1), d.entries, d.seg.segments);
  const lastFuel = d.entries.find((e) => e.kind === 'fuel');
  const recentSeg = d.seg.segments.slice(-3);
  const recentEff = recentSeg.length ? recentSeg.reduce((a, s) => a + s.dist, 0) / recentSeg.reduce((a, s) => a + s.vol, 0) : 0;
  const off = officialCheck(v, recentEff);
  const ratio = off.ratio;
  const cons = consumables(v, ledger.maint);
  const due = cons.filter((c) => c.hasRecord && c.status !== 'ok');
  const hasCons = cons.some((c) => c.hasRecord);
  const diff = cur.total - prev.total;
  const m = Number(ym.slice(5));
  const review = unclassified(ledger, v);
  const mt = ledger.trips.filter((t) => t.vehicleId === v.id && ymOf(t.date) === ym);
  const tripMonth = { work: mt.filter((t) => t.purpose === 'business' || t.purpose === 'commute').reduce((a, t) => a + t.km, 0), total: mt.reduce((a, t) => a + t.km, 0) };
  const sched = upcoming(v);
  const budget = ledger.settings.budget || 0;

  // 연료 게이지: 평소 주유 간격 대비 지난 날
  const gap = fuelGap(d.fuelMine.map((f) => f.date));
  const since = lastFuel ? daysBetween(lastFuel.date, todayStr()) : -1;
  const tank = gap && since >= 0 ? Math.max(0, Math.min(1, 1 - since / gap)) : -1;

  // 피트 깃발 — 지금 할 일 (최대 2개)
  const flags: Flag[] = [];
  for (const s of sched) {
    if (s.days > 7) continue;
    const goVeh = /검사|보험/.test(s.label);
    flags.push({
      key: s.label, tone: s.days <= 3 ? 'warn' : 'ok', rank: s.days <= 3 ? 0 : 3,
      title: `${s.label} ${s.days === 0 ? 'D-DAY' : s.days > 0 ? `D-${s.days}` : `${-s.days}일 지남`}`,
      sub: `${Number(s.date.slice(5, 7))}월 ${Number(s.date.slice(8))}일까지${s.note ? ` · ${s.note}` : ''}`,
      onTap: goVeh ? editVehicle : undefined, go: goVeh ? '날짜 수정' : undefined,
    });
  }
  if (gap && since > gap * 1.2 && since - gap >= 2)
    flags.push({ key: 'fuel', tone: 'warn', rank: 1, title: '주유할 때예요', sub: `${since}일 전 주유 · 평소 ${gap}일 간격`, go: '주유 기록', onTap: () => onAdd('fuel') });
  const over = cons.find((c) => c.hasRecord && c.status === 'over');
  if (over) flags.push({ key: 'cons', tone: 'warn', rank: 2, title: `${over.name} 교체 시기 지남`, sub: '정비했다면 기록을 넣어 주세요', go: '정비 기록', onTap: () => onAdd('maint') });
  const shown = flags.sort((x, y) => x.rank - y.rank).slice(0, 2);
  const schedRest = sched.filter((x) => !shown.some((f) => f.key === x.label));

  const odo = String(Math.round(v.currentMileage || 0)).padStart(6, '0');
  const consIcons = [
    { k: 'engine_oil', name: '엔진오일', st: cons.find((c) => c.category === 'engine_oil') },
    { k: 'tire_rotation', name: '타이어', st: [cons.find((c) => c.category === 'tire_rotation'), cons.find((c) => c.category === 'tire_replace')].filter((c) => c?.hasRecord).sort((x, y) => (x!.status === 'over' ? -1 : y!.status === 'over' ? 1 : x!.status === 'soon' ? -1 : 1))[0] },
    { k: 'battery', name: '배터리', st: cons.find((c) => c.category === 'battery') },
  ];

  return (
    <div className="grid">
      <button className="card tap wide odo-top" onClick={editVehicle}>
        <div className="odo-head">
          <span className="label">누적 주행거리</span>
          <span className="sub">{cur.distance ? `이번 달 +${fmt(cur.distance)}km` : '눌러서 수정'}</span>
        </div>
        <Flip size="l" text={odo} unit="km" accentLast label={`${fmt(v.currentMileage || 0)}km`} />
      </button>
      <div className={`hero${v.photo ? ' has-photo' : ''}`} style={v.photo ? { backgroundImage: `url(${v.photo})` } : undefined}>
        <div className="hero-top">
          <div style={{ minWidth: 0 }}>
            <span className="label">{m}월 차량비</span>
            <div className="delta">
              {prev.total || cur.total ? (diff === 0 ? '지난달과 같아요' : `지난달보다 ${fmt(Math.abs(diff))}원 ${diff > 0 ? '더 씀' : '덜 씀'}`) : '이번 달 첫 기록을 남겨 보세요'}
            </div>
          </div>
          <BudgetRing used={cur.total} budget={budget || undefined} onTap={() => { setBudgetText(budget || ''); setBudgetOpen(true); }} />
        </div>
        <Flip size="l" text={fmt(cur.total)} unit="원" />
        <div className="hero-row">
          <span className="hero-pill">주유 {cur.fuelCount}회</span>
          <span className="hero-pill">정비 {cur.maintCount}건</span>
          <span className="hero-pill">기타 {cur.otherCount}건</span>
          {cur.perKm ? <span className="hero-pill">km당 {fmt(cur.perKm)}원</span> : null}
        </div>
      </div>

      {shown.map((f) => {
        const inner = (
          <>
            <span className="pf-ico">⚑</span>
            <span className="pf-main">
              <b>{f.title}</b>
              <small>{f.sub}</small>
            </span>
            {f.onTap && <span className="pf-go">{f.go} ›</span>}
          </>
        );
        return f.onTap ? (
          <button key={f.key} className={`pflag ${f.tone}`} onClick={f.onTap}>{inner}</button>
        ) : (
          <div key={f.key} className={`pflag ${f.tone}`}>{inner}</div>
        );
      })}

      <div className="card stack">
        <span className="label">이번 달 주유량</span>
        <Flip text={fmt(cur.volume, 1)} unit={unitOf(v)} />
        <div className="sub" style={{ marginTop: 0 }}>{cur.avgUnitPrice ? `평균 ${fmt(cur.avgUnitPrice)}원/${unitOf(v)}` : '아직 주유 없음'}</div>
        {tank >= 0 ? (
          <>
            <div className="tankbar" aria-label="예상 남은 연료">
              <b className="e">E</b>
              <span><i style={{ width: `${Math.max(4, tank * 100)}%`, background: tank < 0.2 ? 'var(--accent)' : undefined }} /></span>
              <b className="f">F</b>
            </div>
            <div className="sub">마지막 주유 {since === 0 ? '오늘' : `${since}일 전`}</div>
          </>
        ) : (
          <div className="sub">눌러서 주유를 기록해 보세요</div>
        )}
        <hr className="stk-line" />
        <button className="stk tap" onClick={hasCons ? goManage : () => onAdd('maint')}>
        <span className="label">소모품</span>
        <div className="consi">
          {consIcons.map((x) => (
            <span key={x.k} className={`cimg ${!x.st?.hasRecord ? 'none' : x.st.status}`} aria-label={`${x.name} ${!x.st?.hasRecord ? '기록 없음' : x.st.status === 'over' ? '교체 시기 지남' : x.st.status === 'soon' ? '곧 교체' : '양호'}`}>
              <MaintIcon cat={x.k} size={30} />
            </span>
          ))}
        </div>
        <div className="sub">
          {due.length ? (
            <span className="state">
              <i className={`dot ${due.some((c) => c.status === 'over') ? 'over' : 'soon'}`} />
              {due[0].name} {due[0].status === 'over' ? '지남' : '곧 교체'}
            </span>
          ) : hasCons ? (
            <span className="state">
              <i className="dot ok" />
              교체할 것 없음
            </span>
          ) : (
            '오일 기록 넣기 →'
          )}
        </div>
      </button>
        <hr className="stk-line" />
        <button className="stk tap" onClick={goReport}>
          <span className="label">{m}월 운행 · 업무용</span>
          <div className="stk-num">
            <b>{fmt(tripMonth.work)}</b>
            <span className="unit">km</span>
            <span className="unit"> / {fmt(tripMonth.total)}km</span>
          </div>
          <div className="sub">
            {review.km ? (
              <span className="state">
                <i className="dot soon" />
                분류 안 됨 {fmt(review.km)}km ›
              </span>
            ) : (
              '운행 보고서 ›'
            )}
          </div>
        </button>
      </div>
      <div className="card gauge-card">
        <span className="label">최근 실연비</span>
        <EffDial eff={recentEff} official={off.state === 'suspect' ? 0 : v.officialEfficiency || 0} unit={effUnit(v)} />
        <div className="sub">
          {off.state === 'suspect' ? (
            <span className="state">
              <i className="dot soon" />
              공인 연비 확인 필요
            </span>
          ) : ratio ? (
            <span className="state">
              <i className={`dot ${ratio >= 0.9 ? 'ok' : ratio >= 0.75 ? 'soon' : 'over'}`} />
              {effUnit(v)} · 공인 대비 {Math.round(ratio * 100)}%
            </span>
          ) : recentEff ? (
            `${effUnit(v)} · 가득 주유 ${recentSeg.length}번 평균`
          ) : (
            '가득 주유가 쌓이면 나와요'
          )}
        </div>
      </div>

      {schedRest.length > 0 && (
        <div className="card wide">
          <div className="card-title">다가오는 일정</div>
          {schedRest.map((s) => (
            <div key={s.label} className="dday">
              <b style={{ color: s.days <= 7 ? 'var(--accent)' : undefined }}>{s.days === 0 ? 'D-DAY' : s.days > 0 ? `D-${s.days}` : `D+${-s.days}`}</b>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 14.5 }}>{s.label}</div>
                <div className="row-sub">
                  {s.date.slice(5).replace('-', '/')} · {s.note}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="card wide" style={{ paddingBottom: 6 }}>
        <div className="card-title">
          최근 기록
          <button onClick={goRecords} style={{ color: 'var(--brand)', fontSize: 12.5, fontWeight: 600 }}>
            전체 보기
          </button>
        </div>
        {d.entries.length === 0 ? (
          <div className="empty">아래 '주유 기록'을 눌러 첫 기록을 남겨 보세요.</div>
        ) : (
          <div className="rows">
            {d.entries.slice(0, 5).map((e) => (
              <EntryRow key={e.log.id} e={e} v={v} onOpen={onOpen} />
            ))}
          </div>
        )}
      </div>

      {budgetOpen && (
        <Sheet
          title="월 예산"
          sub="한 달 차량비(주유·정비·기타)를 얼마 안에서 쓸지 정해요"
          onClose={() => setBudgetOpen(false)}
          foot={
            <>
              {budget ? (
                <button className="btn ghost" onClick={() => { ledger.setSettings({ budget: 0 }); setBudgetOpen(false); }}>
                  예산 끄기
                </button>
              ) : null}
              <button className="btn primary" disabled={!budgetText} onClick={() => { ledger.setSettings({ budget: Number(budgetText) || 0 }); setBudgetOpen(false); }}>
                저장
              </button>
            </>
          }
        >
          <NumField label="한 달 예산" unit="원" value={budgetText} onChange={setBudgetText} big autoFocus placeholder="300,000" />
          <div className="chips" style={{ marginTop: 10 }}>
            {[200000, 300000, 400000, 500000].map((n) => (
              <button key={n} className={`chip${budgetText === n ? ' on' : ''}`} onClick={() => setBudgetText(n)}>
                {man(n)}원
              </button>
            ))}
          </div>
          <p className="hint" style={{ marginTop: 10 }}>
            {prev.total ? `지난달 차량비는 ${fmt(prev.total)}원이었어요.` : '정해 두면 홈 원형 게이지가 이번 달 쓴 비율을 보여 줘요.'}
          </p>
        </Sheet>
      )}
    </div>
  );
}

/* ───────────────── 기록 ───────────────── */
type RecKind = Kind | 'trip' | 'all';
const KIND_COLOR: Record<string, string> = { fuel: 'var(--brand)', maint: 'var(--accent)', other: 'var(--other)', trip: 'var(--leaf)' };

function Ring({ kinds }: { kinds: string[] }) {
  if (!kinds.length) return null;
  const r = 15.5;
  const c = 2 * Math.PI * r;
  const seg = c / kinds.length;
  return (
    <svg viewBox="0 0 36 36" aria-hidden="true">
      {kinds.map((k, i) => (
        <circle key={k} cx="18" cy="18" r={r} fill="none" stroke={KIND_COLOR[k]} strokeWidth="2.6" strokeDasharray={`${seg - (kinds.length > 1 ? 2 : 0)} ${c}`} strokeDashoffset={-seg * i} transform="rotate(-90 18 18)" strokeLinecap="round" />
      ))}
    </svg>
  );
}

/* ───────── 주유·정비 칸 한 줄 멘트 + 통통 모션 (스타리아 콘셉트) ───────── */
const fuelTalk = (n: number) => (n === 0 ? '아직 배가 안 고파요!' : n <= 2 ? '든든하게 밥 먹었어요' : n <= 4 ? '씽씽 달릴 준비 완료!' : '이번 달 대식가 모드!');
const maintTalk = (n: number) => (n === 0 ? '튼튼하게 달리는 중!' : n <= 2 ? '살짝 점검 완료!' : '단골 정비소 되겠어요');
/** 새 기록이 늘었는지 보고(달별로 기억) 통통 튀게 함 */
function useBounce(key: string, n: number) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let seen = -1;
    try {
      seen = Number(localStorage.getItem('scl-seen-' + key) ?? -1);
      localStorage.setItem('scl-seen-' + key, String(n));
    } catch {
      /* 무시 */
    }
    if (seen >= 0 && n > seen) setTick((t) => t + 1);
  }, [key, n]);
  return [tick, () => setTick((t) => t + 1)] as const;
}

export function Records({ ledger, v, onOpen, onOpenTrip }: { ledger: Ledger; v: Vehicle; onOpen: (e: Entry) => void; onOpenTrip: (t: TripLog) => void }) {
  const d = useVehicleData(ledger, v)!;
  const [ym, setYm] = useState(thisYm());
  const [kind, setKind] = useState<RecKind>('all');
  const [view, setViewState] = useState<'list' | 'cal'>(() => {
    try {
      return localStorage.getItem('scl-rec-view') === 'cal' ? 'cal' : 'list';
    } catch {
      return 'list';
    }
  });
  const setView = (x: 'list' | 'cal') => {
    setViewState(x);
    setDay('');
    try {
      localStorage.setItem('scl-rec-view', x);
    } catch {
      /* 무시 */
    }
  };
  const [q, setQ] = useState('');
  const [day, setDay] = useState('');
  const sum = monthSum(ym, d.entries, d.seg.segments);
  const [fuelBump, bumpFuel] = useBounce(`fuel-${v.id}-${ym}`, sum.fuelCount);
  const [maintBump, bumpMaint] = useBounce(`maint-${v.id}-${ym}`, sum.maintCount);
  const [etcBump, setEtcBump] = useState<Record<string, number>>({});
  const bumpEtc = (k: string) => setEtcBump((m) => ({ ...m, [k]: (m[k] ?? 0) + 1 }));
  const trips = ledger.trips.filter((t) => t.vehicleId === v.id);
  const query = q.trim().toLowerCase();
  const textOf = (e: Entry) =>
    (e.kind === 'fuel' ? `${e.log.stationName} ${e.log.stationLocation} ${e.log.memo ?? ''}` : e.kind === 'maint' ? `${e.log.itemName} ${MAINT_LABEL[e.log.category]} ${e.log.shopName} ${e.log.memo ?? ''}` : `${OTHER_LABEL[e.log.category]} ${e.log.memo ?? ''}`).toLowerCase();
  const tripText = (t: TripLog) => `${t.from ?? ''} ${t.to ?? ''} ${t.memo ?? ''} ${t.purpose ? PURPOSE_LABEL[t.purpose] : '미분류'}`.toLowerCase();

  // 검색 중이면 모든 달에서, 아니면 이 달만
  const inScope = (date: string) => (query ? true : ymOf(date) === ym) && (!day || date === day);
  const monthEntries = d.entries.filter((e) => inScope(e.date) && (!query || textOf(e).includes(query)));
  const monthTrips = trips.filter((t) => inScope(t.date) && (!query || tripText(t).includes(query)));
  type Item = { date: string; key: string; cost: number; km: number; node: React.ReactNode };
  const items: Item[] = [
    ...(kind === 'all' || kind === 'fuel' || kind === 'maint' || kind === 'other'
      ? monthEntries.filter((e) => kind === 'all' || e.kind === kind).map((e) => ({ date: e.date, key: e.log.id, cost: e.cost, km: 0, node: <EntryRow key={e.log.id} e={e} v={v} onOpen={onOpen} /> }))
      : []),
    ...(kind === 'all' || kind === 'trip' ? monthTrips.map((t) => ({ date: t.date, key: t.id, cost: 0, km: t.km, node: <TripRow key={t.id} t={t} onOpen={onOpenTrip} /> })) : []),
  ].sort((a, b) => b.date.localeCompare(a.date));
  const firstYm = [...d.entries.map((e) => e.date), ...trips.map((t) => t.date)].sort()[0]?.slice(0, 7) ?? thisYm();
  const [y, m] = ym.split('-').map(Number);
  const days = new Date(y, m, 0).getDate();
  const byDay = new Map<number, Set<string>>();
  const add = (date: string, k: string) => {
    if (ymOf(date) !== ym) return;
    const dd = Number(date.slice(8, 10));
    if (!byDay.has(dd)) byDay.set(dd, new Set());
    byDay.get(dd)!.add(k);
  };
  d.entries.forEach((e) => add(e.date, e.kind));
  trips.forEach((t) => add(t.date, 'trip'));
  const today = todayStr();
  const tripKm = trips.filter((t) => ymOf(t.date) === ym).reduce((a, t) => a + t.km, 0);

  const groups: { date: string; items: Item[] }[] = [];
  items.forEach((it) => {
    const g = groups[groups.length - 1];
    if (g && g.date === it.date) g.items.push(it);
    else groups.push({ date: it.date, items: [it] });
  });

  const jump = (dd: number) => {
    const el = document.getElementById(`day-${ym}-${String(dd).padStart(2, '0')}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const firstDow = (new Date(y, m - 1, 1).getDay() + 6) % 7; // 월요일 시작

  return (
    <div>
      <div className="search">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" style={{ color: 'var(--muted)' }}>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="주유소·정비소·장소·메모 찾기" aria-label="기록 찾기" />
        {q && (
          <button onClick={() => setQ('')} aria-label="지우기" style={{ color: 'var(--muted)' }}>
            <IX size={16} />
          </button>
        )}
      </div>

      {!query && (
        <>
          <div className="monthbar">
            <button onClick={() => { setYm(addMonths(ym, -1)); setDay(''); }} disabled={ym <= firstYm} aria-label="지난달">
              <ILeft />
            </button>
            <b>{ymLabel(ym)}</b>
            <button onClick={() => { setYm(addMonths(ym, 1)); setDay(''); }} disabled={ym >= thisYm()} aria-label="다음 달">
              <IRight />
            </button>
          </div>

          <div className="card" style={{ marginBottom: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <div>
                <span className="label">이 달 합계</span>
                <div className="num-card" style={{ marginTop: 0 }}>
                  {fmt(sum.total)}
                  <span className="unit">원</span>
                </div>
              </div>
              <div className="seg">
                <button className={view === 'list' ? 'on' : ''} onClick={() => setView('list')}>
                  한 줄
                </button>
                <button className={view === 'cal' ? 'on' : ''} onClick={() => setView('cal')}>
                  달력
                </button>
              </div>
            </div>
            <div className="grid" style={{ gridTemplateColumns: 'repeat(4,1fr)', marginTop: 10, gap: 6 }}>
              {([
                ['fuel', '주유', sum.fuelCount, '회', `${wonShort(sum.fuelCost)}원`],
                ['maint', '정비', sum.maintCount, '건', `${wonShort(sum.maintCost)}원`],
                ['other', '기타', sum.otherCount, '건', `${wonShort(sum.otherCost)}원`],
                ['trip', '운행', trips.filter((t) => ymOf(t.date) === ym).length, '건', `${fmt(tripKm)}km`],
              ] as const).map(([k, label, n, u, sub]) => (
                <button key={k} className="sumtile has-mascot" onClick={() => { setKind(kind === k ? 'all' : k); if (k === 'fuel') bumpFuel(); else if (k === 'maint') bumpMaint(); else bumpEtc(k); }} style={{ background: kind === k ? 'var(--brand-tint)' : 'var(--surface-100)', borderRadius: 12, padding: '8px 8px', textAlign: 'left', minWidth: 0 }}>
                  {(() => {
                    const t = k === 'fuel' ? fuelBump : k === 'maint' ? maintBump : etcBump[k] ?? 0;
                    const src = k === 'fuel' || k === 'maint' ? `./quick/mascot-${k}.webp` : `./quick/${k}.webp`;
                    return (
                      <span key={t} className={`mascot${t ? ' bounce' : ''}${k === 'fuel' || k === 'maint' ? '' : ' plain'}`} aria-hidden="true">
                        <img src={src} alt="" draggable={false} />
                        <i className="spark s1">✦</i>
                        <i className="spark s2">✦</i>
                      </span>
                    );
                  })()}
                  <span className="label tile-lab">{label}</span>
                  <div className="num" style={{ fontSize: 20, lineHeight: '24px' }}>
                    {n}
                    <span className="unit">{u}</span>
                  </div>
                  <div className="sub" style={{ marginTop: 0, fontSize: 11.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{sub}</div>
                  {k === 'fuel' && <span className="talk fuel">{fuelTalk(n)}</span>}
                  {k === 'maint' && <span className="talk maint">{maintTalk(n)}</span>}
                </button>
              ))}
            </div>
            {sum.fuelCount > 0 && (
              <div className="sub" style={{ marginTop: 10 }}>
                {[`${fmt(sum.volume, 1)}${unitOf(v)}`, sum.avgUnitPrice ? `평균 ${fmt(sum.avgUnitPrice)}원/${unitOf(v)}` : '', sum.avgEff ? `실연비 ${fmt(sum.avgEff, 1)}${effUnit(v)}` : '', sum.distance ? `${fmt(sum.distance)}km` : '']
                  .filter(Boolean)
                  .join(' · ')}
              </div>
            )}
            {view === 'list' ? (
              <div className="strip" aria-label="날짜별 기록">
                {Array.from({ length: 31 }, (_, i) => i + 1).map((dd) => {
                  const ks = byDay.get(dd);
                  const date = `${ym}-${String(dd).padStart(2, '0')}`;
                  if (dd > days) return null;
                  return (
                    <button key={dd} className={`strip-day${date === today ? ' today' : ''}${ks ? ' has' : ''}`} onClick={() => ks && jump(dd)} aria-label={`${dd}일${ks ? ' 기록 있음' : ''}`}>
                      <i className={ks ? `on ${[...ks][0]}` : ''}>{dd}</i>
                      <span className="pips">{ks && [...ks].slice(1).map((k) => <span key={k} className={`pip ${k}`} />)}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="cal" aria-label="달력">
                {['월', '화', '수', '목', '금', '토', '일'].map((w) => (
                  <span key={w} className="dow">
                    {w}
                  </span>
                ))}
                {Array.from({ length: firstDow }, (_, i) => (
                  <span key={'e' + i} />
                ))}
                {Array.from({ length: days }, (_, i) => i + 1).map((dd) => {
                  const date = `${ym}-${String(dd).padStart(2, '0')}`;
                  const ks = [...(byDay.get(dd) ?? [])];
                  return (
                    <button key={dd} className={`${date === today ? 'today' : ''}${day === date ? ' sel' : ''}`} disabled={date > today} onClick={() => setDay(day === date ? '' : date)} aria-label={`${dd}일 기록 ${ks.length}종류`}>
                      <Ring kinds={ks} />
                      <span>{dd}</span>
                    </button>
                  );
                })}
              </div>
            )}
            <div className="legend">
              {(['fuel', 'maint', 'other', 'trip'] as const).map((k) => (
                <span key={k}>
                  <i className={`pip ${k}`} /> {{ fuel: '주유', maint: '정비', other: '기타', trip: '운행' }[k]}
                </span>
              ))}
            </div>
          </div>
        </>
      )}

      <div className="chips hscroll" style={{ marginBottom: 4, flexWrap: 'nowrap', overflowX: 'auto' }}>
        {(['all', 'fuel', 'maint', 'other', 'trip'] as const).map((k) => (
          <button key={k} className={`chip${kind === k ? ' on' : ''}`} style={{ flex: 'none' }} onClick={() => setKind(k)}>
            {k !== 'all' && <KindImg kind={k} size={20} />}
            {{ all: '전체', fuel: '주유', maint: '정비', other: '기타', trip: '운행' }[k]}
          </button>
        ))}
        {day && (
          <button className="chip on" style={{ flex: 'none' }} onClick={() => setDay('')}>
            {Number(day.slice(8))}일만 ✕
          </button>
        )}
      </div>

      {groups.length === 0 && <div className="card empty">{query ? `'${q}' 기록이 없어요.` : day ? '이날 기록이 없어요.' : `${ymLabel(ym, false)} 기록이 없어요.`}</div>}
      {groups.map((g) => {
        const cost = g.items.reduce((a, x) => a + x.cost, 0);
        const km = g.items.reduce((a, x) => a + x.km, 0);
        return (
          <div key={g.date} id={`day-${g.date}`} style={{ scrollMarginTop: 12 }}>
            <div className="daybar">
              <span>
                <b>
                  {query ? `${g.date.slice(0, 4)}년 ` : ''}
                  {Number(g.date.slice(5, 7))}월 {Number(g.date.slice(8))}일
                </b>{' '}
                {weekday(g.date)}요일
              </span>
              <span>{[cost ? `${fmt(cost)}원` : '', km ? `${fmt(km)}km` : ''].filter(Boolean).join(' · ')}</span>
            </div>
            <div className="card" style={{ padding: '2px 14px' }}>
              <div className="rows">{g.items.map((x) => x.node)}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
