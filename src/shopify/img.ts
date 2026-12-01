import { PixelRatio } from 'react-native';

/**
 * Ask the Shopify CDN for a picture sized for where it is shown (screen points × pixel density,
 * rounded up to 100 px so the cache is shared). Full-size product photos are often 2000+ px,
 * which made long lists such as the colour wall slow and patchy. Non-Shopify URLs pass through.
 * Plain string work on purpose: React Native's URL class rewrites links (trailing "/") and
 * left every picture blank in build 104.
 */
export function img(url: string | null | undefined, points: number): string | undefined {
  if (!url) return undefined;
  const full = url.startsWith('//') ? `https:${url}` : url;
  if (!/cdn\.shopify\.com|\/cdn\/shop\//.test(full)) return full;
  const px = Math.min(2048, Math.ceil((points * PixelRatio.get()) / 100) * 100);
  const [path, query = ''] = full.split('?');
  const rest = query.split('&').filter((p) => p && !/^(width|height)=/.test(p));
  return `${path}?${[...rest, `width=${px}`].join('&')}`;
}
