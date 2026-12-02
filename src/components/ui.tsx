import { img } from '../shopify/img';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { memo, type ReactNode } from 'react';
import { ActivityIndicator, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { brand, showTitle } from '../brands';
import { money } from '../shopify/client';
import type { ProductCard as Card } from '../shopify/types';
import { useTheme } from '../theme/theme';
import { Icon, emblemFor, type IconName } from './Icon';

/** Text in the website's type: Inter Tight, 800 headings set tight (-.035em), small caps labels spaced wide (.14em). */
export function T({ children, style, display, heavy, bold, soft, caps, size, numberOfLines, color }: {
  children: ReactNode; style?: StyleProp<TextStyle>; display?: boolean; heavy?: boolean; bold?: boolean; soft?: boolean; caps?: boolean; size?: number; numberOfLines?: number; color?: string;
}) {
  const { c, f } = useTheme();
  const fontFamily = display ? f.display : heavy ? f.bodyHeavy : bold || caps ? f.bodyBold : f.body;
  const fs = size ?? (caps ? 11.5 : 15);
  return (
    <Text numberOfLines={numberOfLines} style={[{ color: color ?? (soft ? c.soft : c.ink), fontFamily, fontSize: fs, letterSpacing: caps ? fs * 0.14 : display ? -fs * 0.028 : heavy ? -fs * 0.012 : 0 }, caps && { textTransform: 'uppercase' }, style]}>
      {children}
    </Text>
  );
}

export function Btn({ label, onPress, kind = 'accent', icon, style, disabled, busy }: {
  label: string; onPress?: () => void; kind?: 'accent' | 'ink' | 'line'; icon?: IconName; style?: StyleProp<ViewStyle>; disabled?: boolean; busy?: boolean;
}) {
  const { c } = useTheme();
  const bg = kind === 'accent' ? c.accent : kind === 'ink' ? c.ink : 'transparent';
  const fg = kind === 'accent' ? c.accentInk : kind === 'ink' ? c.page : c.ink;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} disabled={disabled || busy}
      style={({ pressed }) => [s.btn, { backgroundColor: bg, borderColor: kind === 'line' ? c.line2 : bg, opacity: disabled ? 0.45 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] }, style]}>
      {busy ? <ActivityIndicator color={fg} /> : <>
        <T bold size={16} color={fg}>{label}</T>
        {icon && <Icon name={icon} size={18} color={fg} stroke={2} />}
      </>}
    </Pressable>
  );
}

export function Chip({ label, on, sale, onPress, icon, dot }: { label: string; on?: boolean; sale?: boolean; onPress?: () => void; icon?: IconName; dot?: string }) {
  const { c } = useTheme();
  const bg = on ? c.ink : 'transparent';
  const fg = on ? c.page : sale ? c.sale : c.ink;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={[s.chip, { backgroundColor: bg, borderColor: on ? c.ink : sale ? c.sale : c.line2 }]}>
      {dot && <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: dot }} />}
      {icon && <Icon name={icon} size={16} color={fg} stroke={1.8} />}
      <T bold size={14} color={fg}>{label}</T>
    </Pressable>
  );
}

export function IconBtn({ name, label, onPress, filled, badge }: { name: IconName; label: string; onPress?: () => void; filled?: boolean; badge?: number }) {
  const { c } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={6}
      style={[s.ibtn, filled && { backgroundColor: c.card, borderWidth: 1, borderColor: c.line }]}>
      <Icon name={name} color={c.ink} size={22} stroke={1.6} />
      {!!badge && <View style={[s.badge, { backgroundColor: c.sale }]}><T heavy size={11} color="#fff">{badge}</T></View>}
    </Pressable>
  );
}

/** Website --ls-shadow: barely there, wide and soft. */
export const shadow = (c: { ink: string }) => ({ shadowColor: '#1c1a17', shadowOpacity: 0.1, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, elevation: 2 });

export function priceOf(p: Card) {
  const now = Number(p.priceRange.minVariantPrice.amount);
  const was = Number(p.compareAtPriceRange?.maxVariantPrice?.amount ?? 0);
  return { now, was: was > now ? was : 0 };
}

