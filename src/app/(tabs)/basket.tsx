import { showTitle } from '../../brands';
import { img } from '../../shopify/img';
import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { ScrollView, View } from 'react-native';
import { openCheckout, preloadCheckout } from '../../shopify/checkout';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TAB_H } from '../../components/TabBar';
import { Btn, FreeBar, Qty, T } from '../../components/ui';
import { useAccount } from '../../shopify/account';
import { useCart } from '../../shopify/cart';
import { shop } from '../../shopify/client';
import { CART_IDENTIFY } from '../../shopify/queries';
import { money } from '../../shopify/client';
import { useTheme } from '../../theme/theme';

/** Basket = the Shopify cart. Checkout opens Shopify's own checkout (payments, discounts, shipping as on the website). */
export default function Basket() {
  const { c } = useTheme();
  const { cart, setQty, busy, error, refresh } = useCart();
  const account = useAccount();
  // Signed-in customers get a checkout that already knows them; any problem here just opens the normal checkout.
  const checkout = async () => {
    if (!cart) return;
    let url = cart.checkoutUrl;
    try {
      const token = await account.token();
      if (token) {
        const r = await shop<{ cartBuyerIdentityUpdate: { cart: { checkoutUrl: string } | null } }>(CART_IDENTIFY, { id: cart.id, token });
        url = r.cartBuyerIdentityUpdate.cart?.checkoutUrl ?? url;
      }
    } catch { /* guest checkout */ }
    openCheckout(url, refresh);
  };
  const { top, bottom } = useSafeAreaInsets();
  // The checkout strip sits directly on top of the tab bar, each with its own hairline.
  const above = bottom + TAB_H;
  const lines = cart?.lines.nodes ?? [];
  const sub = Number(cart?.cost.subtotalAmount.amount ?? 0);
  // While the basket is open, get checkout ready so it opens straight away.
  const url = cart?.totalQuantity ? cart.checkoutUrl : null;
  useFocusEffect(useCallback(() => { if (url) preloadCheckout(url); }, [url, cart?.totalQuantity]));
  return (
    <View style={{ flex: 1, backgroundColor: c.page }}>
      <ScrollView contentContainerStyle={{ paddingTop: top + 14, paddingHorizontal: 20, paddingBottom: above + 110 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}>
          <T display size={40} style={{ lineHeight: 42 }}>Basket</T>
          {lines.length > 0 && <T size={15} color={c.soft}>{cart?.totalQuantity} {cart?.totalQuantity === 1 ? 'item' : 'items'}</T>}
        </View>
        {lines.length === 0 ? (
          <View style={{ paddingVertical: 60, gap: 8 }}>
            <T heavy size={22}>Your basket is empty</T>
            <T color={c.soft} style={{ marginBottom: 14 }}>Pick a kit or some threads and they will wait here.</T>
            <Btn label="Start shopping" icon="right" style={{ alignSelf: 'flex-start' }} onPress={() => router.navigate('/shop')} />
          </View>
        ) : <View style={{ marginTop: 14, borderTopWidth: 1, borderColor: c.line }}>
          <FreeBar subtotal={sub} />
          {lines.map((l) => (
            <View key={l.id} style={{ flexDirection: 'row', gap: 14, alignItems: 'center', paddingVertical: 16, borderBottomWidth: 1, borderColor: c.line }}>
              {l.merchandise.image ? <Image source={img(l.merchandise.image.url, 76)} style={{ width: 76, height: 76, borderRadius: 12, backgroundColor: '#fff' }} contentFit="contain" /> : <View style={{ width: 76, height: 76, borderRadius: 12, backgroundColor: c.tint }} />}
              <View style={{ flex: 1 }}>
                <T bold size={15} numberOfLines={2} style={{ lineHeight: 19, letterSpacing: -0.15 }}>{showTitle(l.merchandise.product)}</T>
                {l.merchandise.title !== 'Default Title' && <T size={13} color={c.soft} style={{ marginTop: 2 }}>{l.merchandise.title}</T>}
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 }}>
                  <Qty small value={l.quantity} onChange={(n) => setQty(l.id, n)} />
                  <T heavy size={16}>{money(l.cost.totalAmount.amount)}</T>
                </View>
              </View>
            </View>
          ))}
          {error ? <T color={c.sale} bold style={{ marginTop: 12 }}>{error}</T> : null}
        </View>}
      </ScrollView>
      {lines.length > 0 && cart && (
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: above, backgroundColor: c.bar, borderTopWidth: 1, borderColor: c.line, paddingHorizontal: 20, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1 }}><T caps soft size={10.5}>Subtotal</T><T heavy size={22} style={{ letterSpacing: -0.4, marginTop: 2 }}>{money(sub)}</T></View>
          <Btn label="Checkout" icon="right" busy={busy} onPress={checkout} />
        </View>
      )}
    </View>
  );
}
