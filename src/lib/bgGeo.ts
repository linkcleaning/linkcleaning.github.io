// 스토어 앱(아이폰·안드로이드)에서 앱을 닫거나 화면을 꺼도 위치를 계속 받기
//  · 안드로이드: 알림창에 "발도장이 걸음을 기록하고 있어요"가 떠 있는 동안 기록
//  · 아이폰: 위쪽에 파란 위치 표시가 떠 있는 동안 기록
import { Capacitor, registerPlugin } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { BackgroundGeolocationPlugin } from '@capacitor-community/background-geolocation';

const BG = registerPlugin<BackgroundGeolocationPlugin>('BackgroundGeolocation');

export async function startNativeWatch(
  onPos: (lat: number, lng: number, acc: number | undefined, at: number) => void,
  onDenied: () => void,
): Promise<string> {
  // 안드로이드 13+: 기록 중 알림을 보이려면 알림 허용이 필요
  if (Capacitor.getPlatform() === 'android') {
    try {
      const p = await LocalNotifications.checkPermissions();
      if (p.display !== 'granted') await LocalNotifications.requestPermissions();
    } catch {
      /* 알림을 거절해도 기록은 계속돼요 */
    }
  }
  return BG.addWatcher(
    {
      backgroundTitle: '발도장',
      backgroundMessage: '걸으면 땅이 칠해지고 있어요 👣',
      requestPermissions: true,
      stale: false,
      distanceFilter: 8,
    },
    (loc, err) => {
      if (err) {
        if (err.code === 'NOT_AUTHORIZED') onDenied();
        return;
      }
      if (!loc) return;
      onPos(loc.latitude, loc.longitude, loc.accuracy, loc.time ?? Date.now());
    },
  );
}

export function stopNativeWatch(id: string) {
  return BG.removeWatcher({ id });
}

/** 위치 권한이 꺼져 있을 때 휴대폰 설정 화면 열기 */
export function openNativeSettings() {
  return BG.openSettings();
}
