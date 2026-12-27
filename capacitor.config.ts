import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.gambit.chess',
  appName: 'Gambit Chess',
  webDir: 'dist',
  server: {
    url: 'https://sagachess.vercel.app',
    androidScheme: 'https',
    cleartext: false,
    allowNavigation: ['sagachess.vercel.app'],
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 900,
      launchAutoHide: true,
      backgroundColor: '#262421',
      showSpinner: false,
      androidSplashResourceName: 'splash',
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#262421',
    },
  },
};

export default config;
