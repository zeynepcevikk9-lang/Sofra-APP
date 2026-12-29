import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CollectionPicker } from '@/src/components/CollectionPicker';
import { DishArt, hasPhoto } from '@/src/components/DishArt';
import { Notice, TextButton, Toast } from '@/src/components/parts';
import type { ToastState } from '@/src/components/parts';
import { Sheet } from '@/src/components/Sheet';
import { Button, IconButton, SectionRow, Stepper, T } from '@/src/components/ui';
import type { IconName } from '@/src/components/ui';
import { RECIPE_PHOTOS } from '@/src/content/photos';
import { findIngredient, isShort, kidNotes, sameIngredient, scaleQuantity } from '@/src/engine';
import type { KidNote, Menu, Prefs, Recipe } from '@/src/engine';
import { dateKey, dayName, shortDate } from '@/src/lib/dates';
import { setOwnPhoto, useOwnPhoto } from '@/src/lib/ownPhotos';
import { ALLERGEN_LABEL, capitalize, kcalText, recipeById, ROLE_LABEL } from '@/src/lib/recipes';
import { useStore } from '@/src/state/store';
import { useTimers } from '@/src/state/timers';
import { useToday } from '@/src/lib/useToday';
import { font, usePalette } from '@/src/theme/tokens';

const KID_LABEL: Record<NonNullable<Prefs['kidAge']>, string> = { '12-23ay': '12-23 aylık', '2-3yas': '2-3 yaş', '4+': '4 yaş ve üstü' };
const KID_ICON: Record<KidNote['kind'], IconName> = { ayir: 'restaurant-outline', doku: 'cut-outline', dikkat: 'alert-circle-outline', verme: 'close-circle-outline' };

