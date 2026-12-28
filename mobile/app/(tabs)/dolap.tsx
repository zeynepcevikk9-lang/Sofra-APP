import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AisleTitle, Field, SearchField, Segmented, TextButton, Toast } from '@/src/components/parts';
import type { ToastState } from '@/src/components/parts';
import { Screen } from '@/src/components/Screen';
import { Sheet } from '@/src/components/Sheet';
import { Button, Card, Chip, SectionRow, Skeleton, T } from '@/src/components/ui';
import { findIngredient } from '@/src/engine';
import type { PantryItem, StockState } from '@/src/engine';
import { fromKey } from '@/src/lib/dates';
import { expiringSoon, expiryText, groupByAisle, inDays, parseDate, readNote, suggestIngredients } from '@/src/lib/pantry';
import { capitalize } from '@/src/lib/recipes';
import { appScreenMetadata } from '@/src/seo/config';
import { useStore } from '@/src/state/store';
import { font, usePalette } from '@/src/theme/tokens';

export function generateMetadata() {
  return appScreenMetadata('Dolabım', 'Evdeki malzemeleri kaydet; öneriler sana göre şekillensin.');
}

const STATE_LABEL: Record<StockState, string> = { available: 'Var', low: 'Azaldı', finished: 'Bitti' };
const STATES = (['available', 'low', 'finished'] as const).map((value) => ({ value, label: STATE_LABEL[value] }));
const NEXT: Record<StockState, StockState> = { available: 'low', low: 'finished', finished: 'available' };
const COMMON = ['yumurta', 'süt', 'ekmek', 'yoğurt', 'beyaz peynir', 'domates', 'soğan', 'patates', 'sivri biber', 'salatalık', 'limon', 'sarımsak', 'havuç', 'maydanoz', 'tereyağı', 'kıyma', 'tavuk göğsü', 'makarna', 'pirinç', 'bulgur', 'kırmızı mercimek'];

export default function Pantry() {
  const { ready } = useStore();
  return ready ? (
    <PantryList />
  ) : (
    <Screen>
      <T v="title" accessibilityRole="header" style={{ marginBottom: 20 }}>
        Dolabım
      </T>
      <Skeleton heights={[52, 120, 24, 60, 60]} />
    </Screen>
  );
}

