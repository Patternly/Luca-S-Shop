import { router } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { brand } from '../../brands';
import { Icon, type IconName } from '../../components/Icon';
import { Btn, PatternlyCard, T } from '../../components/ui';
import { accountReady, useAccount } from '../../shopify/account';
import { money } from '../../shopify/client';
import { useTheme } from '../../theme/theme';

const web = (path: string) => router.push(`/web?url=${encodeURIComponent(path)}`);

export default function Account() {
  const { c, dark, mode, setMode } = useTheme();
  const top = useSafeAreaInsets().top;
  const acct = useAccount();
  const rows: [IconName, string, () => void][] = [
    ...(accountReady ? [] : [['truck', 'My orders', () => web('/account')] as [IconName, string, () => void]]),
    ['help', 'Help Center', () => web('/pages/contact')],
    ['doc', 'Blog', () => web('/blogs/cross-stitch-embroidery')],
    ['return', 'Returns', () => web('/policies/refund-policy')],
  ];
  return (
    <ScrollView style={{ backgroundColor: c.page }} contentContainerStyle={{ paddingTop: top + 14, paddingHorizontal: 20, paddingBottom: 130 }}>
      <T display size={40} style={{ lineHeight: 42 }}>Account</T>
      {acct.signedIn ? (
        <>
          <View style={{ backgroundColor: c.cream, borderRadius: 18, padding: 20, marginTop: 18 }}>
            <T caps color={c.accent}>Signed in</T>
            <T heavy size={22} style={{ marginTop: 8, lineHeight: 26 }}>{[acct.customer?.firstName, acct.customer?.lastName].filter(Boolean).join(' ') || 'Welcome back'}</T>
            {!!acct.customer?.email && <T soft size={14.5} style={{ marginTop: 4 }}>{acct.customer.email}</T>}
            <Btn label="Sign out" kind="line" style={{ alignSelf: 'flex-start', marginTop: 16, height: 44 }} onPress={acct.signOut} />
          </View>
          <T heavy size={20} style={{ marginTop: 28 }}>Your orders</T>
          <View style={{ marginTop: 10, borderTopWidth: 1, borderColor: c.line }}>
            {acct.orders === null && <T soft size={14.5} style={{ paddingVertical: 16 }}>Loading your orders</T>}
            {acct.orders?.length === 0 && <T soft size={14.5} style={{ paddingVertical: 16 }}>No orders yet.</T>}
            {acct.orders?.map((o) => (
              <Pressable key={o.id} accessibilityRole="link" disabled={!o.statusPageUrl} onPress={() => o.statusPageUrl && web(o.statusPageUrl)}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 15, borderBottomWidth: 1, borderColor: c.line, backgroundColor: pressed ? c.accentSoft : 'transparent' })}>
                <View style={{ flex: 1 }}>
                  <T bold size={16}>Order {o.name}</T>
                  <T soft size={13.5} style={{ marginTop: 2 }}>{new Date(o.processedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</T>
                </View>
                <T heavy size={15.5}>{o.totalPrice.currencyCode === 'GBP' ? money(o.totalPrice.amount) : `${Number(o.totalPrice.amount).toFixed(2)} ${o.totalPrice.currencyCode}`}</T>
                {!!o.statusPageUrl && <Icon name="right" size={17} color={c.soft} stroke={1.6} />}
              </Pressable>
            ))}
          </View>
          {/* Apple asks every app with accounts to let people start deleting their account from inside the app. */}
          <Pressable accessibilityRole="link" onPress={() => web('/pages/contact')} style={{ paddingVertical: 14 }}>
            <T bold size={14.5} color={c.accent}>Delete my account</T>
            <T soft size={13} style={{ marginTop: 2 }}>Opens our contact form. Ask us to delete your account and we will confirm by email.</T>
          </Pressable>
        </>
      ) : (
        <View style={{ backgroundColor: c.cream, borderRadius: 18, padding: 20, marginTop: 18 }}>
          <T caps color={c.accent}>Your {brand.name} account</T>
          <T heavy size={22} style={{ marginTop: 8, lineHeight: 26 }}>Sign in to see your orders and tracking.</T>
          <Btn label="Sign in" kind="ink" busy={acct.busy} style={{ alignSelf: 'flex-start', marginTop: 16, height: 48 }} onPress={() => (accountReady ? acct.signIn() : web('/account/login'))} />
          {!!acct.error && <T size={13.5} color={c.accent} style={{ marginTop: 10 }}>{acct.error}</T>}
        </View>
      )}
      <View style={{ marginTop: 24, borderTopWidth: 1, borderColor: c.line }}>
        {rows.map(([icon, label, go]) => (
          <Pressable key={label} accessibilityRole="link" onPress={go} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 17, borderBottomWidth: 1, borderColor: c.line, backgroundColor: pressed ? c.accentSoft : 'transparent' })}>
            <Icon name={icon} color={c.ink} size={21} stroke={1.6} /><T bold size={16.5} style={{ flex: 1 }}>{label}</T><Icon name="right" size={17} color={c.soft} stroke={1.6} />
          </Pressable>
        ))}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, borderBottomWidth: 1, borderColor: c.line }}>
          <Icon name={dark ? 'moon' : 'sun'} color={c.ink} size={21} stroke={1.6} />
          <T bold size={16.5} style={{ flex: 1 }}>Look</T>
          <View style={{ flexDirection: 'row', borderWidth: 1, borderColor: c.line2, borderRadius: 99, padding: 3 }}>
            {(['day', 'night', 'auto'] as const).map((m) => (
              <Pressable key={m} onPress={() => setMode(m)} style={{ height: 32, paddingHorizontal: 13, borderRadius: 99, justifyContent: 'center', backgroundColor: mode === m ? c.ink : 'transparent' }}>
                <T bold size={13} color={mode === m ? c.page : c.soft}>{m === 'auto' ? 'Phone' : m[0].toUpperCase() + m.slice(1)}</T>
              </Pressable>
            ))}
          </View>
        </View>
      </View>
      {brand.showPatternly && <View style={{ marginTop: 28 }}><PatternlyCard title="Turn a photo into a chart" /></View>}
    </ScrollView>
  );
}
