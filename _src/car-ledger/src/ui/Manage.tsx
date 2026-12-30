import { useRef, useState } from 'react';
import type { Ledger } from '../store';
import { FUEL_LABEL, type Vehicle } from '../types';
import { consumables, fmt } from '../calc';
import { applyBackup, backupName, buildBackup, buildCsv, csvName, parseBackup, shareOrDownload, type Backup } from '../backup';
import { Confirm, Toggle } from './common';
import { IDownload, IPlus, IUpload, MaintIcon } from './icons';
import { CloudBackupCard } from './CloudBackup';
import { clearRecording, hasAiVoice, hasRecording, playBap, prefetchVoice, record, setSoundOn, soundOn } from '../voice';

export const APP_VERSION = 'v43';

/* 주유 버튼 '밥 주세요!' 소리 */
function VoiceCard({ toast }: { toast: (m: string) => void }) {
  const [on, setOn] = useState(soundOn());
  const [rec, setRec] = useState(hasRecording());
  const [busy, setBusy] = useState(false);
  const stopRef = useRef<null | (() => void)>(null);
  const start = async () => {
    if (busy) {
      stopRef.current?.();
      return;
    }
    try {
      setBusy(true);
      stopRef.current = await record((ok) => {
        setBusy(false);
        stopRef.current = null;
        setRec(hasRecording());
        toast(ok ? '녹음했어요. 이제 주유를 누르면 이 목소리가 나와요' : '녹음이 안 됐어요. 다시 해 주세요');
        if (ok) setTimeout(() => playBap(true), 200);
      });
    } catch {
      setBusy(false);
      toast('마이크를 쓸 수 없어요. 아이폰 설정에서 마이크 허용을 확인해 주세요');
    }
  };
  return (
    <div className="card wide">
      <span className="label">주유 버튼 소리</span>
      <Toggle on={on} onChange={(x) => { setOn(x); setSoundOn(x); if (x) void prefetchVoice(); }} title="'밥 주세요!' 소리 켜기" desc={rec ? '지금: 내가 녹음한 목소리' : hasAiVoice() ? '지금: AI 아이 목소리' : '지금: 아이폰 기본 음성 (AI 목소리 받는 중)'} />
      <div className="row-btns" style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
        <button className="btn ghost" onClick={() => playBap(true)}>▶ 들어보기</button>
        <button className={`btn ${busy ? 'danger' : 'primary'}`} onClick={start}>{busy ? '■ 녹음 끝내기' : rec ? '● 다시 녹음' : '● 내 목소리 녹음 (3초)'}</button>
        {rec && !busy && (
          <button className="btn ghost" onClick={() => { clearRecording(); setRec(false); toast('녹음을 지웠어요. AI 아이 목소리로 돌아가요'); }}>
            녹음 지우기
          </button>
        )}
      </div>
      <p className="hint" style={{ marginTop: 8 }}>녹음 버튼을 누르고 "밥 주세요!"라고 말해 주세요. 3초 뒤 저절로 끝나요. 무음 모드에서는 소리가 안 날 수 있어요.</p>
    </div>
  );
}

