import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.timebank.app',
  appName: 'TimeBank',
  webDir: 'www',
  server: {
    androidScheme: 'https',
  },
};

export default config;
