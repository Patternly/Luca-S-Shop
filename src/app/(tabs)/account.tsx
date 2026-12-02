import { router } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { brand } from '../../brands';
import { Icon, type IconName } from '../../components/Icon';
import { Btn, PatternlyCard, T } from '../../components/ui';
import { useTheme } from '../../theme/theme';

const web = (path: string) => router.push(`/web?url=${encodeURIComponent(path)}`);

export default function Account() {
  const { c, dark, mode, setMode } = useTheme();
  const top = useSafeAreaInsets().top;
  const rows: [IconName, string, () => void][] = [
    ['truck', 'My orders', () => web('/account')],
    ['help', 'Help Center', () => web('/pages/contact')],
    ['doc', 'Blog', () => web('/blogs/cross-stitch-embroidery')],
    ['return', 'Returns', () => web('/policies/refund-policy')],
  ];
  return (
    <ScrollView style={{ backgroundColor: c.page }} contentContainerStyle={{ paddingTop: top + 14, paddingHorizontal: 20, paddingBottom: 130 }}>
      <T display size={40} style={{ lineHeight: 42 }}>Account</T>
      <View style={{ backgroundColor: c.cream, borderRadius: 18, padding: 20, marginTop: 18 }}>
        <T caps color={c.accent}>Your {brand.name} account</T>
        <T heavy size={22} style={{ marginTop: 8, lineHeight: 26 }}>Sign in to see your orders and tracking.</T>
        <Btn label="Sign in" kind="ink" style={{ alignSelf: 'flex-start', marginTop: 16, height: 48 }} onPress={() => web('/account/login')} />
      </View>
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