function PantryList() {
  const p = usePalette();
  const router = useRouter();
  const s = useStore();
  const [text, setText] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState>(null);
  const hideToast = useCallback(() => setToast(null), []);

  const note = readNote(text);
  const soon = expiringSoon(s.pantry);
  const groups = groupByAisle(s.pantry);
  // Hızlı ekleme listesi ekrana gelince sabitlenir; dokundukça ürünler yer değiştirip yanlış dokunuşa yol açmasın.
  const names = useRef<string[]>([]);
  useEffect(() => {
    names.current = s.pantry.map((item) => item.name);
  }, [s.pantry]);
  const [quick, setQuick] = useState(() => ({ grid: !s.pantry.length, names: COMMON.filter((name) => !s.pantry.some((item) => item.name === name)) }));
  useFocusEffect(
    useCallback(
      () => () => setQuick({ grid: !names.current.length, names: COMMON.filter((name) => !names.current.includes(name)) }),
      [],
    ),
  );
  const toggleQuick = (name: string) => {
    const item = s.pantry.find((entry) => entry.name === name);
    if (item) remove(item); // miktar ve tarih kaybolmasın diye “Geri al” çıkar
    else s.addPantry(name);
  };
  const current = s.pantry.find((item) => item.id === selected);

  const add = (name: string) => {
    const clean = findIngredient(name)?.name ?? name.trim().toLocaleLowerCase('tr-TR');
    if (!clean) return;
    const old = s.pantry.find((item) => item.name === clean);
    if (old) s.updatePantry(old.id, old.state === 'finished' ? { state: 'available', quantity: '', expiry: '' } : { state: 'available' });
    else s.addPantry(clean);
    setText('');
    setToast({ text: old ? `${capitalize(clean)} zaten dolabındaydı, “Var” yapıldı.` : `${capitalize(clean)} eklendi.` });
  };
  const confirmNote = () => {
    if (!note) return;
    s.applyNote(note.items);
    setText(note.unparsed_text);
    setToast({ text: `${note.items.length} ürün işlendi.` });
  };
  const remove = (item: PantryItem) => {
    s.removePantry(item.id);
    setSelected(null);
    setToast({
      text: `${capitalize(item.name)} silindi.`,
      action: 'Geri al',
      onAction: () => {
        s.addPantry(item.name, item.quantity, item.expiry);
        s.applyNote([{ canonical_name: item.name, display_name: item.name, emoji: '', quantity_text: null, stock_state: item.state }]);
      },
    });
  };

  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <Screen>
        <T v="title" accessibilityRole="header" style={{ marginBottom: 14 }}>
          Dolabım
        </T>
        <SearchField icon="add" value={text} onChangeText={setText} placeholder="Evde ne var?" returnKeyType="done" submitBehavior="submit" onSubmitEditing={() => (note ? confirmNote() : add(text))} />
        {note ? (
          <Card tone="soft" style={{ marginTop: 12, gap: 6 }}>
            <T style={{ fontFamily: font.semi }}>Şunu anladım</T>
            {note.items.map((item) => (
              <View key={item.canonical_name} style={{ flexDirection: 'row', gap: 10 }}>
                <T style={{ flex: 1 }}>
                  {capitalize(item.display_name)}
                  {item.quantity_text ? <T muted>{`  ${item.quantity_text}`}</T> : null}
                </T>
                <T color={item.stock_state === 'available' ? p.brandDark : p.accentInk} style={{ fontFamily: font.semi }}>
                  {STATE_LABEL[item.stock_state]}
                </T>
              </View>
            ))}
            {note.unparsed_text ? (
              <T v="small" muted>
                Anlayamadım: {note.unparsed_text}
              </T>
            ) : null}
            <Button label="Doğru, dolaba işle" onPress={confirmNote} style={{ marginTop: 6 }} />
          </Card>
        ) : text.trim() ? (
          <View style={{ marginTop: 4 }}>
            {[...suggestIngredients(text).map((item) => item.name), ...(findIngredient(text) ? [] : [text.trim()])].map((name) => (
              <TextButton key={name} icon="add" label={capitalize(name)} onPress={() => add(name)} style={{ alignSelf: 'stretch', paddingLeft: 16 }} />
            ))}
          </View>
        ) : (
          <>
            <T v="small" muted style={{ marginTop: 8 }}>
              Cümleyle de olur: “6 yumurta aldım, peynir azaldı”
            </T>
            {quick.grid ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', margin: -4, marginTop: 12 }}>
                {quick.names.slice(0, 16).map((name) => (
                  <View key={name} style={{ width: '25%', padding: 4 }}>
                    <Quick name={name} tall on={s.pantry.some((item) => item.name === name)} onPress={() => toggleQuick(name)} />
                  </View>
                ))}
              </View>
            ) : quick.names.length ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ marginHorizontal: -20, marginTop: 14, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
                {quick.names.map((name) => (
                  <Quick key={name} name={name} on={s.pantry.some((item) => item.name === name)} onPress={() => toggleQuick(name)} />
                ))}
              </ScrollView>
            ) : null}
          </>
        )}

        {quick.grid && !text ? (
          <T muted style={{ marginTop: 24 }}>
            Hepsini yazman gerekmez. Aklına gelen birkaç ürün, önerileri evdekilere yaklaştırmaya yeter. Yazmadıklarını “yok” saymayız.
          </T>
        ) : null}

        {soon.length ? (
          <>
            <SectionRow title="Yakında bitecekler" />
            <Card tone="terra" style={{ paddingVertical: 6 }}>
              {soon.map((item) => (
                <Pressable key={item.id} onPress={() => setSelected(item.id)} accessibilityRole="button" style={({ pressed }) => [styles.soon, { opacity: pressed ? 0.6 : 1 }]}>
                  <T style={{ flex: 1, fontFamily: font.semi }}>{capitalize(item.name)}</T>
                  <T v="small" color={p.accentInk}>
                    {expiryText(item.expiry)}
                  </T>
                </Pressable>
              ))}
            </Card>
          </>
        ) : null}

        {groups.map((group) => (
          <View key={group.key}>
            <AisleTitle>{group.label}</AisleTitle>
            {group.items.map((item, i) => (
              <Row key={item.id} item={item} first={!i} onOpen={() => setSelected(item.id)} onCycle={() => s.updatePantry(item.id, item.state === 'finished' ? { state: 'available', quantity: '', expiry: '' } : { state: NEXT[item.state] })} />
            ))}
          </View>
        ))}

        {s.pantry.length ? <Button label="Bunlarla ne pişer?" icon="restaurant-outline" kind="soft" style={{ marginTop: 32 }} onPress={() => router.push('/tarifler?filtre=dolap')} /> : null}
      </Screen>
      <Toast toast={toast} onHide={hideToast} />
      <Sheet visible={!!current} onClose={() => setSelected(null)} title={current ? capitalize(current.name) : ''}>
        {current ? <ItemDetails key={current.id} item={current} onChange={(patch) => s.updatePantry(current.id, patch)} onRemove={() => remove(current)} onDone={() => setSelected(null)} onSearch={() => router.push(`/tarifler?q=${encodeURIComponent(current.name)}`)} /> : null}
      </Sheet>
    </View>
  );
}

