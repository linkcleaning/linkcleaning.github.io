import type { CapacitorConfig } from '@capacitor/cli';

// 스토어 앱은 웹 주소(linkcleaning.github.io/ttobak)를 그대로 불러와요.
// → 웹에 올리면 앱도 바로 새 버전 (스토어 다시 올릴 필요 없음)
const config: CapacitorConfig = {
  appId: 'com.linkclean.yakchaenggim',
  appName: '약챙김',
  webDir: 'dist',
  backgroundColor: '#F7F5F0',
  server: {
    url: 'https://linkcleaning.github.io/ttobak/',
    cleartext: false,
    errorPath: 'offline.html',
  },
  ios: { contentInset: 'never', backgroundColor: '#F7F5F0', scheme: 'Yakchaenggim' },
  android: { allowMixedContent: false },
  plugins: {
    SplashScreen: { launchShowDuration: 600, launchAutoHide: true, backgroundColor: '#F7F5F0', showSpinner: false },
    LocalNotifications: { iconColor: '#C8501E' },
  },
};

export default config;
