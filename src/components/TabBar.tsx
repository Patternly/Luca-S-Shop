import type { BottomTabBarProps } from 'expo-router/tabs';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCart } from '../shopify/cart';
import { useTheme } from '../theme/theme';
import { Icon, type IconName } from './Icon';
import { T } from './ui';

const ICONS: Record<string, IconName> = { index: 'home', shop: 'menu', threads: 'spool', basket: 'bag', account: 'user', chat: 'chat' };

/** Height of the bar above the phone's bottom inset; screens use it to keep their own bars clear. */
export const TAB_H = 58;

/** Tab bar in the website header's manner: a quiet translucent strip on a hairline. The current tab
 *  is Luca-S red with a short red rule above it; nothing is filled. */
export function TabBar({ state, descriptors, navigateToTab }: BottomTabBarProps) {
  const { c } = useTheme();
  const { cart } = useCart();
  const bottom = useSafeAreaInsets().bottom;
  return (
    <View style={[s.bar, { height: TAB_H + bottom, paddingBottom: bottom, backgroundColor: c.bar, borderColor: c.line }]}>
      {state.routes.map((r, i) => {
        if ((descriptors[r.key].options as { href?: null }).href === null) return null;
        const on = state.index === i;
        const label = (descriptors[r.key].options.title ?? r.name) as string;
        const count = r.name === 'basket' ? cart?.totalQuantity ?? 0 : 0;
        const col = on ? c.accent : c.soft;
        return (
          <Pressable key={r.key} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={label}
            onPress={() => { if (!on) navigateToTab(r.key); }} style={s.tab}>
            <View style={[s.rule, { backgroundColor: on ? c.accent : 'transparent' }]} />
            <View>
              <Icon name={ICONS[r.name] ?? 'home'} size={23} color={col} stroke={on ? 1.9 : 1.6} />
              {count > 0 && <View style={[s.badge, { backgroundColor: c.accent, borderColor: c.page }]}><T heavy size={10.5} color="#fff">{count}</T></View>}
            </View>
            <T bold={on} size={11} color={col} style={{ letterSpacing: 0.1 }}>{label}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopWidth: 1, flexDirection: 'row', alignItems: 'stretch' },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4 },
  rule: { position: 'absolute', top: -1, width: 28, height: 2, borderRadius: 2 },
  badge: { position: 'absolute', top: -6, right: -11, minWidth: 18, height: 18, borderRadius: 9, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
});
