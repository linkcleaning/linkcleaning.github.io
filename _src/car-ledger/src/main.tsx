import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './style.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}

/* 새 버전 확인 — 아이폰은 홈 화면 앱을 꺼도 메모리에 남겨 두고 이어 열기 때문에,
   화면에 다시 나올 때마다 서버의 version.json을 보고 새 버전이면 스스로 새로고침 */
const CURRENT = document.querySelector('script[data-v]')?.getAttribute('data-v') || '';
let updating = false;
async function applyUpdate() {
  if (updating) return;
  updating = true;
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    await reg?.update();
    const ks = await caches.keys();
    await Promise.all(ks.map((k) => caches.delete(k)));
  } catch {
    /* 무시 */
  }
  location.reload();
}
function offerUpdate(v: string) {
  if (document.getElementById('scl-update')) return;
  const b = document.createElement('button');
  b.id = 'scl-update';
  b.textContent = `새 버전(${v})이 있어요 · 눌러서 적용`;
  b.onclick = () => applyUpdate();
  document.body.appendChild(b);
}
async function checkUpdate() {
  if (!CURRENT || location.protocol !== 'https:') return;
  try {
    const r = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!r.ok) return;
    const { v } = (await r.json()) as { v?: string };
    if (!v || v === CURRENT) return;
    // 입력 중(열린 창·커서)이면 바로 새로고침하지 않고 버튼만 보여 줌
    const busy = document.querySelector('.sheet') || (document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName));
    // 같은 버전으로 자동 새로고침은 한 번만 (배포 직후 서버가 잠깐 옛 화면을 줄 때 무한 새로고침 방지)
    let tried = '';
    try {
      tried = sessionStorage.getItem('scl-upd-tried') || '';
    } catch {
      /* 무시 */
    }
    if (busy || tried === v) offerUpdate(v);
    else {
      try {
        sessionStorage.setItem('scl-upd-tried', v);
      } catch {
        /* 무시 */
      }
      applyUpdate();
    }
  } catch {
    /* 오프라인이면 다음에 */
  }
}
window.addEventListener('load', () => setTimeout(checkUpdate, 1500));
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') checkUpdate();
});
