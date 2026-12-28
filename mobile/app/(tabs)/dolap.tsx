import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { CookResults, PantryMenu } from '@/src/components/pantry/CookResults';
import { ItemSheet, STATE_LABEL } from '@/src/components/pantry/ItemSheet';
import { RescueStrip, Shelves } from '@/src/components/pantry/Shelves';
import { SearchField, Segmented, TextButton, Toast } from '@/src/components/parts';
import type { ToastState } from '@/src/components/parts';
import { Screen } from '@/src/components/Screen';
import { Sheet } from '@/src/components/Sheet';
import { Button, Card, Chip, IconButton, SectionRow, Skeleton, T } from '@/src/components/ui';
import { cookIdeas, findIngredient, rescueIdeas } from '@/src/engine';
import type { PantryItem } from '@/src/engine';
import { readNote, suggestIngredients } from '@/src/lib/pantry';
import { capitalize } from '@/src/lib/recipes';
import { appScreenMetadata } from '@/src/seo/config';
import { useSpeech } from '@/src/lib/speech';
import { useStore } from '@/src/state/store';
import { font, usePalette } from '@/src/theme/tokens';

export function generateMetadata() {
  return appScreenMetadata('Dolabım', 'Evdeki malzemeleri kaydet; öneriler sana göre şekillensin.');
}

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

const EXAMPLES = ['6 yumurta aldım, peynir azaldı', '1 kg domates ve süt aldım', 'yoğurt bitti'];
const VIEWS = [{ value: 'shelves', label: 'Raflar' }, { value: 'cook', label: 'Ne pişer?' }] as const;