/** Product card as on luca-s.com: picture on white with an 18px corner and a hairline, 600 title, 700 price, red when on sale. */
export const ProductCard = memo(function ProductCard({ p, width, facts }: { p: Card; width?: number | `${number}%`; facts?: string[] }) {
  const { c } = useTheme();
  const { now, was } = priceOf(p);
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={p.title} onPress={() => router.push(`/product/${p.handle}`)}
      style={({ pressed }) => [{ width: width ?? 156, opacity: pressed ? 0.8 : 1 }]}>
      <View style={[s.cardImg, { borderColor: c.line }]}>
        {p.featuredImage ? <Image source={img(p.featuredImage.url, typeof width === 'number' ? width : 220)} style={StyleSheet.absoluteFill} contentFit="contain" transition={150} recyclingKey={p.id} /> : null}
        {was > 0 && <View style={[s.off, { backgroundColor: c.sale }]}><T heavy size={11} color="#fff">-{Math.round(((was - now) / was) * 100)}%</T></View>}
        {!p.availableForSale && <View style={[s.off, { backgroundColor: c.ink }]}><T heavy size={11} color={c.page}>Sold out</T></View>}
      </View>
      <T bold size={14.5} numberOfLines={2} style={{ marginTop: 10, lineHeight: 18.5, letterSpacing: -0.15 }}>{showTitle(p)}</T>
      {p.vendor.toLowerCase() !== brand.name.toLowerCase() && <T soft size={12.5} numberOfLines={1} style={{ marginTop: 2 }}>{p.vendor}</T>}
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 7, marginTop: 4 }}>
        <T heavy size={16} color={was ? c.sale : c.ink}>{money(now)}</T>
        {was > 0 && <T size={13} color={c.soft} style={{ textDecorationLine: 'line-through', opacity: 0.8 }}>{money(was)}</T>}
      </View>
      {!!facts?.length && <View style={s.facts}>{facts.map((f) => <View key={f} style={[s.fact, { backgroundColor: c.tint }]}><T heavy size={11} color={c.mid}>{f}</T></View>)}</View>}
    </Pressable>
  );
});

export function FreeBar({ subtotal }: { subtotal: number }) {
  const { c } = useTheme();
  if (!(brand.freeDeliveryAt > 0)) return null; // brand has no free-delivery threshold (Luca-S theme setting is 0)
  const left = brand.freeDeliveryAt - subtotal;
  const pct = Math.max(0, Math.min(100, (subtotal / brand.freeDeliveryAt) * 100));
  return (
    <View style={[s.free, { backgroundColor: c.card, ...shadow(c) }]}>
      <T heavy size={14}>{left > 0 ? `${money(left)} away from free UK delivery` : 'You have free UK delivery'}</T>
      <View style={[s.bar, { backgroundColor: c.line }]}><View style={{ width: `${pct}%`, height: '100%', borderRadius: 99, backgroundColor: c.accent }} /></View>
    </View>
  );
}

const PROMISE_ICONS: IconName[] = ['truck', 'bolt', 'return'];
export function Promises() {
  const { c } = useTheme();
  if (!brand.promises.length) return null;
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {brand.promises.map((t, i) => (
        <View key={t} style={[s.prom, { backgroundColor: c.tint }]}>
          <Icon name={PROMISE_ICONS[i] ?? 'check'} color={c.ink} />
          <T heavy size={12} color={c.mid} style={{ textAlign: 'center', lineHeight: 15 }}>{t}</T>
        </View>
      ))}
    </View>
  );
}

/** The shop's logo as the website header shows it; the brand name in type when a brand has no logo file. */
export function Logo({ height = 34, center }: { height?: number; center?: boolean }) {
  const { c, dark } = useTheme();
  if (!brand.logo) return <T display size={height * 0.82} color={c.accent}>{brand.name}</T>;
  return (
    <Image source={dark ? brand.logo.night : brand.logo.day} accessibilityLabel={brand.name} contentFit="contain"
      style={{ height, width: height * brand.logo.ratio, alignSelf: center ? 'center' : 'flex-start' }} />
  );
}

const PAT_DOTS = ['#c8243c', '#5a785a', '#e8b77a'];
/** Patternly card, the same one the website shows under the buy buttons (snippets/ls-patternly-promo.liquid):
 *  red glow panel, tilted phone with a stitched grid, the name, the one line, a white Open pill. */