/** Tek dokunuşla ekle, bir daha dokununca geri al. */
function Quick({ name, on, tall, onPress }: { name: string; on: boolean; tall?: boolean; onPress: () => void }) {
  const p = usePalette();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      aria-checked={on}
      accessibilityLabel={capitalize(name)}
      style={({ pressed }) => [tall ? styles.tile : styles.quick, { backgroundColor: on ? p.brandSoft : p.surface, borderColor: on ? p.brand : p.chipBorder, opacity: pressed ? 0.6 : 1 }]}>
      <T style={tall ? { fontSize: 26, lineHeight: 34 } : { fontSize: 18, lineHeight: 24 }}>{findIngredient(name)?.emoji}</T>
      <T numberOfLines={2} style={{ fontFamily: font.medium, fontSize: tall ? 13 : 15, lineHeight: tall ? 16 : 20, textAlign: 'center' }}>
        {capitalize(name)}
      </T>
      {on ? <Ionicons name="checkmark-circle" size={18} color={p.brand} style={tall ? { position: 'absolute', top: 5, right: 5 } : undefined} /> : null}
    </Pressable>
  );
}

function Row({ item, first, onOpen, onCycle }: { item: PantryItem; first: boolean; onOpen: () => void; onCycle: () => void }) {
  const p = usePalette();
  const details = [item.quantity, item.expiry && item.state !== 'finished' && expiryText(item.expiry)].filter(Boolean).join(' · ');
  const [bg, fg] = item.state === 'available' ? [p.brandSoft, p.brandDark] : item.state === 'low' ? [p.accentSoft, p.accentInk] : [p.surfaceAlt, p.inkMuted];
  return (
    <View style={[styles.row, !first && { borderTopWidth: 1, borderTopColor: p.line }]}>
      <Pressable onPress={onOpen} accessibilityRole="button" accessibilityHint="Miktar ve tarih" style={({ pressed }) => [styles.rowMain, { opacity: pressed ? 0.6 : 1 }]}>
        <T style={{ fontFamily: font.semi, color: item.state === 'finished' ? p.inkMuted : p.ink }}>{capitalize(item.name)}</T>
        {details ? (
          <T v="small" muted>
            {details}
          </T>
        ) : null}
      </Pressable>
      <Pressable onPress={onCycle} accessibilityRole="button" accessibilityLabel={`${capitalize(item.name)}: ${STATE_LABEL[item.state]}. ${STATE_LABEL[NEXT[item.state]]} yap`} style={({ pressed }) => [styles.state, { backgroundColor: bg, opacity: pressed ? 0.6 : 1 }]}>
        <T style={{ fontFamily: font.semi, fontSize: 14, lineHeight: 20, color: fg }}>{STATE_LABEL[item.state]}</T>
      </Pressable>
    </View>
  );
}