export function Manage({ ledger, v, onEditVehicle, onAddVehicle, toast, onRestore }: { ledger: Ledger; v: Vehicle; onEditVehicle: (v: Vehicle) => void; onAddVehicle: () => void; toast: (m: string) => void; onRestore: () => void }) {
  const cons = consumables(v, ledger.maint);
  const fileRef = useRef<HTMLInputElement>(null);
  const [incoming, setIncoming] = useState<Backup | null>(null);
  const [ask, setAsk] = useState<null | 'samples' | 'replace' | 'merge'>(null);
  const cur = buildBackup();
  const curRecords = cur.fuelLogs.length + cur.maintenanceLogs.length + cur.otherExpenseLogs.length;

  const pick = async (f?: File) => {
    if (!f) return;
    try {
      setIncoming(parseBackup(await f.text()));
    } catch (e) {
      toast((e as Error).message);
    }
  };
  const apply = (mode: 'replace' | 'merge') => {
    if (!incoming) return;
    // 복원 직전 지금 기록을 한 벌 따로 보관 (잘못 불러와도 되돌릴 수 있게)
    try {
      localStorage.setItem('smart_car_backup_before_restore', JSON.stringify(buildBackup()));
    } catch {
      /* 공간 부족이면 건너뜀 */
    }
    applyBackup(incoming, mode);
    location.reload();
  };
  const exportJson = async () => {
    const r = await shareOrDownload(backupName(), JSON.stringify(buildBackup(), null, 1), 'application/json');
    if (r !== 'cancelled') toast(r === 'shared' ? '백업 파일을 보냈어요. 카톡 나에게·드라이브에 꼭 보관하세요' : '백업 파일을 저장했어요');
  };

  return (
    <div className="grid">
      {ledger.sampleCount > 0 && (
        <div className="banner wide" style={{ gridColumn: '1/-1', marginBottom: 0 }}>
          <span className="row-main">
            <b>예시 기록 {ledger.sampleCount}개가 들어 있어요</b>
            <div className="row-sub" style={{ whiteSpace: 'normal' }}>예전 버전이 처음에 넣어 둔 아반떼·쏘렌토 예시예요. 직접 넣은 기록은 지워지지 않아요.</div>
          </span>
          <button className="btn ghost small" style={{ background: 'var(--surface-100)' }} onClick={() => setAsk('samples')}>
            예시 지우기
          </button>
        </div>
      )}

      <div className="card wide">
        <div className="card-title">
          내 차 <small>눌러서 바꾸기</small>
        </div>
        <div className="rows">
          {ledger.vehicles.map((x) => (
            <div key={x.id} className="row">
              <button className={`ico vimg${x.id === v.id ? ' on' : ''}`} onClick={() => ledger.setSelectedId(x.id)} aria-label={`${x.name} 선택`}>
                <img className={x.photo ? 'vp' : ''} src={x.photo || './car-van.webp'} alt="" />
              </button>
              <button className="row-main" style={{ textAlign: 'left' }} onClick={() => ledger.setSelectedId(x.id)}>
                <span className="row-title" style={{ display: 'block' }}>
                  {x.name} {x.id === v.id && <span className="badge">사용 중</span>}
                </span>
                <span className="row-sub" style={{ display: 'block' }}>
                  {[x.licensePlate, FUEL_LABEL[x.fuelType], `${fmt(x.currentMileage || 0)}km`].filter(Boolean).join(' · ')}
                </span>
              </button>
              <button className="btn ghost small" style={{ background: 'var(--surface-100)' }} onClick={() => onEditVehicle(x)}>
                수정
              </button>
            </div>
          ))}
        </div>
        <button className="btn ghost small" style={{ background: 'var(--surface-100)', marginTop: 8, width: '100%' }} onClick={onAddVehicle}>
          <IPlus size={16} /> 차 추가
        </button>
      </div>

      <div className="card wide">
        <div className="card-title">
          소모품 교체 <small>{v.name} · {fmt(v.currentMileage || 0)}km 기준</small>
        </div>
        {cons.map((c) => (
          <div key={c.category} style={{ padding: '9px 0', borderTop: '1px solid var(--line)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <b style={{ fontSize: 14, display: 'flex', alignItems: 'center', gap: 8 }}><MaintIcon cat={c.category} size={26} />{c.name}</b>
              {c.hasRecord ? (
                <span className="state">
                  <i className={`dot ${c.status}`} />
                  {c.status === 'over' ? '교체 시기 지남' : c.remainingKm < 99999 ? `${fmt(Math.max(0, c.remainingKm))}km · ${Math.max(0, c.remainingDays)}일 남음` : ''}
                </span>
              ) : (
                <span className="state">기록 없음</span>
              )}
            </div>
            {c.hasRecord && (
              <div className="meter">
                <i style={{ width: `${Math.max(3, c.life * 100)}%`, background: c.status === 'ok' ? 'var(--leaf)' : c.status === 'soon' ? 'var(--accent)' : 'var(--danger)' }} />
              </div>
            )}
          </div>
        ))}
        <p className="hint" style={{ padding: '8px 0 0' }}>정비 기록에 항목을 고르면 그날부터 다시 계산돼요. 주기는 일반 승용차 권장 기준이에요.</p>
      </div>

      <CloudBackupCard toast={toast} onRestore={onRestore} />
      <VoiceCard toast={toast} />

      <div className="card wide" id="backup">
        <div className="card-title">
          파일로 백업·복원 <small>직접 보관하고 싶을 때</small>
        </div>
        <p className="sub" style={{ marginTop: 0, marginBottom: 10 }}>
          아이폰은 홈 화면의 차계부 아이콘을 지우면 이 폰의 기록도 지워져요. 자동 백업이 서버에 보관하고 있지만, 파일로도 따로 갖고 싶으면 [데이터 백업]을 눌러 드라이브에 보관하세요.
        </p>
        <div className="kv" style={{ borderTop: 0, paddingTop: 0 }}>
          <span>지금 저장된 기록</span>
          <b>차 {cur.vehicles.length}대 · {curRecords}건</b>
        </div>
        <div className="pair" style={{ marginTop: 6 }}>
          <button className="btn primary small" onClick={exportJson}>
            <IUpload size={16} /> 데이터 백업
          </button>
          <button className="btn ghost small" style={{ background: 'var(--surface-100)' }} onClick={() => fileRef.current?.click()}>
            <IDownload size={16} /> 데이터 복원
          </button>
        </div>
        <p className="hint" style={{ padding: '6px 2px 0' }}>백업은 JSON 파일로 내보내고, 복원은 그 파일을 불러와요.</p>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} />
        {incoming && (
          <div style={{ marginTop: 10, background: 'var(--brand-tint)', borderRadius: 12, padding: 12 }}>
            <b style={{ fontSize: 14 }}>
              불러온 파일: 차 {incoming.vehicles.length}대 · 기록 {incoming.fuelLogs.length + incoming.maintenanceLogs.length + incoming.otherExpenseLogs.length}건
              {incoming.exportedAt ? ` (${incoming.exportedAt.slice(0, 10)} 백업)` : ''}
            </b>
            <div className="pair" style={{ marginTop: 10 }}>
              <button className="btn ghost small" onClick={() => setAsk('merge')}>
                지금 기록에 합치기
              </button>
              <button className="btn primary small" onClick={() => setAsk('replace')}>
                파일로 바꾸기
              </button>
            </div>
            <button className="more" style={{ marginTop: 4 }} onClick={() => setIncoming(null)}>
              취소
            </button>
          </div>
        )}
        <button className="btn ghost small" style={{ background: 'var(--surface-100)', marginTop: 8, width: '100%' }} onClick={async () => { const r = await shareOrDownload(csvName(), buildCsv(buildBackup()), 'text/csv'); if (r !== 'cancelled') toast('엑셀에서 여는 CSV 파일을 만들었어요'); }}>
          엑셀(CSV)로 지출 내역 받기
        </button>
      </div>

      <p className="hint wide" style={{ gridColumn: '1/-1', textAlign: 'center', marginTop: 6 }}>
        스마트차계부 · 기록은 이 폰에만 저장돼요 · 주유소 가격 오피넷
      </p>

      {ask === 'samples' && (
        <Confirm
          title="예시 기록만 삭제할까요?"
          body={
            <>
              예전 버전이 넣어 둔 <b>예시 {ledger.sampleCount}개</b>만 지워요.
              <br />
              직접 입력한 차량({ledger.vehicles.filter((x) => !/^veh-\d{2}$/.test(x.id)).map((x) => x.name).join(', ') || '없음'})과 기록은 그대로 남아요.
            </>
          }
          ok="예시만 삭제"
          okDanger
          onCancel={() => setAsk(null)}
          onOk={() => {
            setAsk(null);
            ledger.removeSamples();
            toast('예시 기록만 지웠어요');
          }}
        />
      )}
      {(ask === 'replace' || ask === 'merge') && incoming && (
        <Confirm
          title={ask === 'replace' ? '백업 파일로 바꿀까요?' : '지금 기록에 합칠까요?'}
          body={
            ask === 'replace' ? (
              <>
                지금 기록(차 {cur.vehicles.length}대 · {curRecords}건)이 <b>백업 파일 내용으로 바뀌어요.</b>
                <br />
                혹시 몰라 바꾸기 전 기록을 이 폰에 한 벌 따로 보관해 둬요.
              </>
            ) : (
              <>
                지금 기록은 그대로 두고 백업의 기록을 더해요. 같은 기록은 백업 내용으로 맞춰져요.
              </>
            )
          }
          ok={ask === 'replace' ? '바꾸기' : '합치기'}
          okDanger={ask === 'replace'}
          onCancel={() => setAsk(null)}
          onOk={() => apply(ask)}
        />
      )}
    </div>
  );
}
