import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { font, usePalette } from '@/src/theme/tokens';

type IconName = keyof typeof Ionicons.glyphMap;
const tabs: { name: string; title: string; icon: IconName; active: IconName }[] = [
  { name: 'index', title: 'Bugün', icon: 'restaurant-outline', active: 'restaurant' },
  { name: 'tarifler', title: 'Tarifler', icon: 'book-outline', active: 'book' },
  { name: 'dolap', title: 'Dolabım', icon: 'file-tray-stacked-outline', active: 'file-tray-stacked' },
  { name: 'market', title: 'Market', icon: 'cart-outline', active: 'cart' },
  { name: '(plan)', title: 'Planım', icon: 'calendar-outline', active: 'calendar' },
  { name: 'fit', title: 'Fit', icon: 'leaf-outline', active: 'leaf' },
];

export default function TabLayout() {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: p.navActive,
        tabBarInactiveTintColor: p.navInactive,
        tabBarLabelStyle: { fontFamily: font.semi, fontSize: 12, marginTop: 2 },
        // Altı sekme 360 genişlikte 60'ar piksel: yazı sığsın diye yan boşluk yok.
        tabBarItemStyle: { paddingHorizontal: 0 },
        tabBarStyle: { backgroundColor: p.navBg, borderTopColor: p.line, borderTopWidth: 1, height: 72 + insets.bottom, paddingTop: 6, paddingBottom: 8 + insets.bottom },
      }}>
      {tabs.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{ title: t.title, tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? t.active : t.icon} size={24} color={color as string} /> }}
        />
      ))}
    </Tabs>
  );
}
