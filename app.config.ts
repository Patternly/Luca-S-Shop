import type { ExpoConfig } from 'expo/config';

// One codebase, one app per shop. Build with EXPO_PUBLIC_BRAND=hobbyjobby or EXPO_PUBLIC_BRAND=luca-s.
const BRAND = process.env.EXPO_PUBLIC_BRAND ?? 'luca-s';
// android: the Play Store package. Luca-S keeps the package of its existing Play listing (first made with Shopney),
// so current users get this app as an update.
const APPS: Record<string, { name: string; slug: string; id: string; android?: string; bg: string }> = {
  hobbyjobby: { name: 'HobbyJobby', slug: 'hobbyjobby', id: 'com.hobbyjobby.shop', bg: '#FFF8EA' },
  'luca-s': { name: 'Luca-S', slug: 'luca-s', id: 'com.lucas.shop', android: 'co.shopney.lucasokwizapp', bg: '#fbf8f3' },
};
const a = APPS[BRAND] ?? APPS['luca-s'];
// Shopify sign-in returns to the app on the scheme shop.<shop id>.app (see customer-account.json).
const shopId = (require('./customer-account.json') as Record<string, { shopId: string }>)[BRAND]?.shopId;

const config: ExpoConfig = {
  name: a.name,
  slug: a.slug,
  scheme: shopId ? [a.slug, `shop.${shopId}.app`] : a.slug,
  version: '1.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  // BUILD_NUMBER is set by the GitHub build (100 + run number), so every upload gets a new number.
  ios: {
    // Phone app: on iPad it runs in iPhone size, so the store needs no iPad screenshots and Apple tests no iPad layout.
    supportsTablet: false,
    bundleIdentifier: a.id,
    buildNumber: process.env.BUILD_NUMBER ?? '1',
    infoPlist: { ITSAppUsesNonExemptEncryption: false },
  },
  android: {
    package: a.android ?? a.id,
    // Must be higher than any version already on Play; ANDROID_VERSION_CODE overrides it.
    versionCode: Number(process.env.ANDROID_VERSION_CODE ?? process.env.BUILD_NUMBER ?? 1),
    adaptiveIcon: { backgroundColor: a.bg, foregroundImage: './assets/android-icon-foreground.png', backgroundImage: './assets/android-icon-background.png', monochromeImage: './assets/android-icon-monochrome.png' },
  },
  web: { favicon: './assets/favicon.png' },
  plugins: [
    'expo-router', 'expo-font', 'expo-web-browser', 'expo-image', 'expo-secure-store',
    ['expo-splash-screen', { image: './assets/splash-icon.png', imageWidth: 200, resizeMode: 'contain', backgroundColor: a.bg, dark: { backgroundColor: '#0e0e10' } }],
  ],
  experiments: { typedRoutes: false },
};

export default config;
