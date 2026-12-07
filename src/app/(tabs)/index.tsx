import { img as sized } from '../../shopify/img';
import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { brand } from '../../brands';
import type { HomeSection } from '../../brands/types';
import { Icon, type IconName } from '../../components/Icon';
import { Chip, IconBtn, Logo, PatternlyCard, ProductCard, Promises, SearchField, SectionHead, T } from '../../components/ui';
import { useCart } from '../../shopify/cart';
import { menuKind, useMenu } from '../../shopify/menu';
import { COLLECTION, collectionImages } from '../../shopify/queries';
import { toAppHref } from '../../shopify/routes';
import type { ProductCard as Card } from '../../shopify/types';
import { useShop } from '../../shopify/useShop';
import { useTheme } from '../../theme/theme';

const go = (href: string | null) => href && router.push(href as Href);

export default function Home() {
  const { c, dark, setMode } = useTheme();
  const { cart } = useCart();
  const top = useSafeAreaInsets().top;
  const [q, setQ] = useState('');
  return (
    <ScrollView style={{ backgroundColor: c.page }} contentContainerStyle={{ paddingBottom: 130 }} keyboardShouldPersistTaps="handled">
      <View style={{ paddingTop: top + 6, paddingHorizontal: 20, paddingBottom: 14, borderBottomWidth: 1, borderColor: c.line }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', height: 48 }}>
          <View style={{ flex: 1 }}><Logo height={34} /></View>
          <IconBtn name={dark ? 'sun' : 'moon'} label="Switch day or night" onPress={() => setMode(dark ? 'day' : 'night')} />
          <IconBtn name="bag" label="Basket" badge={cart?.totalQuantity} onPress={() => router.navigate('/basket')} />
        </View>
        <View style={{ marginTop: 6 }}>
          <SearchField value={q} onChange={setQ} placeholder="Search kits, yarn, DMC 310" onSubmit={() => router.push(`/search?q=${encodeURIComponent(q)}`)} />
        </View>
      </View>
      {brand.home.map((sec, i) => <Section key={i} sec={sec} />)}
    </ScrollView>
  );
}

function Section({ sec }: { sec: HomeSection }) {
  switch (sec.type) {
    case 'chips': return <MenuChips />;
    case 'hero': return <Hero title={sec.title} handles={sec.collections} />;
    case 'crafts': return <Crafts title={sec.title} items={sec.items} />;
    case 'banner': return <Banner match={sec.menuMatch} subtitle={sec.subtitle} />;
    case 'rail': return <Rail title={sec.title} handle={sec.collection} />;
    case 'promises': return <View style={{ paddingHorizontal: 18, marginTop: 26 }}><Promises /></View>;
    case 'tiles': return <Tiles title={sec.title} items={sec.items} />;
    case 'patternly': return <View style={{ paddingHorizontal: 20, marginTop: 40 }}><PatternlyCard title={sec.title} /></View>;
    case 'brands': return (
      <>
        <SectionHead title={sec.title} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingHorizontal: 18 }}>
          {sec.items.map((b) => <Chip key={b.label} label={b.label} onPress={() => go(b.href)} />)}
        </ScrollView>
      </>
    );
  }
}

/** Pills under the search, built from the live menu (sale first), so they follow menu edits. */
function MenuChips() {
  const { items } = useMenu();
  const sorted = [...items].sort((a, b) => Number(!!menuKind(b.title)) - Number(!!menuKind(a.title)));
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingTop: 16 }}>
      {sorted.map((it) => {
        const k = menuKind(it.title);
        const href = toAppHref(it.url) ?? (it.items?.length ? `/menu/${encodeURIComponent(it.id)}` : null);
        return <Chip key={it.id} label={it.title} sale={k === 'black' || k === 'sale'} onPress={() => go(href)} />;
      })}
    </ScrollView>
  );
}

type CollPic = { handle: string; title: string; image: { url: string } | null; products: { nodes: { featuredImage: { url: string } | null }[] } } | null;
function useCollections(handles: string[]) {
  const { data } = useShop<Record<string, CollPic>>(handles.length ? collectionImages(handles) : null);
  const of = (h: string) => Object.values(data ?? {}).find((x) => x?.handle === h);
  return {
    img: (h: string, points = 320, wide = false): string | number | undefined => {
      const own = (wide && brand.covers?.[h + '-wide']) || brand.covers?.[h];
      if (own) return own;
      const n = of(h); return sized(n?.image?.url ?? n?.products.nodes[0]?.featuredImage?.url, points);
    },
    title: (h: string) => of(h)?.title,
  };
}

/** Opening block in the website's manner: a small red label, one very large tight headline,
 *  one big picture with an 18px corner, then two smaller ones named underneath. */
