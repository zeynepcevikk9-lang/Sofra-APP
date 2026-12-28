import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, TextInput, TextInputProps, View } from 'react-native';

import { Field, Notice, TextButton } from '@/src/components/parts';
import { Screen } from '@/src/components/Screen';
import { Sheet } from '@/src/components/Sheet';
import { BackLink, Button, Chip, IconButton, SectionRow, Skeleton, Stepper, T } from '@/src/components/ui';
import { OWN_ROLES, splitRecipeText } from '@/src/engine';
import type { OwnRecipe, Role } from '@/src/engine';
import { setOwnPhoto, useOwnPhoto } from '@/src/lib/ownPhotos';
import { ROLE_LABEL } from '@/src/lib/recipes';
import { appScreenMetadata } from '@/src/seo/config';
import { useStore } from '@/src/state/store';
import { font, radius, usePalette } from '@/src/theme/tokens';

export function generateMetadata() {
  return appScreenMetadata('Tarif yaz', 'Kendi tarifini ekle ya da düzenle.');
}

export default function WriteRecipe() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const { ready, ownRecipes } = useStore();
  const old = ownRecipes.find((recipe) => recipe.id === id);
  return (
    <Screen>
      <BackLink label="Geri" onPress={() => (router.canGoBack() ? router.back() : router.replace('/tarifler'))} />
      <T v="title" accessibilityRole="header" style={{ marginBottom: 16 }}>
        {old ? 'Tarifi düzenle' : 'Kendi tarifim'}
      </T>
      {ready ? <Form key={old?.id ?? 'yeni'} old={old} /> : <Skeleton heights={[52, 52, 120, 120]} />}
    </Screen>
  );
}

type Row = { key: number; quantity: string; name: string };
type Step = { key: number; text: string };
let nextKey = 0;
const row = (quantity = '', name = ''): Row => ({ key: nextKey++, quantity, name });
const step = (text = ''): Step => ({ key: nextKey++, text });

