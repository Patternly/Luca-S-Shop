import { img } from '../../shopify/img';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { brand, showTitle } from '../../brands';
import { Icon } from '../../components/Icon';
import { ShadePicker } from '../../components/ShadePicker';
import { Btn, FreeBar, Loading, PatternlyCard, Problem, ProductCard, Promises, Qty, SectionHead, T } from '../../components/ui';
import { useCart } from '../../shopify/cart';
import { money } from '../../shopify/client';
import { chooseLayout, kitFacts } from '../../shopify/layout';
import { PRODUCT, RECOMMEND } from '../../shopify/queries';
import type { Product, ProductCard as Card, Variant } from '../../shopify/types';
import { useShop } from '../../shopify/useShop';
import { useTheme } from '../../theme/theme';

/** Every product opens here; the layout (kit, thread range, colours, fabric, plain) is picked from the product. */
export default function ProductScreen() {
  const { handle, range } = useLocalSearchParams<{ handle: string; range?: string }>();
  const { c } = useTheme();
  const { data, error, loading, reload } = useShop<{ product: Product | null }>(PRODUCT, { handle });
  const p = data?.product;
  if (!p) {
    return (
      <View style={{ flex: 1, backgroundColor: c.page }}>
        <TopButtons />
        <View style={{ paddingTop: 120 }}>{loading ? <Loading /> : <Problem text={error ?? 'This product is not in the shop any more.'} onRetry={reload} />}</View>
      </View>
    );
  }
  const layout = chooseLayout(p);
  if (layout === 'range') {
    return (
      <View style={{ flex: 1, backgroundColor: c.page }}>
        <ShadePicker product={p} preselect={range !== '1'} header={<RangeTop p={p} />} />
        <TopButtons />
      </View>
    );
  }
  return <Buyable p={p} layout={layout} />;
}

function TopButtons() {
  const { c } = useTheme();
  const top = useSafeAreaInsets().top;
  return (
    <View style={{ position: 'absolute', top: top + 6, left: 14 }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: c.bar, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="left" size={19} color={c.ink} stroke={1.8} />
      </Pressable>
    </View>
  );
}

/** Range page: "DMC Stranded Cotton", N colours, price per skein, then every colour. No single colour first. */
function RangeTop({ p }: { p: Product }) {
  const { c } = useTheme();
  const top = useSafeAreaInsets().top;
  return (
    <View style={{ paddingTop: top + 64, paddingHorizontal: 20 }}>
      <T caps color={c.accent}>Every colour</T>
      <T display size={40} style={{ lineHeight: 40, marginTop: 8, letterSpacing: -1.3 }}>{`${p.vendor} ${p.productType || ''}`.trim()}</T>
    </View>
  );
}

function Gallery({ p, variant }: { p: Product; variant?: Variant }) {
  const { width } = useWindowDimensions();
  const [i, setI] = useState(0);
  const imgs = p.images.nodes.length ? p.images.nodes : p.featuredImage ? [p.featuredImage] : [];
  const list = variant?.image && !imgs.some((x) => x.url === variant.image!.url) ? [variant.image, ...imgs] : imgs;
  return (
    <View style={{ backgroundColor: '#fff', height: width }}>
      <FlatList data={list} horizontal pagingEnabled showsHorizontalScrollIndicator={false} keyExtractor={(x, k) => x.url + k}
        onMomentumScrollEnd={(e) => setI(Math.round(e.nativeEvent.contentOffset.x / width))}
        renderItem={({ item }) => <Image source={img(item.url, width)} style={{ width, height: width }} contentFit="contain" accessibilityLabel={item.altText ?? p.title} />} />
      {list.length > 1 && (
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 12, flexDirection: 'row', justifyContent: 'center', gap: 5 }}>
          {list.slice(0, 12).map((x, k) => <View key={x.url + k} style={{ width: k === i ? 18 : 6, height: 3, borderRadius: 2, backgroundColor: k === i ? '#1c1a17' : 'rgba(28,26,23,0.22)' }} />)}
        </View>
      )}
    </View>
  );
}

