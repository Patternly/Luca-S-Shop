import { ShopifyCheckout } from '@shopify/checkout-kit-react-native';
import * as WebBrowser from 'expo-web-browser';

/**
 * In-app checkout (Shopify Checkout Kit): Shopify's own checkout slides up as a native sheet
 * inside the app, with Apple Pay / Shop Pay, the shop's discounts and delivery rates.
 * If the native part is ever missing or fails to open, checkout opens in the in-app browser instead,
 * so a customer can always pay.
 */
let kit: ShopifyCheckout | null | undefined;
function get(): ShopifyCheckout | null {
  if (kit === undefined) {
    try { kit = new ShopifyCheckout({ preloading: true }); } catch { kit = null; }
  }
  return kit;
}

/** Load checkout quietly while the customer is still looking at the basket, so it opens at once. */
export function preloadCheckout(url: string) {
  try { get()?.preload(url); } catch { /* best effort */ }
}

export async function openCheckout(url: string, onClosed: () => void) {
  const k = get();
  if (k) {
    try {
      let failed = false;
      k.present(url, {
        onFail: () => { failed = true; },
        onDismiss: () => { if (failed) WebBrowser.openBrowserAsync(url).finally(onClosed); else onClosed(); },
      });
      return;
    } catch { /* fall through to the browser */ }
  }
  try { await WebBrowser.openBrowserAsync(url); } finally { onClosed(); }
}
