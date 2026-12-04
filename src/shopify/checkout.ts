import * as WebBrowser from 'expo-web-browser';

/** Web build (and fallback): Shopify checkout opens in a browser page. Phones use checkout.native.ts. */
export function preloadCheckout(_url: string) {}

export async function openCheckout(url: string, onClosed: () => void) {
  try { await WebBrowser.openBrowserAsync(url); } finally { onClosed(); }
}
