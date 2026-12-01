import { PixelRatio } from 'react-native';

/**
 * Ask the Shopify CDN for a picture sized for where it is shown (screen points × pixel density,
 * rounded up to 100 px so the cache is shared). Full-size product photos are often 2000+ px,
 * which made long lists such as the colour wall slow and patchy. Non-Shopify URLs pass through.
 */
export function img(url: string | null | undefined, points: number): string | undefined {
  if (!url) return undefined;
  if (!/cdn\.shopify\.com|\/cdn\/shop\//.test(url)) return url;
  const px = Math.min(2048, Math.ceil((points * PixelRatio.get()) / 100) * 100);
  try {
    const u = new URL(url.startsWith('//') ? `https:${url}` : url);
    u.searchParams.delete('height');
    u.searchParams.set('width', String(px));
    return u.toString();
  } catch { return url; }
}
