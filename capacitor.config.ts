import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.streakforge.app',
  appName: 'StreakForge',
  webDir: 'out',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#07090e',
  },
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_flame',
      iconColor: '#f97316',
    },
    StatusBar: {
      backgroundColor: '#07090e',
      style: 'DARK',
    },
  },
};

export default config;
