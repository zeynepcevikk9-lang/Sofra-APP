import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';

import { Button, T } from '@/src/components/ui';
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
      <View style={{ gap: 12, padding: 14, borderRadius: radius.xl, borderWidth: 1, borderColor: p.line, backgroundColor: p.surface }}>
        <Pressable onPress={() => router.push({ pathname: '/market', params: { hafta: String(week) } })} accessibilityRole="button" accessibilityLabel={`Market listesi: ${title}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 }}>
          <Ionicons name="cart-outline" size={24} color={p.brand} />
          <View style={{ flex: 1, gap: 2 }}>
            <T v="h3" accessibilityRole="header">{`${week ? 'Market (gelecek hafta)' : 'Market'} · ${title}`}</T>
            <T v="small" muted numberOfLines={1}>
              {left.length ? `${names}${rest > 0 ? ` +${rest}` : ''}` : lines.length ? 'Bitirince aldıkların dolaba girer.' : 'Plandan ya da elle ürün ekle.'}
            </T>
          </View>
          <Ionicons name="chevron-forward" size={20} color={p.inkMuted} />
        </Pressable>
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
