import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.dropthecube.app',
  appName: 'Drop the Cube',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    // 로컬 개발 시 사용 (배포 시 주석 처리)
    // url: 'http://10.0.2.2:5173',
    // cleartext: true
  },
  android: {
    backgroundColor: '#05060d',
    allowMixedContent: true,
    webContentsDebuggingEnabled: true, // 개발용 - 배포 시 false로 변경
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      launchAutoHide: true,
      backgroundColor: '#05060d',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: true,
    },
    Keyboard: {
      resize: 'body',
      resizeOnFullScreen: true,
    },
    StatusBar: {
      style: 'dark',
      backgroundColor: '#05060d',
    },
  },
};

export default config;
