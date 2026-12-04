import { brand } from '../brands';
import { shop } from './client';
import { SHADE_PRODUCTS } from './queries';
import type { Product, Shade, ShadeProduct } from './types';

/** Product ids listed in the hub.swatch_group metaobject (fields products_1, products_2, ...). */
export function groupIds(p: Product): string[] {
  const out: string[] = [];
  for (const f of p.swatchGroup?.reference?.fields ?? []) {
    if (!/^products_\d+$/.test(f.key) || !f.value) continue;
    try { const v = JSON.parse(f.value); if (Array.isArray(v)) out.push(...v.filter((x) => typeof x === 'string')); } catch { /* not a list */ }
  }
  return out;
}

const gid = (id: string) => (id.startsWith('gid://') ? id : `gid://shopify/ProductVariant/${id}`);
const attr = (tag: string, name: string) => {
  const m = tag.match(new RegExp(`\\sdata-${name}="([^"]*)"`));
  return m ? m[1].replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'") : undefined;
};
const abs = (u?: string) => (u && u.startsWith('//') ? `https:${u}` : u);

/**
 * Every colour of a range. First choice is the theme's own colour list (the same data the
 * website picker uses, so labels and sold-out states always match); then the hub.swatch_group
 * metafield; last, the product's own variants.
 */
const kept = new Map<string, { at: number; list: Promise<Shade[]> }>();
const KEEP_MS = 5 * 60 * 1000;

/** loadShades, remembered for 5 minutes per range so going back to a colour wall is instant
 *  (sold-out states can be at most 5 minutes old; the basket still checks stock). */
export function loadShades(p: Product): Promise<Shade[]> {
  const hit = kept.get(p.handle);
  if (hit && Date.now() - hit.at < KEEP_MS) return hit.list;
  const list = fetchShades(p);
  kept.set(p.handle, { at: Date.now(), list });
  list.catch(() => kept.delete(p.handle));
  return list;
}

async function fetchShades(p: Product): Promise<Shade[]> {
  if (brand.shadeSection) {
    try {
      const res = await fetch(`https://${brand.shopDomain}/products/${p.handle}?section_id=${brand.shadeSection}`);
      if (res.ok) {
        const html = await res.text();
        const tags = html.match(/<div class="[^"]*\bhj-shade\b[^"]*"[^>]*>/g) ?? [];
        const out = tags.map((t) => ({
          variantId: gid(attr(t, 'id') ?? ''),
          label: attr(t, 'label') ?? '',
          name: attr(t, 'name') ?? '',
          price: Number(attr(t, 'price') ?? 0) / 100,
          available: attr(t, 'avail') === '1',
          image: abs(attr(t, 'img')),
          tiny: abs(attr(t, 'tiny')),
        })).filter((s) => s.variantId.length > 30);
        if (out.length) return out;
      }
    } catch {
      // fall through to the metafield
    }
  }
  const ids = groupIds(p);
  const fromGroup: Shade[] = [];
  const chunks: string[][] = [];
  for (let i = 0; i < ids.length; i += 50) chunks.push(ids.slice(i, i + 50));
  const pages = await Promise.all(chunks.map((c) => shop<{ nodes: (ShadeProduct | null)[] }>(SHADE_PRODUCTS, { ids: c }).catch(() => ({ nodes: [] }))));
  for (const sp of pages.flatMap((x) => x.nodes)) {
    if (!sp?.variants) continue;
    if (sp.variants.nodes.length > 1) {
      for (const v of sp.variants.nodes) fromGroup.push({ variantId: v.id, label: v.title, name: `${sp.title} ${v.title}`, price: Number(v.price.amount), available: v.availableForSale, image: v.image?.url ?? sp.featuredImage?.url });
    } else if (sp.variants.nodes[0]) {
      const v = sp.variants.nodes[0];
      fromGroup.push({ variantId: v.id, label: v.sku || sp.title, name: sp.title, price: Number(v.price.amount), available: sp.availableForSale, image: sp.featuredImage?.url });
    }
  }
  if (fromGroup.length) return fromGroup;
  return p.variants.nodes.map((v) => ({ variantId: v.id, label: v.title, name: `${p.title} ${v.title}`, price: Number(v.price.amount), available: v.availableForSale, image: v.image?.url }));
}

/** Short shade number for a label like "DMC 310" or "Stranded Cotton Color 1". */
export const shadeNumber = (label: string) => label.replace(/^(dmc|anchor|luca-s|madeira)[\s-]+/i, '').replace(/^.*\bcolou?r\s+/i, '').trim();
