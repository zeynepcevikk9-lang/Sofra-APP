import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { Screen } from '@/src/components/Screen';
import { Button, Card, Chip, Empty, T } from '@/src/components/ui';
import { StockState } from '@/src/lib/recipes';
import { appScreenMetadata } from '@/src/seo/config';
import { useStore } from '@/src/state/store';
import { font, radius, usePalette } from '@/src/theme/tokens';

const STATE_LABEL: Record<StockState, string> = { available: 'Var', low: 'Azaldı', finished: 'Bitti' };

export function generateMetadata() {
  return appScreenMetadata('Dolabım', 'Evdeki malzemeleri kaydet; öneriler sana göre şekillensin.');
}

export default function Pantry() {
  const p = usePalette();
  const s = useStore();
  const [name, setName] = useState('');
  const [qty, setQty] = useState('');
  const [exp, setExp] = useState('');

  const field = { fontFamily: font.medium, fontSize: 15, color: p.ink, backgroundColor: p.surface, borderWidth: 1, borderColor: p.line, borderRadius: radius.md, paddingHorizontal: 14, height: 46, outlineStyle: 'none' as any };

  const add = () => {
    if (!name.trim()) return;
    s.addItem(name, qty, exp);
    setName('');
    setQty('');
    setExp('');
  };

  return (
    <Screen>
      <T v="title">Dolabım</T>
      <T v="body" muted style={{ marginTop: 4 }}>
        Evde olanları ekle. Son kullanma tarihi zorunlu değil; eklemediğin ürünü “yok” saymayız.
      </T>

      <Card style={{ marginTop: 16, gap: 10 }}>
        <TextInput value={name} onChangeText={setName} onSubmitEditing={add} placeholder="Ürün adı (örn. yumurta)" placeholderTextColor={p.inkMuted} accessibilityLabel="Ürün adı" style={field} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <TextInput value={qty} onChangeText={setQty} placeholder="Miktar (6 adet)" placeholderTextColor={p.inkMuted} accessibilityLabel="Miktar" style={[field, { flex: 1 }]} />
          <TextInput value={exp} onChangeText={setExp} placeholder="SKT (GGGG-AA-GG)" placeholderTextColor={p.inkMuted} accessibilityLabel="Son kullanma tarihi" style={[field, { flex: 1 }]} />
        </View>
        <Button label="Dolaba ekle" icon="add" onPress={add} />
      </Card>

      <View style={{ marginTop: 20, gap: 10 }}>
        {s.pantry.length === 0 ? (
          <Empty icon="file-tray-stacked-outline" title="Henüz ürün yok" text="Yukarıdan ekle ya da örnek bir dolapla dene.">
            <Button label="Örnek dolap yükle" kind="ghost" onPress={s.loadDemoPantry} style={{ marginTop: 6 }} />
          </Empty>
        ) : (
          <>
            {s.pantry.map((i) => (
              <Card key={i.id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <T v="body" style={{ fontFamily: font.bold, textDecorationLine: i.stock_state === 'finished' ? 'line-through' : 'none', opacity: i.stock_state === 'finished' ? 0.5 : 1 }}>
                    {i.display_name}
                  </T>
                  <T v="small" muted>
                    {[i.quantity, i.expiry_date ? `SKT ${i.expiry_date}` : ''].filter(Boolean).join(' · ') || 'Miktar belirtilmedi'}
                  </T>
                </View>
                <Chip label={STATE_LABEL[i.stock_state]} tone={i.stock_state === 'available' ? 'ok' : i.stock_state === 'low' ? 'warn' : 'neutral'} onPress={() => s.cycleStock(i.id)} />
                <Pressable onPress={() => s.removeItem(i.id)} accessibilityLabel={`${i.display_name} sil`} hitSlop={10}>
                  <Ionicons name="close" size={20} color={p.inkMuted} />
                </Pressable>
              </Card>
            ))}
            <Button label="Dolabı temizle" kind="ghost" onPress={s.clearPantry} style={{ marginTop: 8 }} />
          </>
        )}
      </View>
    </Screen>
  );
}