function Buyable({ p, layout }: { p: Product; layout: ReturnType<typeof chooseLayout> }) {
  const { c } = useTheme();
  const cart = useCart();
  const bottom = useSafeAreaInsets().bottom;
  const variants = p.variants.nodes;
  const [vid, setVid] = useState(() => (variants.find((v) => v.availableForSale) ?? variants[0])?.id);
  const [qty, setQty] = useState(1);
  const v = variants.find((x) => x.id === vid) ?? variants[0];
  const price = Number(v?.price.amount ?? 0);
  const was = Number(v?.compareAtPrice?.amount ?? 0);
  const facts = layout === 'kit' ? kitFacts(p.description) : null;
  const sub = Number(cart.cart?.cost.subtotalAmount.amount ?? 0);
  const showPat = brand.showPatternly?.({ productType: p.productType, title: p.title, tags: p.tags }) ?? false;
  const { data: rec } = useShop<{ productRecommendations: Card[] | null }>(RECOMMEND, { id: p.id });
  const also = (rec?.productRecommendations ?? []).filter((x) => x.availableForSale).slice(0, 10);

  const add = () => v && cart.add([{ merchandiseId: v.id, quantity: qty }], {
    title: showTitle(p), sub: variants.length > 1 ? `${v.title} · ${qty} ×` : `${p.vendor} · ${qty} ×`, image: (v.image ?? p.featuredImage)?.url,
  });

  return (
    <View style={{ flex: 1, backgroundColor: c.page }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 140 }}>
        <Gallery p={p} variant={v} />
        <View style={{ paddingHorizontal: 20, paddingTop: 22, gap: 16 }}>
          <View style={{ gap: 10 }}>
            <T caps color={c.accent}>{[p.vendor, p.productType].filter(Boolean).join(' · ')}</T>
            <T display size={32} style={{ lineHeight: 33 }}>{showTitle(p)}</T>
            {!!v?.sku && <T size={13.5} color={c.soft}>{v.sku}</T>}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
            <T heavy size={30} color={was > price ? c.sale : c.ink} style={{ letterSpacing: -0.6 }}>{money(price)}</T>
            {was > price && <T size={17} color={c.soft} style={{ textDecorationLine: 'line-through', opacity: 0.8 }}>{money(was)}</T>}
            {was > price && <View style={{ backgroundColor: c.accentSoft, borderRadius: 99, paddingHorizontal: 9, paddingVertical: 3 }}><T heavy size={12} color={c.sale}>-{Math.round(((was - price) / was) * 100)}%</T></View>}
            <View style={{ flex: 1 }} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: v?.availableForSale ? c.green : c.sale }} />
              <T bold size={13.5} color={v?.availableForSale ? c.green : c.sale}>{v?.availableForSale ? 'In stock' : 'Sold out'}</T>
            </View>
          </View>

          {facts && (facts.size || facts.colours || facts.stitches) && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', borderTopWidth: 1, borderBottomWidth: 1, borderColor: c.line, paddingVertical: 6 }}>
              {[[facts.size, 'Finished size'], [facts.colours, 'Colours'], [facts.stitches, 'Stitches'], [facts.fabric, 'Fabric']].filter(([x]) => x).map(([val, label], i) => (
                <View key={label} style={{ width: '50%', paddingVertical: 11, paddingLeft: i % 2 ? 16 : 0, borderLeftWidth: i % 2 ? 1 : 0, borderColor: c.line2 }}>
                  <T heavy size={19} numberOfLines={2} style={{ lineHeight: 22, fontVariant: ['tabular-nums'] }}>{val}</T>
                  <T size={13} color={c.soft} style={{ marginTop: 2 }}>{label}</T>
                </View>
              ))}
            </View>
          )}
          {facts?.skill ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <T bold size={14.5}>Skill</T>
              <View style={{ flexDirection: 'row', gap: 4 }}>{[1, 2, 3, 4, 5].map((n) => <View key={n} style={{ width: 12, height: 12, borderRadius: 6, borderWidth: 1.5, borderColor: c.ink, backgroundColor: n <= facts.skill! ? c.ink : 'transparent' }} />)}</View>
              <T size={14} color={c.soft}>{facts.skill} of 5</T>
            </View>
          ) : null}

          {variants.length > 1 && <VariantChooser p={p} layout={layout} value={vid} onChange={setVid} />}
          {layout === 'fabric' && <FabricCalc />}

          <FreeBar subtotal={sub} />
          <Promises />
          {showPat && <PatternlyCard title={layout === 'kit' ? 'Open this chart on your phone' : 'Turn a photo into a chart'} />}
          {!!p.description && <Fold title="Description" text={p.description} open />}
          <Fold title="Delivery" link="/policies/shipping-policy" />
          <Fold title="Returns" link="/policies/refund-policy" />
          <Fold title="Need help?" link="/pages/contact" last />
        </View>
        {also.length > 0 && <>
          <SectionHead title="You may also like" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingHorizontal: 20 }}>
            {also.map((x) => <ProductCard key={x.id} p={x} width={140} />)}
          </ScrollView>
        </>}
      </ScrollView>

      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: c.bar, borderTopWidth: 1, borderColor: c.line, paddingHorizontal: 20, paddingTop: 12, paddingBottom: bottom + 12, flexDirection: 'row', gap: 10, alignItems: 'center' }}>
        <Qty value={qty} onChange={setQty} />
        <Btn style={{ flex: 1 }} label={v?.availableForSale ? `Add to basket · ${money(price * qty)}` : 'Sold out'} disabled={!v?.availableForSale} busy={cart.busy} onPress={add} />
      </View>
      {cart.error ? <View style={{ position: 'absolute', left: 16, right: 16, bottom: bottom + 90, backgroundColor: c.sale, borderRadius: 12, padding: 12 }}><T bold color="#fff">{cart.error}</T></View> : null}
      <TopButtons />
    </View>
  );
}

