import { useCallback, useEffect, useRef, useState, Fragment } from 'react';

const AWAY_KEY = 'scl-away-at';
const AWAY_MS = 10 * 60 * 1000;
function awayLong(): boolean {
  try {
    const t = Number(localStorage.getItem(AWAY_KEY) || 0);
    return t > 0 && Date.now() - t >= AWAY_MS;
  } catch {
    return false;
  }
}
import { useLedger } from './store';
import type { Entry, FuelLog, MaintenanceLog, OtherExpenseLog, TripLog, Vehicle } from './types';
import { getPending, TripSheet } from './ui/Trips';
import { playBap, prefetchVoice } from './voice';
import { FUEL_LABEL } from './types';
import { fmt, officialCheck } from './calc';
import { Home, Records } from './ui/Views';
import { Stats } from './ui/Stats';
import { Manage } from './ui/Manage';
import { FuelSheet } from './ui/FuelSheet';
import { MaintSheet, OtherSheet, VehicleSheet } from './ui/OtherSheets';
import { Sheet } from './ui/common';
import { RestoreSheet } from './ui/CloudBackup';
import { backupNow, scheduleBackup } from './cloud';
import { ICar, IChart, IDown, IHome, IList, IPlus, carPic } from './ui/icons';

type Tab = 'home' | 'records' | 'stats' | 'manage';
type Open =
  | { t: 'fuel'; e?: FuelLog }
  | { t: 'maint'; e?: MaintenanceLog }
  | { t: 'other'; e?: OtherExpenseLog }
  | { t: 'vehicle'; e?: Vehicle }
  | { t: 'cars' }
  | { t: 'restore' }
  | { t: 'trip'; e?: TripLog }
  | null;

const TABS: { id: Tab; label: string; Icon: typeof IHome }[] = [
  { id: 'home', label: '홈', Icon: IHome },
  { id: 'records', label: '기록', Icon: IList },
  { id: 'stats', label: '통계', Icon: IChart },
  { id: 'manage', label: '관리', Icon: ICar },
];

