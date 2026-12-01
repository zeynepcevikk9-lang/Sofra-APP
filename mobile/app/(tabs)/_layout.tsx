import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';

import { font, usePalette } from '@/src/theme/tokens';

type IconName = keyof typeof Ionicons.glyphMap;
const tabs: { name: string; title: string; icon: IconName; active: IconName }[] = [
  { name: 'index', title: 'Bugün', icon: 'restaurant-outline', active: 'restaurant' },
  { name: 'recipes', title: 'Tarifler', icon: 'book-outline', active: 'book' },
  { name: 'pantry', title: 'Dolabım', icon: 'file-tray-stacked-outline', active: 'file-tray-stacked' },
  { name: 'plan', title: 'Planım', icon: 'calendar-outline', active: 'calendar' },
  { name: 'fit', title: 'Fit', icon: 'leaf-outline', active: 'leaf' },
];

export default function TabLayout() {
  const p = usePalette();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: p.brand,
        tabBarInactiveTintColor: p.inkMuted,
        tabBarLabelStyle: { fontFamily: font.semi, fontSize: 11 },
        tabBarStyle: { backgroundColor: p.surface, borderTopColor: p.line, height: 64, paddingTop: 6, paddingBottom: 8 },
      }}>
      {tabs.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{ title: t.title, tabBarIcon: ({ color, focused, size }) => <Ionicons name={focused ? t.active : t.icon} size={size} color={color as string} /> }}
        />
      ))}
    </Tabs>
  );
}
