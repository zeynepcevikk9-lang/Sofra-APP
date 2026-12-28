import { Ionicons } from '@expo/vector-icons';
import { usePathname, useRouter } from 'expo-router';
import { Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { T } from '@/src/components/ui';
import { clock, useTimers, where } from '@/src/state/timers';
import { font, radius, usePalette } from '@/src/theme/tokens';

/** Pişirme ekranı dışındayken çalışan zamanlayıcıyı gösterir; dokununca pişirmeye döner. */
export function TimerPill() {
  const { timers, now } = useTimers();
  const router = useRouter();
  const path = usePathname();
  const insets = useSafeAreaInsets();
  const p = usePalette();
  if (!timers.length || path === '/pisir') return null;
  // Dolan süre öne çıkar; yoksa en önce dolacak olan.
  const timer = [...timers].sort((a, b) => a.endsAt - b.endsAt)[0];
  const over = timer.endsAt <= now;
  const fg = over ? p.brandInk : p.brandDark;
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/pisir', params: { id: timer.recipeId } })}
      accessibilityRole="button"
      accessibilityLabel={`${over ? 'Süre doldu' : 'Zamanlayıcı çalışıyor'}: ${where(timer, '')}. Pişirmeye dön`}
      style={{ position: 'absolute', alignSelf: 'center', bottom: insets.bottom + 88, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, maxWidth: '92%', paddingHorizontal: 18, borderRadius: radius.pill, borderWidth: 1, borderColor: p.brand, backgroundColor: over ? p.accentInk : p.brandSoft }}>
      <Ionicons name={over ? 'alarm' : 'timer-outline'} size={20} color={fg} />
      <T numberOfLines={1} color={fg} style={{ fontFamily: font.bold, fontSize: 15, flexShrink: 1 }}>
        {over ? 'Süre doldu · Pişirmeye dön' : `${clock(timer.endsAt - now)} · Pişirmeye dön`}
      </T>
    </Pressable>
  );
}
