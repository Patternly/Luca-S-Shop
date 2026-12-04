import { img } from '../shopify/img';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { View } from 'react-native';
import { useCart } from '../shopify/cart';
import { useTheme } from '../theme/theme';
import { Icon } from './Icon';
import { Btn, FreeBar, Sheet, T } from './ui';

/** "Added to your basket" bottom sheet with the free-delivery bar (website: LoveCrafts-style pop-up). */
export function AddedSheet() {
  const { lastAdded, clearLastAdded, cart } = useCart();
  const { c } = useTheme();
  const sub = Number(cart?.cost.subtotalAmount.amount ?? 0);
  return (
    <Sheet open={!!lastAdded} onClose={clearLastAdded}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Icon name="check" color={c.green} size={22} stroke={2.2} />
        <T heavy size={22} style={{ flex: 1 }}>Added to your basket</T>
      </View>
      {lastAdded && (
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center', borderTopWidth: 1, borderBottomWidth: 1, borderColor: c.line, paddingVertical: 14, marginTop: 14 }}>
          {lastAdded.image ? <Image source={img(lastAdded.image, 72)} style={{ width: 72, height: 72, borderRadius: 12, backgroundColor: '#fff' }} contentFit="contain" />
            : <View style={{ width: 72, height: 72, borderRadius: 12, backgroundColor: lastAdded.colour ?? c.tint }} />}
          <View style={{ flex: 1 }}>
            <T bold size={15}>{lastAdded.title}</T>
            <T size={13} color={c.soft} style={{ marginTop: 3 }}>{lastAdded.sub}</T>
          </View>
        </View>
      )}
      <View style={{ marginTop: 12 }}><FreeBar subtotal={sub} /></View>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
        <Btn label="Keep shopping" kind="line" style={{ flex: 1 }} onPress={clearLastAdded} />
        <Btn label="View basket" style={{ flex: 1 }} onPress={() => { clearLastAdded(); router.navigate('/basket'); }} />
      </View>
    </Sheet>
  );
}
