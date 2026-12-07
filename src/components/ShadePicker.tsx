import { Image } from 'expo-image';
import { memo, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { FlatList, Platform, Pressable, ScrollView, TextInput, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { brand } from '../brands';
import { money } from '../shopify/client';
import { img } from '../shopify/img';
import { useCart } from '../shopify/cart';
import { loadShades, shadeNumber } from '../shopify/shades';
import type { Product, Shade } from '../shopify/types';
import { useTheme } from '../theme/theme';
import { Icon } from './Icon';
import { Btn, Chip, Loading, Problem, Sheet, T } from './ui';

const RANGES: Record<string, { l: string; n: string[] }[]> = require('../brands/data/thread-ranges.json');

/**
 * Colour wall for a thread range (shared by both brands). Tapping only SELECTS a colour;
 * −/+ in the picked strip for more; nothing goes to the basket until "Add to basket".
 * Sold-out colours keep their full colour with a slash.
 */
export function ShadePicker({ product, preselect, header }: { product: Product; preselect?: boolean; header: ReactNode }) {
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const bottom = useSafeAreaInsets().bottom;
  const cart = useCart();
  const [shades, setShades] = useState<Shade[] | null>(null);
  const [err, setErr] = useState<string>();
  const [sel, setSel] = useState<Record<string, number>>({});
  const [q, setQ] = useState('');
  const [range, setRange] = useState('All');
  const [size, setSize] = useState<'S' | 'M' | 'L'>('M');
  const [paste, setPaste] = useState<string | null>(null);
  const [showList, setList] = useState(false);

  useEffect(() => {
    let on = true;
    loadShades(product).then((s) => {
      if (!on) return;
      setShades(s);
      if (preselect) {
        const own = product.variants.nodes[0]?.id;
        if (own && s.some((x) => x.variantId === own)) setSel({ [own]: 1 });
      }
    }).catch((e) => on && setErr(String(e)));
    return () => { on = false; };
  }, [product, preselect]);

  const ranges = useMemo(() => {
    const key = Object.keys(RANGES).find((k) => k.toLowerCase() === product.vendor.toLowerCase());
    return key && /stranded|mouline|cotton/i.test(product.productType + product.title) ? RANGES[key] : [];
  }, [product]);

  const list = useMemo(() => {
    if (!shades) return [];
    const r = ranges.find((x) => x.l === range);
    const needle = q.trim().toLowerCase();
    return shades.filter((s) => {
      const n = shadeNumber(s.label).toUpperCase();
      if (r && !r.n.includes(n)) return false;
      return !needle || n.toLowerCase().startsWith(needle) || s.label.toLowerCase().includes(needle);
    });
  }, [shades, q, range, ranges]);

  const cols = size === 'S' ? 7 : size === 'L' ? 4 : 5;
  const tile = (width - 36 - (cols - 1) * 8) / cols;
  const byId = useMemo(() => new Map((shades ?? []).map((s) => [s.variantId, s])), [shades]);
  const picked = Object.entries(sel).filter(([, n]) => n > 0);
  const skeins = picked.reduce((t, [, n]) => t + n, 0);
  const total = picked.reduce((t, [id, n]) => t + (byId.get(id)?.price ?? 0) * n, 0);
  const minPrice = shades?.length ? Math.min(...shades.map((s) => s.price).filter((p) => p > 0)) : 0;

  const tap = useCallback((s: Shade) => { if (s.available) setSel((o) => { const n = { ...o }; if (n[s.variantId]) delete n[s.variantId]; else n[s.variantId] = 1; return n; }); }, []);
  const bump = (id: string, d: number) => setSel((o) => { const n = { ...o, [id]: Math.max(0, (o[id] ?? 0) + d) }; if (!n[id]) delete n[id]; return n; });
  const doPaste = () => {
    const want = new Set((paste ?? '').split(/[\s,;]+/).map((x) => x.trim().toUpperCase()).filter(Boolean));
    const n = { ...sel };
    for (const s of shades ?? []) if (s.available && want.has(shadeNumber(s.label).toUpperCase())) n[s.variantId] = n[s.variantId] || 1;
    setSel(n); setPaste(null);
  };
  const addAll = async () => {
    const first = byId.get(picked[0][0]);
    const ok = await cart.add(picked.map(([id, n]) => ({ merchandiseId: id, quantity: n })), {
      title: picked.length === 1 ? first?.name ?? product.title : `${picked.length} colours`,
      sub: `${product.title} · ${skeins} ${skeins === 1 ? 'skein' : 'skeins'}`,
      image: first?.image ?? first?.tiny,
    });
    if (ok) setSel({});
  };

  return (
    <View style={{ flex: 1 }}>
    <FlatList
      key={cols}
      data={shades && !err ? list : []}
      numColumns={cols}
      keyExtractor={(s) => s.variantId}
      extraData={sel}
      contentContainerStyle={{ paddingBottom: 220 }}
      columnWrapperStyle={{ gap: 8, paddingHorizontal: 20, marginBottom: 8 }}
      initialNumToRender={cols * 6}
      maxToRenderPerBatch={cols * 4}
      windowSize={7}
      removeClippedSubviews={Platform.OS === 'android'}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={<>
      {header}
      {err ? <Problem text={err} /> : !shades ? <Loading /> : <>
      <T soft size={15} style={{ paddingHorizontal: 20, marginTop: 10 }}>
        {shades.length} colours{minPrice ? ` · ${money(minPrice)} each` : ''}
      </T>
      <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 20, marginTop: 14 }}>
        <View style={{ flex: 1, height: 44, borderRadius: 999, borderWidth: 1, borderColor: c.line2, backgroundColor: c.card, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 8 }}>
          <Icon name="search" size={17} color={c.soft} stroke={1.8} />
          <TextInput value={q} onChangeText={setQ} placeholder="Number, e.g. 310" placeholderTextColor={c.soft} accessibilityLabel="Find a colour"
            style={{ flex: 1, color: c.ink, fontFamily: brand.fonts.body, fontSize: 16 }} autoCorrect={false} autoCapitalize="characters" />
        </View>
        <Chip icon="copy" label="Paste list" onPress={() => setPaste('')} />
      </View>
      {ranges.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, marginTop: 12 }}>
          {['All', ...ranges.map((r) => r.l)].map((l) => <Chip key={l} label={l} on={range === l} onPress={() => setRange(l)} />)}
        </ScrollView>
      )}
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: 20, marginTop: 12, marginBottom: 14 }}>
        <View style={{ flexDirection: 'row', backgroundColor: c.tint, borderRadius: 99, padding: 3 }}>
          {(['S', 'M', 'L'] as const).map((z) => (
            <Pressable key={z} accessibilityLabel={`Tile size ${z}`} onPress={() => setSize(z)}
              style={{ height: 32, paddingHorizontal: 14, borderRadius: 99, justifyContent: 'center', backgroundColor: size === z ? c.card : 'transparent' }}>
              <T bold size={13} color={size === z ? c.ink : c.soft}>{z}</T>
            </Pressable>
          ))}
        </View>
      </View>
      </>}
      </>}
      renderItem={({ item }) => <Tile s={item} n={sel[item.variantId] ?? 0} tile={tile} onTap={tap} />}
      ListEmptyComponent={shades && !err ? <T heavy soft style={{ textAlign: 'center', padding: 40 }}>No colour with that number</T> : undefined}
    />
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: c.bar, borderTopWidth: 1, borderColor: c.line, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12, gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingBottom: bottom }}>
          <Pressable style={{ flex: 1 }} disabled={!picked.length} onPress={() => setList(true)} accessibilityRole="button"
            accessibilityLabel={picked.length ? `See your ${picked.length} picked colours` : 'No colours picked yet'}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <T heavy size={15}>{picked.length ? `${picked.length} colours · ${skeins} skeins · ${money(total)}` : 'No colours picked yet'}</T>
              {picked.length > 0 && <Icon name="up" size={15} color={c.accent} stroke={2} />}
            </View>
            <T size={12.5} color={picked.length ? c.accent : c.soft}>{picked.length ? 'See and change them' : 'Tap colours to pick them'}</T>
          </Pressable>
          <Btn label="Add to basket" disabled={!picked.length} busy={cart.busy} onPress={addAll} />
        </View>
      </View>

      <Sheet open={showList && picked.length > 0} onClose={() => setList(false)}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 12 }}>
          <T display size={26}>Your colours</T>
          <Pressable accessibilityRole="button" hitSlop={10} onPress={() => { setSel({}); setList(false); }}><T bold size={14} color={c.accent}>Clear all</T></Pressable>
        </View>
        <T size={13.5} color={c.soft} style={{ marginBottom: 10 }}>{`${picked.length} colours · ${skeins} skeins · ${money(total)}`}</T>
        {picked.map(([id, n]) => {
          const s = byId.get(id);
          return (
            <View key={id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, borderBottomWidth: 1, borderColor: c.line }}>
              {s?.tiny || s?.image ? <Image source={s.tiny ?? img(s.image, 40)} style={{ width: 40, height: 40, borderRadius: 10 }} /> : <View style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: c.tint }} />}
              <View style={{ flex: 1 }}>
                <T heavy size={15}>{s ? shadeNumber(s.label) : ''}</T>
                <T bold soft size={12} numberOfLines={1}>{s ? money(s.price * n) : ''}</T>
              </View>
              <Pressable accessibilityLabel="One less" onPress={() => bump(id, -1)} style={{ width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: c.line2, alignItems: 'center', justifyContent: 'center' }}><Icon name="minus" size={14} color={c.ink} stroke={1.8} /></Pressable>
              <T heavy size={15} style={{ minWidth: 22, textAlign: 'center' }}>{n}</T>
              <Pressable accessibilityLabel="One more" onPress={() => bump(id, 1)} style={{ width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: c.line2, alignItems: 'center', justifyContent: 'center' }}><Icon name="plus" size={14} color={c.ink} stroke={1.8} /></Pressable>
            </View>
          );
        })}
        <Btn label="Add to basket" style={{ marginTop: 16 }} busy={cart.busy} onPress={async () => { await addAll(); setList(false); }} />
      </Sheet>

      <Sheet open={paste !== null} onClose={() => setPaste(null)}>
        <T display size={26}>Paste your chart's shade list</T>
        <T color={c.mid} style={{ marginTop: 6, marginBottom: 14 }}>Any order, commas or new lines. We pick them all for you.</T>
        <TextInput multiline value={paste ?? ''} onChangeText={setPaste} accessibilityLabel="Shade numbers" placeholder="310, 321, 3865" placeholderTextColor={c.soft}
          style={{ minHeight: 110, borderRadius: 12, borderWidth: 1, borderColor: c.line2, backgroundColor: c.card, color: c.ink, padding: 14, fontSize: 16, fontFamily: brand.fonts.body, textAlignVertical: 'top' }} />
        <Btn label="Pick these colours" style={{ marginTop: 14 }} onPress={doPaste} />
      </Sheet>
    </View>
  );
}


