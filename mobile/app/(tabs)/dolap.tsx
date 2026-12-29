import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { CookResults, PantryMenu } from '@/src/components/pantry/CookResults';
import { DatePrompt } from '@/src/components/pantry/Expiry';
import { ItemSheet, STATE_LABEL } from '@/src/components/pantry/ItemSheet';
import { QuickAdd } from '@/src/components/pantry/QuickAdd';
import { DishRow } from '@/src/components/MenuCard';
import { RescueStrip, Shelves } from '@/src/components/pantry/Shelves';
import { SearchField, Segmented, TextButton, Toast } from '@/src/components/parts';
import type { ToastState } from '@/src/components/parts';
import { Screen } from '@/src/components/Screen';
import { QtyEditor } from '@/src/components/QtyEditor';
import { Sheet } from '@/src/components/Sheet';
import { Button, Card, Chip, IconButton, ScreenHead, Skeleton, T } from '@/src/components/ui';
import { cookIdeas, findIngredient, rescueIdeas } from '@/src/engine';
import type { PantryItem, Rescue } from '@/src/engine';
import { COMMON, readNote, suggestIngredients } from '@/src/lib/pantry';
import { capitalize } from '@/src/lib/recipes';
import { appScreenMetadata } from '@/src/seo/config';
import { useSpeech } from '@/src/lib/speech';
import { useStore } from '@/src/state/store';
import { font, radius, usePalette } from '@/src/theme/tokens';

export function generateMetadata() {
  return appScreenMetadata('Dolabım', 'Evdeki malzemeleri kaydet; öneriler sana göre şekillensin.');
}

