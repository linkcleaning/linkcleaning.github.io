// ───────────────────────────────────────────────
// 폰 알림 (스토어 앱에서만): 땅 뺏김·응원 즉시 알림 + 매일 저녁 산책 알림
// 웹(PWA)에서는 앱 안 알림함으로만 보여요
// ───────────────────────────────────────────────
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

const native = () => Capacitor.isNativePlatform();
let ready: Promise<boolean> | null = null;

export function ensureNotify() {
  if (!native()) return Promise.resolve(false);
  if (!ready)
    ready = (async () => {
      try {
        const p = await LocalNotifications.checkPermissions();
        const ok = p.display === 'granted' || (await LocalNotifications.requestPermissions()).display === 'granted';
        if (ok) {
          // 매일 저녁 7시 반: 오늘 도장 찍으러 가자
          await LocalNotifications.schedule({
            notifications: [
              {
                id: 1930,
                title: '발도장 👣',
                body: '저녁 산책 어때요? 오늘 발자국 도장 찍으러 가요!',
                schedule: { on: { hour: 19, minute: 30 }, repeats: true, allowWhileIdle: true },
              },
            ],
          });
        }
        return ok;
      } catch {
        return false;
      }
    })();
  return ready;
}

let seq = 2000;
export async function notifyNow(title: string, body: string) {
  if (!(await ensureNotify())) return;
  try {
    await LocalNotifications.schedule({ notifications: [{ id: seq++, title, body }] });
  } catch {
    /* 무시 */
  }
}
