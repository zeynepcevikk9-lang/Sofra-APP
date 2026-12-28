import { Stack } from 'expo-router';

import { usePalette } from '@/src/theme/tokens';

// "Planım" sekmesi: /hafta, /market ve /gecmis adresleri aynı sekmenin bölümleri.
export const unstable_settings = { initialRouteName: 'hafta' };

export default function PlanLayout() {
  const p = usePalette();
  return <Stack screenOptions={{ headerShown: false, animation: 'none', contentStyle: { backgroundColor: p.bg } }} />;
}
