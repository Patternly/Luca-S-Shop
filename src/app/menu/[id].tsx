import { router, useLocalSearchParams, type Href } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { MenuList } from '../../components/MenuList';
import { BackBar, MenuCard, T } from '../../components/ui';
import { findItem, useMenu } from '../../shopify/menu';
import { toAppHref } from '../../shopify/routes';
import { useTheme } from '../../theme/theme';

/** One menu level: its name, a red "Shop all" row, then a row per group or link. */
export default function MenuLevel() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { c } = useTheme();
  const { items } = useMenu();
  const found = findItem(items, decodeURIComponent(id ?? ''));
  if (!found) return <View style={{ flex: 1, backgroundColor: c.page }}><BackBar label="Menu" /><T style={{ padding: 18 }}>This menu item has changed. Go back to the menu.</T></View>;
  const { item, parent } = found;
  const all = toAppHref(item.url);
  return (
    <ScrollView style={{ backgroundColor: c.page }} contentContainerStyle={{ paddingBottom: 120 }}>
      <BackBar label={parent?.title.trim() ?? 'Menu'} />
      <View style={{ paddingHorizontal: 20, paddingTop: 10 }}>
        <T display size={36} style={{ lineHeight: 38, marginBottom: 18 }}>{item.title.trim()}</T>
        {all && <View style={{ borderTopWidth: 1, borderColor: c.line }}><MenuCard head title="Shop all" onPress={() => router.push(all as Href)} /></View>}
        <MenuList items={item.items ?? []} />
      </View>
    </ScrollView>
  );
}