export function PatternlyCard(_: { title?: string }) {
  return (
    <Pressable accessibilityRole="link" accessibilityLabel="Patternly. Stitch wherever you go. Your chart, on your phone. Open"
      onPress={() => router.push('/web?url=' + encodeURIComponent('https://patternly.app'))}
      style={({ pressed }) => [s.pat, { opacity: pressed ? 0.9 : 1 }]}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100">
        <Defs>
          <RadialGradient id="patg" cx="0" cy="0" rx="150" ry="230" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor="#e0405a" /><Stop offset="0.45" stopColor="#c8243c" /><Stop offset="1" stopColor="#9e1a2e" />
          </RadialGradient>
        </Defs>
        <Rect width="100" height="100" fill="url(#patg)" />
      </Svg>
      <View style={s.patPhone}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 1.5 }}>
          {Array.from({ length: 20 }, (_, i) => <View key={i} style={{ width: 5.8, height: 5.8, borderRadius: 1.5, backgroundColor: i < 11 ? PAT_DOTS[i % 3] : '#eadfd2' }} />)}
        </View>
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
          <Icon name="x" color="#fff" size={15} stroke={3.4} />
          <Text style={{ fontFamily: Platform.OS === 'android' ? 'serif' : 'Georgia', fontWeight: '700', fontSize: 19, color: '#fff', letterSpacing: 0.2 }}>Patternly</Text>
        </View>
        <T size={13.5} color="rgba(255,255,255,0.92)" style={{ lineHeight: 17.5 }}>Stitch wherever you go. Your chart, on your phone.</T>
      </View>
      <View style={s.patGo}>
        <T heavy size={14} color="#c8243c">Open</T><Icon name="right" size={14} color="#c8243c" stroke={2} />
      </View>
    </Pressable>
  );
}

/** Menu row, like the website's phone menu drawer: plain 600 words on a hairline, no picture tiles. */
export function MenuCard({ title, hint, onPress, head }: { title: string; hint?: string; tint?: [string, string]; onPress: () => void; head?: boolean }) {
  const { c } = useTheme();
  return (
    <Pressable accessibilityRole="button" onPress={onPress}
      style={({ pressed }) => [s.mc, { borderColor: c.line, backgroundColor: pressed ? c.accentSoft : 'transparent' }]}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <T bold={!head} heavy={head} size={head ? 22 : 19} color={head ? c.accent : c.ink} numberOfLines={2} style={{ letterSpacing: -0.2 }}>{title}</T>
        {!!hint && <T size={13.5} color={c.soft} numberOfLines={1} style={{ marginTop: 3 }}>{hint}</T>}
      </View>
      <Icon name="right" size={18} color={c.soft} stroke={1.6} />
    </Pressable>
  );
}