function ItemDetails({ item, onChange, onRemove, onDone, onSearch }: { item: PantryItem; onChange: (patch: Partial<Pick<PantryItem, 'quantity' | 'state' | 'expiry'>>) => void; onRemove: () => void; onDone: () => void; onSearch: () => void }) {
  const [typing, setTyping] = useState(false);
  const [date, setDate] = useState('');
  const parsed = parseDate(date);
  const quick = [
    { label: '2 gün', key: inDays(2) },
    { label: '1 hafta', key: inDays(7) },
  ];
  const custom = !!item.expiry && !quick.some((choice) => choice.key === item.expiry);
  const pick = (expiry: string) => {
    setTyping(false);
    setDate('');
    onChange({ expiry });
  };
  return (
    <View style={{ gap: 18, paddingTop: 4 }}>
      <Segmented label="Durum" options={STATES} value={item.state} onChange={(state) => onChange({ state })} />
      <Field label="Ne kadar? (isteğe bağlı)" value={item.quantity} onChangeText={(quantity) => onChange({ quantity })} placeholder="2 adet, yarım paket" />
      <View style={{ gap: 8 }}>
        <T style={{ fontFamily: font.medium, fontSize: 14, lineHeight: 19 }}>Son kullanma (isteğe bağlı)</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {quick.map((choice) => (
            <Chip key={choice.label} label={choice.label} selected={item.expiry === choice.key} onPress={() => pick(item.expiry === choice.key ? '' : choice.key)} />
          ))}
          <Chip label={custom ? `${fromKey(item.expiry).toLocaleDateString('tr-TR')}` : 'Tarih gir'} icon="calendar-outline" selected={custom || typing} onPress={() => setTyping(!typing)} />
          {custom ? <Chip label="Kaldır" icon="close" onPress={() => pick('')} /> : null}
        </View>
        {typing ? (
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
            <Field accessibilityLabel="Son kullanma tarihi" value={date} onChangeText={setDate} placeholder="15.01.2027" keyboardType="numbers-and-punctuation" hint={date.length > 4 && !parsed ? 'Gün.ay.yıl olarak yaz, örneğin 15.01.2027' : undefined} onSubmitEditing={() => parsed && pick(parsed)} style={{ flex: 1 }} />
            <Button label="Kaydet" kind="soft" disabled={!parsed} onPress={() => parsed && pick(parsed)} />
          </View>
        ) : null}
      </View>
      <Button label="Tamam" onPress={onDone} />
      <View>
        <TextButton
          icon="restaurant-outline"
          label={`${capitalize(item.name)} geçen tarifler`}
          onPress={() => {
            onDone();
            onSearch();
          }}
        />
        <TextButton icon="trash-outline" tone="danger" label="Dolaptan sil" onPress={onRemove} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { height: 88, alignItems: 'center', justifyContent: 'center', gap: 2, borderRadius: 18, borderWidth: 1, paddingHorizontal: 4 },
  quick: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1 },
  soon: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60 },
  rowMain: { flex: 1, minHeight: 60, justifyContent: 'center', paddingVertical: 8 },
  state: { minWidth: 76, minHeight: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 },
});
