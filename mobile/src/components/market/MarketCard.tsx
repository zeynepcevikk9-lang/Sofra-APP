import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';

import { Emoji, EmojiBadge } from '@/src/components/Emoji';
import { Button, T } from '@/src/components/ui';
import { ingredientEmoji } from '@/src/lib/emoji';
import { formatPrice, pricedNote } from '@/src/lib/market';
import { capitalize } from '@/src/lib/recipes';
import { useDefaultWeek, useMarket } from '@/src/lib/useMarket';
import { font, radius, usePalette } from '@/src/theme/tokens';

const SHOWN = 3;

/** Ana sayfanın market kartı: ne kaldı, kaça, listeye ya da alışverişe tek dokunuş. */
export function MarketCard() {
  const p = usePalette();
  const router = useRouter();
  const week = useDefaultWeek();
  const { lines, left, basket } = useMarket(week);
  const names = left.slice(0, SHOWN).map((line) => capitalize(line.name)).join(', ');
  const rest = left.length - SHOWN;
  const title = left.length ? `${left.length} ürün alınacak` : lines.length ? 'Hepsi sepette' : 'Listen boş';
  return (
    <View style={{ marginTop: 20 }}>
      <View style={{ gap: 12, padding: 14, borderRadius: radius.xl, borderWidth: 1, borderColor: p.tint.leaf.line, backgroundColor: p.tint.leaf.bg }}>
        <Pressable onPress={() => router.push({ pathname: '/market', params: { hafta: String(week) } })} accessibilityRole="button" accessibilityLabel={`Market listesi: ${title}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 }}>
          <EmojiBadge emoji="🛒" size={44} bg={p.surface} />
          <View style={{ flex: 1, gap: 2 }}>
            <T v="h3" accessibilityRole="header">{`${week ? 'Market (gelecek hafta)' : 'Market'} · ${title}`}</T>
            {left.length ? null : (
              <T v="small" muted numberOfLines={1}>
                {lines.length ? 'Bitirince aldıkların dolaba girer.' : 'Plandan ya da elle ürün ekle.'}
              </T>
            )}
          </View>
          <Ionicons name="chevron-forward" size={20} color={p.inkMuted} />
        </Pressable>
        {left.length ? (
          <View accessible accessibilityLabel={`${names}${rest > 0 ? ` ve ${rest} ürün daha` : ''}`} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {left.slice(0, SHOWN).map((line) => (
              <View key={line.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill, backgroundColor: p.surface }}>
                <Emoji size={15}>{ingredientEmoji(line.name)}</Emoji>
                <T v="label">{capitalize(line.name)}</T>
              </View>
            ))}
            {rest > 0 ? (
              <View style={{ justifyContent: 'center', paddingHorizontal: 4 }}>
                <T v="label">+{rest}</T>
              </View>
            ) : null}
          </View>
        ) : null}
        {basket.known ? (
          <T v="small" style={{ fontFamily: font.semi }}>
            {`Tahmini ${formatPrice(basket.total)} TL · ${pricedNote(basket.known, basket.count)}`}
          </T>
        ) : null}
        {lines.length ? (
          <Button label="Alışverişe başla" onPress={() => router.push({ pathname: '/alisveris', params: { hafta: String(week) } })} />
        ) : (
          <Button label="Haftamı kur" onPress={() => router.push('/hafta')} />
        )}
      </View>
    </View>
  );
}