export function BackBar({ label, right }: { label?: string; right?: ReactNode }) {
  const { c } = useTheme();
  const top = useSafeAreaInsets().top;
  return (
    <View style={{ paddingTop: top + 6, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center' }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={s.back} hitSlop={6}>
        <Icon name="left" size={18} color={c.ink} stroke={1.8} />
        <T bold size={15}>{label ?? 'Back'}</T>
      </Pressable>
      <View style={{ flex: 1 }} />
      {right}
    </View>
  );
}

/** Bottom sheet (no side panels: house rule). */
export function Sheet({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  const { c, dark } = useTheme();
  const bottom = useSafeAreaInsets().bottom;
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable accessibilityLabel="Close" style={s.shade} onPress={onClose} />
      <View style={[s.sheet, { backgroundColor: dark ? c.card : c.page, paddingBottom: bottom + 18 }]}>
        <View style={[s.grab, { backgroundColor: c.line }]} />
        <ScrollView bounces={false} style={{ maxHeight: 620 }}>{children}</ScrollView>
      </View>
    </Modal>
  );
}

export function Qty({ value, onChange, small }: { value: number; onChange: (n: number) => void; small?: boolean }) {
  const { c } = useTheme();
  const h = small ? 36 : 52;
  return (
    <View style={[s.qty, { height: h, borderColor: c.line2, backgroundColor: 'transparent', borderWidth: 1 }]}>
      <Pressable accessibilityLabel="One less" onPress={() => onChange(Math.max(small ? 0 : 1, value - 1))} style={[s.qb, { height: h - 4, width: small ? 34 : 42 }]}><Icon name="minus" size={15} color={c.ink} stroke={1.8} /></Pressable>
      <T bold size={small ? 14 : 16} style={{ minWidth: 20, textAlign: 'center', fontVariant: ['tabular-nums'] }}>{value}</T>
      <Pressable accessibilityLabel="One more" onPress={() => onChange(value + 1)} style={[s.qb, { height: h - 4, width: small ? 34 : 42 }]}><Icon name="plus" size={15} color={c.ink} stroke={1.8} /></Pressable>
    </View>
  );
}

/** Search box as on the website: a thin outlined pill with the glass on the left, no coloured button. */
export function SearchField({ value, onChange, onSubmit, placeholder, autoFocus }: { value: string; onChange: (t: string) => void; onSubmit: () => void; placeholder: string; autoFocus?: boolean }) {
  const { c, f } = useTheme();
  return (
    <View style={{ height: 48, borderRadius: 999, borderWidth: 1, borderColor: c.line2, backgroundColor: c.card, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 10 }}>
      <Icon name="search" color={c.soft} size={18} stroke={1.8} />
      <TextInput value={value} onChangeText={onChange} onSubmitEditing={onSubmit} placeholder={placeholder} placeholderTextColor={c.soft} returnKeyType="search"
        autoFocus={autoFocus} autoCorrect={false} accessibilityLabel="Search" style={{ flex: 1, color: c.ink, fontFamily: f.body, fontSize: 16, paddingVertical: 0 }} />
      {value.length > 0 && <Pressable accessibilityLabel="Clear" hitSlop={10} onPress={() => onChange('')}><Icon name="close" color={c.soft} size={16} stroke={1.8} /></Pressable>}
    </View>
  );
}

export function Loading() {
  const { c } = useTheme();
  return <View style={{ padding: 40, alignItems: 'center' }}><ActivityIndicator color={c.ink} /></View>;
}

export function Problem({ text, onRetry }: { text: string; onRetry?: () => void }) {
  return (
    <View style={{ padding: 28, alignItems: 'center', gap: 12 }}>
      <T heavy size={16} style={{ textAlign: 'center' }}>Could not load this right now.</T>
      <T soft size={13} style={{ textAlign: 'center' }}>{text}</T>
      {onRetry && <Btn label="Try again" kind="line" onPress={onRetry} />}
    </View>
  );
}

export function SectionHead({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingHorizontal: 20, marginTop: 40, marginBottom: 16 }}>
      <T display size={28} style={{ lineHeight: 30, flex: 1 }}>{title}</T>
      {action && (
        <Pressable onPress={onAction} hitSlop={10} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingBottom: 3 }}>
          <T bold size={14} color={c.accent}>{action}</T><Icon name="right" size={14} color={c.accent} stroke={2} />
        </Pressable>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  btn: { height: 54, borderRadius: 999, paddingHorizontal: 26, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1 },
  chip: { height: 38, paddingHorizontal: 16, borderRadius: 999, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  ibtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: 2, right: 0, minWidth: 19, height: 19, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
  cardImg: { width: '100%', aspectRatio: 1, borderRadius: 18, backgroundColor: '#fff', overflow: 'hidden', borderWidth: 1 },
  off: { position: 'absolute', left: 8, top: 8, borderRadius: 99, paddingHorizontal: 8, paddingVertical: 3 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 6 },
  fact: { borderRadius: 99, paddingHorizontal: 8, paddingVertical: 3 },
  free: { borderRadius: 18, padding: 14, gap: 8 },
  bar: { height: 10, borderRadius: 99, overflow: 'hidden' },
  prom: { flex: 1, alignItems: 'center', gap: 6, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 6 },
  pat: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 16, padding: 14, overflow: 'hidden', backgroundColor: '#c8243c' },
  patPhone: { width: 38, height: 62, borderRadius: 9, backgroundColor: '#fbf8f3', paddingTop: 9, paddingHorizontal: 5, borderWidth: 2, borderColor: 'rgba(255,255,255,0.35)', transform: [{ rotate: '-8deg' }] },
  patGo: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 9, paddingHorizontal: 14, borderRadius: 999, backgroundColor: '#fff' },
  mc: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 17, paddingHorizontal: 2, borderBottomWidth: 1 },
  sq: { width: 60, height: 60, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  back: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 44, paddingRight: 12 },
  shade: { flex: 1, backgroundColor: 'rgba(29,22,16,0.45)' },
  sheet: { borderTopLeftRadius: 18, borderTopRightRadius: 18, paddingHorizontal: 20, paddingTop: 10 },
  grab: { width: 36, height: 4, borderRadius: 99, alignSelf: 'center', marginBottom: 12 },
  qty: { flexDirection: 'row', alignItems: 'center', borderRadius: 999 },
  qb: { alignItems: 'center', justifyContent: 'center', borderRadius: 999 },
});
