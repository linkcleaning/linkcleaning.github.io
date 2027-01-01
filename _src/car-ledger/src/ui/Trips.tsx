/**
 * 운행일지 — 업무/출퇴근/개인 분류, 검토함(밀어서 분류), 운행 보고서(국세청 운행기록부 서식 엑셀·PDF)
 * 참고: 국세청 「업무용승용차 운행기록부」 ⑤주행 전 계기판 ⑥주행 후 계기판 ⑦주행거리 ⑧출퇴근용 ⑨일반업무용
 */
import { useMemo, useRef, useState } from 'react';
import type { Ledger } from '../store';
import { uid } from '../store';
import { PURPOSE_LABEL, type FuelLog, type TripLog, type TripPurpose, type Vehicle } from '../types';
import { addMonths, fmt, pad, thisYm, todayStr, weekday, ymLabel } from '../calc';
import { NumField, Sheet, TextField, TwoTap } from './common';
import { shareOrDownload } from '../backup';
import { KindImg, carSide } from './icons';
import { compressImage } from './OtherSheets';

export const PURPOSES: TripPurpose[] = ['business', 'personal']; // 출퇴근은 고르는 칸에서 뺌(예전 기록은 그대로 집계)
export const PURPOSE_COLOR: Record<TripPurpose | 'none', string> = {
  business: 'var(--leaf)',
  commute: 'var(--accent)',
  personal: 'var(--brand)',
  none: 'var(--other)',
};

/** 주유 트립 중 아직 운행일지로 분류 안 된 것 */
export function unclassified(ledger: Ledger, v: Vehicle) {
  const used = new Set(ledger.trips.filter((t) => t.sourceFuelId).map((t) => t.sourceFuelId));
  const fuels = ledger.fuel
    .filter((f) => f.vehicleId === v.id && f.tripDistance > 0 && !used.has(f.id) && (!ledger.settings.reviewFrom || f.date >= ledger.settings.reviewFrom))
    .sort((a, b) => b.date.localeCompare(a.date));
  const trips = ledger.trips.filter((t) => t.vehicleId === v.id && !t.purpose);
  return { fuels, trips, km: fuels.reduce((a, f) => a + f.tripDistance, 0) + trips.reduce((a, t) => a + t.km, 0) };
}

function tripFromFuel(f: FuelLog, purpose: TripPurpose, user?: string): TripLog {
  return {
    id: uid('tr'),
    vehicleId: f.vehicleId,
    date: f.date,
    km: f.tripDistance,
    odoStart: f.odometer ? f.odometer - f.tripDistance : undefined,
    odoEnd: f.odometer || undefined,
    purpose,
    user,
    memo: '주유 사이 주행',
    sourceFuelId: f.id,
    createdAt: new Date().toISOString(),
  };
}

/* ───────── 출발 → 도착 (계기판 숫자 두 번으로 자동 계산) ───────── */
export type PendingTrip = { vehicleId: string; odoStart: number; date: string; time: string; purpose?: TripPurpose; from?: string; photo?: string };
const PKEY = 'smart_car_trip_pending';
export function getPending(vehicleId: string): PendingTrip | null {
  try {
    const all = JSON.parse(localStorage.getItem(PKEY) || '{}') as Record<string, PendingTrip>;
    return all[vehicleId] ?? null;
  } catch {
    return null;
  }
}
function setPending(vehicleId: string, p: PendingTrip | null) {
  try {
    const all = JSON.parse(localStorage.getItem(PKEY) || '{}') as Record<string, PendingTrip>;
    if (p) all[vehicleId] = p;
    else delete all[vehicleId];
    localStorage.setItem(PKEY, JSON.stringify(all));
  } catch {
    /* 무시 */
  }
}

/* ───────── 📷 계기판 사진으로 누적 거리 읽기 ───────── */
const ODO_API = 'https://linkclean-promo.han0829.workers.dev/api/odo-read';
function OdoCamera({ hint, onRead, label = '계기판 찍어서 넣기' }: { hint?: number; onRead: (odo: number, photo: string) => void; label?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const pick = async (f?: File) => {
    if (!f) return;
    setBusy(true);
    setMsg('계기판 숫자 읽는 중…');
    try {
      const [big, thumb] = await Promise.all([compressImage(f, 1400, 0.82), compressImage(f, 520, 0.6)]);
      const r = await fetch(ODO_API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image: big, hint }) });
      const j = await r.json().catch(() => ({}));
      if (j.ok && j.odo) {
        onRead(j.odo, thumb);
        const far = hint && (j.odo < hint - 50 || j.odo > hint + 3000);
        setMsg(far ? `${fmt(j.odo)}km로 읽었어요. 앱 기록(${fmt(hint)}km)과 차이가 커요 — 맞는지 꼭 봐 주세요.` : `${fmt(j.odo)}km로 읽었어요. 맞는지 확인해 주세요.`);
      } else setMsg(j.error || '숫자를 못 읽었어요. 다시 찍거나 직접 넣어 주세요.');
    } catch {
      setMsg('인터넷이 안 돼서 못 읽었어요. 숫자를 직접 넣어 주세요.');
    } finally {
      setBusy(false);
      if (ref.current) ref.current.value = '';
    }
  };
  return (
    <div className="odocam">
      <input ref={ref} type="file" accept="image/*" capture="environment" hidden onChange={(e) => pick(e.target.files?.[0])} />
      <button type="button" className="btn odocam-btn" disabled={busy} onClick={() => ref.current?.click()}>
        <span aria-hidden="true">📷</span> {busy ? '읽는 중…' : label}
      </button>
      {msg && <p className="hint">{msg}</p>}
    </div>
  );
}

