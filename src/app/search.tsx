import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { FlatList, TextInput, View } from 'react-native';
import { brand } from '../brands';
import { BackBar, Loading, Problem, ProductCard, SearchField, T } from '../components/ui';
import { PRODUCTS_QUERY, SEARCH } from '../shopify/queries';
import type { ProductCard as Card } from '../shopify/types';
import { useShop } from '../shopify/useShop';
import { useTheme } from '../theme/theme';

export default function Search() {
  const params = useLocalSearchParams<{ q?: string; vendor?: string }>();
  const { c } = useTheme();
  const [q, setQ] = useState(params.q ?? '');
  const [ran, setRan] = useState(params.q ?? '');
  const byVendor = !!params.vendor;
  const { data, loading, error, reload } = useShop<{ search?: { nodes: Card[] }; products?: { nodes: Card[] } }>(
    byVendor ? PRODUCTS_QUERY : ran ? SEARCH : null,
    byVendor ? { q: `vendor:'${params.vendor}'`, first: 40 } : { q: ran, first: 40 });
  const list = (data?.search?.nodes ?? data?.products?.nodes ?? []).filter((p) => p && p.id);
  return (
    <View style={{ flex: 1, backgroundColor: c.page }}>
      <FlatList data={list} numColumns={2} keyExtractor={(p) => p.id} initialNumToRender={8} maxToRenderPerBatch={8} windowSize={9}
        columnWrapperStyle={{ gap: 14, paddingHorizontal: 20 }} contentContainerStyle={{ gap: 24, paddingBottom: 60 }} keyboardShouldPersistTaps="handled"
        ListHeaderComponent={<View style={{ paddingBottom: 10 }}>
          <BackBar />
          <View style={{ paddingHorizontal: 20, paddingTop: 8 }}>
            {byVendor ? <T display size={42} style={{ lineHeight: 42, letterSpacing: -1.3 }}>{params.vendor}</T> : (
              <SearchField value={q} onChange={setQ} onSubmit={() => setRan(q)} autoFocus={!q} placeholder="Search the shop" />
            )}
          </View>
          {error ? <Problem text={error} onRetry={reload} /> : null}
        </View>}
        renderItem={({ item }) => <View style={{ flex: 1, maxWidth: '50%' }}><ProductCard p={item} width="100%" /></View>}
        ListFooterComponent={loading ? <Loading /> : undefined} />
    </View>
  );
}