export function RecipeView({ recipe }: { recipe: Recipe }) {
  const p = usePalette();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const s = useStore();
  const today = useToday();
  // Ana sayfadan ya da plandan gelindiyse o akşamın kişi sayısı.
  const { kisi } = useLocalSearchParams<{ kisi?: string }>();
  const asked = Number(kisi);
  const tonight = s.plan[today]?.dishes.includes(recipe.id) ? s.mealPeople[today] : undefined;
  const [chosen, setChosen] = useState<number | null>(null);
  const [planning, setPlanning] = useState(false);
  const [collecting, setCollecting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const timers = useTimers();
  const { ready, addRecent } = s;
  useEffect(() => {
    if (ready) addRecent(recipe.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- yalnız tarif açılınca
  }, [ready, recipe.id]);
  const inCollection = s.ready && s.collections.some((c) => c.recipeIds.includes(recipe.id));
  const deleteOwn = () => {
    setDeleting(false);
    for (const timer of timers.timers) if (timer.recipeId === recipe.id) timers.remove(timer.id);
    router.replace('/tarifler');
    s.removeOwnRecipe(recipe.id);
    setOwnPhoto(recipe.id, null).catch(() => {});
  };
  const [toast, setToast] = useState<ToastState>(null);
  const hideToast = useCallback(() => setToast(null), []);

  // Statik HTML tarifin kendi porsiyonuyla yazılır; cihaz verisi okununca kişi sayısına geçer.
  const servings = chosen ?? (s.ready ? (Number.isInteger(asked) && asked >= 1 && asked <= 12 ? asked : (tonight ?? s.prefs.people)) : recipe.servings);
  const factor = servings / recipe.servings;
  const stocked = s.ready ? s.pantry.filter((item) => item.state !== 'finished') : [];
  const inPantry = (name: string) => stocked.find((item) => sameIngredient(item.name, name));
  const missing = recipe.ingredients.map(([, name]) => name).filter((name) => {
    const known = findIngredient(name);
    return !known?.hidden && !known?.staple && !inPantry(name);
  });
  const saved = s.ready && s.saved.includes(recipe.id);
  const own = useOwnPhoto(recipe.id);
  const pictured = !!own || hasPhoto(recipe.id);
  const allergyOn = s.ready && s.prefs.allergies.length > 0;
  const conflicts = allergyOn ? s.prefs.allergies.filter((key) => recipe.safety.allergens.includes(key)) : [];
  const notes = s.ready && s.prefs.kidAge ? kidNotes(recipe, s.prefs.kidAge) : [];

  const addMissing = () => {
    missing.forEach((name) => s.addExtra(name));
    setToast({ text: `${missing.length} eksik market listene eklendi.`, action: 'Listeyi aç', onAction: () => router.push('/market') });
  };
  const planFor = (day: string) => {
    if (chosen !== null) s.setMealPeople(day, chosen);
    s.setMenu(day, nextMenu(recipe, s.plan[day]));
    setPlanning(false);
    setToast({ text: `${dayName(day)} akşamına eklendi.`, action: 'Haftamı aç', onAction: () => router.push('/hafta') });
  };

  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView showsVerticalScrollIndicator={false} scrollEventThrottle={16} onScroll={(event) => setScrolled(event.nativeEvent.contentOffset.y > (pictured ? 250 : 8))} contentContainerStyle={{ width: '100%', maxWidth: 520, alignSelf: 'center', paddingBottom: 32 }}>
        {pictured ? <DishArt recipe={recipe} style={{ height: 320 + insets.top }} /> : <View style={{ height: 56 + insets.top }} />}
        <View style={styles.page}>
          <T v="small" muted style={{ marginTop: 12 }}>
            {recipe.own ? `${ROLE_LABEL[recipe.role]} · Senin tarifin` : ROLE_LABEL[recipe.role]}
          </T>
          <T v="headline" accessibilityRole="header">
            {recipe.title}
          </T>
          <T v="small" muted style={{ marginTop: 4 }}>
            {recipe.mins} dk{recipe.nutrition ? ` · porsiyonu ${kcalText(recipe.nutrition.kcal)}` : ''}
          </T>
          {recipe.draft ? (
            <T v="small" style={{ marginTop: 8, color: p.accentInk }}>
              Taslak tarif: henüz mutfakta denenmedi.
            </T>
          ) : null}

          {allergyOn && !recipe.safety.verified ? (
            <Notice icon="warning-outline" tone="warm" style={{ marginTop: 16 }}>
              {conflicts.length
                ? `Bu tarif, seçtiğin alerjenlerden ${conflicts.map((key) => ALLERGEN_LABEL[key].toLocaleLowerCase('tr-TR')).join(', ')} içeriyor.`
                : 'Bu tarifin alerjen bilgisi doğrulanmadı. Alerji seçtiğin için sana önermiyoruz.'}
            </Notice>
          ) : null}

          <View style={[styles.actions, { borderColor: p.line }]}>
            <Action icon="calendar-outline" label="Plana ekle" onPress={() => setPlanning(true)} />
            <Action icon={saved ? 'heart' : 'heart-outline'} label={saved ? 'Kaydedildi' : 'Kaydet'} pressed={saved} onPress={() => s.toggleSaved(recipe.id)} />
            <Action icon={inCollection ? 'albums' : 'albums-outline'} label="Koleksiyon" onPress={() => setCollecting(true)} />
            <Action icon="basket-outline" label="Eksikleri listeye ekle" disabled={s.ready && !missing.length} onPress={addMissing} />
          </View>

          <SectionRow title="Malzemeler" />
          <View style={styles.servings}>
            <T>Kaç kişilik?</T>
            <Stepper label="Kişi sayısı" value={servings} min={1} max={12} onChange={setChosen} />
          </View>
          {recipe.ingredients.map(([quantity, name], i) => {
            const match = inPantry(name);
            const need = scaleQuantity(quantity, factor);
            const short = !!match && isShort(match.quantity, [need]);
            return (
              <View key={`${name}${i}`} style={[styles.ingredient, i > 0 && { borderTopWidth: 1, borderTopColor: p.line }]}>
                <View style={{ flex: 1 }}>
                  <T style={{ fontFamily: font.medium }}>{capitalize(name)}</T>
                  {match ? (
                    <T v="small" color={match.state === 'low' || short ? p.accentInk : p.brand}>
                      {short ? `Dolabında ${match.quantity} var, yetmeyebilir` : match.state === 'low' ? 'Dolabında azalmış görünüyor' : match.quantity ? `Dolabında: ${match.quantity}` : 'Dolabında görünüyor'}
                    </T>
                  ) : null}
                </View>
                <T muted style={{ textAlign: 'right', maxWidth: '50%' }}>
                  {need}
                </T>
              </View>
            );
          })}
          {factor !== 1 ? (
            <T v="small" muted style={{ marginTop: 8 }}>
              Tarif {recipe.servings} kişilik yazıldı; miktarlar {servings} kişiye göre çevrildi. Pişme süresi değişebilir.
            </T>
          ) : null}

          <SectionRow title="Hazırlanışı" />
          <View style={{ gap: 20 }}>
            {recipe.instructions.map((text, i) => (
              <View key={i} style={{ flexDirection: 'row', gap: 16 }}>
                <T v="h2" muted style={{ width: 24 }}>
                  {i + 1}
                </T>
                <T style={{ flex: 1, paddingTop: 2 }}>{text}</T>
              </View>
            ))}
          </View>
          {recipe.tip ? (
            <Notice icon="bulb-outline" style={{ marginTop: 24 }}>
              {recipe.tip}
            </Notice>
          ) : null}

          {notes.length && s.prefs.kidAge ? (
            <>
              <SectionRow title="Çocuğun tabağı" />
              <View style={{ gap: 14 }}>
                {notes.map((note) => (
                  <View key={note.text} style={{ flexDirection: 'row', gap: 12 }}>
                    <Ionicons name={KID_ICON[note.kind]} size={22} color={note.kind === 'verme' || note.kind === 'dikkat' ? p.accentInk : p.brand} style={{ marginTop: 1 }} />
                    <T style={{ flex: 1 }}>{note.text}</T>
                  </View>
                ))}
              </View>
              <T v="small" muted style={{ marginTop: 12 }}>
                {KID_LABEL[s.prefs.kidAge]} için genel bilgidir, tıbbi tavsiye değildir.
              </T>
              <TextButton icon="happy-outline" label="Miniklerin sofrası" onPress={() => router.push('/cocuk')} />
            </>
          ) : null}

          <SectionRow title="Besin değeri" />
          {recipe.own ? (
            <T muted>Kendi yazdığın tariflerde kalori hesaplamıyoruz. Tahmin yazmak yerine boş bırakıyoruz.</T>
          ) : recipe.nutrition ? (
            <>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
                <T v="num">{kcalText(recipe.nutrition.kcal)}</T>
                <T muted>bir porsiyon</T>
              </View>
              <View style={{ flexDirection: 'row', marginTop: 12 }}>
                {(
                  [
                    ['Protein', recipe.nutrition.protein_g],
                    ['Karb.', recipe.nutrition.carbs_g],
                    ['Yağ', recipe.nutrition.fat_g],
                    ['Lif', recipe.nutrition.fiber_g],
                  ] as const
                ).map(([label, value]) => (
                  <View key={label} style={{ flex: 1 }}>
                    <T style={{ fontFamily: font.bold }}>~{Math.round(value)} g</T>
                    <T v="small" muted>
                      {label}
                    </T>
                  </View>
                ))}
              </View>
              <T v="small" muted style={{ marginTop: 12 }}>
                USDA verileriyle malzemelerden hesaplandı; pişirme kaybı ve marka farkı dahil değil.
              </T>
            </>
          ) : (
            <T muted>Hesaplanamadı: malzemelerden en az birinin kaynaklı besin değeri ya da gram karşılığı elimizde yok. Tahmin yazmak yerine boş bırakıyoruz.</T>
          )}

          <SectionRow title="Alerjenler" />
          {recipe.own ? (
            <T>Kendi yazdığın tarifte alerjen kontrolü yapılmaz. Alerjin ya da çölyak varsa her ürünün etiketini kendin kontrol et.</T>
          ) : (
          <>
          <T>{recipe.safety.allergens.length ? `Beyan edilen: ${recipe.safety.allergens.map((key) => ALLERGEN_LABEL[key].toLocaleLowerCase('tr-TR')).join(', ')}.` : 'Tarifte beyan edilen alerjen yok; bu, bulunmadığı anlamına gelmez.'}</T>
          <T v="small" muted style={{ marginTop: 6 }}>
            {recipe.safety.verified ? 'Alerjen bilgisi kaynakla doğrulandı. Yine de ürün etiketini oku.' : 'Alerjen bilgisi henüz doğrulanmadı. Alerjin ya da çölyak varsa bu tarifi güvenli sayma; her ürünün etiketini oku.'}
          </T>
          </>
          )}
          <PhotoCredit id={recipe.id} />
          {recipe.own ? (
            <View style={{ marginTop: 28, gap: 8 }}>
              <Button label="Tarifi düzenle" icon="create-outline" kind="ghost" onPress={() => router.push({ pathname: '/tarif-yaz', params: { id: recipe.id } })} />
              <TextButton icon="trash-outline" tone="danger" label="Tarifi sil" onPress={() => setDeleting(true)} />
            </View>
          ) : null}
        </View>
      </ScrollView>

      {/* Kayınca düğmenin altına opak şerit gelir; yazının üstüne binmez. */}
      <View style={[styles.back, { paddingTop: insets.top + 12 }, scrolled && { backgroundColor: p.bg, borderBottomColor: p.line, borderBottomWidth: 1 }]} pointerEvents="box-none">
        <View style={styles.backRow} pointerEvents="box-none">
          <IconButton icon="chevron-back" label="Geri" color={p.ink} style={{ backgroundColor: p.surface }} onPress={() => (router.canGoBack() ? router.back() : router.replace('/tarifler'))} />
          {scrolled ? (
            <T v="h3" numberOfLines={1} style={{ flex: 1 }} aria-hidden>
              {recipe.title}
            </T>
          ) : null}
        </View>
      </View>

      <View style={[styles.bar, { backgroundColor: p.bg, borderTopColor: p.line, paddingBottom: insets.bottom + 12 }]}>
        <Button label="Pişirmeye başla" icon="flame-outline" style={{ width: '100%', maxWidth: 480 }} onPress={() => router.push(`/pisir?id=${recipe.id}&people=${servings}`)} />
      </View>
      <Toast toast={toast} onHide={hideToast} bottom={insets.bottom + 88} />

      <Sheet visible={collecting} onClose={() => setCollecting(false)} title="Koleksiyona ekle">
        {collecting ? <CollectionPicker recipeId={recipe.id} /> : null}
      </Sheet>
      <Sheet visible={deleting} onClose={() => setDeleting(false)} title="Tarif silinsin mi?">
        <T>{recipe.title} tarifi, planından ve listelerinden de çıkar. Geri alınamaz.</T>
        <Button label="Evet, sil" kind="accent" onPress={deleteOwn} style={{ marginTop: 20 }} />
        <Button label="Vazgeç" kind="ghost" onPress={() => setDeleting(false)} style={{ marginTop: 12 }} />
      </Sheet>
      <Sheet visible={planning} onClose={() => setPlanning(false)} title="Hangi akşama?">
        {planning ? <DayPicker recipe={recipe} plan={s.plan} onPick={planFor} /> : null}
      </Sheet>
    </View>
  );
}

/** Fotoğraf lisansı atıf ister: eser sahibi, lisans ve kaynak sayfa görünür. */
function PhotoCredit({ id }: { id: string }) {
  const photo = RECIPE_PHOTOS[id];
  if (!photo) return null;
  return (
    <View style={{ marginTop: 28 }}>
      <T v="tiny" muted>{`Fotoğraf: ${photo.title}, ${photo.author}. ${photo.license}. ${photo.changes}`}</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 20 }}>
        <TextButton icon="open-outline" label="Kaynak" onPress={() => Linking.openURL(photo.pageUrl).catch(() => {})} />
        {photo.licenseUrl ? <TextButton icon="open-outline" label="Lisans" onPress={() => Linking.openURL(photo.licenseUrl).catch(() => {})} /> : null}
      </View>
    </View>
  );
}

