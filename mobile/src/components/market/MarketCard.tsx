import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';

import { Emoji } from '@/src/components/Emoji';
import { Button, T } from '@/src/components/ui';
import { ingredientEmoji } from '@/src/lib/emoji';
import { formatPrice } from '@/src/lib/market';
import { capitalize } from '@/src/lib/recipes';
import { useDefaultWeek, useMarket } from '@/src/lib/useMarket';
import { radius, usePalette } from '@/src/theme/tokens';

const SHOWN = 2;

/** Ana sayfanın market kartı: kaç ürün kaldı, ilk ikisi, senin fiyatlarınla tutar. */
export function MarketCard() {
  const p = usePalette();
  const router = useRouter();
  const week = useDefaultWeek();
  const { lines, left, basket } = useMarket(week);
  const names = left.slice(0, SHOWN).map((line) => capitalize(line.name)).join(', ');
  const rest = left.length - SHOWN;
  const title = left.length ? `${left.length} ürün alınacak` : lines.length ? 'Hepsi sepette' : 'Listen boş';
  const total = basket.known ? `Tahmini ${formatPrice(basket.total)} TL · ${basket.known}/${basket.count} ürünün fiyatı yazılı` : '';
  return (
    <View style={{ gap: 12, padding: 16, borderRadius: radius.xl, borderWidth: 1, borderColor: p.line }}>
      <Pressable
        onPress={() => router.push({ pathname: '/market', params: { hafta: String(week) } })}
        accessibilityRole="link"
        accessibilityLabel={[`${week ? 'Market, gelecek hafta' : 'Market'}: ${title}`, names, rest > 0 ? `ve ${rest} ürün daha` : '', total].filter(Boolean).join(', ')}
        style={({ pressed }) => ({ gap: 12, minHeight: 44, justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
          <T v="h2" accessibilityRole="header">
            {week ? 'Gelecek hafta market' : 'Market'}
          </T>
          <T v="small" muted>
            {title}
          </T>
        </View>
        {left.length ? (
          <View style={{ flexDirection: 'row', gap: 16 }}>
            {left.slice(0, SHOWN).map((line) => (
              <View key={line.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 }}>
                <Emoji size={22}>{ingredientEmoji(line.name)}</Emoji>
                <T v="label" numberOfLines={1} style={{ flexShrink: 1 }}>
                  {capitalize(line.name)}
                </T>
              </View>
            ))}
          </View>
        ) : null}
        {total ? <T v="small" muted>{total}</T> : null}
      </Pressable>
      <Button
        kind="soft"
        label={lines.length ? 'Alışverişe başla' : 'Haftamı kur'}
        onPress={() => (lines.length ? router.push({ pathname: '/alisveris', params: { hafta: String(week) } }) : router.push('/hafta'))}
      />
    </View>
  );
}
