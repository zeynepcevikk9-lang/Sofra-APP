import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { parsePantryNote, type ParsedItem } from '@/src/engine/ingest';
import { Screen } from '@/src/components/Screen';
import { Button, Card, Empty, ScreenHead, SectionRow, T, WhiteButton } from '@/src/components/ui';
import { StockState } from '@/src/lib/recipes';
import { appScreenMetadata } from '@/src/seo/config';
import { useStore } from '@/src/state/store';
import { font, radius, usePalette } from '@/src/theme/tokens';

export function generateMetadata() {
  return appScreenMetadata('Dolabım', 'Evdeki malzemeleri kaydet; öneriler sana göre şekillensin.');
}

const STATE_LABEL: Record<StockState, string> = { available: 'Var', low: 'Azaldı', finished: 'Bitti' };

export default function Pantry() {
  const p = usePalette();
  const s = useStore();
  const [name, setName] = useState('');
  const [qty, setQty] = useState('');
  const [exp, setExp] = useState('');
  const [noting, setNoting] = useState(false);
  const [note, setNote] = useState('');
  const [preview, setPreview] = useState<{ items: ParsedItem[]; unparsed_text: string } | null>(null);

  const field = { fontFamily: font.medium, fontSize: 14, color: p.ink, backgroundColor: p.surface, borderWidth: 1, borderColor: p.line, borderRadius: 12, paddingHorizontal: 13, height: 46, outlineStyle: 'none' as never };

  const add = () => {
    if (!name.trim()) return;
    s.addItem(name, qty, exp);
    setName('');
    setQty('');
    setExp('');
  };

  const parse = () => setPreview(parsePantryNote(note));
  const confirm = () => {
    if (!preview) return;
    s.applyNote(preview.items);
    setPreview(null);
    setNote('');
    setNoting(false);
  };

  return (
    <Screen>
      <ScreenHead eyebrow="Kolayca hatırla" title="Dolabım" sub="Eksiksiz doldurmak zorunda değilsin. Bildiklerini eklemen yeterli." />

      <Card tone="soft" style={{ borderRadius: 18, padding: 18, marginBottom: 22 }}>
        <T v="h3" style={{ marginBottom: 6 }}>Bir şey mi aldın? 🌿</T>
        <T v="small" color={p.subtitle} style={{ marginBottom: 12, lineHeight: 19 }}>
          “6 yumurta aldım, peynir azaldı” gibi doğal cümlelerle dolabını güncelle. Kaydetmeden önce ne anladığımızı gösteririz.
        </T>
        {!noting ? (
          <WhiteButton label="✎ Dolabıma not al" onPress={() => setNoting(true)} />
        ) : (
          <View style={{ gap: 10 }}>
            <TextInput value={note} onChangeText={(v) => { setNote(v); setPreview(null); }} placeholder="örn. 6 yumurta aldım, peynir azaldı" placeholderTextColor={p.eyebrow} accessibilityLabel="Dolap notu" multiline style={[field, { height: 78, paddingTop: 12, textAlignVertical: 'top' }]} />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button label="Ne anladığına bak" onPress={parse} style={{ flex: 1, height: 42 }} />
              <WhiteButton label="Vazgeç" onPress={() => { setNoting(false); setPreview(null); setNote(''); }} style={{ alignSelf: 'center' }} />
            </View>
            {preview ? (
              preview.items.length ? (
                <View style={{ gap: 8, marginTop: 4 }}>
                  <T v="tiny" color={p.eyebrow}>BUNLARI ANLADIM — ONAYLARSAN DOLABA İŞLERİM</T>
                  {preview.items.map((it) => (
                    <View key={it.canonical_name} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: p.surface, borderRadius: 12, borderWidth: 1, borderColor: p.line, padding: 10 }}>
                      <Text style={{ fontSize: 20 }}>{it.emoji}</Text>
                      <View style={{ flex: 1 }}>
                        <T v="small" style={{ fontFamily: font.heavy }}>{it.display_name.charAt(0).toLocaleUpperCase("tr-TR") + it.display_name.slice(1)}</T>
                        <T v="tiny" color={p.inkMuted} style={{ fontFamily: font.medium }}>{it.quantity_text ?? 'Miktar belirtilmedi'}</T>
                      </View>
                      <Text style={{ fontFamily: font.heavy, fontSize: 11, color: it.stock_state === 'low' ? p.accent : p.brand }}>{it.stock_state === 'low' ? 'Azaldı' : it.stock_state === 'finished' ? 'Bitti' : 'Var'}</Text>
                    </View>
                  ))}
                  {preview.unparsed_text ? <T v="tiny" color={p.inkMuted} style={{ fontFamily: font.medium }}>Anlayamadıklarım: {preview.unparsed_text}</T> : null}
                  <Button label="Onayla ve dolaba ekle" onPress={confirm} style={{ height: 42 }} />
                </View>
              ) : (
                <T v="small" color={p.inkMuted}>Bilinen bir ürün bulamadım. Aşağıdan elle ekleyebilirsin.</T>
              )
            ) : null}
          </View>
        )}
      </Card>

      <SectionRow title="Eklediklerin" right={s.pantry.length ? `${s.pantry.length} ürün` : undefined} />
      <View style={{ gap: 9 }}>
        {s.pantry.length === 0 ? (
          <Empty icon="file-tray-stacked-outline" title="Henüz ürün yok" text="Aşağıdan ekle, bir not yaz ya da örnek bir dolapla dene.">
            <WhiteButton label="Örnek dolap yükle" onPress={s.loadDemoPantry} style={{ marginTop: 6 }} />
          </Empty>
        ) : (
          <>
            {s.pantry.map((i) => (
              <View key={i.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: p.surface, paddingVertical: 13, paddingHorizontal: 12, borderWidth: 1, borderColor: p.line, borderRadius: 13 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: font.heavy, fontSize: 13, color: p.ink, textDecorationLine: i.stock_state === 'finished' ? 'line-through' : 'none', opacity: i.stock_state === 'finished' ? 0.5 : 1 }}>{i.display_name}</Text>
                  <Text style={{ fontFamily: font.medium, fontSize: 10.5, color: p.inkMuted, marginTop: 2 }}>
                    {[i.quantity, i.expiry_date ? `SKT ${i.expiry_date}` : ''].filter(Boolean).join(' · ') || 'Miktar belirtilmedi'}
                  </Text>
                </View>
                <Pressable onPress={() => s.cycleStock(i.id)} accessibilityRole="button" accessibilityLabel={`${i.display_name} durumunu değiştir`} style={{ borderRadius: 99, paddingHorizontal: 11, paddingVertical: 6, backgroundColor: i.stock_state === 'available' ? p.brandSoft : i.stock_state === 'low' ? p.accentSoft : p.surfaceAlt }}>
                  <Text style={{ fontFamily: font.heavy, fontSize: 10.5, color: i.stock_state === 'available' ? p.brandDark : i.stock_state === 'low' ? p.accent : p.chipText }}>{STATE_LABEL[i.stock_state]}</Text>
                </Pressable>
                <Pressable onPress={() => s.removeItem(i.id)} accessibilityLabel={`${i.display_name} sil`} hitSlop={10}>
                  <Ionicons name="close" size={18} color={p.inkMuted} />
                </Pressable>
              </View>
            ))}
            <WhiteButton label="Dolabı temizle" onPress={s.clearPantry} style={{ marginTop: 6 }} />
          </>
        )}
      </View>

      <SectionRow title="Hızlı ekle" />
      <View style={{ gap: 9 }}>
        <View style={{ flexDirection: 'row', gap: 7 }}>
          <TextInput value={name} onChangeText={setName} onSubmitEditing={add} placeholder="Ürün adı (örn. yumurta)" placeholderTextColor={p.eyebrow} accessibilityLabel="Ürün adı" style={[field, { flex: 1 }]} />
          <Pressable onPress={add} accessibilityRole="button" accessibilityLabel="Dolaba ekle" style={{ width: 46, height: 46, borderRadius: 12, backgroundColor: p.brand, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="add" size={22} color={p.brandInk} />
          </Pressable>
        </View>
        <View style={{ flexDirection: 'row', gap: 7 }}>
          <TextInput value={qty} onChangeText={setQty} placeholder="Miktar (6 adet)" placeholderTextColor={p.eyebrow} accessibilityLabel="Miktar" style={[field, { flex: 1, borderRadius: radius.md - 2 }]} />
          <TextInput value={exp} onChangeText={setExp} placeholder="SKT (GGGG-AA-GG)" placeholderTextColor={p.eyebrow} accessibilityLabel="Son kullanma tarihi" style={[field, { flex: 1 }]} />
        </View>
        <T v="tiny" color={p.inkMuted} style={{ fontFamily: font.medium }}>Miktar ve son kullanma tarihi isteğe bağlı. Eklemediğin ürünü “yok” saymayız.</T>
      </View>
    </Screen>
  );
}