/** Ana yemek o akşamın ana yemeğinin yerine geçer, eşlikçiler kalır; diğerleri menünün sonuna eklenir. */
function nextMenu(recipe: Recipe, current?: Menu): Menu {
  const dishes = (current?.dishes ?? []).filter((id) => id !== recipe.id);
  if (recipe.role !== 'ana') return { dishes: [...dishes, recipe.id] };
  return { dishes: [recipe.id, ...dishes.filter((id) => recipeById(id)?.role !== 'ana')] };
}

function DayPicker({ recipe, plan, onPick }: { recipe: Recipe; plan: Record<string, Menu>; onPick: (day: string) => void }) {
  const p = usePalette();
  const now = new Date();
  const days = Array.from({ length: 7 }, (_, i) => dateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, 12)));
  return (
    <View>
      {days.map((day, i) => {
        const dishes = plan[day]?.dishes ?? [];
        const already = dishes.includes(recipe.id);
        const main = dishes.map(recipeById).find((dish) => dish?.role === 'ana');
        const titles = dishes.map((id) => recipeById(id)?.title).filter(Boolean).join(', ');
        const text = already ? 'Zaten bu akşamda' : recipe.role === 'ana' && main ? `${main.title} yerine geçer` : titles ? `${titles} yanına` : 'Boş';
        return (
          <Pressable key={day} disabled={already} onPress={() => onPick(day)} accessibilityRole="button" style={({ pressed }) => [styles.day, i > 0 && { borderTopWidth: 1, borderTopColor: p.line }, { opacity: already ? 0.6 : pressed ? 0.6 : 1 }]}>
            <View style={{ flex: 1 }}>
              <T style={{ fontFamily: font.semi }}>{i === 0 ? 'Bu akşam' : i === 1 ? 'Yarın' : `${dayName(day)}, ${shortDate(day)}`}</T>
              <T v="small" muted>
                {text}
              </T>
            </View>
            <Ionicons name={already ? 'checkmark' : 'add'} size={22} color={p.brand} />
          </Pressable>
        );
      })}
    </View>
  );
}

function Action({ icon, label, onPress, pressed: on, disabled }: { icon: IconName; label: string; onPress: () => void; pressed?: boolean; disabled?: boolean }) {
  const p = usePalette();
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" aria-pressed={on} style={({ pressed }) => [styles.action, { opacity: disabled ? 0.45 : pressed ? 0.6 : 1 }]}>
      <Ionicons name={icon} size={24} color={on ? p.accentInk : p.ink} />
      <T v="small" style={{ textAlign: 'center' }}>
        {label}
      </T>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: 20, paddingTop: 8 },
  back: { position: 'absolute', top: 0, alignSelf: 'center', width: '100%', maxWidth: 520, paddingHorizontal: 16, paddingBottom: 8 },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  actions: { flexDirection: 'row', marginTop: 12, borderTopWidth: 1, borderBottomWidth: 1, paddingVertical: 8 },
  action: { flex: 1, alignItems: 'center', gap: 4, minHeight: 64, paddingVertical: 8, paddingHorizontal: 4 },
  servings: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  ingredient: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 52, paddingVertical: 10 },
  bar: { borderTopWidth: 1, paddingTop: 12, paddingHorizontal: 20, alignItems: 'center' },
  day: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 8 },
});
