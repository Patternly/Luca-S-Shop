import type { ExpoConfig } from 'expo/config';

// One codebase, one app per shop. Build with EXPO_PUBLIC_BRAND=hobbyjobby or EXPO_PUBLIC_BRAND=luca-s.
const BRAND = process.env.EXPO_PUBLIC_BRAND ?? 'luca-s';
const APPS: Record<string, { name: string; slug: string; id: string; bg: string }> = {
  hobbyjobby: { name: 'HobbyJobby', slug: 'hobbyjobby', id: 'com.hobbyjobby.shop', bg: '#FFF8EA' },
  'luca-s': { name: 'Luca-S', slug: 'luca-s', id: 'com.lucas.shop', bg: '#fbf8f3' },
};
const a = APPS[BRAND] ?? APPS['luca-s'];

const config: ExpoConfig = {
  name: a.name,
  slug: a.slug,
  scheme: a.slug,
  version: '1.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  // BUILD_NUMBER is set by the GitHub build (100 + run number), so every upload gets a new number.
  ios: {
    supportsTablet: true,
    bundleIdentifier: a.id,
    buildNumber: process.env.BUILD_NUMBER ?? '1',
    infoPlist: { ITSAppUsesNonExemptEncryption: false },
  },
  android: {
    package: a.id.replace(/-/g, ''),
    versionCode: Number(process.env.BUILD_NUMBER ?? 1),
    adaptiveIcon: { backgroundColor: a.bg, foregroundImage: './assets/android-icon-foreground.png', backgroundImage: './assets/android-icon-background.png', monochromeImage: './assets/android-icon-monochrome.png' },
  },
  web: { favicon: './assets/favicon.png' },
  plugins: [
    'expo-router', 'expo-font', 'expo-web-browser', 'expo-image',
    ['expo-splash-screen', { image: './assets/splash-icon.png', imageWidth: 200, resizeMode: 'contain', backgroundColor: a.bg, dark: { backgroundColor: '#0e0e10' } }],
  ],
  experiments: { typedRoutes: false },
};

export default config;
