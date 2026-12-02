import { groupIds } from './shades';
import { brand } from '../brands';
import type { ProductLayout } from '../brands/types';
import type { Product } from './types';

/**
 * Which product page a product gets. Same rules as the HobbyJobby theme (sections/hj-product.liquid);
 * a brand can answer first with brand.chooseLayout (Luca-S: stands, boxes, yarns).
 */
export function chooseLayout(p: Product): ProductLayout {
  const own = brand.chooseLayout?.(p);
  if (own) return own;
  const type = p.productType.toLowerCase();
  const title = p.title.toLowerCase();
  let kit = type.includes('kit') || /stitches\s*:/i.test(p.description);
  let fabric = (type.includes('fabric') && !type.includes('fabric pen')) || title.includes('aida') || type.includes('canvas');
  let thread = ['stranded', 'thread', 'floss', 'pearl cotton', 'perle', 'mouline'].some((w) => type.includes(w));
  if (['yarn', 'knit', 'crochet', 'threader', 'organi', 'bobbin', 'box'].some((w) => type.includes(w))) thread = false;
  if (thread) { kit = false; fabric = false; }
  if (kit) return 'kit';
  if (fabric) return 'fabric';
  if (hasGroup(p)) return 'range';
  if (p.variants.nodes.length > 5 && p.options.length === 1) return 'colours';
  return 'plain';
}

export function hasGroup(p: Product): boolean {
  return groupIds(p).length > 0 || isThread(p);
}

export function isThread(p: Pick<Product, 'productType'>): boolean {
  const type = p.productType.toLowerCase();
  return ['stranded', 'mouline', 'floss'].some((w) => type.includes(w)) && !type.includes('yarn');
}

/** Kit facts written in the description ("Stitches: 40320", "Colors: 64", "Size: 36 x 29 cm", "Fabric: Aida 16"). */
export function kitFacts(description: string) {
  const grab = (re: RegExp) => description.match(re)?.[1]?.trim();
  return {
    // "60500", "60 500" or, on petit point kits, "224 x 160"
    stitches: grab(/stitches\s*:\s*([\d.,\s]+(?:[x×]\s*[\d.,\s]+)?)/i)?.split(/[x×]/).map((n) => n.replace(/[\s,.]/g, '').replace(/\B(?=(\d{3})+(?!\d))/g, ',')).filter(Boolean).join(' × '),
    colours: grab(/colou?rs\s*:\s*(\d+)/i),
    // stop at a full stop that ends the sentence, not at a decimal point ("8.5 x 6 cm")
    size: grab(/(?:finished\s+)?size\s*:\s*([^\n;]+?)(?:\.(?!\d)|\n|$)/i),
    fabric: grab(/fabric\s*:\s*([^\n;,]+)/i),
    skill: Number(grab(/(?:skill|difficulty|level)\s*:\s*(\d)/i) ?? 0) || undefined,
  };
}