/** Yarn and other many-colour products: one round swatch chooser (website: LoveCrafts style). */
function VariantChooser({ p, layout, value, onChange }: { p: Product; layout: string; value?: string; onChange: (id: string) => void }) {
  const { c } = useTheme();
  const [all, setAll] = useState(false);
  const opt = p.options[0];
  const sw = (v: Variant) => p.options[0]?.optionValues.find((o) => o.name === v.selectedOptions[0]?.value)?.swatch?.color;
  const list = all ? p.variants.nodes : p.variants.nodes.slice(0, 24);
  const cur = p.variants.nodes.find((x) => x.id === value);
  if (layout === 'colours') {
    return (
      <View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <T size={15}><T caps soft>{opt?.name ?? 'Colour'}</T>{'  '}<T bold size={15}>{cur?.title}</T></T>
          <T size={13} color={c.soft}>{p.variants.nodes.length} colours</T>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginTop: 12 }}>
          {list.map((x) => (
            <Pressable key={x.id} accessibilityLabel={x.title} onPress={() => onChange(x.id)}
              style={{ width: '13.5%', aspectRatio: 1, borderRadius: 99, padding: 3, borderWidth: 1.5, borderColor: x.id === value ? c.ink : 'transparent', opacity: x.availableForSale ? 1 : 0.4 }}>
              <View style={{ flex: 1, borderRadius: 99, overflow: 'hidden', backgroundColor: sw(x) ?? c.tint }}>
                {!sw(x) && x.image && <Image source={img(x.image.url, 64)} style={{ width: '100%', height: '100%' }} contentFit="cover" />}
              </View>
            </Pressable>
          ))}
        </View>
        {!all && p.variants.nodes.length > 24 && <Btn kind="line" label={`Show all ${p.variants.nodes.length} colours`} style={{ marginTop: 14, height: 46 }} onPress={() => setAll(true)} />}
      </View>
    );
  }
  return (
    <View style={{ gap: 12 }}>
      {p.options.map((o, oi) => (
        <View key={o.name}>
          <T caps soft style={{ marginBottom: 10 }}>{o.name}</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {o.optionValues.map((ov) => {
              const target = p.variants.nodes.find((x) => x.selectedOptions.every((so, k) => (k === oi ? so.value === ov.name : so.value === cur?.selectedOptions[k]?.value)))
                ?? p.variants.nodes.find((x) => x.selectedOptions[oi]?.value === ov.name);
              const on = cur?.selectedOptions[oi]?.value === ov.name;
              return (
                <Pressable key={ov.name} onPress={() => target && onChange(target.id)}
                  style={{ minHeight: 42, paddingHorizontal: 18, borderRadius: 99, borderWidth: 1, borderColor: on ? c.ink : c.line2, backgroundColor: on ? c.ink : 'transparent', justifyContent: 'center', opacity: target?.availableForSale === false ? 0.45 : 1 }}>
                  <T bold size={15} color={on ? c.page : c.ink}>{ov.name}</T>
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}
    </View>
  );
}

/** "What size do I need?": design stitches ÷ fabric count, plus 5 cm border each side (website calculator). */
function FabricCalc() {
  const { c } = useTheme();
  const [w, setW] = useState(150);
  const [h, setH] = useState(100);
  const [count, setCount] = useState(14);
  const cm = (st: number) => Math.ceil((st / count) * 2.54 + 10);
  return (
    <View style={{ backgroundColor: c.cream, borderRadius: 18, padding: 18, gap: 12 }}>
      <T heavy size={20}>What size do I need?</T>
      {[['Stitches wide', w, setW, 10], ['Stitches high', h, setH, 10], ['Fabric count', count, setCount, 1]].map(([label, val, set, step]) => (
        <View key={label as string} style={{ flexDirection: 'row', alignItems: 'center' }}>
          <T style={{ flex: 1 }}>{label as string}</T>
          <Qty small value={val as number} onChange={(n) => (set as (x: number) => void)(Math.max(1, n === (val as number) + 1 ? (val as number) + (step as number) : n === (val as number) - 1 ? (val as number) - (step as number) : n))} />
        </View>
      ))}
      <T heavy size={16}>You need about {cm(w)} × {cm(h)} cm</T>
      <T soft size={13}>Includes 5 cm spare on every side for framing.</T>
    </View>
  );
}

function Fold({ title, text, link, open, last }: { title: string; text?: string; link?: string; open?: boolean; last?: boolean }) {
  const { c } = useTheme();
  const [o, setO] = useState(!!open);
  return (
    <View style={{ borderTopWidth: 1, borderBottomWidth: last ? 1 : 0, borderColor: c.line }}>
      <Pressable accessibilityRole="button" onPress={() => (link ? router.push(`/web?url=${encodeURIComponent(link)}`) : setO(!o))}
        style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 17 }}>
        <T bold size={16}>{title}</T>
        <Icon name={link ? 'right' : o ? 'minus' : 'plus'} size={17} color={c.ink} stroke={1.7} />
      </Pressable>
      {o && text ? <T color={c.mid} style={{ paddingBottom: 18, lineHeight: 24 }}>{text}</T> : null}
    </View>
  );
}
