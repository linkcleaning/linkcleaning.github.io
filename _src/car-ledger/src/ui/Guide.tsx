import { useState } from 'react';
import type { Ledger } from '../store';
import { uid } from '../store';
import type { Vehicle } from '../types';
import { consumables, daysBetween, fmt, scheduleOf, setGuideMark, todayStr, type ConsumableState } from '../calc';
import { NumField, TextField } from './common';
import { MaintIcon } from './icons';

/* 항목별 설명 — 왜 필요한지 · 이럴 땐 바로 점검 · 직접 확인하는 법 */
const INFO: Record<string, { why: string; signs: string[]; self?: string }> = {
  engine_oil: {
    why: '엔진 속 부품끼리 닳지 않게 감싸 주고 열을 식혀 줘요. 오래되면 묽어지고 때가 껴서 엔진 수명이 줄어요.',
    signs: ['오일 경고등이 켜짐', '엔진 소리가 전보다 거칠고 커짐', '오일을 찍어 봤을 때 새까맣고 끈적함'],
    self: '평평한 곳에서 시동을 끄고 5분쯤 지나 오일 게이지(딥스틱)를 뽑아 닦고 다시 꽂았다 빼 보세요. 두 눈금(MIN·MAX) 사이면 괜찮아요.',
  },
  lpg_leak: {
    why: 'LPG 연료 배관과 이음새에서 가스가 새지 않는지 장비로 확인하는 점검이에요. 새면 연비도 떨어지고 위험해요.',
    signs: ['차 안이나 주변에서 가스 냄새', '연비가 갑자기 나빠짐', '충전 주기가 확 짧아짐'],
    self: '가스 냄새가 나면 바로 시동을 끄고 창문을 연 뒤, 불씨를 멀리하고 정비소나 충전소에 점검을 맡기세요.',
  },
  aircon_filter: {
    why: '밖에서 들어오는 먼지·꽃가루·매연을 걸러 줘요. 막히면 바람이 약해지고 냄새가 나요.',
    signs: ['에어컨·히터를 켜면 퀴퀴한 냄새', '바람 세기가 전보다 약함', '유리에 김이 잘 안 빠짐'],
    self: '대부분 조수석 글러브박스 안쪽에 있어서 직접 갈 수 있어요. 필터 옆면의 화살표(공기 방향)만 맞춰 끼우면 돼요.',
  },
  tire_rotation: {
    why: '앞·뒤 타이어는 닳는 속도가 달라요. 자리를 바꿔 주면 네 개가 고르게 닳아 더 오래 써요.',
    signs: ['앞 타이어만 유난히 닳음', '핸들이 한쪽으로 쏠림'],
    self: '엔진오일 갈 때 같이 해 달라고 하면 편해요.',
  },
  wiper: {
    why: '고무가 굳거나 갈라지면 비 올 때 앞이 잘 안 보여요.',
    signs: ['닦아도 줄무늬가 남음', '뽀득뽀득 떨리는 소리', '닦이지 않는 자리가 생김'],
    self: '마트나 인터넷에서 차종에 맞는 길이를 사서 직접 끼울 수 있어요.',
  },
  brake_pad: {
    why: '바퀴를 잡아서 차를 세우는 부품이에요. 다 닳으면 제동 거리가 길어지고 디스크까지 상해요.',
    signs: ['밟을 때 쇳소리(끼익)', '전보다 멈추는 데 오래 걸림', '브레이크 경고등'],
    self: '짐을 많이 싣고 다니거나 시내 운전이 많으면 더 빨리 닳아요. 타이어 바꿀 때 같이 봐 달라고 하세요.',
  },
  brake_fluid: {
    why: '페달 힘을 바퀴까지 전하는 액체예요. 시간이 지나면 물기를 먹어서 브레이크가 물렁해져요.',
    signs: ['페달이 전보다 깊이 들어감·물렁함', '브레이크 경고등'],
    self: '엔진룸의 작은 통(리저버)에서 양이 MIN·MAX 사이인지 볼 수 있어요. 색이 진한 갈색이면 교체 시기예요.',
  },
  tire_replace: {
    why: '홈이 닳으면 빗길에서 미끄러지고 제동 거리가 길어져요.',
    signs: ['홈 안의 마모 한계 표시가 표면과 같아짐', '옆면이 갈라지거나 부풀어 오름', '빗길에서 자주 미끄러짐'],
    self: '100원짜리 동전을 이순신 장군 머리가 아래로 가게 홈에 꽂아 보세요. 감투가 다 보이면 바꿀 때예요.',
  },
  battery: {
    why: '시동을 걸고 블랙박스 같은 전기 장치를 돌려요. 보통 3년쯤 지나면 힘이 약해져요.',
    signs: ['시동이 느리게 걸림', '주차 중 블랙박스가 자주 꺼짐', '추운 날 아침 방전'],
    self: '배터리 윗면 작은 창(인디케이터)이 초록이면 정상, 검정이면 충전 부족, 흰색이면 교체예요(창이 있는 배터리만).',
  },
  air_cleaner: {
    why: '엔진으로 들어가는 공기의 먼지를 걸러요. 막히면 힘이 떨어지고 연비가 나빠져요.',
    signs: ['가속할 때 힘이 없음', '연비가 조금씩 나빠짐', '먼지 많은 길을 자주 다님'],
    self: '엔진룸의 큰 사각 상자(에어박스) 클립만 풀면 볼 수 있어요. 불빛에 비춰 빛이 잘 안 통하면 교체 시기예요.',
  },
  fuel_filter: {
    why: '연료 속 찌꺼기와 물기를 걸러 엔진(인젝터)을 지켜요.',
    signs: ['시동이 늦게 걸림', '주행 중 힘이 빠지거나 울컥거림', '디젤차: 연료필터(물) 경고등', 'LPG차: 충전이 유난히 오래 걸림'],
    self: '디젤차는 연료필터 경고등이 켜지면 필터에 고인 물을 빼야 해요. 정비소에 가면 금방 해 줘요.',
  },
  diff_oil: {
    why: '뒷바퀴 축(디퍼런셜) 속 기어를 감싸는 오일이에요. 짐을 많이 싣는 트럭은 부담이 커요.',
    signs: ['뒤쪽에서 웅웅·윙 소리', '뒷바퀴 안쪽에 기름 자국'],
    self: '엔진오일 갈 때 같이 봐 달라고 하면 편해요.',
  },
  transmission_oil: {
    why: '변속기 속 기어를 부드럽게 돌려요. 오래되면 변속이 거칠어져요.',
    signs: ['기어 바뀔 때 덜컥거림', '변속이 늦음'],
  },
  spark_plug: {
    why: '연료에 불을 붙이는 부품이에요. 닳으면 힘이 떨어지고 연비가 나빠져요.',
    signs: ['시동이 잘 안 걸림', '가속할 때 차가 떨림', '연비가 갑자기 나빠짐'],
  },
  coolant: {
    why: '엔진이 너무 뜨거워지지 않게 식히고, 겨울에 얼지 않게 해 줘요.',
    signs: ['계기판 온도가 평소보다 높음', '차 밑에 초록·분홍 물이 떨어짐', '달달한 냄새'],
    self: '엔진이 식은 뒤 보조 물통의 양이 MIN·MAX 사이인지 보세요. 엔진이 뜨거울 때는 뚜껑을 절대 열지 마세요.',
  },
};