export default function App() {
  const ledger = useLedger();
  const v = ledger.vehicle;
  const [tab, setTab] = useState<Tab>(() => {
    const h = location.hash.slice(1) as Tab;
    if (awayLong()) return 'home';
    return TABS.some((t) => t.id === h) ? h : 'home';
  });
  const [open, setOpen] = useState<Open>(null);
  const [msg, setMsg] = useState('');
  const [pop, setPop] = useState(0);
  const [showTop, setShowTop] = useState(false);
  useEffect(() => {
    const on = () => setShowTop(window.scrollY > 500);
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  useEffect(() => {
    if (!pop) return;
    const t = setTimeout(() => setPop(0), 1150);
    return () => clearTimeout(t);
  }, [pop]);
  useEffect(() => {
    const t = setTimeout(() => void prefetchVoice(), 2500);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    history.replaceState(null, '', tab === 'home' ? location.pathname + location.search : `#${tab}`);
    window.scrollTo(0, 0);
  }, [tab]);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(''), 3800);
    return () => clearTimeout(t);
  }, [msg]);
  useEffect(() => {
    if (ledger.saveError) {
      setMsg('저장 공간이 부족해 영수증 사진 없이 저장했어요');
      ledger.clearSaveError();
    }
  }, [ledger, ledger.saveError]);

  // v7 한 번만: 스타리아 LPG인데 공인 연비가 LPG로는 말이 안 되는 값이면 공식 복합연비(투어러·라운지 6.7)로 맞춤.
  // 바꾸는 건 그 차의 공인 연비 칸 하나뿐이고, 차량·주유 기록은 건드리지 않음.
  useEffect(() => {
    const FLAG = 'scl-fix-v7-official';
    try {
      if (localStorage.getItem(FLAG)) return;
      ledger.vehicles.forEach((x) => {
        if (/스타리아/.test(x.name) && x.fuelType === 'lpg' && (officialCheck(x, 0).state === 'suspect' || x.officialEfficiency < 5.5 || x.officialEfficiency > 7.5)) {
          ledger.saveVehicle({ ...x, officialEfficiency: 6.7 });
          setMsg(x.officialEfficiency ? `${x.name} 공인 연비를 ${fmt(x.officialEfficiency, 1)} → 6.7km/L(스타리아 LPG 3.5)로 고쳤어요` : `${x.name} 공인 연비 6.7km/L(스타리아 LPG 3.5)를 넣었어요`);
        }
      });
      localStorage.setItem(FLAG, '1');
    } catch {
      /* 저장소를 못 쓰면 건너뜀 */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 자동 백업: 기록이 바뀌면 4초 뒤, 앱을 내릴 때 한 번 더
  useEffect(() => {
    scheduleBackup();
  }, [ledger.vehicles, ledger.fuel, ledger.maint, ledger.other, ledger.trips]);
  useEffect(() => {
    const onHide = () => document.visibilityState === 'hidden' && void backupNow();
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, []);

  // 한참(10분) 나갔다가 다시 들어오면 홈 맨 위로. 입력 중인 창이 열려 있으면 그대로 둠.
  const openRef = useRef<Open>(null);
  openRef.current = open;
  useEffect(() => {
    const on = () => {
      if (document.visibilityState === 'hidden') {
        try { localStorage.setItem(AWAY_KEY, String(Date.now())); } catch { /* 무시 */ }
        return;
      }
      if (awayLong() && !openRef.current) {
        setTab('home');
        window.scrollTo(0, 0);
      }
      try { localStorage.removeItem(AWAY_KEY); } catch { /* 무시 */ }
    };
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, []);

  const close = useCallback(() => setOpen(null), []);
  const saved = useCallback((m: string) => {
    setOpen(null);
    setMsg(m);
  }, []);
  const openEntry = (e: Entry) => setOpen(e.kind === 'fuel' ? { t: 'fuel', e: e.log } : e.kind === 'maint' ? { t: 'maint', e: e.log } : { t: 'other', e: e.log });

  return (
    <>
      <div className="app">
        <header className="top">
          <div className="brandmark">
            <img src="./app-logo-v10.png" alt="" />
            <span className="bm-text">
              <b>
                <em>스마트</em>차계부
              </b>
              <small>Smart Car Ledger</small>
            </span>
          </div>
          {v && (
            <button className="carchip" onClick={() => setOpen({ t: 'cars' })} aria-label="차량 바꾸기">
              <img className={v.photo ? 'cc-photo' : 'cc-van'} src={v.photo || carPic(v.name)} alt="" />
              <span>{v.name}</span>
              <IDown size={15} />
            </button>
          )}
        </header>

        {!v ? (
          <div className="card welcome">
            <img src="./app-logo-v10.png" alt="" />
            <h1>내 차를 먼저 등록해요</h1>
            <p>차 이름과 유종, 지금 계기판 누적거리만 넣으면 바로 시작해요.</p>
            <button className="btn primary" style={{ width: '100%' }} onClick={() => setOpen({ t: 'vehicle' })}>
              내 차 등록하기
            </button>
            <button className="btn ghost" style={{ width: '100%', marginTop: 8, background: 'var(--surface-100)' }} onClick={() => setOpen({ t: 'restore' })}>
              복구 코드로 되살리기
            </button>
            <p className="hint" style={{ marginTop: 8 }}>앱을 지웠다 다시 깔았거나 폰을 바꿨다면, 카톡에 보내 둔 복구 코드로 기록을 되살릴 수 있어요.</p>
          </div>
        ) : (
          <>
            {tab === 'home' && ledger.sampleCount > 0 && (
              <button className="banner" style={{ width: '100%', textAlign: 'left' }} onClick={() => setTab('manage')}>
                <i className="dot soon" />
                <span className="row-main">예시 기록이 섞여 있어요. 관리에서 한 번에 지울 수 있어요.</span>
              </button>
            )}
            {tab === 'home' && <Home ledger={ledger} v={v} onOpen={openEntry} onAdd={(t) => setOpen({ t })} goRecords={() => setTab('records')} goManage={() => setTab('manage')} goReport={() => { try { localStorage.setItem('scl-stats-mode', 'trip'); } catch { /* 무시 */ } setTab('stats'); }} editVehicle={() => setOpen({ t: 'vehicle', e: v })} />}
            {tab === 'records' && <Records ledger={ledger} v={v} onOpen={openEntry} onOpenTrip={(t) => setOpen({ t: 'trip', e: t })} />}
            {tab === 'stats' && <Stats ledger={ledger} v={v} onOpenTrip={(t) => setOpen({ t: 'trip', e: t })} toast={setMsg} />}
            {tab === 'manage' && <Manage ledger={ledger} v={v} onEditVehicle={(x) => setOpen({ t: 'vehicle', e: x })} onAddVehicle={() => setOpen({ t: 'vehicle' })} toast={setMsg} onRestore={() => setOpen({ t: 'restore' })} />}
          </>
        )}
      </div>

      {v && (tab === 'home' || tab === 'records') && (
        <div className="quick">
          <div className="quick-in">
            <button className="side" onClick={() => setOpen({ t: 'trip' })} aria-label="운행 기록">
              <img className="q-ico" src="./quick/trip.webp" alt="" /> {v && getPending(v.id) ? <>운행 중<i className="q-live" /></> : '운행'}
            </button>
            <button className="side" onClick={() => setOpen({ t: 'maint' })} aria-label="정비 기록">
              <img className="q-ico" src="./quick/maint.webp" alt="" /> 정비
            </button>
            <button className="side" onClick={() => setOpen({ t: 'other' })} aria-label="기타 지출">
              <img className="q-ico" src="./quick/other.webp" alt="" /> 기타
            </button>
          </div>
        </div>
      )}

      <nav className="tabbar">
        <div className="tabbar-in">
          {TABS.map(({ id, label }) => (
            <Fragment key={id}>
              <button className={`tab${tab === id ? ' on' : ''}`} onClick={() => setTab(id)} aria-current={tab === id ? 'page' : undefined}>
                <img className="tab-ico" src={`./tab/${id}.webp`} alt="" draggable={false} />
                {label}
              </button>
              {id === 'records' && (
                <button className="tab tab-fuel" onClick={() => { if (!v || pop) return; playBap(); setPop(Date.now()); setTimeout(() => setOpen({ t: "fuel" }), 850); }} aria-label="주유 기록 넣기" disabled={!v}>
                  <img className="tab-ico" src="./quick/fuel.webp" alt="" draggable={false} />
                  주유
                </button>
              )}
            </Fragment>
          ))}
        </div>
      </nav>

      {open?.t === 'fuel' && v && <FuelSheet ledger={ledger} vehicle={v} editing={open.e} onClose={close} onSaved={saved} />}
      {open?.t === 'maint' && v && <MaintSheet ledger={ledger} vehicle={v} editing={open.e} onClose={close} onSaved={saved} />}
      {open?.t === 'other' && v && <OtherSheet ledger={ledger} vehicle={v} editing={open.e} onClose={close} onSaved={saved} />}
      {open?.t === 'trip' && v && <TripSheet ledger={ledger} vehicle={v} editing={open.e} onClose={close} onSaved={saved} />}
      {open?.t === 'restore' && <RestoreSheet onClose={close} hasData={ledger.vehicles.length > 0} />}
      {open?.t === 'vehicle' && <VehicleSheet ledger={ledger} editing={open.e} onClose={close} onSaved={saved} />}
      {open?.t === 'cars' && (
        <Sheet title="차량 고르기" onClose={close}>
          <div className="card" style={{ padding: '2px 14px' }}>
            <div className="rows">
              {ledger.vehicles.map((x) => (
                <button key={x.id} className="row" onClick={() => { ledger.setSelectedId(x.id); close(); }}>
                  <span className={`ico vimg${x.id === v?.id ? ' on' : ''}`}>
                    <img className={x.photo ? 'vp' : ''} src={x.photo || carPic(x.name)} alt="" />
                  </span>
                  <span className="row-main">
                    <span className="row-title" style={{ display: 'block' }}>
                      {x.name}
                    </span>
                    <span className="row-sub" style={{ display: 'block' }}>
                      {[x.licensePlate, FUEL_LABEL[x.fuelType], `${fmt(x.currentMileage || 0)}km`].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                  {x.id === v?.id && <span className="badge">사용 중</span>}
                </button>
              ))}
            </div>
          </div>
          <button className="btn ghost" onClick={() => setOpen({ t: 'vehicle' })}>
            <IPlus size={18} /> 차 추가
          </button>
        </Sheet>
      )}

      {showTop && !open ? (
        <button className={`to-top${tab === 'home' || tab === 'records' ? ' with-quick' : ''}`} onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="맨 위로">
          <span aria-hidden="true">▲</span>
          위로
        </button>
      ) : null}
      {pop ? (
        <div className="bap-pop" key={pop} aria-hidden="true">
          <div className="bap-bubble">밥 주세요!</div>
          <img src="./quick/mascot-fuel.webp" alt="" />
        </div>
      ) : null}
      {msg && (
        <div className="toast" role="status">
          {msg}
        </div>
      )}
    </>
  );
}
