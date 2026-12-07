import { Tabs } from 'expo-router/tabs';
import { TabBar } from '../../components/TabBar';
import { useTheme } from '../../theme/theme';

export default function TabsLayout() {
  const { c } = useTheme();
  return (
    <Tabs tabBar={(p) => <TabBar {...p} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.page } }}>
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="account" options={{ title: 'Account' }} />
      <Tabs.Screen name="basket" options={{ title: 'Basket' }} />
      <Tabs.Screen name="shop" options={{ title: 'Menu' }} />
      <Tabs.Screen name="chat" options={{ title: 'Chat' }} />
      {/* Threads stays a screen (Home chips, menu links), but not a tab: Cristian 1 Dec 2026 */}
      <Tabs.Screen name="threads" options={{ title: 'Threads', href: null }} />
    </Tabs>
  );
}
