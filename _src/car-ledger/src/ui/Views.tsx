import { useMemo, useState } from 'react';
import type { Ledger } from '../store';
import { MAINT_LABEL, OTHER_LABEL, PURPOSE_LABEL, type Entry, type TripLog, type Vehicle } from '../types';
import { TripRow, unclassified } from './Trips';
import {
  addMonths, consumables, officialCheck, daysBetween, effUnit, entriesOf, fmt, fuelSegments, monthSum, thisYm, todayStr, unitOf, weekday, wonShort, ymLabel, ymOf,
} from '../calc';
import { IKindIcon, ILeft, IRight, IX } from './icons';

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
      <span className={`ico ${e.kind}`}>
        <IKindIcon kind={e.kind} />
      </span>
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

export function Home({ ledger, v, onOpen, goRecords, goManage, goReport, editVehicle }: { ledger: Ledger; v: Vehicle; onOpen: (e: Entry) => void; goRecords: () => void; goManage: () => void; goReport: () => void; editVehicle: () => void }) {
  const d = useVehicleData(ledger, v)!;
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

  return (
    <div className="grid">
      <div className={`hero${v.photo ? ' has-photo' : ''}`} style={v.photo ? { backgroundImage: `url(${v.photo})` } : undefined}>
        <span className="label">{m}월 차량비</span>
        <div className="num-hero">
          {fmt(cur.total)}
          <span className="unit">원</span>
        </div>
        <div className="delta">
          {prev.total || cur.total ? (diff === 0 ? '지난달과 같아요' : `지난달보다 ${fmt(Math.abs(diff))}원 ${diff > 0 ? '더 씀' : '덜 씀'}`) : '이번 달 첫 기록을 남겨 보세요'}
        </div>
        <div className="hero-row">
          <span className="hero-pill">주유 {cur.fuelCount}회</span>
          <span className="hero-pill">정비 {cur.maintCount}건</span>
          <span className="hero-pill">기타 {cur.otherCount}건</span>
        </div>
      </div>

      <div className="card">
        <span className="label">이번 달 주유비</span>
        <div className="num-card">
          {wonShort(cur.fuelCost)}
          <span className="unit">원</span>
        </div>
        <div className="sub">{cur.volume ? `${fmt(cur.volume, 1)}${unitOf(v)} · 평균 ${fmt(cur.avgUnitPrice)}원` : '아직 주유 없음'}</div>
      </div>
      <div className="card">
        <span className="label">최근 실연비</span>
        <div className="num-card">
          {recentEff ? fmt(recentEff, 1) : '-'}
          <span className="unit">{effUnit(v)}</span>
        </div>
        <div className="sub">
          {off.state === 'suspect' ? (
            <span className="state">
              <i className="dot soon" />
              공인 연비 확인 필요
            </span>
          ) : ratio ? (
            <span className="state">
              <i className={`dot ${ratio >= 0.9 ? 'ok' : ratio >= 0.75 ? 'soon' : 'over'}`} />
              공인 대비 {Math.round(ratio * 100)}%
            </span>
          ) : recentEff ? (
            `가득 주유 ${recentSeg.length}번 평균`
          ) : (
            '가득 주유 기록이 쌓이면 나와요'
          )}
        </div>
      </div>
      <div className="card">
        <span className="label">km당 비용</span>
        <div className="num-card">
          {cur.perKm ? fmt(cur.perKm) : '-'}
          <span className="unit">원</span>
        </div>
        <div className="sub">{cur.distance ? `이번 달 ${fmt(cur.distance)}km 주행` : '트립 거리를 넣으면 나와요'}</div>
      </div>
      <div className="card">
        <span className="label">마지막 주유</span>
        <div className="num-card">
          {lastFuel ? (daysBetween(lastFuel.date, todayStr()) === 0 ? '오늘' : `${daysBetween(lastFuel.date, todayStr())}일 전`) : '-'}
        </div>
        <div className="sub">{lastFuel ? `${lastFuel.date.slice(5).replace('-', '/')} · ${fmt(lastFuel.cost)}원` : '기록 없음'}</div>
      </div>
      <button className="card tap" onClick={editVehicle}>
        <span className="label">누적 주행거리</span>
        <div className="num-card">
          {fmt(v.currentMileage || 0)}
          <span className="unit">km</span>
        </div>
        <div className="sub">눌러서 수정</div>
      </button>
      <button className="card tap" onClick={goManage}>
        <span className="label">소모품</span>
        <div className="num-card">
          {!hasCons ? '기록 없음' : due.length ? `${due.length}개` : '양호'}
        </div>
        <div className="sub">
          {due.length ? (
            <span className="state">
              <i className={`dot ${due.some((c) => c.status === 'over') ? 'over' : 'soon'}`} />
              {due[0].name} {due[0].status === 'over' ? '지남' : '곧 교체'}
            </span>
          ) : cons.some((c) => c.hasRecord) ? (
            <span className="state">
              <i className="dot ok" />
              교체할 것 없음
            </span>
          ) : (
            '정비 기록을 넣으면 계산돼요'
          )}
        </div>
      </button>

      <button className="card tap wide" onClick={goReport}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <div style={{ minWidth: 0 }}>
            <span className="label">{m}월 운행 · 업무용</span>
            <div className="num-card">
              {fmt(tripMonth.work)}
              <span className="unit">km</span>
              <span className="unit" style={{ marginLeft: 8 }}>/ 전체 {fmt(tripMonth.total)}km</span>
            </div>
            <div className="sub">
              {review.km ? (
                <span className="state">
                  <i className="dot soon" />
                  분류 안 된 주행 {fmt(review.km)}km · 눌러서 분류하기
                </span>
              ) : (
                '운행 보고서 · 국세청 운행기록부로 내보내기'
              )}
            </div>
          </div>
          <IRight size={18} />
        </div>
      </button>

      {sched.length > 0 && (
        <div className="card wide">
          <div className="card-title">다가오는 일정</div>
          {sched.map((s) => (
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
                <button key={k} onClick={() => setKind(kind === k ? 'all' : k)} style={{ background: kind === k ? 'var(--brand-tint)' : 'var(--surface-100)', borderRadius: 12, padding: '8px 8px', textAlign: 'left', minWidth: 0 }}>
                  <span className="label">{label}</span>
                  <div className="num" style={{ fontSize: 20, lineHeight: '24px' }}>
                    {n}
                    <span className="unit">{u}</span>
                  </div>
                  <div className="sub" style={{ marginTop: 0, fontSize: 11.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{sub}</div>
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
                  if (dd > days) return <span key={dd} />;
                  return (
                    <button key={dd} className={`strip-day${date === today ? ' today' : ''}`} onClick={() => ks && jump(dd)} aria-label={`${dd}일`}>
                      <i>{dd % 5 === 0 || dd === 1 ? dd : '·'}</i>
                      {ks && [...ks].map((k) => <span key={k} className={`pip ${k}`} />)}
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
