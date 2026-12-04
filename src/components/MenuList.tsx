import { router, type Href } from 'expo-router';
import { Pressable, View } from 'react-native';
import { menuKind } from '../shopify/menu';
import { toAppHref } from '../shopify/routes';
import type { MenuItem } from '../shopify/types';
import { useTheme } from '../theme/theme';
import { Icon } from './Icon';
import { MenuCard, T } from './ui';

export function openMenuItem(it: MenuItem) {
  if (it.items?.length) return router.push(`/menu/${encodeURIComponent(it.id)}`);
  const href = toAppHref(it.url);
  if (href) router.push(href as Href);
}

const hintOf = (it: MenuItem) => (it.items ?? []).slice(0, 3).map((x) => x.title.trim()).join(', ');

/** The website menu as plain rows. New and Sale links lead, marked by a small red label, as the site's own header does. */
export function MenuList({ items, bigCards = false }: { items: MenuItem[]; tintStart?: number; bigCards?: boolean; tint?: [string, string] }) {
  const { c } = useTheme();
  const kind = (i: MenuItem) => (bigCards ? menuKind(i.title) : null);
  const first = items.filter((i) => kind(i));
  const rest = items.filter((i) => !kind(i));
  return (
    <View style={{ borderTopWidth: 1, borderColor: c.line }}>
      {first.map((it) => {
        const isNew = kind(it) === 'new';
        return (
          <Pressable key={it.id} accessibilityRole="button" onPress={() => openMenuItem(it)}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 17, paddingHorizontal: 2, borderBottomWidth: 1, borderColor: c.line, backgroundColor: pressed ? c.accentSoft : 'transparent' })}>
            <T heavy size={22} color={isNew ? c.ink : c.accent} style={{ letterSpacing: -0.4 }}>{it.title.trim()}</T>
            <View style={{ borderRadius: 99, paddingHorizontal: 9, paddingVertical: 3, backgroundColor: isNew ? c.ink : c.accentSoft }}>
              <T caps size={10} color={isNew ? c.page : c.accent}>{isNew ? 'Just in' : 'Offers'}</T>
            </View>
            <View style={{ flex: 1 }} />
            <Icon name="right" size={18} color={c.soft} stroke={1.6} />
          </Pressable>
        );
      })}
      {rest.map((it) => <MenuCard key={it.id} title={it.title.trim()} hint={hintOf(it)} onPress={() => openMenuItem(it)} />)}
    </View>
  );
}
