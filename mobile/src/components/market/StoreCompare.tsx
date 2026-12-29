import { View } from 'react-native';

import { TextButton } from '@/src/components/parts';
import { T } from '@/src/components/ui';
import { STALE_DAYS } from '@/src/engine';
import type { StoreComparison } from '@/src/engine';
import { formatPrice, openPriceComparison } from '@/src/lib/market';
import { capitalize } from '@/src/lib/recipes';
import { font, radius, usePalette } from '@/src/theme/tokens';

/** Listedekilerin marketlere göre dökümü; yalnız kullanıcının yazdığı fiyatlar. Dış bağlantı yalnız açar, veri çekmez. */
export function StoreCompare({ data }: { data: StoreComparison }) {
  const p = usePalette();
  const { stores, common, count } = data;
  const stale = stores.some((row) => row.stale);
  const line = (label: string, total: number, note: string) => (
    <View key={label} accessible accessibilityLabel={`${label}: ${formatPrice(total)} TL, ${note}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 36 }}>
      <T style={{ fontFamily: font.semi, width: 72 }} numberOfLines={1}>
        {label}
      </T>
      <T v="small" muted style={{ flex: 1 }}>
        {note}
      </T>
      <T style={{ fontFamily: font.bold }}>{formatPrice(total)} TL</T>
    </View>
  );
  const old = (n: number) => (n ? `${n} fiyat eski` : '');
  return (
    <View style={{ marginTop: 20, padding: 16, gap: 4, borderRadius: radius.xl, borderWidth: 1, borderColor: p.line }}>
      <T v="h3" accessibilityRole="header">
        Marketlere göre
      </T>
      {!stores.length ? (
        <T v="small" muted>
          Bir ürüne dokunup hangi markette kaç lira olduğunu yazınca burada görünür.
        </T>
      ) : null}
      {stores.map((row) => line(row.label, row.total, [`${row.known}/${count} ürünün fiyatı var`, old(row.stale)].filter(Boolean).join(' · ')))}
      {common ? (
        <View style={{ marginTop: 8, paddingTop: 10, gap: 4, borderTopWidth: 1, borderTopColor: p.line }}>
          <T v="label">
            Ortak {common.names.length} ürün{common.unsized ? '' : ', aynı miktar'}
          </T>
          <T v="small" muted>
            {common.names.map(capitalize).join(', ')}
            {common.unsized ? `. ${common.unsized} üründe paket boyu yazılmadı; aynı paket sayıldı.` : ''}
          </T>
          {common.totals.map((row) => line(row.label, row.total, old(row.stale)))}
        </View>
      ) : null}
      {stores.length ? (
        <T v="tiny" muted style={{ marginTop: 4 }}>
          {stores.length > 1 ? (common ? 'Üstteki toplamlar farklı ürünleri kapsar; karşılaştırma yalnız ortak ürünlerde. ' : 'Ortak ürün olmadığından toplamlar karşılaştırılamaz. ') : ''}
          Senin yazdığın fiyatlar{stale ? `; ${STALE_DAYS} günden eskiler “eski” sayılır` : ''}.
        </T>
      ) : null}
      <TextButton icon="open-outline" label="marketfiyati.org.tr’de güncel fiyata bak" onPress={openPriceComparison} />
    </View>
  );
}
