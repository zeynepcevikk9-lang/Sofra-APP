import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';

import { font, usePalette } from '@/src/theme/tokens';

type IconName = keyof typeof Ionicons.glyphMap;
// Eski prototipteki alt menü: Ana sayfa · Tarifler · Dolabım · Planım · Profil. Fit, ana sayfadan açılan ayrı ekrandır.
const tabs: { name: string; title: string; icon: IconName; active: IconName }[] = [
  { name: 'index', title: 'Ana sayfa', icon: 'home-outline', active: 'home' },
  { name: 'recipes', title: 'Tarifler', icon: 'reader-outline', active: 'reader' },
  { name: 'pantry', title: 'Dolabım', icon: 'file-tray-stacked-outline', active: 'file-tray-stacked' },
  { name: 'plan', title: 'Planım', icon: 'calendar-outline', active: 'calendar' },
  { name: 'profile', title: 'Profil', icon: 'person-outline', active: 'person' },
];

export default function TabLayout() {
  const p = usePalette();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: p.navActive,
        tabBarInactiveTintColor: p.navInactive,
        tabBarLabelStyle: { fontFamily: font.bold, fontSize: 10.5 },
        tabBarStyle: { backgroundColor: p.navBg, borderTopColor: p.line, borderTopWidth: 1, height: 66, paddingTop: 7, paddingBottom: 9 },
      }}>
      {tabs.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{ title: t.title, tabBarIcon: ({ color, focused, size }) => <Ionicons name={focused ? t.active : t.icon} size={size} color={color as string} /> }}
        />
      ))}
      {/* Fit: alt menüde görünmez, ana sayfadan açılır. (SDK 58'de `href: null` sekmeyi gizleyip ilk sekmeye yönlendirir;
          bu yüzden yalnızca düğmeyi saklıyoruz, rota erişilebilir kalır.) */}
      <Tabs.Screen name="fit" options={{ title: 'Fit', tabBarItemStyle: { display: 'none' } }} />
    </Tabs>
  );
}
