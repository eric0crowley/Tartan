import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.tartan.newdawn',
  appName: 'Tartan',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
  },
}

export default config