/* 한 달에 한 번 셀프 점검 */
const SELF_CHECK = (lpg: boolean) => [
  { id: 'tire', t: '타이어 공기압·마모', s: '운전석 문 안쪽 스티커의 적정 공기압과 비교' },
  { id: 'oil', t: '엔진오일 양', s: '딥스틱 MIN·MAX 사이' },
  { id: 'coolant', t: '냉각수 양', s: '엔진 식은 뒤 보조 물통 MIN·MAX 사이' },
  { id: 'washer', t: '워셔액', s: '겨울엔 어는점 낮은 겨울용으로' },
  { id: 'light', t: '전조등·브레이크등·방향지시등', s: '벽 앞에서 켜 보거나 한 사람이 뒤에서 확인' },
  { id: 'warn', t: '계기판 경고등', s: '시동 후 꺼지지 않는 등이 있는지' },
  ...(lpg ? [{ id: 'lpg', t: 'LPG 가스 냄새', s: '주행 전 차 주변·실내에서 냄새 확인' }] : []),
];

/* 계절 팁 */
function seasonTip(month: number): { title: string; items: string[] } {
  if (month === 12 || month <= 2)
    return { title: '겨울 점검', items: ['배터리가 3년 넘었으면 점검받기 (추울 때 방전이 잦아요)', '기온이 내려가면 타이어 공기압도 낮아져요 — 한 달에 한 번 확인', '워셔액은 겨울용으로', '냉각수(부동액) 농도 점검'] };
  if (month <= 5) return { title: '봄 점검', items: ['황사·꽃가루 철 — 에어컨 필터 확인', '겨우내 굳은 와이퍼 확인', '하부 세차로 겨울 염분·먼지 씻기'] };
  if (month <= 8) return { title: '여름 점검', items: ['에어컨 바람·냄새 확인', '냉각수 양 확인 (더위에 과열 주의)', '장마 전 와이퍼·타이어 홈 확인'] };
  return { title: '가을 점검', items: ['겨울 오기 전 배터리·냉각수 미리 점검', '타이어 홈·공기압 확인', '히터 켜서 냄새·바람 확인'] };
}

