import { Fraunces_800ExtraBold, Fraunces_900Black } from '@expo-google-fonts/fraunces';
import { InterTight_400Regular, InterTight_600SemiBold, InterTight_700Bold, InterTight_800ExtraBold } from '@expo-google-fonts/inter-tight';
import { NunitoSans_400Regular, NunitoSans_700Bold, NunitoSans_800ExtraBold } from '@expo-google-fonts/nunito-sans';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AddedSheet } from '../components/AddedSheet';
import { Loader } from '../components/Loader';
import { AccountProvider } from '../shopify/account';
import { CartProvider } from '../shopify/cart';
import { MenuProvider } from '../shopify/menu';
import { ThemeProvider, useTheme } from '../theme/theme';

function Shell() {
  const { c, dark } = useTheme();
  const [loading, setLoading] = useState(true);
  const done = useCallback(() => setLoading(false), []);
  return (
    <View style={{ flex: 1, backgroundColor: c.page }}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.page }, animation: 'slide_from_right' }} />
      <AddedSheet />
      {loading && <Loader onDone={done} />}
    </View>
  );
}

export default function RootLayout() {
  const [ready] = useFonts({
    Fraunces_800ExtraBold, Fraunces_900Black, NunitoSans_400Regular, NunitoSans_700Bold, NunitoSans_800ExtraBold,
    InterTight_400Regular, InterTight_600SemiBold, InterTight_700Bold, InterTight_800ExtraBold,
  });
  if (!ready) return null;
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <MenuProvider>
          <AccountProvider>
            <CartProvider>
              <Shell />
            </CartProvider>
          </AccountProvider>
        </MenuProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