/** One colour on the wall. Memoised so picking a colour redraws only that tile. The small
 *  theme thumbnail shows at once as a placeholder while the sized picture loads. */
const Tile = memo(function Tile({ s, n, tile, onTap }: { s: Shade; n: number; tile: number; onTap: (s: Shade) => void }) {
  const { c } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${s.name}${s.available ? '' : ', sold out'}`} onPress={() => onTap(s)} style={{ width: tile }}>
      <View style={{ width: tile, height: tile, borderRadius: 12, overflow: 'hidden', backgroundColor: c.tint, borderWidth: n ? 2.5 : 0, borderColor: c.accent }}>
        {(s.tiny || s.image) && <Image source={img(s.image ?? s.tiny, tile)} placeholder={s.image && s.tiny ? s.tiny : undefined} placeholderContentFit="cover"
          style={{ width: '100%', height: '100%' }} contentFit="cover" recyclingKey={s.variantId} cachePolicy="memory-disk" priority="high" />}
        {!s.available && <View style={{ position: 'absolute', left: -4, right: -4, top: '50%', height: 3, backgroundColor: c.ink, transform: [{ rotate: '-45deg' }] }} />}
        {n > 0 && <View style={{ position: 'absolute', top: 4, right: 4, minWidth: 24, height: 24, borderRadius: 12, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 }}><T heavy size={12} color="#fff">{n}</T></View>}
      </View>
      <T bold={n > 0} size={11.5} color={n ? c.ink : c.soft} numberOfLines={1} style={{ marginTop: 4, fontVariant: ['tabular-nums'] }}>{shadeNumber(s.label)}</T>
    </Pressable>
  );
});