function Hero({ title, handles }: { title: string; handles: string[] }) {
  const { c } = useTheme();
  const col = useCollections(handles);
  const [main, ...more] = handles.slice(0, 3);
  return (
    <View style={{ paddingHorizontal: 20, paddingTop: 30 }}>
      <T caps color={c.accent}>{col.title(main) ?? 'New'}</T>
      <T display size={54} style={{ lineHeight: 52, marginTop: 10, letterSpacing: -1.9 }}>{title}</T>
      <Pressable accessibilityRole="link" onPress={() => router.push(`/collection/${main}`)}
        style={{ marginTop: 22, height: 330, borderRadius: 18, overflow: 'hidden', backgroundColor: c.cream }}>
        {col.img(main, 400) && <Image source={col.img(main, 400)} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />}
        <View style={{ position: 'absolute', left: 14, bottom: 14, flexDirection: 'row', alignItems: 'center', gap: 6, height: 44, paddingHorizontal: 20, borderRadius: 99, backgroundColor: c.accent }}>
          <T bold size={15} color={c.accentInk}>Shop now</T><Icon name="right" size={16} color={c.accentInk} stroke={2} />
        </View>
      </Pressable>
      <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
        {more.map((h) => (
          <Pressable key={h} accessibilityRole="link" onPress={() => go(toAppHref(`/collections/${h}`))} style={{ flex: 1 }}>
            <View style={{ height: 150, borderRadius: 18, overflow: 'hidden', backgroundColor: c.cream }}>
              {col.img(h) && <Image source={col.img(h)} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />}
            </View>
            <T bold size={15} numberOfLines={1} style={{ marginTop: 9, letterSpacing: -0.2 }}>{col.title(h) ?? ' '}</T>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function Crafts({ title, items }: { title: string; items: { label: string; emblem: string; href: string }[] }) {
  const { c } = useTheme();
  const tints = brand.menuTints;
  return (
    <>
      <SectionHead title={title} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 18 }}>
        {items.map((it, i) => (
          <Pressable key={it.label} accessibilityRole="link" onPress={() => go(it.href)} style={{ width: 86, alignItems: 'center', gap: 8 }}>
            <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: tints[i % tints.length][0], alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={it.emblem as IconName} size={36} color={tints[i % tints.length][1]} />
            </View>
            <T heavy size={13} style={{ textAlign: 'center' }} color={c.ink}>{it.label}</T>
          </Pressable>
        ))}
      </ScrollView>
    </>
  );
}

/** Shows only while the website menu has the matching link (e.g. Black Friday); disappears with it. */
function Banner({ match, subtitle }: { match: string; subtitle: string }) {
  const { c } = useTheme();
  const { items } = useMenu();
  const it = items.find((x) => x.title.toLowerCase().includes(match));
  if (!it) return null;
  return (
    <Pressable accessibilityRole="link" onPress={() => go(toAppHref(it.url))}
      style={{ marginTop: 40, backgroundColor: c.tint, paddingHorizontal: 20, paddingVertical: 28, flexDirection: 'row', alignItems: 'flex-end', gap: 12 }}>
      <View style={{ flex: 1 }}>
        <T caps color={c.accent}>{subtitle}</T>
        <T display size={38} style={{ lineHeight: 38, marginTop: 8 }}>{it.title}</T>
      </View>
      <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.ink, alignItems: 'center', justifyContent: 'center' }}><Icon name="right" size={18} color={c.page} stroke={2} /></View>
    </Pressable>
  );
}

function Rail({ title, handle }: { title: string; handle: string }) {
  const { data } = useShop<{ collection: { products: { nodes: Card[] } } | null }>(COLLECTION, { handle, first: 14, sortKey: 'CREATED', reverse: true });
  const list = (data?.collection?.products.nodes ?? []).filter((p) => p.availableForSale);
  return (
    <>
      <SectionHead title={title} action="See all" onAction={() => router.push(`/collection/${handle}`)} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingHorizontal: 20, paddingBottom: 6 }}>
        {list.map((p) => <ProductCard key={p.id} p={p} />)}
      </ScrollView>
    </>
  );
}

/** Category cards as the website's collection cards: picture with an 18px corner, the name set under it. */
function Tiles({ title, items }: { title: string; items: { label: string; collection: string; wide?: boolean }[] }) {
  const { c } = useTheme();
  const col = useCollections(items.map((i) => i.collection));
  return (
    <>
      <SectionHead title={title} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 20, paddingHorizontal: 20 }}>
        {items.map((it) => (
          <Pressable key={it.label} accessibilityRole="link" onPress={() => go(toAppHref(`/collections/${it.collection}`))}
            style={({ pressed }) => ({ width: it.wide ? '100%' : '48.2%', opacity: pressed ? 0.8 : 1 })}>
            <View style={{ height: it.wide ? 200 : 160, borderRadius: 18, overflow: 'hidden', backgroundColor: c.cream }}>
              {col.img(it.collection, it.wide ? 400 : 200, it.wide) && <Image source={col.img(it.collection, it.wide ? 400 : 200, it.wide)} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />}
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10, gap: 6 }}>
              <T heavy size={it.wide ? 19 : 16} numberOfLines={1} style={{ flex: 1 }}>{it.label}</T>
              <Icon name="right" size={15} color={c.soft} stroke={1.8} />
            </View>
          </Pressable>
        ))}
      </View>
    </>
  );
}

