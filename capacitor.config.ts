import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'ru.slovoza.slovo',
  appName: 'Слово за слово',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
