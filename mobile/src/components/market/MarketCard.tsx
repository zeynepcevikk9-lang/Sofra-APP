import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';

import { Button, T } from '@/src/components/ui';
import { formatPrice } from '@/src/lib/market';
import { capitalize } from '@/src/lib/recipes';
import { useDefaultWeek, useMarket } from '@/src/lib/useMarket';
import { font, radius, usePalette } from '@/src/theme/tokens';

const SHOWN = 4;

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
    <View style={{ gap: 12, padding: 16, marginBottom: 16, borderRadius: radius.xl + 3, backgroundColor: p.saffronSoft, borderWidth: 2, borderColor: p.saffron }}>
      <Pressable onPress={() => router.push('/market')} accessibilityRole="button" accessibilityLabel={`Market listesi: ${title}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 }}>
        <View style={{ width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: p.saffron }}>
          <Ionicons name="cart" size={26} color={p.saffronOn} />
        </View>
        <View style={{ flex: 1 }}>
          <T v="label" color={p.saffronInk}>
            {week ? 'Market · gelecek hafta' : 'Market'}
          </T>
          <T v="h2" accessibilityRole="header">
            {title}
          </T>
        </View>
        <Ionicons name="chevron-forward" size={22} color={p.saffronInk} />
      </Pressable>
      <View style={{ gap: 4 }}>
        <T v="small" numberOfLines={2}>
          {left.length ? `${names}${rest > 0 ? ` ve ${rest} ürün daha` : ''}` : lines.length ? 'Alışverişi bitirince aldıkların dolabına girer.' : 'Akşamları planla ya da listeye kendin ürün ekle.'}
        </T>
        {basket.known ? (
          <T v="small" color={p.saffronInk} style={{ fontFamily: font.bold }}>
            {`Senin fiyatlarınla tahmini ${formatPrice(basket.total)} TL (${basket.known}/${basket.count} ürün)`}
          </T>
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {lines.length ? (
          <>
            <Button label="Listeyi aç" kind="ghost" onPress={() => router.push('/market')} style={{ flex: 1, paddingHorizontal: 8, backgroundColor: p.surface }} />
            <Button label="Alışverişe başla" kind="accent" onPress={() => router.push({ pathname: '/alisveris', params: { hafta: String(week) } })} style={{ flex: 1.4, paddingHorizontal: 8 }} />
          </>
        ) : (
          <>
            <Button label="Ürün ekle" kind="ghost" onPress={() => router.push('/market')} style={{ flex: 1, paddingHorizontal: 8, backgroundColor: p.surface }} />
            <Button label="Haftamı kur" kind="accent" onPress={() => router.push('/hafta')} style={{ flex: 1.4, paddingHorizontal: 8 }} />
          </>
        )}
      </View>
    </View>
  );
}
