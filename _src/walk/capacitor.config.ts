import type { CapacitorConfig } from '@capacitor/cli';

// 스토어 앱은 웹 주소(linkcleaning.github.io/walk)를 그대로 불러와요.
// → 웹에 올리면 앱도 바로 새 버전 (스토어 다시 올릴 필요 없음)
const config: CapacitorConfig = {
  appId: 'com.linkdole.baldojang',
  appName: '발도장',
  webDir: 'dist',
  backgroundColor: '#F5F6F8',
  server: {
    url: 'https://linkcleaning.github.io/walk/',
    cleartext: false,
    errorPath: 'offline.html',
  },
  ios: { contentInset: 'never', backgroundColor: '#F5F6F8', scheme: 'Baldojang' },
  android: { allowMixedContent: false, useLegacyBridge: true },
  plugins: {
    SplashScreen: { launchShowDuration: 800, launchAutoHide: true, backgroundColor: '#F5F6F8', showSpinner: false },
  },
};

export default config;
