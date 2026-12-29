import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, View } from 'react-native';

import { Emoji } from '@/src/components/Emoji';
import { T } from '@/src/components/ui';
import { cookIdeas } from '@/src/engine';
import { ingredientEmoji } from '@/src/lib/emoji';
import { expiringSoon, expiryText } from '@/src/lib/pantry';
import { capitalize } from '@/src/lib/recipes';
import { useStore } from '@/src/state/store';
import { radius, usePalette } from '@/src/theme/tokens';

/** Ana sayfanın dolap satırı: evdekiler, hemen pişen tarif sayısı ve tarihi yaklaşan ürün. */
export function PantryHub() {
  const p = usePalette();
  const router = useRouter();
  const s = useStore();
  const stocked = s.pantry.filter((item) => item.state !== 'finished');
  const ready = useMemo(() => cookIdeas(s.menuContext).ready.length, [s.menuContext]);
  const soon = expiringSoon(s.pantry);
  const low = stocked.find((item) => item.state === 'low');
  const alert = soon.length
    ? `${capitalize(soon[0].name)}: ${expiryText(soon[0].expiry).replace(/^./, (first) => first.toLocaleLowerCase('tr-TR'))}${soon.length > 1 ? ` · +${soon.length - 1}` : ''}`
    : low
      ? `${capitalize(low.name)} azaldı`
      : '';
  const count = !stocked.length ? 'Evde olanları ekle' : ready ? `${ready} tarif hemen yapılır` : `${stocked.length} ürün`;
  return (
    <Pressable
      onPress={() => router.push('/dolap')}
      accessibilityRole="link"
      accessibilityLabel={['Dolabım', count, alert].filter(Boolean).join(', ')}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 72, padding: 16, borderRadius: radius.xl, borderWidth: 1, borderColor: p.line, opacity: pressed ? 0.7 : 1 })}>
      <View style={{ flex: 1, gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <T v="h2" accessibilityRole="header" style={{ marginRight: 4 }}>
            Dolabım
          </T>
          {stocked.slice(0, 6).map((item) => (
            <Emoji key={item.id} size={20}>
              {ingredientEmoji(item.name)}
            </Emoji>
          ))}
        </View>
        <T v="small" muted numberOfLines={1}>
          {count}
        </T>
        {alert ? (
          <T v="label" color={p.accentInk} numberOfLines={1}>
            {alert}
          </T>
        ) : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color={p.inkMuted} />
    </Pressable>
  );
}