export default function Pantry() {
  const { ready } = useStore();
  return ready ? (
    <PantryList />
  ) : (
    <Screen>
      <ScreenHead title="Dolabım" />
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
  // "Dolabımdan bul" girişi doğrudan "Ne pişer?" görünümünü açar.
  const { gorunum } = useLocalSearchParams<{ gorunum?: string }>();
  useFocusEffect(
    useCallback(() => {
      if (gorunum !== 'pisir') return;
      setView('cook');
      router.setParams({ gorunum: undefined });
    }, [gorunum, router]),
  );
  const [dating, setDating] = useState<string | null>(null); // tarihi sorulan yeni ürün
  const [picking, setPicking] = useState(false);
  const [counting, setCounting] = useState<string | null>(null); // kutudan yalnız miktarı değiştirilen
  const [saving, setSaving] = useState<Rescue | null>(null); // uyarı şeridinden seçilen ürün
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
    setCounting(null);
    if (beforeEdit.current !== s.pantry) done('Ürün güncellendi.', beforeEdit.current);
  };
  const toggleQuick = (name: string) => {
    const item = s.pantry.find((entry) => entry.name === name);
    if (item) remove(item);
    else {
      s.addPantry(name);
      setDating(name);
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
    setDating(clean);
    done(old ? `${capitalize(clean)} zaten dolabındaydı, “Var” yapıldı.` : `${capitalize(clean)} eklendi.`);
  };
  const confirmNote = () => {
    if (!note) return;
    s.applyNote(note.items);
    if (note.items.length === 1 && note.items[0].stock_state === 'available') setDating(note.items[0].canonical_name);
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
  const counted = s.pantry.find((item) => item.id === counting);
  const count = (item: PantryItem) => {
    beforeEdit.current = s.pantry;
    setCounting(item.id);
  };
  const goRecipe = (id: string) => router.push(`/recipe/${id}`);
  const current = s.pantry.find((item) => item.id === selected);
  const tap = (item: PantryItem) => (picking ? setPicked(chosen.includes(item.name) ? chosen.filter((name) => name !== item.name) : [...chosen, item.name]) : open(item));

  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <Screen>
        <ScreenHead title="Dolabım" sub={empty ? 'Evde ne var?' : `${s.pantry.filter((item) => item.state !== 'finished').length} ürün · ${ideas.ready.length} tarif hemen yapılır`} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <SearchField icon="add" value={text} onChangeText={setText} placeholder={speech.listening ? 'Dinliyorum…' : 'Ne aldın, ne bitti?'} returnKeyType="done" submitBehavior="submit" onSubmitEditing={() => (note ? confirmNote() : add(text))} />
          </View>
          {speech.available ? <IconButton icon={speech.listening ? 'stop' : 'mic'} label={speech.listening ? 'Dinlemeyi durdur' : 'Sesle not al'} tone="soft" onPress={speech.toggle} style={{ width: 52, height: 52, borderRadius: radius.md }} /> : null}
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
                  Cümleyle de yazabilirsin:
                </T>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {EXAMPLES.map((example) => (
                    <Chip key={example} label={`“${example}”`} onPress={() => setText(example)} />
                  ))}
                </View>
              </View>
            ) : null}
            {quick.grid && quick.names.length ? (
              <View style={{ marginTop: 12 }}>
                <QuickAdd names={quick.names.slice(0, 16)} wrap onToggle={toggleQuick} />
              </View>
            ) : null}
          </>
        )}

        {dating && !text ? (
          <View style={{ marginTop: 12 }}>
            <DatePrompt name={dating} onClose={() => setDating(null)} />
          </View>
        ) : null}

        {empty && !text ? (
          <T muted style={{ marginTop: 20 }}>
            Yazmadıklarını “yok” saymayız.
          </T>
        ) : null}

        {rescue.length && !text ? <RescueStrip list={rescue} onPick={setSaving} /> : null}

        {!empty ? (
          <View style={{ marginTop: 16 }}>
            <Segmented label="Görünüm" options={VIEWS} value={view} onChange={(next) => (setView(next), setPicking(false))} />
            {view === 'shelves' ? (
              <>
                <View style={{ height: 12 }} />
                <Shelves pantry={s.pantry} picking={picking} picked={chosen} onPress={tap} onQuantity={count} />
                <TextButton icon={picking ? 'close' : 'checkmark-done'} label={picking ? 'Vazgeç' : 'Malzeme seç, ne pişer bak'} onPress={() => (setPicking(!picking), setPicked([]))} style={{ marginTop: 8 }} />
                {quick.names.length && !picking ? (
                  <View style={{ marginTop: 16, gap: 8 }}>
                    <T v="h2" accessibilityRole="header">
                      Hızlı ekle
                    </T>
                    <QuickAdd names={quick.names.slice(0, 12)} onToggle={toggleQuick} />
                  </View>
                ) : null}
              </>
            ) : (
              <>
                {!chosen.length ? <PantryMenu context={context} onRecipe={goRecipe} onSaved={(undo) => setToast({ text: 'Bu akşamın menüsü planlandı.', action: 'Geri al', onAction: undo })} /> : <View style={{ height: 8 }} />}
                <CookResults ideas={ideas} picked={chosen} onRecipe={goRecipe} onAdd={addToMarket} onClear={() => setPicked([])} />
              </>
            )}
          </View>
        ) : null}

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
      <Sheet visible={!!saving} onClose={() => setSaving(null)} title={saving ? `${capitalize(saving.item.name)} ile` : ''}>
        {saving ? (
          <View style={{ gap: 8 }}>
            {saving.recipes.map(({ recipe, missing }) => (
              <DishRow
                key={recipe.id}
                recipe={recipe}
                note={missing.length ? `Eksik: ${missing.slice(0, 3).join(', ')}` : 'Hepsi dolabında görünüyor'}
                hint="Tarifi açar"
                onPress={() => (setSaving(null), goRecipe(recipe.id))}
              />
            ))}
            {!saving.recipes.length ? <T muted>{saving.kind === 'expired' ? 'Kullanmadan önce kontrol et. Tarihi geçen ürüne tarif önermiyoruz.' : 'Buna uyan tarif bulamadık.'}</T> : null}
            <Button
              label="Ürünü düzenle"
              kind="soft"
              onPress={() => {
                setSaving(null);
                open(saving.item);
              }}
            />
          </View>
        ) : null}
      </Sheet>
      <Sheet visible={!!counted} onClose={close} title={counted ? `${capitalize(counted.name)}: ne kadar?` : ''} footer={<Button label="Tamam" onPress={close} />}>
        {counted ? <QtyEditor key={counted.id} name={counted.name} value={counted.quantity} onChange={(quantity) => s.updatePantry(counted.id, { quantity })} /> : null}
      </Sheet>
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

const styles = StyleSheet.create({
  pickBar: { borderTopWidth: 1, padding: 12, alignItems: 'center' },
});
