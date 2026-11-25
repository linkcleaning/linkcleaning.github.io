// ───────────────────────────────────────────────
// 위치 허용 안내: 위치가 막혀 있으면 앱이 알아서 띄움
//  · 아이폰: 설정 → 개인정보 보호 및 보안 → 위치 서비스 → Safari 웹 사이트 → '앱을 사용하는 동안'
//  · 안드로이드: 크롬 → 사이트 설정 → 위치 → 허용
// ───────────────────────────────────────────────
import { AnimatePresence, motion } from 'framer-motion';
import { MapPin } from 'lucide-react';
import { useState } from 'react';
import { Capacitor } from '@capacitor/core';

const IOS_STEPS = [
  ['아이폰 ‘설정’ 앱 열기', '톱니바퀴 모양 회색 앱이에요.'],
  ['개인정보 보호 및 보안 → 위치 서비스', '맨 위 ‘위치 서비스’가 켜져 있는지 확인해요.'],
  ['아래로 내려서 ‘Safari 웹 사이트’ 누르기', '발도장은 목록에 따로 안 나와요. 홈 화면 앱은 이 ‘Safari 웹 사이트’ 설정을 따라가요.'],
  ['‘앱을 사용하는 동안’ + ‘정확한 위치’ 켜기', '‘정확한 위치’가 꺼져 있으면 내 위치가 수백 m~몇 km 빗나가요. 꼭 초록색으로 켜 주세요.'],
  ['발도장으로 돌아와 ‘다시 확인’', '위치 허용 창이 뜨면 ‘허용’을 눌러요. 매번 물어보는 게 귀찮으면 설정 → 앱 → Safari → 위치 → ‘허용’.'],
];

const APP_IOS_STEPS = [
  ['아이폰 ‘설정’ → 앱 → 발도장', ''],
  ['위치 → ‘항상’ 고르기', '앱을 닫아도 걸은 길이 칠해져요.'],
  ['‘정확한 위치’ 켜기', '꺼져 있으면 내 위치가 수백 m~몇 km 빗나가요.'],
  ['발도장으로 돌아와 ‘다시 확인’', ''],
];

const APP_ANDROID_STEPS = [
  ['발도장 아이콘 길게 누르기 → 앱 정보', ''],
  ['권한 → 위치 → ‘앱 사용 중에만 허용’', ''],
  ['‘정확한 위치 사용’ 켜기', '꺼져 있으면 내 위치가 많이 빗나가요.'],
  ['발도장으로 돌아와 ‘다시 확인’', ''],
];

const ANDROID_STEPS = [
  ['크롬 오른쪽 위 ⋮ → 설정', ''],
  ['사이트 설정 → 위치', '‘위치 엑세스 전 확인’을 켜요.'],
  ['차단됨 목록에서 linkcleaning.github.io 누르기 → 허용', ''],
  ['휴대폰 설정 → 위치 → 위치 서비스 → ‘Google 위치 정확도’ 켜기', '꺼져 있으면 내 위치가 많이 빗나가요.'],
  ['발도장으로 돌아와 ‘다시 확인’', ''],
];

export default function LocationGuide({ open, onClose, onRetry }: { open: boolean; onClose: () => void; onRetry: () => Promise<boolean> }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const android = /android/i.test(navigator.userAgent);
  const native = Capacitor.isNativePlatform();
  const steps = native ? (android ? APP_ANDROID_STEPS : APP_IOS_STEPS) : android ? ANDROID_STEPS : IOS_STEPS;

  const retry = async () => {
    setBusy(true);
    setMsg('');
    const ok = await onRetry().catch(() => false);
    setBusy(false);
    if (ok) onClose();
    else setMsg('아직 위치를 못 받았어요. 설정을 한 번 더 확인해 주세요.');
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[2100] flex items-end justify-center bg-ink/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div
            className="safe-bottom w-full max-w-md rounded-t-[28px] bg-paper px-5 pb-5 pt-5"
            initial={{ y: 500 }}
            animate={{ y: 0 }}
            exit={{ y: 500 }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
          >
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-mint-soft text-mint-deep">
                <MapPin size={24} />
              </span>
              <div>
                <h2 className="text-[20px] font-extrabold text-ink">위치를 허용해 주세요</h2>
                <p className="text-[13px] text-sub">위치가 있어야 걸은 곳이 내 땅으로 칠해져요</p>
              </div>
            </div>
            <ol className="mt-4 space-y-2">
              {steps.map(([t, d], i) => (
                <li key={i} className="flex gap-3 rounded-2xl bg-mist px-4 py-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink text-[12px] font-bold text-white">{i + 1}</span>
                  <div>
                    <div className="text-[15px] font-bold text-ink">{t}</div>
                    {d && <div className="text-[12px] text-sub">{d}</div>}
                  </div>
                </li>
              ))}
            </ol>
            {msg && <p className="mt-3 text-center text-[13px] font-semibold text-[#E5484D]">{msg}</p>}
            <div className="mt-4 flex gap-2">
              <button onClick={onClose} className="rounded-2xl bg-mist px-5 py-4 text-[15px] font-bold text-sub">
                나중에
              </button>
              <button onClick={retry} disabled={busy} className="flex-1 rounded-2xl bg-mint py-4 text-[16px] font-extrabold text-white disabled:opacity-60">
                {busy ? '확인 중…' : '다시 확인'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