function Form({ old }: { old?: OwnRecipe }) {
  const router = useRouter();
  const s = useStore();
  const [id] = useState(() => old?.id ?? `own_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`);
  const [title, setTitle] = useState(old?.title ?? '');
  const [role, setRole] = useState<Role>(old?.role ?? 'ana');
  const [servings, setServings] = useState(old?.servings ?? 4);
  const [mins, setMins] = useState(String(old?.mins ?? 30));
  const [rows, setRows] = useState<Row[]>(() => (old ? old.ingredients.map(([q, n]) => row(q, n)) : [row(), row()]));
  const [steps, setSteps] = useState<Step[]>(() => (old ? old.instructions.map((text) => step(text)) : [step()]));
  const saved = useOwnPhoto(id);
  const [picked, setPicked] = useState<string | null | undefined>(undefined); // undefined: değişmedi, null: kaldırılacak
  const photo = picked === undefined ? saved : picked;
  const [pasting, setPasting] = useState(false);
  const [pasted, setPasted] = useState('');
  const [split, setSplit] = useState<string[] | null>(null); // ayırmadan sonra yerleşmeyen satırlar
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const change = <X extends { key: number }>(list: X[], key: number, patch: Partial<X>) => list.map((item) => (item.key === key ? { ...item, ...patch } : item));

  const apply = () => {
    const found = splitRecipeText(pasted);
    if (!found.ingredients.length && !found.instructions.length) {
      setSplit(found.skipped);
      setError('Metinden malzeme ya da adım ayıramadık. “Malzemeler” ve “Yapılışı” başlıklarını ekleyip yeniden dene.');
      setPasting(false);
      return;
    }
    if (found.title) setTitle(found.title);
    if (found.servings) setServings(Math.min(found.servings, 12));
    if (found.mins) setMins(String(found.mins));
    if (found.ingredients.length) setRows(found.ingredients.map(([q, n]) => row(q, n)));
    if (found.instructions.length) setSteps(found.instructions.map((text) => step(text)));
    setSplit(found.skipped);
    setError('');
    setPasting(false);
  };

  const pick = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
      if (!result.canceled) setPicked(result.assets[0].uri);
    } catch {
      setError('Fotoğraf seçilemedi.');
    }
  };

  const save = async () => {
    const recipe: OwnRecipe = {
      id,
      title,
      role,
      servings,
      mins: Number(mins),
      ingredients: rows.map((r) => [r.quantity, r.name]),
      instructions: steps.map((x) => x.text),
    };
    if (!title.trim()) return setError('Tarifin adını yaz.');
    if (!rows.some((r) => r.name.trim())) return setError('En az bir malzeme yaz.');
    if (!steps.some((x) => x.text.trim())) return setError('En az bir adım yaz.');
    if (!(Number(mins) >= 1 && Number(mins) <= 1440)) return setError('Süreyi dakika olarak yaz.');
    setBusy(true);
    if (!s.saveOwnRecipe(recipe)) return setBusy(false);
    if (picked !== undefined) {
      try {
        await setOwnPhoto(id, picked);
      } catch {
        setError('Tarif kaydedildi ama fotoğraf saklanamadı (yer kalmamış olabilir). Fotoğrafı kaldırıp yeniden kaydedebilirsin.');
        return setBusy(false);
      }
    }
    router.replace({ pathname: '/tarifim', params: { id } });
  };

  return (
    <View style={{ gap: 14 }}>
      <Button label="Tarif metni yapıştır" icon="clipboard-outline" kind="soft" onPress={() => setPasting(true)} />
      {split ? (
        <Notice icon="eye-outline">
          {`Metni ayırdık, henüz kaydetmedik. Malzemeleri ve adımları kontrol et.${split.length ? ` Yerleştirmediğimiz satırlar: ${split.join(' / ')}` : ''}`}
        </Notice>
      ) : null}
      <Field label="Tarifin adı" value={title} onChangeText={setTitle} maxLength={80} placeholder="Anneannemin köftesi" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {OWN_ROLES.map((key) => (
          <Chip key={key} label={ROLE_LABEL[key]} selected={role === key} onPress={() => setRole(key)} />
        ))}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <T>Kaç kişilik?</T>
        <Stepper label="Kişi sayısı" value={servings} min={1} max={12} onChange={setServings} />
      </View>
      <Field label="Süre (dakika)" value={mins} onChangeText={(value) => setMins(value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" />

      <SectionRow title="Malzemeler" />
      {rows.map((item, i) => (
        <View key={item.key} style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <Input accessibilityLabel={`${i + 1}. malzemenin miktarı`} value={item.quantity} onChangeText={(quantity) => setRows((now) => change(now, item.key, { quantity }))} placeholder="Miktar" maxLength={40} style={{ width: 112 }} />
          <Input accessibilityLabel={`${i + 1}. malzemenin adı`} value={item.name} onChangeText={(name) => setRows((now) => change(now, item.key, { name }))} placeholder="Malzeme" maxLength={60} style={{ flex: 1, minWidth: 0 }} />
          <IconButton icon="close" label={`${i + 1}. malzemeyi sil`} onPress={() => setRows((now) => now.filter((r) => r.key !== item.key))} />
        </View>
      ))}
      <TextButton icon="add" label="Malzeme ekle" onPress={() => setRows((now) => [...now, row()])} />

      <SectionRow title="Hazırlanışı" />
      {steps.map((item, i) => (
        <View key={item.key} style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
          <Input accessibilityLabel={`${i + 1}. adım`} value={item.text} onChangeText={(text) => setSteps((now) => change(now, item.key, { text }))} placeholder={`${i + 1}. adım`} multiline maxLength={600} style={{ flex: 1, minHeight: 84, paddingVertical: 12, textAlignVertical: 'top' }} />
          <IconButton icon="close" label={`${i + 1}. adımı sil`} onPress={() => setSteps((now) => now.filter((x) => x.key !== item.key))} />
        </View>
      ))}
      <TextButton icon="add" label="Adım ekle" onPress={() => setSteps((now) => [...now, step()])} />

      <SectionRow title="Fotoğraf (isteğe bağlı)" />
      {photo ? <Image source={{ uri: photo }} accessibilityLabel="Seçtiğin fotoğraf" style={{ width: '100%', height: 220, borderRadius: radius.lg }} resizeMode="cover" /> : null}
      <Button label={photo ? 'Başka fotoğraf seç' : 'Fotoğraf seç'} icon="image-outline" kind="ghost" onPress={pick} />
      {photo ? <TextButton icon="trash-outline" tone="danger" label="Fotoğrafı kaldır" onPress={() => setPicked(null)} /> : null}
      <T v="small" muted>
        Fotoğraf yalnız bu cihazda durur; yedeğe girmez.
      </T>

      <T v="small" muted style={{ marginTop: 8 }}>
        Kendi tariflerinde kalori hesaplanmaz. Alerjen kontrolü yapılmadığı için alerji seçiliyken önerilmez.
      </T>
      {error ? (
        <Notice icon="alert-circle-outline" tone="warm">
          {error}
        </Notice>
      ) : null}
      <Button label="Tarifi kaydet" disabled={busy} onPress={save} />

      <Sheet visible={pasting} onClose={() => setPasting(false)} title="Tarif metni yapıştır" footer={<Button label="Ayır ve kontrol et" disabled={!pasted.trim()} onPress={apply} />}>
        <T muted style={{ marginBottom: 10 }}>
          Başlık, malzemeler ve yapılışı birlikte yapıştır. Formdaki malzeme ve adımların yerine geçer.
        </T>
        <Input accessibilityLabel="Tarif metni" value={pasted} onChangeText={setPasted} multiline placeholder={'Mercimek çorbası\nMalzemeler\n1 su bardağı mercimek\nYapılışı\n1. Mercimeği yıka.'} style={{ minHeight: 220, paddingVertical: 12, textAlignVertical: 'top' }} />
      </Sheet>
    </View>
  );
}

function Input({ style, ...input }: TextInputProps) {
  const p = usePalette();
  return <TextInput placeholderTextColor={p.inkMuted} {...input} style={[{ minHeight: 50, borderRadius: radius.md, borderWidth: 1, borderColor: p.chipBorder, backgroundColor: p.surfaceAlt, color: p.ink, paddingHorizontal: 12, fontFamily: font.regular, fontSize: 16 }, style]} />;
}
