import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.sonara.music',
  appName: 'SONARA',
  webDir: 'dist',
  backgroundColor: '#090512',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#090512',
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
};

export default config;