/** 최근 90일 하루 평균 주행거리 (주유 계기판 기록 → 없으면 운행 기록) */
function dailyKm(ledger: Ledger, v: Vehicle): number {
  const since = new Date(Date.now() - 90 * 864e5).toISOString().slice(0, 10);
  const f = ledger.fuel.filter((x) => x.vehicleId === v.id && x.odometer > 0).sort((a, b) => a.date.localeCompare(b.date));
  const recent = f.filter((x) => x.date >= since);
  if (recent.length >= 2) {
    const d = daysBetween(recent[0].date, todayStr()) || 1;
    const km = (v.currentMileage || recent[recent.length - 1].odometer) - recent[0].odometer;
    if (km > 0) return km / d;
  }
  const t = ledger.trips.filter((x) => x.vehicleId === v.id && x.date >= since);
  const km = t.reduce((a, x) => a + x.km, 0);
  return km > 0 ? km / 90 : 0;
}

const dateAfter = (days: number) => {
  const d = new Date(Date.now() + days * 864e5);
  return `${d.getMonth() + 1}월 ${d.getDate()}일쯤`;
};

/* 내 차 정비 가이드 — 누적 거리에 맞춰 할 것만 보여 주고, 했으면 넘기기 */
export function GuideCard({ ledger, v, toast }: { ledger: Ledger; v: Vehicle; toast: (m: string) => void }) {
  const [, force] = useState(0);
  const [form, setForm] = useState<{ cat: string; mode: 'done' | 'skip' } | null>(null);
  const [when, setWhen] = useState<'today' | 'date' | 'year'>('today');
  const [dYear, setDYear] = useState(new Date().getFullYear());
  const [open, setOpen] = useState<string | null>(null);
  const [showOk, setShowOk] = useState(false);
  const [dDate, setDDate] = useState(todayStr());
  const [dKm, setDKm] = useState<number | ''>(v.currentMileage || '');
  const [dCost, setDCost] = useState<number | ''>('');
  const sched = scheduleOf(v);
  const cons = consumables(v, ledger.maint);
  const cur = v.currentMileage || 0;
  const lpg = v.fuelType === 'lpg';
  const perDay = dailyKm(ledger, v);
  const now = cons.filter((c) => c.status === 'over');
  const soon = cons.filter((c) => c.status === 'soon');
  const unknown = cons.filter((c) => c.unknown);
  const ok = cons.filter((c) => c.status === 'ok' && !c.unknown).sort((a, b) => a.remainingKm - b.remainingKm);
  const next = [...soon, ...ok].sort((a, b) => a.remainingKm - b.remainingKm)[0];

  const monthKey = todayStr().slice(0, 7);
  const ckKey = `scl-selfcheck-${v.id}-${monthKey}`;
  const [checked, setChecked] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(ckKey) || '[]');
    } catch {
      return [];
    }
  });
  const toggleCk = (id: string) => {
    const n = checked.includes(id) ? checked.filter((x) => x !== id) : [...checked, id];
    setChecked(n);
    try {
      localStorage.setItem(ckKey, JSON.stringify(n));
    } catch {
      /* 무시 */
    }
  };
  const checks = SELF_CHECK(lpg);
  const season = seasonTip(Number(monthKey.slice(5)));

  const every = (c: ConsumableState) => `${fmt(c.everyKm)}km${c.months ? ` 또는 ${c.months >= 12 && c.months % 12 === 0 ? `${c.months / 12}년` : `${c.months}개월`}` : ''}마다`;
  const whenText = (c: ConsumableState) => {
    if (c.unknown) return '언제 했는지 기록이 없어요';
    if (c.status === 'over') {
      // 거리는 남았는데 기간이 지난 경우 (예: 냉각수 10년, 엔진오일 12개월)
      if (c.remainingKm > 0 && c.remainingDays <= 0) return `기간이 지났어요 (${c.assumed ? '연식 기준 ' : ''}${fmt(Math.abs(c.remainingDays))}일 지남) · 거리는 ${fmt(c.remainingKm)}km 남음`;
      return c.nextKm ? `${fmt(c.nextKm)}km에 할 차례였어요` : '시기가 지났어요';
    }
    const byKm = perDay > 0 ? c.remainingKm / perDay : Infinity;
    const days = Math.min(byKm, c.remainingDays);
    const est = Number.isFinite(days) && days < 3650 ? ` · ${dateAfter(days)}` : '';
    return `${fmt(Math.max(0, c.remainingKm))}km 남음${est}${c.assumed ? ' · 첫 교체 전' : ''}${c.approx ? ' · 어림' : ''}`;
  };
  const history = (cat: string) => ledger.maint.filter((m) => m.vehicleId === v.id && m.category === cat).sort((a, b) => b.date.localeCompare(a.date));

  const openForm = (c: ConsumableState, mode: 'done' | 'skip') => {
    setForm({ cat: c.category, mode });
    setWhen(mode === 'done' ? 'today' : c.unknown ? 'year' : 'today');
    setDDate(todayStr());
    setDYear(new Date().getFullYear());
    setDKm('');
    setDCost('');
  };
  /** 고른 '언제'를 날짜·거리로 바꿈. 연도만이면 그해 1월 1일(알림이 늦지 않게)로, 거리는 하루 평균으로 어림 */
  const resolve = () => {
    const date = when === 'today' ? todayStr() : when === 'date' ? dDate : `${dYear}-01-01`;
    const days = Math.max(0, daysBetween(date, todayStr()));
    const per = perDay > 0 ? perDay : 15000 / 365;
    const km = Number(dKm) || (when === 'today' ? cur : Math.max(0, Math.round(cur - per * days)));
    const approx = when === 'year' || (when !== 'today' && !Number(dKm));
    return { date, km, approx };
  };
  const save = (c: ConsumableState) => {
    const { date, km, approx } = resolve();
    if (form?.mode === 'done') {
      ledger.saveMaint({ id: uid('ml'), vehicleId: v.id, date, category: c.category, itemName: c.name, cost: Number(dCost) || 0, shopName: '', odometer: km, memo: approx ? '정비 가이드에서 기록 · 날짜·거리 어림' : '정비 가이드에서 기록', createdAt: new Date().toISOString() });
      if (km > cur) ledger.saveVehicle({ ...v, currentMileage: km });
    } else {
      setGuideMark(v.id, c.category, km, date, approx);
      force((x) => x + 1);
    }
    setForm(null);
    toast(`${c.name} ${form?.mode === 'done' ? '기록했어요' : '넘겼어요'}. 다음은 ${fmt(km + c.everyKm)}km쯤이에요`);
  };

  const Row = (c: ConsumableState, tone: 'over' | 'soon' | 'unknown' | 'ok') => {
    const inf = INFO[c.category];
    const hist = history(c.category);
    const isOpen = open === c.category;
    const life = c.unknown ? 0 : Math.max(0, Math.min(1, c.life));
    return (
      <div key={c.category} className={`guide-row ${tone}`}>
        <button className="guide-top" onClick={() => setOpen(isOpen ? null : c.category)} aria-expanded={isOpen}>
          <MaintIcon cat={c.category} size={36} />
          <div className="guide-txt">
            <b>{c.name}</b>
            <small>{whenText(c)}</small>
            {!c.unknown && (
              <span className={`guide-bar ${tone}`}>
                <i style={{ width: `${Math.round(life * 100)}%` }} />
              </span>
            )}
          </div>
          <span className="guide-more">{isOpen ? '▴' : '▾'}</span>
        </button>
        {isOpen && (
          <div className="guide-detail">
            <p className="gd-every">
              <b>주기</b> {every(c)}
              {c.note ? ` · ${c.note}` : ''}
              <span className={`src-tag ${c.src ?? 'guide'}`}>{c.src === 'official' ? '설명서 기준' : c.src === 'check' ? '설명서 확인 필요' : '일반 권장'}</span>
            </p>
            {c.approx && <p className="gd-every">지난번 날짜·거리는 어림으로 넣은 값이에요. 정확히 알게 되면 [했어요]로 다시 넣어 주세요.</p>}
            {inf && (
              <>
                <p>
                  <b>왜 필요해요</b> {inf.why}
                </p>
                <div>
                  <b>이럴 땐 바로 점검</b>
                  <ul>
                    {inf.signs.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>
                {inf.self && (
                  <p>
                    <b>직접 확인</b> {inf.self}
                  </p>
                )}
              </>
            )}
            <div>
              <b>내 기록</b>
              {hist.length ? (
                <ul>
                  {hist.slice(0, 3).map((m) => (
                    <li key={m.id}>
                      {m.date.replace(/-/g, '.')} · {m.odometer ? `${fmt(m.odometer)}km` : '거리 없음'}
                      {m.cost ? ` · ${fmt(m.cost)}원` : ''}
                      {m.shopName ? ` · ${m.shopName}` : ''}
                    </li>
                  ))}
                  {hist.length > 3 && <li>외 {hist.length - 3}건</li>}
                </ul>
              ) : (
                <span className="gd-none"> 아직 없어요{c.hasRecord ? ' (넘기기로 표시됨)' : ''}</span>
              )}
            </div>
          </div>
        )}
        {(tone !== 'ok' || isOpen) && form?.cat !== c.category && (
          <div className="guide-btns">
            <button className="btn primary small" onClick={() => openForm(c, 'done')}>했어요</button>
            <button className="btn ghost small" onClick={() => openForm(c, 'skip')}>{tone === 'unknown' ? '이미 했어요·넘기기' : '넘기기'}</button>
          </div>
        )}
        {form?.cat === c.category && (
          <div className="guide-form">
            <div className="gf-q">{form.mode === 'done' ? '언제 했어요?' : '마지막으로 한 게 언제쯤이에요?'}</div>
            <div className="chips">
              <button className={`chip${when === 'today' ? ' on' : ''}`} onClick={() => setWhen('today')}>{form.mode === 'done' ? '오늘' : '최근에 했어요'}</button>
              <button className={`chip${when === 'date' ? ' on' : ''}`} onClick={() => setWhen('date')}>날짜 알아요</button>
              <button className={`chip${when === 'year' ? ' on' : ''}`} onClick={() => setWhen('year')}>연도만 기억나요</button>
            </div>
            {when === 'date' && <TextField label="한 날" type="date" value={dDate} onChange={setDDate} />}
            {when === 'year' && (
              <div className="chips hscroll" style={{ flexWrap: 'nowrap', overflowX: 'auto' }}>
                {Array.from({ length: 7 }, (_, i) => new Date().getFullYear() - i).map((y) => (
                  <button key={y} className={`chip${dYear === y ? ' on' : ''}`} style={{ flex: 'none' }} onClick={() => setDYear(y)}>
                    {y}년
                  </button>
                ))}
              </div>
            )}
            <NumField label="그때 누적 거리 (몰라도 돼요)" unit="km" value={dKm} onChange={setDKm} placeholder={when === 'today' ? fmt(cur) : '비우면 어림잡아요'} />
            {when !== 'today' && !Number(dKm) && (
              <p className="gf-hint">
                거리를 비우면 {perDay > 0 ? `하루 평균 ${fmt(perDay)}km` : '1년 15,000km'}로 어림잡아 약 {fmt(resolve().km)}km로 넣을게요.
                {when === 'year' ? ` 날짜는 ${dYear}년 1월 1일로 잡아서 알림이 늦지 않게 해요.` : ''}
              </p>
            )}
            {form.mode === 'done' && <NumField label="비용 (몰라도 돼요)" unit="원" value={dCost} onChange={setDCost} placeholder="0" />}
            <div className="guide-btns">
              <button className="btn primary small" onClick={() => save(c)}>{form.mode === 'done' ? '정비 기록 저장' : '넘기기'}</button>
              <button className="btn ghost small" onClick={() => setForm(null)}>취소</button>
            </div>
          </div>
        )}
      </div>
    );
  };

  // 차종·유종이 바뀌면 기준이 바뀐 걸 알려 주고, 새로 생긴 항목·빠진 항목을 보여 줌
  const basisKey = `scl-guide-basis-${v.id}`;
  const curCats = sched.items.map((x) => x.category as string);
  const [prevBasis, setPrevBasis] = useState<{ key: string; cats: string[]; basis: string }>(() => {
    const now = { key: sched.key, cats: curCats, basis: sched.basis };
    try {
      const old = JSON.parse(localStorage.getItem(basisKey) || 'null');
      if (old) return old;
      localStorage.setItem(basisKey, JSON.stringify(now)); // 처음 본 기준을 기억
    } catch {
      /* 무시 */
    }
    return now;
  });
  const saveBasis = () => {
    const b = { key: sched.key, cats: curCats, basis: sched.basis };
    try {
      localStorage.setItem(basisKey, JSON.stringify(b));
    } catch {
      /* 무시 */
    }
    setPrevBasis(b);
  };
  const changed = prevBasis.key !== sched.key ? prevBasis : null;
  const label = (cat: string) => sched.items.find((x) => x.category === cat)?.name ?? cat;
  const added = changed ? curCats.filter((x) => !changed.cats.includes(x)) : [];
  const removed = changed ? changed.cats.filter((x) => !curCats.includes(x)) : [];

  return (
    <div className="grid guide-page">
      {changed && (
        <div className="card wide guide-changed">
          <b>차종·유종이 바뀌어 정비 기준을 바꿨어요</b>
          <small>
            {changed.basis} → {sched.basis}
          </small>
          {added.length > 0 && <small>새로 생긴 항목: {added.map(label).join(', ')} — 언제 했는지 한 번씩 정리해 주세요.</small>}
          {removed.length > 0 && <small>이 차엔 해당 없어 빠진 항목: {removed.length}개</small>}
          <small>주기가 달라진 항목은 남은 거리가 새 기준으로 다시 계산됐어요.</small>
          <button className="btn primary small" onClick={saveBasis}>확인했어요</button>
        </div>
      )}
      {/* 한눈에 */}
      <div className={`card wide guide-hero ${now.length ? 'over' : soon.length || unknown.length ? 'soon' : 'ok'}`}>
        <span className="label">
          {v.name} · {fmt(cur)}km 기준
        </span>
        <div className="gh-main">
          {now.length ? (
            <>
              <b>지금 할 정비 {now.length}개</b>
              <small>{now.map((c) => c.name).join(', ')}</small>
            </>
          ) : soon.length ? (
            <>
              <b>곧 할 정비 {soon.length}개</b>
              <small>{soon.map((c) => c.name).join(', ')}</small>
            </>
          ) : unknown.length ? (
            <>
              <b>기록 정리가 먼저예요 · {unknown.length}개</b>
              <small>언제 했는지 모르는 항목이 있어요. 아래에서 [이미 했어요·넘기기]로 연도만 골라도 돼요.</small>
            </>
          ) : (
            <>
              <b>지금 할 정비는 없어요</b>
              <small>{next ? `다음은 ${next.name} · ${fmt(Math.max(0, next.remainingKm))}km 남음` : ''}</small>
            </>
          )}
        </div>
        <div className="gh-pills">
          <span>지금 {now.length}</span>
          <span>곧 {soon.length}</span>
          <span>기록 없음 {unknown.length}</span>
          {perDay > 0 && <span>하루 평균 {fmt(perDay)}km</span>}
        </div>
      </div>

      <div className="card wide">
        <p className="sub" style={{ margin: '0 0 6px' }}>
          <b>{sched.basis}</b> 기준이에요. 항목을 누르면 주기의 근거, 왜 필요한지, 어떤 증상이면 바로 점검할지 나와요.
        </p>
        {now.length > 0 && <div className="guide-h over">지금 할 것 {now.length}</div>}
        {now.map((c) => Row(c, 'over'))}
        {soon.length > 0 && <div className="guide-h soon">곧 할 것 (3,000km·30일 안) {soon.length}</div>}
        {soon.map((c) => Row(c, 'soon'))}
        {unknown.length > 0 && <div className="guide-h unknown">기록이 없어요 · 한 번만 정리해 주세요 {unknown.length}</div>}
        {unknown.map((c) => Row(c, 'unknown'))}
        <button className="more" onClick={() => setShowOk((x) => !x)}>
          여유 있는 항목 {ok.length}개 {showOk ? '접기 ▴' : '보기 ▾'}
        </button>
        {showOk && ok.map((c) => Row(c, 'ok'))}
      </div>

      <div className="card wide">
        <div className="card-title">
          이번 달 셀프 점검 <small>{checked.filter((x) => checks.some((c) => c.id === x)).length}/{checks.length} · 매달 새로</small>
        </div>
        {checks.map((c) => (
          <button key={c.id} className={`ck-row${checked.includes(c.id) ? ' on' : ''}`} onClick={() => toggleCk(c.id)}>
            <span className="ck-box">{checked.includes(c.id) ? '✓' : ''}</span>
            <span className="ck-txt">
              <b>{c.t}</b>
              <small>{c.s}</small>
            </span>
          </button>
        ))}
      </div>

      <div className="card wide">
        <div className="card-title">
          {season.title} <small>{Number(monthKey.slice(5))}월에 챙길 것</small>
        </div>
        <ul className="tip-list">
          {season.items.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <p className="hint" style={{ paddingTop: 6 }}>
          짧은 거리를 자주 다니거나, 짐을 많이 싣거나, 공회전이 많은 업무용 차는 설명서의 '가혹 조건' 주기가 더 짧아요. 주기는 참고용이고, 실제 상태는 정비소 점검이 정확해요.
        </p>
      </div>
    </div>
  );
}
