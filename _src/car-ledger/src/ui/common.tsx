import { useEffect, useState, type ReactNode } from 'react';
import { IReset, IX } from './icons';

/**
 * 시트가 열려 있는 동안 뒤 화면 고정.
 * 아이폰 사파리는 overflow:hidden 만으로는 뒤 화면이 손가락을 따라 움직여서,
 * body 자체를 지금 스크롤 위치에 못 박고(position:fixed) 닫을 때 원래 자리로 돌려놓음.
 */
let lockCount = 0;
let savedY = 0;
function lockBody() {
  if (lockCount++ > 0) return;
  savedY = window.scrollY;
  const b = document.body.style;
  b.position = 'fixed';
  b.top = `-${savedY}px`;
  b.left = '0';
  b.right = '0';
  b.width = '100%';
  document.body.classList.add('locked');
}
function unlockBody() {
  if (--lockCount > 0) return;
  lockCount = 0;
  const b = document.body.style;
  b.position = b.top = b.left = b.right = b.width = '';
  document.body.classList.remove('locked');
  window.scrollTo(0, savedY);
}

export function Sheet({ title, sub, onClose, children, foot }: { title: string; sub?: string; onClose: () => void; children: ReactNode; foot?: ReactNode }) {
  useEffect(() => {
    lockBody();
    return () => unlockBody();
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="dim" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <div style={{ minWidth: 0 }}>
            <h2>{title}</h2>
            {sub && <p>{sub}</p>}
          </div>
          <button className="x" onClick={onClose} aria-label="닫기">
            <IX size={18} />
          </button>
        </div>
        <div className="sheet-body">{children}</div>
        {foot && <div className="sheet-foot">{foot}</div>}
      </div>
    </div>
  );
}

const toNum = (s: string) => {
  const n = Number(s.replace(/[^\d.]/g, ''));
  return Number.isFinite(n) ? n : 0;
};
const show = (n: number | '', digits: number) => (n === '' ? '' : digits ? String(n) : n.toLocaleString('ko-KR'));

/** 숫자 칸: 금액은 쉼표, 소수 허용 칸은 그대로 */
export function NumField({
  label, unit, value, onChange, placeholder, big, decimal, tag, autoFocus,
}: {
  label: string; unit?: string; value: number | ''; onChange: (v: number | '') => void; placeholder?: string; big?: boolean; decimal?: boolean; tag?: ReactNode; autoFocus?: boolean;
}) {
  const [text, setText] = useState(show(value, decimal ? 1 : 0));
  useEffect(() => {
    const cur = text === '' ? '' : toNum(text);
    if (cur !== value) setText(show(value, decimal ? 1 : 0));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return (
    <label className={`field${big ? ' big' : ''}`}>
      <span>
        {label}
        {tag}
      </span>
      <div className="with-unit">
        <input
          inputMode={decimal ? 'decimal' : 'numeric'}
          value={text}
          placeholder={placeholder}
          autoFocus={autoFocus}
          onChange={(e) => {
            let t = e.target.value.replace(decimal ? /[^\d.]/g : /[^\d]/g, '');
            if (decimal) t = t.replace(/(\..*)\./g, '$1');
            if (!decimal && t) t = Number(t).toLocaleString('ko-KR');
            setText(t);
            onChange(t === '' ? '' : toNum(t));
          }}
        />
        {unit && <em>{unit}</em>}
      </div>
    </label>
  );
}

export function TextField({ label, value, onChange, placeholder, type = 'text' }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; type?: string }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

export function Toggle({ on, onChange, title, desc }: { on: boolean; onChange: (v: boolean) => void; title: string; desc?: string }) {
  return (
    <button type="button" className="toggle" onClick={() => onChange(!on)} role="switch" aria-checked={on}>
      <div>
        <b>{title}</b>
        {desc && <small>{desc}</small>}
      </div>
      <i className={`sw${on ? ' on' : ''}`} />
    </button>
  );
}

/** 두 번 눌러야 동작 (실수 방지) */
export function TwoTap({ label, armedLabel, onConfirm, className = 'clear', icon = true }: { label: string; armedLabel: string; onConfirm: () => void; className?: string; icon?: boolean }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 3000);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <button
      type="button"
      className={`${className}${armed ? ' armed' : ''}`}
      onClick={() => {
        if (armed) {
          setArmed(false);
          onConfirm();
        } else setArmed(true);
      }}
    >
      {icon && <IReset size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />}
      {armed ? armedLabel : label}
    </button>
  );
}

/** 가운데 뜨는 확인 팝업 — 지우기·덮어쓰기처럼 되돌릴 수 없는 일 앞에 */
export function Confirm({ title, body, ok, okDanger, onOk, onCancel }: { title: string; body?: ReactNode; ok: string; okDanger?: boolean; onOk: () => void; onCancel: () => void }) {
  useEffect(() => {
    lockBody();
    return () => unlockBody();
  }, []);
  return (
    <div className="dim center" onClick={onCancel}>
      <div className="confirm" role="alertdialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        {body && <div className="confirm-body">{body}</div>}
        <div className="pair">
          <button className="btn ghost" onClick={onCancel}>
            취소
          </button>
          <button className={`btn ${okDanger ? 'danger-fill' : 'primary'}`} onClick={onOk}>
            {ok}
          </button>
        </div>
      </div>
    </div>
  );
}
