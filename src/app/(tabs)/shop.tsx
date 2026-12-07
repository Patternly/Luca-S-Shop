import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { brand } from '../../brands';
import { MenuList } from '../../components/MenuList';
import { PatternlyCard, SearchField, T } from '../../components/ui';
import { useMenu } from '../../shopify/menu';
import { useTheme } from '../../theme/theme';

export default function Shop() {
  const { c } = useTheme();
  const { items } = useMenu();
  const top = useSafeAreaInsets().top;
  const [q, setQ] = useState('');
  return (
    <ScrollView style={{ backgroundColor: c.page }} contentContainerStyle={{ paddingTop: top + 14, paddingHorizontal: 20, paddingBottom: 130 }} keyboardShouldPersistTaps="handled">
      <T display size={40} style={{ lineHeight: 42 }}>Menu</T>
      <View style={{ marginTop: 16, marginBottom: 20 }}>
        <SearchField value={q} onChange={setQ} placeholder="Search the shop" onSubmit={() => router.push(`/search?q=${encodeURIComponent(q)}`)} />
      </View>
      <MenuList items={items} bigCards />
      {brand.showPatternly && <View style={{ marginTop: 26 }}><PatternlyCard title="Stitch wherever you are" /></View>}
    </ScrollView>
  );
}