function PantryList() {
  const p = usePalette();
  const router = useRouter();
  const s = useStore();
  const [text, setText] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [view, setView] = useState<'shelves' | 'cook'>('shelves');
  const [picking, setPicking] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [toast, setToast] = useState<ToastState>(null);
  const hideToast = useCallback(() => setToast(null), []);
  const speech = useSpeech(setText, (message) => setToast({ text: message }));
  const beforeEdit = useRef<PantryItem[]>(s.pantry);

  const note = readNote(text);
  const context = s.menuContext;
  const rescue = useMemo(() => rescueIdeas(context), [context]);
  const chosen = useMemo(() => picked.filter((name) => s.pantry.some((item) => item.name === name && item.state !== 'finished')), [picked, s.pantry]);
  const ideas = useMemo(() => cookIdeas(context, chosen), [context, chosen]);
  const empty = !s.pantry.length;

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

  /** Her dolap değişikliği geri alınabilir. */
  const done = (message: string, before: PantryItem[] = s.pantry) => setToast({ text: message, action: 'Geri al', onAction: () => s.restorePantry(before) });
  const open = (item: PantryItem) => {
    beforeEdit.current = s.pantry;
    setSelected(item.id);
  };
  const close = () => {
    setSelected(null);
    if (beforeEdit.current !== s.pantry) done('Ürün güncellendi.', beforeEdit.current);
  };
  const toggleQuick = (name: string) => {
    const item = s.pantry.find((entry) => entry.name === name);
    if (item) remove(item);
    else {
      s.addPantry(name);
      done(`${capitalize(name)} eklendi.`);
    }
  };
  const add = (name: string) => {
    const clean = findIngredient(name)?.name ?? name.trim().toLocaleLowerCase('tr-TR');
    if (!clean) return;
    const old = s.pantry.find((item) => item.name === clean);
    if (old) s.updatePantry(old.id, old.state === 'finished' ? { state: 'available', quantity: '', expiry: '' } : { state: 'available' });
    else s.addPantry(clean);
    setText('');
    done(old ? `${capitalize(clean)} zaten dolabındaydı, “Var” yapıldı.` : `${capitalize(clean)} eklendi.`);
  };
  const confirmNote = () => {
    if (!note) return;
    s.applyNote(note.items);
    setText(note.unparsed_text);
    done(`${note.items.length} ürün işlendi.`);
  };
  const remove = (item: PantryItem) => {
    s.removePantry(item.id);
    setSelected(null);
    done(`${capitalize(item.name)} silindi.`);
  };
  const addToMarket = (name: string) => {
    const before = s.extras;
    s.addExtra(name);
    setToast({ text: `${capitalize(name)} market listesine eklendi.`, action: 'Geri al', onAction: () => s.restoreExtras(before) });
  };
  const goRecipe = (id: string) => router.push(`/recipe/${id}`);
  const current = s.pantry.find((item) => item.id === selected);
  const tap = (item: PantryItem) => (picking ? setPicked(chosen.includes(item.name) ? chosen.filter((name) => name !== item.name) : [...chosen, item.name]) : open(item));

  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <Screen>
        <T v="title" accessibilityRole="header">
          Dolabım
        </T>
        <T muted style={{ marginBottom: 14 }}>
          {empty ? 'Evde olanı söyle, ne pişeceğini gör.' : `${s.pantry.filter((item) => item.state !== 'finished').length} ürün · ${ideas.ready.length} tarif hemen yapılır`}
        </T>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <SearchField icon="add" value={text} onChangeText={setText} placeholder={speech.listening ? 'Dinliyorum…' : 'Ne aldın, ne bitti?'} returnKeyType="done" submitBehavior="submit" onSubmitEditing={() => (note ? confirmNote() : add(text))} />
          </View>
          {speech.available ? <IconButton icon={speech.listening ? 'stop' : 'mic'} label={speech.listening ? 'Dinlemeyi durdur' : 'Sesle not al'} tone="soft" onPress={speech.toggle} style={{ width: 52, height: 52, borderRadius: 18 }} /> : null}
        </View>
        {speech.listening ? (
          <T v="small" muted style={{ marginTop: 6 }}>
            Sesi tarayıcın yazıya çevirir. Onaylamadan dolaba işlenmez.
          </T>
        ) : null}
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
            {empty ? (
              <View style={{ marginTop: 12, gap: 8 }}>
                <T v="small" muted>
                  Cümleyle yazabilirsin. Denemek için dokun:
                </T>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {EXAMPLES.map((example) => (
                    <Chip key={example} label={`“${example}”`} onPress={() => setText(example)} />
                  ))}
                </View>
              </View>
            ) : null}
            {quick.grid ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', margin: -4, marginTop: 12 }}>
                {quick.names.slice(0, 16).map((name) => (
                  <View key={name} style={{ width: '25%', padding: 4 }}>
                    <Quick name={name} tall on={s.pantry.some((item) => item.name === name)} onPress={() => toggleQuick(name)} />
                  </View>
                ))}
              </View>
            ) : quick.names.length ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ marginHorizontal: -20, marginTop: 10, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
                {quick.names.map((name) => (
                  <Quick key={name} name={name} on={s.pantry.some((item) => item.name === name)} onPress={() => toggleQuick(name)} />
                ))}
              </ScrollView>
            ) : null}
          </>
        )}

        {empty && !text ? (
          <T muted style={{ marginTop: 20 }}>
            Hepsini yazman gerekmez. Birkaç ürün yeter; yazmadıklarını “yok” saymayız.
          </T>
        ) : null}

        {rescue.length ? (
          <>
            <SectionRow title="Önce bunu kullan" />
            <RescueStrip list={rescue} onItem={open} onRecipe={goRecipe} />
          </>
        ) : null}

        {!empty ? (
          <View style={{ marginTop: 24 }}>
            <Segmented label="Görünüm" options={VIEWS} value={view} onChange={(next) => (setView(next), setPicking(false))} />
            {view === 'shelves' ? (
              <>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 6 }}>
                  <T v="small" muted style={{ flex: 1 }}>
                    {picking ? 'Kullanmak istediklerine dokun.' : 'Düzenlemek için ürüne dokun.'}
                  </T>
                  <TextButton icon={picking ? 'close' : 'checkmark-done'} label={picking ? 'Vazgeç' : 'Malzeme seç'} onPress={() => (setPicking(!picking), setPicked([]))} />
                </View>
                <Shelves pantry={s.pantry} picking={picking} picked={chosen} onPress={tap} />
              </>
            ) : (
              <>
                {!chosen.length ? <PantryMenu context={context} onRecipe={goRecipe} onSaved={(undo) => setToast({ text: 'Bu akşamın menüsü planlandı.', action: 'Geri al', onAction: undo })} /> : <View style={{ height: 8 }} />}
                <CookResults ideas={ideas} picked={chosen} onRecipe={goRecipe} onAdd={addToMarket} onClear={() => setPicked([])} />
              </>
            )}
          </View>
        ) : null}

        <Card tone="terra" onPress={() => router.push('/misafir')} style={{ marginTop: 28, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <T style={{ fontSize: 30, lineHeight: 38 }}>🍽️</T>
          <View style={{ flex: 1 }}>
            <T v="h3">Misafirin mi var?</T>
            <T v="small" muted>
              Çorbadan tatlıya sofra, alışveriş ve hazırlık saati.
            </T>
          </View>
          <Ionicons name="chevron-forward" size={20} color={p.accentInk} />
        </Card>
      </Screen>
      {picking && chosen.length ? (
        <View style={[styles.pickBar, { backgroundColor: p.surface, borderTopColor: p.line }]}>
          <Button
            label={`${chosen.length} malzemeyle ne pişer?`}
            icon="restaurant-outline"
            onPress={() => {
              setPicking(false);
              setView('cook');
            }}
            style={{ width: '100%', maxWidth: 488 }}
          />
        </View>
      ) : null}
      <Toast toast={toast} onHide={hideToast} />
      <Sheet visible={!!current} onClose={close} title={current ? capitalize(current.name) : ''}>
        {current ? (
          <ItemSheet
            key={current.id}
            item={current}
            onChange={(patch) => s.updatePantry(current.id, patch)}
            onRemove={() => remove(current)}
            onDone={close}
            onRecipes={() => {
              close();
              setPicked([current.name]);
              setView('cook');
            }}
          />
        ) : null}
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

const styles = StyleSheet.create({
  tile: { height: 88, alignItems: 'center', justifyContent: 'center', gap: 2, borderRadius: 18, borderWidth: 1, paddingHorizontal: 4 },
  quick: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1 },
  pickBar: { borderTopWidth: 1, padding: 12, alignItems: 'center' },
});