/* ───────── 운행 기록 입력 ───────── */
export function TripSheet({ ledger, vehicle, editing, onClose, onSaved }: { ledger: Ledger; vehicle: Vehicle; editing?: TripLog; onClose: () => void; onSaved: (m: string) => void }) {
  const [purpose, setPurpose] = useState<TripPurpose | undefined>(editing ? editing.purpose : (getPending(vehicle.id)?.purpose ?? 'business'));
  const [date, setDate] = useState(editing?.date ?? todayStr());
  const [from, setFrom] = useState(editing?.from ?? '');
  const [to, setTo] = useState(editing?.to ?? '');
  const [km, setKm] = useState<number | ''>(editing?.km ?? '');
  const [o1, setO1] = useState<number | ''>(editing?.odoStart ?? '');
  const [o2, setO2] = useState<number | ''>(editing?.odoEnd ?? '');
  const [memo, setMemo] = useState(editing?.memo ?? '');
  const [showOdo, setShowOdo] = useState(Boolean(editing?.odoStart));
  const pending = editing ? null : getPending(vehicle.id);
  const [mode, setMode] = useState<'depart' | 'arrive' | 'manual'>(editing ? 'manual' : pending ? 'arrive' : 'depart');
  const [startOdo, setStartOdo] = useState<number | ''>(vehicle.currentMileage || '');
  const [endOdo, setEndOdo] = useState<number | ''>('');
  const [photo1, setPhoto1] = useState<string | undefined>();
  const [photo2, setPhoto2] = useState<string | undefined>();
  const places = useMemo(() => {
    const m = new Map<string, number>();
    ledger.trips.filter((t) => t.vehicleId === vehicle.id).forEach((t) => [t.from, t.to].forEach((p) => p && m.set(p, (m.get(p) ?? 0) + 1)));
    return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([p]) => p).slice(0, 6);
  }, [ledger.trips, vehicle.id]);

  const odoKm = o1 !== '' && o2 !== '' && Number(o2) > Number(o1) ? Number(o2) - Number(o1) : 0;
  const finalKm = odoKm || Number(km) || 0;

  const save = () => {
    ledger.saveTrip({
      id: editing?.id ?? uid('tr'),
      vehicleId: vehicle.id,
      date,
      from: from.trim() || undefined,
      to: to.trim() || undefined,
      km: finalKm,
      odoStart: o1 === '' ? undefined : Number(o1),
      odoEnd: o2 === '' ? undefined : Number(o2),
      purpose,
      user: editing?.user ?? (ledger.settings.driver || undefined),
      memo: memo.trim() || undefined,
      sourceFuelId: editing?.sourceFuelId,
      createdAt: editing?.createdAt ?? new Date().toISOString(),
    });
    onSaved(editing ? '운행 기록을 고쳤어요' : `${purpose ? PURPOSE_LABEL[purpose] : '미분류'} 운행 ${fmt(finalKm)}km 기록했어요`);
  };

  const bumpMileage = (n: number) => {
    if (n > (vehicle.currentMileage || 0)) ledger.saveVehicle({ ...vehicle, currentMileage: n });
  };
  const depart = () => {
    const n = Number(startOdo);
    const now = new Date();
    setPending(vehicle.id, { vehicleId: vehicle.id, odoStart: n, date: todayStr(), time: `${pad(now.getHours())}:${pad(now.getMinutes())}`, purpose, from: from.trim() || undefined, photo: photo1 });
    bumpMileage(n);
    onSaved(`출발 ${fmt(n)}km 저장했어요 · 도착하면 '운행'을 눌러 주세요`);
  };
  const arriveKm = pending && endOdo !== '' && Number(endOdo) > pending.odoStart ? Number(endOdo) - pending.odoStart : 0;
  const arrive = () => {
    if (!pending || !arriveKm) return;
    ledger.saveTrip({
      id: uid('tr'),
      vehicleId: vehicle.id,
      date: pending.date,
      from: pending.from,
      to: to.trim() || undefined,
      km: arriveKm,
      odoStart: pending.odoStart,
      odoEnd: Number(endOdo),
      purpose,
      user: ledger.settings.driver || undefined,
      memo: memo.trim() || undefined,
      odoPhotoStart: pending.photo,
      odoPhotoEnd: photo2,
      createdAt: new Date().toISOString(),
    });
    bumpMileage(Number(endOdo));
    setPending(vehicle.id, null);
    onSaved(`${purpose ? PURPOSE_LABEL[purpose] : '미분류'} 운행 ${fmt(arriveKm)}km 기록했어요`);
  };

  // 주의: 컴포넌트(<Place/>)로 쓰면 글자마다 새로 만들어져 아이폰 키보드가 닫힘 → 함수로 호출
  const place = (label: string, value: string, set: (v: string) => void) => (
    <div>
      <TextField label={label} value={value} onChange={set} placeholder={label === '출발지' ? '예: 회사, 사무실, 거래처' : label === '출발' ? '예: 사무실' : '예: 노형동 현장'} />
      {places.length > 0 && !value && (
        <div className="chips hscroll" style={{ marginTop: 6, flexWrap: 'nowrap', overflowX: 'auto' }}>
          {places.map((p) => (
            <button key={p} className="chip" style={{ flex: 'none' }} onClick={() => set(p)}>
              {p}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  if (mode === 'depart')
    return (
      <Sheet
        title="운행 출발"
        sub="출발 전 계기판 누적 거리를 입력해 주세요."
        onClose={onClose}
        foot={
          <button className="btn primary" disabled={!startOdo} onClick={depart}>
            운행 시작하기 (도착 후 거리 입력)
          </button>
        }
      >
      <div className="purpose3 pics">
        {PURPOSES.map((p) => (
          <button key={p} type="button" className={`pp pic ${p}${purpose === p ? ' on' : ''}`} onClick={() => setPurpose(p)} aria-label={PURPOSE_LABEL[p]} aria-pressed={purpose === p}>
            <img src={`./quick/pp-${p}.webp`} alt="" draggable={false} />
          </button>
        ))}
      </div>
        <OdoCamera label="계기판 촬영 (자동 입력)" hint={vehicle.currentMileage || undefined} onRead={(n, ph) => { setStartOdo(n); setPhoto1(ph); }} />
        <NumField big label="출발 전 계기판 누적 거리" unit="km" value={startOdo} onChange={setStartOdo} placeholder="0" />
        {photo1 ? <img className="odo-thumb" src={photo1} alt="출발 계기판 사진" /> : <p className="hint">이전 운행 기록 기준의 누적 거리입니다. 계기판과 다르면 수정해 주세요.</p>}
        {place("출발지", from, setFrom)}
        <button className="more" onClick={() => setMode('manual')}>
          지난 운행 직접 입력하기 ›
        </button>
      </Sheet>
    );
  if (mode === 'arrive' && pending)
    return (
      <Sheet
        title="운행 도착"
        sub={`출발 ${fmt(pending.odoStart)}km · ${pending.date === todayStr() ? '오늘' : `${Number(pending.date.slice(5, 7))}/${Number(pending.date.slice(8))}`} ${pending.time}${pending.from ? ` · ${pending.from}` : ''}`}
        onClose={onClose}
        foot={
          <>
            <TwoTap label="출발 취소" armedLabel="한 번 더" icon={false} className="btn danger" onConfirm={() => { setPending(vehicle.id, null); onSaved('출발 기록을 지웠어요'); }} />
            <button className="btn primary" disabled={!arriveKm} onClick={arrive}>
              {arriveKm ? `도착 · ${fmt(arriveKm)}km 저장` : '도착 저장'}
            </button>
          </>
        }
      >
      <div className="purpose3 pics">
        {PURPOSES.map((p) => (
          <button key={p} type="button" className={`pp pic ${p}${purpose === p ? ' on' : ''}`} onClick={() => setPurpose(p)} aria-label={PURPOSE_LABEL[p]} aria-pressed={purpose === p}>
            <img src={`./quick/pp-${p}.webp`} alt="" draggable={false} />
          </button>
        ))}
      </div>
        <OdoCamera hint={pending.odoStart} onRead={(n, ph) => { setEndOdo(n); setPhoto2(ph); }} />
        <NumField big label="도착 계기판 (누적 주행거리)" unit="km" value={endOdo} onChange={setEndOdo} placeholder={String(pending.odoStart)} />
        {photo2 && <img className="odo-thumb" src={photo2} alt="도착 계기판 사진" />}
        <p className="hint">
          {endOdo !== '' && !arriveKm ? `출발(${fmt(pending.odoStart)}km)보다 큰 숫자를 넣어 주세요.` : arriveKm ? `주행 거리 ${fmt(arriveKm)}km가 자동으로 들어가요.` : '계기판의 누적 거리를 그대로 넣으면 주행 거리는 자동으로 계산돼요.'}
        </p>
        {place("도착", to, setTo)}
        <TextField label="메모" value={memo} onChange={setMemo} placeholder="예: 견적 방문" />
      </Sheet>
    );

  return (
    <Sheet
      title={editing ? '운행 기록 고치기' : '운행 기록'}
      sub={`${vehicle.name} · 업무용 운행기록부에 들어가요`}
      onClose={onClose}
      foot={
        <>
          {editing && <TwoTap label="삭제" armedLabel="한 번 더" icon={false} className="btn danger" onConfirm={() => { ledger.deleteTrip(editing.id); onSaved('운행 기록을 지웠어요'); }} />}
          <button className="btn primary" disabled={!finalKm} onClick={save}>
            {editing ? '고친 내용 저장' : '저장'}
          </button>
        </>
      }
    >
      <div className="purpose3 pics">
        {PURPOSES.map((p) => (
          <button key={p} type="button" className={`pp pic ${p}${purpose === p ? ' on' : ''}`} onClick={() => setPurpose(p)} aria-label={PURPOSE_LABEL[p]} aria-pressed={purpose === p}>
            <img src={`./quick/pp-${p}.webp`} alt="" draggable={false} />
          </button>
        ))}
      </div>
      <NumField big label="주행거리" unit="km" value={odoKm || km} onChange={(v) => { setKm(v); if (odoKm) { setO1(''); setO2(''); } }} placeholder="0" />
      {!showOdo ? (
        <button className="more" onClick={() => setShowOdo(true)}>
          계기판 숫자로 넣기 (주행 전·후) ▾
        </button>
      ) : (
        <div className="pair">
          <NumField label="주행 전 계기판" unit="km" value={o1} onChange={setO1} placeholder={String(vehicle.currentMileage || '')} />
          <NumField label="주행 후 계기판" unit="km" value={o2} onChange={setO2} />
        </div>
      )}
      {(editing?.odoPhotoStart || editing?.odoPhotoEnd) && (
        <div className="pair">
          {editing?.odoPhotoStart ? <figure className="odo-fig"><img className="odo-thumb" src={editing.odoPhotoStart} alt="출발 계기판" /><figcaption>출발 계기판</figcaption></figure> : <span />}
          {editing?.odoPhotoEnd ? <figure className="odo-fig"><img className="odo-thumb" src={editing.odoPhotoEnd} alt="도착 계기판" /><figcaption>도착 계기판</figcaption></figure> : <span />}
        </div>
      )}
      {place("출발", from, setFrom)}
      {place("도착", to, setTo)}
      <div className="pair">
        <TextField label="날짜" type="date" value={date} onChange={setDate} />
        <TextField label="메모" value={memo} onChange={setMemo} placeholder="예: 견적 방문" />
      </div>
    </Sheet>
  );
}

/* ───────── 검토함: 밀어서 분류 ───────── */
function SwipeCard({ title, sub, km, onPick, onOpen }: { title: string; sub: string; km: number; onPick: (p: TripPurpose) => void; onOpen?: () => void }) {
  const [dx, setDx] = useState(0);
  const start = useRef<number | null>(null);
  const done = (p: TripPurpose) => {
    setDx(p === 'business' ? 400 : -400);
    setTimeout(() => onPick(p), 160);
  };
  return (
    <div className="swipe-wrap">
      <div className="swipe-bg">
        <span style={{ color: 'var(--leaf)', opacity: dx > 30 ? 1 : 0.35 }}>업무 ←밀기</span>
        <span style={{ color: 'var(--brand)', opacity: dx < -30 ? 1 : 0.35 }}>밀기→ 개인</span>
      </div>
      <div
        className="swipe-card"
        style={{ transform: `translateX(${dx}px)`, transition: start.current === null ? 'transform .18s' : 'none' }}
        onPointerDown={(e) => {
          start.current = e.clientX;
          (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
        }}
        onPointerMove={(e) => start.current !== null && setDx(e.clientX - start.current)}
        onPointerUp={() => {
          const d = dx;
          start.current = null;
          if (d > 90) done('business');
          else if (d < -90) done('personal');
          else setDx(0);
        }}
        onPointerCancel={() => {
          start.current = null;
          setDx(0);
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }} onClick={() => Math.abs(dx) < 5 && onOpen?.()}>
          <div style={{ minWidth: 0 }}>
            <div className="row-title">{title}</div>
            <div className="row-sub">{sub}</div>
          </div>
          <div className="num" style={{ fontSize: 22, whiteSpace: 'nowrap' }}>
            {fmt(km)}
            <span className="unit">km</span>
          </div>
        </div>
        <div className="purpose3 small" style={{ marginTop: 10 }}>
          {PURPOSES.map((p) => (
            <button key={p} type="button" className={`pp ${p}`} onClick={() => done(p)}>
              <i />
              {PURPOSE_LABEL[p]}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ReviewBox({ ledger, v, onOpenTrip, toast }: { ledger: Ledger; v: Vehicle; onOpenTrip: (t: TripLog) => void; toast: (m: string) => void }) {
  const u = unclassified(ledger, v);
  const [showAll, setShowAll] = useState(false);
  const items = [
    ...u.trips.map((t) => ({ key: t.id, date: t.date, title: [t.from, t.to].filter(Boolean).join(' → ') || '운행 기록', km: t.km, trip: t as TripLog | undefined, fuel: undefined as FuelLog | undefined })),
    ...u.fuels.map((f) => ({ key: f.id, date: f.date, title: '주유 사이에 달린 거리', km: f.tripDistance, trip: undefined, fuel: f })),
  ].sort((a, b) => b.date.localeCompare(a.date));
  if (!items.length) {
    return (
      <div className="card wide empty" style={{ padding: 18 }}>
        <span className="state" style={{ justifyContent: 'center' }}>
          <i className="dot ok" />
          검토할 주행이 없어요
        </span>
      </div>
    );
  }
  const pick = (it: (typeof items)[number], p: TripPurpose) => {
    if (it.trip) ledger.saveTrip({ ...it.trip, purpose: p });
    else if (it.fuel) ledger.saveTrip(tripFromFuel(it.fuel, p, ledger.settings.driver || undefined));
    toast(`${fmt(it.km)}km → ${PURPOSE_LABEL[p]}`);
  };
  const shown = showAll ? items : items.slice(0, 3);
  return (
    <div className="wide" style={{ gridColumn: '1/-1' }}>
      {shown.map((it) => (
        <SwipeCard
          key={it.key}
          title={it.title}
          sub={`${Number(it.date.slice(5, 7))}월 ${Number(it.date.slice(8))}일 (${weekday(it.date)})${it.fuel ? ' · 주유 때 넣은 트립' : ''}`}
          km={it.km}
          onPick={(p) => pick(it, p)}
          onOpen={it.trip ? () => onOpenTrip(it.trip!) : undefined}
        />
      ))}
      {items.length > 3 && (
        <button className="more" onClick={() => setShowAll(!showAll)}>
          {showAll ? '접기' : `${items.length - 3}건 더 보기`}
        </button>
      )}
      <p className="hint">오른쪽으로 밀면 업무, 왼쪽으로 밀면 개인이에요. 버튼으로 골라도 돼요.</p>
      {u.fuels.length > 1 && (
        <TwoTap
          label="지금까지 주유 트립은 검토하지 않기"
          armedLabel="한 번 더 누르면 오늘 이후 것만 검토해요"
          icon={false}
          onConfirm={() => {
            ledger.setSettings({ reviewFrom: todayStr() });
            toast('오늘 이후 주행만 검토함에 띄울게요');
          }}
        />
      )}
    </div>
  );
}

/* ───────── 운행 보고서 ───────── */
type Period = 'thisMonth' | 'lastMonth' | 'quarter' | 'year' | 'lastYear';
const PERIOD_LABEL: Record<Period, string> = { thisMonth: '이번 달', lastMonth: '지난 달', quarter: '이번 분기', year: '올해', lastYear: '작년' };
function range(p: Period): [string, string] {
  const ym = thisYm();
  const y = Number(ym.slice(0, 4));
  const m = Number(ym.slice(5));
  const end = (yy: number, mm: number) => `${yy}-${pad(mm)}-${pad(new Date(yy, mm, 0).getDate())}`;
  if (p === 'thisMonth') return [`${ym}-01`, end(y, m)];
  if (p === 'lastMonth') {
    const l = addMonths(ym, -1);
    return [`${l}-01`, end(Number(l.slice(0, 4)), Number(l.slice(5)))];
  }
  if (p === 'quarter') {
    const q0 = Math.floor((m - 1) / 3) * 3 + 1;
    return [`${y}-${pad(q0)}-01`, end(y, q0 + 2)];
  }
  if (p === 'year') return [`${y}-01-01`, `${y}-12-31`];
  return [`${y - 1}-01-01`, `${y - 1}-12-31`];
}

/** 업무사용비율 계기판 — 빛나는 빨강→초록 띠, 눈금, 빨간 바늘 */
function Gauge({ ratio, center, sub }: { ratio: number; center: string; sub: string }) {
  // 대표님이 주신 반원 계기판 그림 스타일 (초록 테두리·미색 판·빨간 구간·빨간 바늘)
  const cx = 100, cy = 104, R = 74;
  const pt = (r: number, deg: number) => {
    const t = (deg * Math.PI) / 180;
    return [cx + r * Math.sin(t), cy - r * Math.cos(t)];
  };
  const sector = (r0: number, r1: number, d0: number, d1: number) => {
    const [a, b] = pt(r1, d0), [c, d] = pt(r1, d1), [e, f] = pt(r0, d1), [g, h] = pt(r0, d0);
    return `M${a} ${b} A${r1} ${r1} 0 0 1 ${c} ${d} L${e} ${f} A${r0} ${r0} 0 0 0 ${g} ${h} Z`;
  };
  const ticks = [-66, -33, 0, 33, 66].map((d) => {
    const [x0, y0] = pt(R - 8, d), [x1, y1] = pt(R - 20, d);
    return <line key={d} x1={x0} y1={y0} x2={x1} y2={y1} stroke="#3b3836" strokeWidth="4.2" strokeLinecap="round" />;
  });
  const f = Math.max(0, Math.min(1, ratio));
  const nd = -90 + 180 * f;
  const [nx, ny] = pt(R - 14, nd);
  const [n1x, n1y] = pt(5, nd - 90), [n2x, n2y] = pt(5, nd + 90);
  return (
    <svg viewBox="0 0 200 168" className="ugauge" role="img" aria-label={`업무 사용 비율 ${Math.round(ratio * 100)}%`}>
      <defs>
        <linearGradient id="ug-rim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#79a796" />
          <stop offset="1" stopColor="#5b8b79" />
        </linearGradient>
        <radialGradient id="ug-face" cx="50%" cy="85%" r="80%">
          <stop offset="0" stopColor="#fbf6ef" />
          <stop offset="1" stopColor="#f1e9de" />
        </radialGradient>
        <linearGradient id="ug-ndl" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4a4542" />
          <stop offset="1" stopColor="#24201e" />
        </linearGradient>
      </defs>
      {/* 테두리 (반원 + 아래 받침) */}
      <path d={`M${cx - R - 14} ${cy + 6} A${R + 14} ${R + 14} 0 0 1 ${cx + R + 14} ${cy + 6} Q${cx + R + 14} ${cy + 14} ${cx + R + 6} ${cy + 14} L${cx + 26} ${cy + 14} Q${cx + 22} ${cy + 30} ${cx} ${cy + 30} Q${cx - 22} ${cy + 30} ${cx - 26} ${cy + 14} L${cx - R - 6} ${cy + 14} Q${cx - R - 14} ${cy + 14} ${cx - R - 14} ${cy + 6} Z`} fill="url(#ug-rim)" />
      <path d={`M${cx - R - 12} ${cy + 2} A${R + 12} ${R + 12} 0 0 1 ${cx + R + 12} ${cy + 2}`} fill="none" stroke="#fff" strokeOpacity=".22" strokeWidth="2" />
      {/* 판 */}
      <path d={`M${cx - R} ${cy + 2} A${R} ${R} 0 0 1 ${cx + R} ${cy + 2} Z`} fill="url(#ug-face)" />
      {/* 빨간 구간 — 업무 비율이 낮은 왼쪽 (높을수록 좋은 숫자라서) */}
      <path d={sector(34, R, -90, -32)} fill="#f2575a" />
      <path d={`M${cx - R} ${cy} L${cx - 34} ${cy} L${cx - 34} ${cy + 2} L${cx - R} ${cy + 2} Z`} fill="#f2575a" />
      {ticks}
      {/* 바늘 */}
      <path d={`M${n1x} ${n1y} L${nx} ${ny} L${n2x} ${n2y} Z`} fill="url(#ug-ndl)" style={{ filter: 'drop-shadow(1px 2px 1.5px rgba(0,0,0,.25))' }} />
      <circle cx={cx} cy={cy + 2} r="17" fill="url(#ug-rim)" />
      <circle cx={cx} cy={cy} r="9.5" fill="#3b3836" />
      <circle cx={cx - 2.5} cy={cy - 3} r="3" fill="#fff" opacity=".18" />
      <text x={cx} y="154" textAnchor="middle" style={{ font: '800 24px var(--num)', fill: 'var(--ink)' }}>
        {center}
      </text>
      <text x={cx} y="167" textAnchor="middle" style={{ font: '700 10.5px var(--sans)', fill: 'var(--muted)' }}>
        {sub}
      </text>
    </svg>
  );
}

/** 길 그래프 색 — 아래 업무·검토 필요·개인 정리와 같은 색 */
const ROAD: Record<TripPurpose | 'none', string> = { business: '#5fa77f', commute: '#e3a33a', personal: '#7a4a35', none: '#ee7a4c' };

function RoadChart({ trips, from, to, car }: { trips: TripLog[]; from: string; to: string; car: { src: string; ratio: number; tilt: number } }) {
  const W = 340, H = 200, L = 34, B = 22, T = 62, Rgt = 22;
  const d0 = new Date(from + 'T00:00:00').getTime();
  const end = to < todayStr() ? to : todayStr();
  const d1 = new Date(end + 'T00:00:00').getTime();
  const span = Math.max(1, (d1 - d0) / 864e5);
  const sorted = trips.slice().sort((a, b) => a.date.localeCompare(b.date));
  const pts: { x: number; y: number; k: TripPurpose | 'none' }[] = [{ x: 0, y: 0, k: 'none' }];
  let acc = 0;
  sorted.forEach((t) => {
    acc += t.km;
    pts.push({ x: Math.min(span, Math.max(0, (new Date(t.date + 'T00:00:00').getTime() - d0) / 864e5)), y: acc, k: t.purpose ?? 'none' });
  });
  const last = pts[pts.length - 1];
  if (last.x < span) pts.push({ x: span, y: acc, k: last.k });
  const total = acc || 1;
  const X = (x: number) => L + ((W - L - Rgt) * x) / span;
  const Y = (v: number) => T + (H - T - B) * (1 - v / total);
  const P = pts.map((p) => [X(p.x), Y(p.y)] as const);
  const runs: { k: TripPurpose | 'none'; pts: (readonly [number, number])[] }[] = [];
  for (let i = 1; i < P.length; i++) {
    const k = pts[i].k;
    const r = runs[runs.length - 1];
    if (r && r.k === k) r.pts.push(P[i]);
    else runs.push({ k, pts: [P[i - 1], P[i]] });
  }
  const path = P.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  // 차가 길 위에 올라타게: 끝에서 길을 따라 거슬러 올라가 앞바퀴·뒷바퀴 자리를 잡음
  const [ex, ey] = P[P.length - 1];
  const back = (dist: number): [number, number] => {
    let left = dist;
    for (let i = P.length - 1; i > 0; i--) {
      const [x1, y1] = P[i], [x0, y0] = P[i - 1];
      const L2 = Math.hypot(x1 - x0, y1 - y0);
      if (L2 >= left) return [x1 - ((x1 - x0) * left) / L2, y1 - ((y1 - y0) * left) / L2];
      left -= L2;
    }
    return [P[0][0], P[0][1]];
  };
  const CW = 58;
  const F = back(10), Rr = back(10 + CW - 8);
  const ang = Math.max(-55, Math.min(0, (Math.atan2(F[1] - Rr[1], F[0] - Rr[0]) * 180) / Math.PI));
  const mx = (F[0] + Rr[0]) / 2, my = (F[1] + Rr[1]) / 2 - 5;
  const ticks = [0, 0.5, 1].map((f) => Math.round(total * f));
  const mid = new Date(d0 + (d1 - d0) / 2);
  const md = (d: string) => `${Number(d.slice(5, 7))}/${d.slice(8, 10)}`;
  const midStr = `${mid.getMonth() + 1}/${pad(mid.getDate())}`;
  const gid = 'rg' + from.replace(/-/g, '');
  return (
    <svg className="chart road" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`누적 주행거리 ${fmt(acc)}km`}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={ROAD[last.k]} stopOpacity=".22" />
          <stop offset="1" stopColor={ROAD[last.k]} stopOpacity="0" />
        </linearGradient>
      </defs>
      {ticks.map((t) => (
        <g key={t}>
          <line className="gridline" x1={L} x2={W - Rgt} y1={Y(t)} y2={Y(t)} strokeDasharray="3 3" />
          <text x={L - 5} y={Y(t) + 3} textAnchor="end">
            {t >= 1000 ? `${fmt(t / 1000, 1)}천` : t}
          </text>
        </g>
      ))}
      <path d={`${path} L${ex} ${Y(0)} L${P[0][0]} ${Y(0)} Z`} fill={`url(#${gid})`} />
      {/* 길: 구간마다 그 운행의 색 */}
      <path d={path} fill="none" stroke="rgba(60,40,25,.18)" strokeWidth="15" strokeLinejoin="round" strokeLinecap="round" transform="translate(0 2)" />
      {runs.map((r, i) => (
        <polyline key={i} points={r.pts.map(([x, y]) => `${x},${y}`).join(' ')} fill="none" stroke={ROAD[r.k]} strokeWidth="13" strokeLinejoin="round" strokeLinecap="round" />
      ))}
      <path d={path} fill="none" stroke="#fff" strokeOpacity=".9" strokeWidth="1.6" strokeDasharray="5 5" strokeLinejoin="round" />
      <circle cx={ex} cy={ey} r="7.5" fill={ROAD[last.k]} stroke="#fff" strokeWidth="3" />
      <image href={car.src} x={mx - CW / 2} y={my - CW / car.ratio} width={CW} height={CW / car.ratio} transform={`rotate(${ang - car.tilt} ${mx} ${my})`} />
      <text x={W - Rgt + 8} y="16" textAnchor="end" style={{ font: '800 17px var(--num)', fill: 'var(--ink)' }}>
        {fmt(acc)}
        <tspan style={{ font: '600 10px var(--sans)', fill: 'var(--muted)' }}> km</tspan>
      </text>
      <text x={L} y={H - 5}>{md(from)}</text>
      <text x={(L + W - Rgt) / 2} y={H - 5} textAnchor="middle">{midStr}</text>
      <text x={W - Rgt + 8} y={H - 5} textAnchor="end">{md(end)}</text>
    </svg>
  );
}

export function TripReport({ ledger, v, onOpenTrip, toast }: { ledger: Ledger; v: Vehicle; onOpenTrip: (t: TripLog) => void; toast: (m: string) => void }) {
  const [period, setPeriod] = useState<Period>('year');
  const [from, to] = range(period);
  const u = unclassified(ledger, v);
  const trips = ledger.trips.filter((t) => t.vehicleId === v.id && t.date >= from && t.date <= to);
  const sum = (p?: TripPurpose) => trips.filter((t) => t.purpose === p).reduce((a, t) => a + t.km, 0);
  const cnt = (p?: TripPurpose) => trips.filter((t) => t.purpose === p).length;
  const fuelNotSorted = u.fuels.filter((f) => f.date >= from && f.date <= to);
  const none = sum(undefined) + fuelNotSorted.reduce((a, f) => a + f.tripDistance, 0);
  const total = sum('business') + sum('commute') + sum('personal') + none;
  const workKm = sum('business') + sum('commute');
  const ratio = total ? workKm / total : 0;
  const rate = ledger.settings.ratePerKm;

  const allForChart = [
    ...trips,
    ...fuelNotSorted.map((f) => ({ id: f.id, vehicleId: v.id, date: f.date, km: f.tripDistance, createdAt: '' }) as TripLog),
  ];

  return (
    <div className="grid">
      <div className="chips hscroll wide" style={{ gridColumn: '1/-1', flexWrap: 'nowrap', overflowX: 'auto' }}>
        {(Object.keys(PERIOD_LABEL) as Period[]).map((p) => (
          <button key={p} className={`chip${period === p ? ' on' : ''}`} style={{ flex: 'none' }} onClick={() => setPeriod(p)}>
            {PERIOD_LABEL[p]}
          </button>
        ))}
      </div>

      <div className="card wide report-head">
        <div style={{ minWidth: 0 }}>
          <span className="label">
            {from.replace(/-/g, '.')} ~ {to.replace(/-/g, '.')}
          </span>
          <div className="num-card" style={{ fontSize: 34, lineHeight: '40px' }}>
            {fmt(workKm)}
            <span className="unit">km</span>
          </div>
          <div className="sub">업무용 사용거리</div>
          {rate > 0 && (
            <div className="sub" style={{ marginTop: 2 }}>
              요율 {fmt(rate)}원/km → <b style={{ color: 'var(--ink)' }}>{fmt(workKm * rate)}원</b>
            </div>
          )}
        </div>
        <Gauge ratio={ratio} center={total ? `${Math.round(ratio * 100)}%` : '-'} sub="업무사용비율" />
      </div>

      <div className="kpi3 wide">
        <div>
          <span className="label tile-lab"><KindImg kind="trip" size={18} />총 주행</span>
          <b className="num">{fmt(total)}</b>
          <small>km</small>
        </div>
        <div>
          <span className="label tile-lab"><img className="kimg" src="./tab/records.webp" width={18} height={18} alt="" />기록 건수</span>
          <b className="num">{trips.length}</b>
          <small>건</small>
        </div>
        <div>
          <span className="label tile-lab"><img className="kimg" src="./tab/stats.webp" width={18} height={18} alt="" />검토 필요</span>
          <b className="num" style={{ color: none ? 'var(--accent)' : undefined }}>{fmt(none)}</b>
          <small>km</small>
        </div>
      </div>

      <div className="card wide">
        <div className="card-title">
          누적 주행거리 <small>{ymLabel(from.slice(0, 7))}부터</small>
        </div>
        {total ? <RoadChart trips={allForChart} from={from} to={to} car={carSide(v.name)} /> : <div className="empty">이 기간 운행 기록이 없어요.</div>}
        <div className="road-legend">
          {(sum('commute') ? (['business', undefined, 'personal', 'commute'] as (TripPurpose | undefined)[]) : (['business', undefined, 'personal'] as (TripPurpose | undefined)[])).map((p) => (
            <div key={p ?? 'none'}>
              <span><i style={{ background: ROAD[p ?? 'none'] }} />{p ? PURPOSE_LABEL[p] : '검토 필요'}</span>
              <small>
                {p ? cnt(p) : cnt(undefined) + fuelNotSorted.length}건 · <b>{fmt(p ? sum(p) : none)}</b> km
              </small>
            </div>
          ))}
        </div>
      </div>

      {none > 0 && (
        <>
          <div className="section-title wide" style={{ gridColumn: '1/-1' }}>
            검토함 <small style={{ fontWeight: 500, color: 'var(--muted)' }}>분류 안 된 주행 {fmt(u.km)}km</small>
          </div>
          <ReviewBox ledger={ledger} v={v} onOpenTrip={onOpenTrip} toast={toast} />
        </>
      )}

    </div>
  );
}

/** 운행기록부 내보내기 (관리 탭) — 기간을 골라 PDF·엑셀로 */
export function ExportCard({ ledger, v, toast }: { ledger: Ledger; v: Vehicle; toast: (m: string) => void }) {
  // 1~3월엔 작년 장부를 정리할 때라 '작년'을 먼저
  const [period, setPeriod] = useState<Period>(() => (Number(thisYm().slice(5)) <= 3 ? 'lastYear' : 'year'));
  const [from, to] = range(period);
  const u = unclassified(ledger, v);
  const trips = ledger.trips.filter((t) => t.vehicleId === v.id && t.date >= from && t.date <= to);
  const sum = (p?: TripPurpose) => trips.filter((t) => t.purpose === p).reduce((a, t) => a + t.km, 0);
  const fuelNotSorted = u.fuels.filter((f) => f.date >= from && f.date <= to);
  const none = sum(undefined) + fuelNotSorted.reduce((a, f) => a + f.tripDistance, 0);
  const total = sum('business') + sum('commute') + sum('personal') + none;
  const workKm = sum('business') + sum('commute');
  const ratio = total ? workKm / total : 0;
  const rate = ledger.settings.ratePerKm;
  const [rateEdit, setRateEdit] = useState(false);
  const csv = () => {
    // 국세청 업무용승용차 운행기록부 서식 순서
    const rows: (string | number)[][] = [
      ['업무용승용차 운행기록부'],
      ['과세기간', `${from} ~ ${to}`],
      ['차종', [v.maker, v.name].filter(Boolean).join(' '), '자동차등록번호', v.licensePlate || ''],
      [],
      ['사용일자(요일)', '부서', '성명', '주행 전 계기판(km)', '주행 후 계기판(km)', '주행거리(km)', '출퇴근용(km)', '일반업무용(km)', '비고'],
    ];
    trips
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date))
      .forEach((t) =>
        rows.push([
          `${t.date}(${weekday(t.date)})`,
          ledger.settings.dept,
          t.user || ledger.settings.driver,
          t.odoStart ?? '',
          t.odoEnd ?? '',
          t.km,
          t.purpose === 'commute' ? t.km : '',
          t.purpose === 'business' ? t.km : '',
          [t.purpose ? PURPOSE_LABEL[t.purpose] : '미분류', [t.from, t.to].filter(Boolean).join('→'), t.memo].filter(Boolean).join(' / '),
        ]),
      );
    rows.push([], ['과세기간 총주행거리(km)', total], ['과세기간 업무용 사용거리(km)', workKm], ['업무사용비율', total ? `${(ratio * 100).toFixed(1)}%` : '-']);
    const esc = (x: string | number) => {
      const s = String(x ?? '');
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    return '\ufeff' + rows.map((r) => r.map(esc).join(',')).join('\r\n');
  };

  const print = () => {
    document.body.classList.add('printing');
    setTimeout(() => {
      window.print();
      setTimeout(() => document.body.classList.remove('printing'), 500);
    }, 60);
  };

  return (
    <>
      <div className="card wide">
        <div className="card-title">
          보고서 내보내기 <small>국세청 운행기록부 서식</small>
        </div>
        <div className="chips hscroll" style={{ flexWrap: 'nowrap', overflowX: 'auto', marginBottom: 8 }}>
          {(Object.keys(PERIOD_LABEL) as Period[]).map((p) => (
            <button key={p} className={`chip${period === p ? ' on' : ''}`} style={{ flex: 'none' }} onClick={() => setPeriod(p)}>
              {PERIOD_LABEL[p]}
            </button>
          ))}
        </div>
        <p className="sub" style={{ margin: '0 0 8px' }}>
          {from.replace(/-/g, '.')} ~ {to.replace(/-/g, '.')} · 운행 {trips.length}건 · 총 {fmt(total)}km · 업무 {total ? Math.round(ratio * 100) : 0}%
        </p>
        <div className="pair">
          <button className="btn primary small" onClick={print}>
            PDF 보고서
          </button>
          <button className="btn ghost small" style={{ background: 'var(--surface-100)' }} onClick={async () => { const r = await shareOrDownload(`운행기록부-${v.name}-${from.slice(0, 4)}.csv`, csv(), 'text/csv'); if (r !== 'cancelled') toast('엑셀에서 여는 운행기록부 파일을 만들었어요'); }}>
            엑셀(운행기록부)
          </button>
        </div>
        <button className="more" style={{ marginTop: 4 }} onClick={() => setRateEdit(!rateEdit)}>
          사용자·주행 요율 설정 ▾
        </button>
        {rateEdit && (
          <div style={{ display: 'grid', gap: 8, marginTop: 4 }}>
            <div className="pair">
              <TextField label="성명 (사용자)" value={ledger.settings.driver} onChange={(x) => ledger.setSettings({ driver: x })} placeholder="예: 한승우" />
              <TextField label="부서" value={ledger.settings.dept} onChange={(x) => ledger.setSettings({ dept: x })} placeholder="예: 대표" />
            </div>
            <NumField label="주행 요율 (선택)" unit="원/km" value={rate || ''} onChange={(x) => ledger.setSettings({ ratePerKm: Number(x) || 0 })} placeholder="예: 300" />
          </div>
        )}
        <p className="hint" style={{ padding: '8px 0 0' }}>
          업무용승용차 비용 처리 대상인지(승합·화물 등 제외 차종)는 세무사에게 한 번 확인해 주세요.
        </p>
      </div>

      {/* 인쇄용 보고서 (화면에는 안 보임) */}
      <div className="print-only">
        <h1>업무용승용차 운행기록부</h1>
        <p>
          과세기간 {from.replace(/-/g, '.')} ~ {to.replace(/-/g, '.')} · 차종 {[v.maker, v.name].filter(Boolean).join(' ')} · 등록번호 {v.licensePlate || '-'}
        </p>
        <table>
          <thead>
            <tr>
              <th>사용일자</th>
              <th>부서</th>
              <th>성명</th>
              <th>주행 전(km)</th>
              <th>주행 후(km)</th>
              <th>주행거리</th>
              <th>출퇴근용</th>
              <th>일반업무용</th>
              <th>비고</th>
            </tr>
          </thead>
          <tbody>
            {trips
              .slice()
              .sort((a, b) => a.date.localeCompare(b.date))
              .map((t) => (
                <tr key={t.id}>
                  <td>
                    {t.date.slice(2).replace(/-/g, '.')}({weekday(t.date)})
                  </td>
                  <td>{ledger.settings.dept}</td>
                  <td>{t.user || ledger.settings.driver}</td>
                  <td>{t.odoStart != null ? fmt(t.odoStart) : ''}</td>
                  <td>{t.odoEnd != null ? fmt(t.odoEnd) : ''}</td>
                  <td>{fmt(t.km)}</td>
                  <td>{t.purpose === 'commute' ? fmt(t.km) : ''}</td>
                  <td>{t.purpose === 'business' ? fmt(t.km) : ''}</td>
                  <td>{[t.purpose ? PURPOSE_LABEL[t.purpose] : '미분류', [t.from, t.to].filter(Boolean).join('→'), t.memo].filter(Boolean).join(' / ')}</td>
                </tr>
              ))}
          </tbody>
        </table>
        <table className="sum">
          <tbody>
            <tr>
              <th>총주행거리</th>
              <td>{fmt(total)} km</td>
              <th>업무용 사용거리</th>
              <td>{fmt(workKm)} km</td>
              <th>업무사용비율</th>
              <td>{total ? `${(ratio * 100).toFixed(1)}%` : '-'}</td>
            </tr>
          </tbody>
        </table>
        <p className="foot">스마트차계부로 작성 · 출력일 {todayStr()}</p>
      </div>
    </>
  );
}

/** 기록 탭 '운행' 목록용 한 줄 */
export function TripRow({ t, onOpen }: { t: TripLog; onOpen: (t: TripLog) => void }) {
  return (
    <button className="row" onClick={() => onOpen(t)}>
      <span className="ico mimg" style={{ background: 'color-mix(in srgb, ' + PURPOSE_COLOR[t.purpose ?? 'none'] + ' 16%, transparent)' }}>
        <KindImg kind="trip" size={30} />
      </span>
      <span className="row-main">
        <span className="row-title" style={{ display: 'block' }}>
          {[t.from, t.to].filter(Boolean).join(' → ') || (t.sourceFuelId ? '주유 사이 주행' : '운행')}
        </span>
        <span className="row-sub" style={{ display: 'block' }}>
          {t.purpose ? PURPOSE_LABEL[t.purpose] : '미분류'}
          {t.odoEnd ? ` · 계기판 ${fmt(t.odoEnd)}km` : ''}
          {t.memo && t.memo !== '주유 사이 주행' ? ` · ${t.memo}` : ''}
        </span>
      </span>
      <span className="row-amt">
        {fmt(t.km)}
        <small>km</small>
      </span>
    </button>
  );
}
