import { useEffect, useState } from 'react';
import { CODE_RE, backupNow, fetchBackup, getCode, lastStatus, normalizeCode, restoreFrom, type BackupStatus } from '../cloud';
import { Confirm, Sheet } from './common';
import { IDownload, IUpload } from './icons';

const ago = (iso?: string) => {
  if (!iso) return '';
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return '방금';
  if (m < 60) return `${m}분 전`;
  if (m < 60 * 24) return `${Math.round(m / 60)}시간 전`;
  return `${Math.round(m / 1440)}일 전`;
};

export function useBackupStatus() {
  const [s, setS] = useState<BackupStatus>(lastStatus);
  useEffect(() => {
    const on = () => setS(lastStatus());
    window.addEventListener('car-backup', on);
    const t = setInterval(on, 30000);
    return () => {
      window.removeEventListener('car-backup', on);
      clearInterval(t);
    };
  }, []);
  return s;
}

/** 관리 탭: 자동 백업 상태 + 복구 코드 */
export function CloudBackupCard({ toast, onRestore }: { toast: (m: string) => void; onRestore: () => void }) {
  const s = useBackupStatus();
  const code = getCode();
  const [busy, setBusy] = useState(false);
  const sendCode = async () => {
    const text = `스마트차계부 복구 코드: ${code}\n폰을 바꾸거나 앱을 지웠다 다시 깔면, 첫 화면의 [복구 코드로 되살리기]에 이 코드를 넣으세요.\nhttps://linkcleaning.github.io/car-ledger/`;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const nav = navigator as any;
    try {
      if (nav.share) {
        await nav.share({ title: '스마트차계부 복구 코드', text });
        return;
      }
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
    }
    try {
      await navigator.clipboard.writeText(text);
      toast('복구 코드를 복사했어요. 카톡 나에게 붙여넣어 두세요');
    } catch {
      toast(`복구 코드: ${code}`);
    }
  };
  return (
    <div className="card wide" id="cloud">
      <div className="card-title">
        자동 백업 <small>기록할 때마다 서버에 보관</small>
      </div>
      <div className="kv" style={{ borderTop: 0, paddingTop: 0 }}>
        <span className="state">
          <i className={`dot ${s.ok === false ? 'soon' : s.at ? 'ok' : 'soon'}`} />
          {s.ok === false ? `백업 대기 중 (${s.error || '인터넷 확인'})` : s.at ? `켜짐 · 마지막 백업 ${ago(s.at)}` : '켜짐 · 첫 기록을 저장하면 백업돼요'}
        </span>
      </div>
      <div style={{ background: 'var(--surface-100)', borderRadius: 12, padding: '10px 12px', marginTop: 6 }}>
        <span className="label">이 폰의 복구 코드</span>
        <div className="num" style={{ fontSize: 22, letterSpacing: '0.04em', marginTop: 2 }}>{code}</div>
        <p className="hint" style={{ padding: '4px 0 0' }}>앱을 지우거나 폰을 바꾸면 이 코드로 기록을 되살려요. 꼭 카톡 '나에게'로 보내 두세요.</p>
      </div>
      <div className="pair" style={{ marginTop: 8 }}>
        <button className="btn primary small" onClick={sendCode}>
          <IUpload size={16} /> 코드 보내 두기
        </button>
        <button
          className="btn ghost small"
          style={{ background: 'var(--surface-100)' }}
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            const r = await backupNow();
            setBusy(false);
            toast(r.ok ? '지금 기록을 백업했어요' : `백업하지 못했어요: ${r.error || '인터넷 확인'}`);
          }}
        >
          지금 백업
        </button>
      </div>
      <button className="more" style={{ marginTop: 6 }} onClick={onRestore}>
        <IDownload size={14} style={{ verticalAlign: '-2px' }} /> 다른 복구 코드로 되살리기
      </button>
    </div>
  );
}

/** 복구 코드 입력 → 서버 백업 확인 → 되살리기 */
export function RestoreSheet({ onClose, hasData }: { onClose: () => void; hasData: boolean }) {
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [found, setFound] = useState<Awaited<ReturnType<typeof fetchBackup>> | null>(null);
  const [ask, setAsk] = useState(false);
  const code = normalizeCode(input);
  const look = async (c = code) => {
    if (!CODE_RE.test(c)) return setErr('코드는 CAR-XXXX-XXXX-XXXX 모양이에요');
    setBusy(true);
    setErr('');
    try {
      setFound(await fetchBackup(c));
    } catch (e) {
      setFound(null);
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const onInput = (v: string) => {
    setFound(null);
    setErr('');
    const c = normalizeCode(v);
    // 카톡 문장을 통째로 붙여넣으면 코드만 남기고 바로 찾기
    if (c && v.length > c.length + 2) {
      setInput(c);
      void look(c);
    } else setInput(v);
  };
  const paste = async () => {
    try {
      const t = await navigator.clipboard.readText();
      onInput(t);
      const c = normalizeCode(t);
      if (c) {
        setInput(c);
        void look(c);
      } else setErr('복사한 글에서 CAR- 코드를 찾지 못했어요');
    } catch {
      setErr('붙여넣기를 못 했어요. 칸을 길게 눌러 붙여넣어 주세요');
    }
  };
  const apply = () => {
    if (!found) return;
    restoreFrom(code, found.data);
    location.reload();
  };
  return (
    <Sheet
      title="복구 코드로 되살리기"
      sub="카톡 '나에게'에 보내 둔 CAR- 로 시작하는 코드"
      onClose={onClose}
      foot={
        found ? (
          <button className="btn primary" onClick={() => (hasData ? setAsk(true) : apply())}>
            이 기록으로 되살리기
          </button>
        ) : (
          <button className="btn primary" disabled={busy || !input.trim()} onClick={() => void look()}>
            {busy ? '찾는 중…' : '백업 찾기'}
          </button>
        )
      }
    >
      <label className="field">
        <span>복구 코드</span>
        <input value={input} onChange={(e) => onInput(e.target.value)} placeholder="CAR-XXXX-XXXX-XXXX" autoCapitalize="characters" autoCorrect="off" spellCheck={false} />
      </label>
      <button type="button" className="btn ghost" onClick={paste}>
        복사한 코드 붙여넣기
      </button>
      <p className="hint">카톡에서 코드 문장을 통째로 복사해 와도 돼요. 코드만 골라서 바로 찾아요.</p>
      {err && <p className="hint warn">{err}</p>}
      {found && (
        <div className="card">
          <span className="label">찾은 백업 · {found.at}</span>
          <div style={{ fontSize: 15, fontWeight: 600, margin: '6px 0 10px' }}>
            차 {found.counts.vehicles}대 · 주유 {found.counts.fuel}건 · 정비 {found.counts.maint}건 · 기타 {found.counts.other}건
          </div>
          <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 10 }}>
            {found.data.vehicles.map((v) => v.name).join(', ')}
          </div>
        </div>
      )}
      {ask && (
        <Confirm
          title="이 폰 기록을 바꿀까요?"
          body={<>지금 이 폰에 있는 기록은 찾은 백업 내용으로 바뀌어요.</>}
          ok="되살리기"
          okDanger
          onCancel={() => setAsk(false)}
          onOk={apply}
        />
      )}
    </Sheet>
  );
}
