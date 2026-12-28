import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DishArt } from '@/src/components/DishArt';
import { Notice, Toast } from '@/src/components/parts';
import type { ToastState } from '@/src/components/parts';
import { Screen } from '@/src/components/Screen';
import { Sheet } from '@/src/components/Sheet';
import { Button, Empty, IconButton, SectionRow, Stepper, T } from '@/src/components/ui';
import type { IconName } from '@/src/components/ui';
import { findIngredient, kidNotes, sameIngredient, scaleQuantity } from '@/src/engine';
import type { KidNote, Menu, Prefs, Recipe } from '@/src/engine';
import { dateKey, dayName, shortDate } from '@/src/lib/dates';
import { ALLERGEN_LABEL, capitalize, kcalText, recipeById, RECIPES, ROLE_LABEL } from '@/src/lib/recipes';
import { canonicalFor, isRecipeIndexable, robots, SITE_NAME } from '@/src/seo/config';
import { useStore } from '@/src/state/store';
import { font, usePalette } from '@/src/theme/tokens';

// Statik dışa aktarma: her tarif kendi adresinde gerçek bir HTML sayfası olur (/recipe/<id>).
export function generateStaticParams() {
  return RECIPES.map((r) => ({ id: r.id }));
}

// İlk HTML'deki meta etiketleri. Varsayılan noindex; yalnızca beyaz listedeki doğrulanmış tarif indekslenir.
export function generateMetadata(_request: unknown, params: Record<string, string | string[]>): Metadata {
  const id = String(params.id ?? '');
  const r = recipeById(id);
  if (!r) return { title: `Tarif bulunamadı · ${SITE_NAME}`, description: 'Bu tarif bulunamadı.', robots: robots(false) };
  const title = `${r.title} tarifi · ${SITE_NAME}`;
  const base = `${r.title}: ${r.mins} dakikalık tarif. Malzemeler: ${r.ingredients.slice(0, 5).map(([, name]) => name).join(', ')}.`;
  const description = r.draft ? `${base} Taslak tarif; henüz pişirilip doğrulanmadı.` : base;
  const canonical = canonicalFor(`/recipe/${id}`);
  return {
    title,
    description,
    robots: robots(isRecipeIndexable(id)),
    alternates: canonical ? { canonical } : undefined,
    openGraph: { title, description, siteName: SITE_NAME, locale: 'tr_TR', type: 'article', url: canonical },
  };
}

const KID_LABEL: Record<NonNullable<Prefs['kidAge']>, string> = { '12-23ay': '12-23 aylık', '2-3yas': '2-3 yaş', '4+': '4 yaş ve üstü' };
const KID_ICON: Record<KidNote['kind'], IconName> = { ayir: 'restaurant-outline', doku: 'cut-outline', dikkat: 'alert-circle-outline', verme: 'close-circle-outline' };

export default function RecipeDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const recipe = recipeById(String(id));
  if (!recipe) {
    return (
      <Screen>
        <Stack.Screen options={{ headerShown: false }} />
        <Empty icon="alert-circle-outline" title="Tarif bulunamadı" text="Bu bağlantı artık geçerli olmayabilir.">
          <Button label="Tariflere dön" onPress={() => router.replace('/tarifler')} />
        </Empty>
      </Screen>
    );
  }
  return <RecipeView key={recipe.id} recipe={recipe} />;
}

function RecipeView({ recipe }: { recipe: Recipe }) {
  const p = usePalette();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const s = useStore();
  const [chosen, setChosen] = useState<number | null>(null);
  const [planning, setPlanning] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);
  const hideToast = useCallback(() => setToast(null), []);

  // Statik HTML tarifin kendi porsiyonuyla yazılır; cihaz verisi okununca kişi sayısına geçer.
  const servings = chosen ?? (s.ready ? s.prefs.people : recipe.servings);
  const factor = servings / recipe.servings;
  const stocked = s.ready ? s.pantry.filter((item) => item.state !== 'finished') : [];
  const inPantry = (name: string) => stocked.find((item) => sameIngredient(item.name, name));
  const missing = recipe.ingredients.map(([, name]) => name).filter((name) => {
    const known = findIngredient(name);
    return !known?.hidden && !known?.staple && !inPantry(name);
  });
  const saved = s.ready && s.saved.includes(recipe.id);
  const allergyOn = s.ready && s.prefs.allergies.length > 0;
  const conflicts = allergyOn ? s.prefs.allergies.filter((key) => recipe.safety.allergens.includes(key)) : [];
  const notes = s.ready && s.prefs.kidAge ? kidNotes(recipe, s.prefs.kidAge) : [];

  const addMissing = () => {
    missing.forEach(s.addExtra);
    setToast({ text: `${missing.length} eksik market listene eklendi.`, action: 'Listeyi aç', onAction: () => router.push('/market') });
  };
  const planFor = (day: string) => {
    s.setMenu(day, nextMenu(recipe, s.plan[day]));
    setPlanning(false);
    setToast({ text: `${dayName(day)} akşamına eklendi.`, action: 'Haftamı aç', onAction: () => router.push('/hafta') });
  };

  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ width: '100%', maxWidth: 520, alignSelf: 'center', paddingBottom: 32 }}>
        <DishArt recipe={recipe} size={190} style={{ height: 268 + insets.top, paddingTop: insets.top }} />
        <View style={styles.page}>
          <T v="title" accessibilityRole="header">
            {recipe.title}
          </T>
          <T muted style={{ marginTop: 6 }}>
            {ROLE_LABEL[recipe.role]} · {recipe.mins} dk{recipe.nutrition ? ` · porsiyonu ${kcalText(recipe.nutrition.kcal)}` : ''}
          </T>
          {recipe.draft ? (
            <T v="small" style={{ marginTop: 10, color: p.accentInk }}>
              Taslak tarif: henüz mutfakta denenmedi, miktar ve süreler değişebilir.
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
            <Action icon="basket-outline" label="Eksikleri listeye ekle" disabled={s.ready && !missing.length} onPress={addMissing} />
          </View>

          <SectionRow title="Malzemeler" />
          <View style={styles.servings}>
            <T>Kaç kişilik?</T>
            <Stepper label="Kişi sayısı" value={servings} min={1} max={12} onChange={setChosen} />
          </View>
          {recipe.ingredients.map(([quantity, name], i) => {
            const match = inPantry(name);
            return (
              <View key={`${name}${i}`} style={[styles.ingredient, i > 0 && { borderTopWidth: 1, borderTopColor: p.line }]}>
                <View style={{ flex: 1 }}>
                  <T style={{ fontFamily: font.medium }}>{capitalize(name)}</T>
                  {match ? (
                    <T v="small" color={match.state === 'low' ? p.accentInk : p.brand}>
                      {match.state === 'low' ? 'Dolabında azalmış görünüyor' : 'Dolabında görünüyor'}
                    </T>
                  ) : null}
                </View>
                <T muted style={{ textAlign: 'right', maxWidth: '50%' }}>
                  {scaleQuantity(quantity, factor)}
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
                <T v="h2" color={p.brand} style={{ width: 24 }}>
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
            </>
          ) : null}

          <SectionRow title="Besin değeri" />
          {recipe.nutrition ? (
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
          <T>{recipe.safety.allergens.length ? `Beyan edilen: ${recipe.safety.allergens.map((key) => ALLERGEN_LABEL[key].toLocaleLowerCase('tr-TR')).join(', ')}.` : 'Tarifte beyan edilen alerjen yok; bu, bulunmadığı anlamına gelmez.'}</T>
          <T v="small" muted style={{ marginTop: 6 }}>
            {recipe.safety.verified ? 'Alerjen bilgisi kaynakla doğrulandı. Yine de ürün etiketini oku.' : 'Alerjen bilgisi henüz doğrulanmadı. Alerjin ya da çölyak varsa bu tarifi güvenli sayma; her ürünün etiketini oku.'}
          </T>
        </View>
      </ScrollView>

      <View style={[styles.back, { top: insets.top + 12 }]} pointerEvents="box-none">
        <IconButton icon="chevron-back" label="Geri" color={p.ink} style={{ backgroundColor: p.surface }} onPress={() => (router.canGoBack() ? router.back() : router.replace('/tarifler'))} />
      </View>

      <View style={[styles.bar, { backgroundColor: p.bg, borderTopColor: p.line, paddingBottom: insets.bottom + 12 }]}>
        <Button label="Pişirmeye başla" icon="flame-outline" style={{ width: '100%', maxWidth: 480 }} onPress={() => router.push(`/pisir?id=${recipe.id}&people=${servings}`)} />
      </View>
      <Toast toast={toast} onHide={hideToast} bottom={insets.bottom + 88} />

      <Sheet visible={planning} onClose={() => setPlanning(false)} title="Hangi akşama?">
        {planning ? <DayPicker recipe={recipe} plan={s.plan} onPick={planFor} /> : null}
      </Sheet>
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
      <Ionicons name={icon} size={24} color={on ? p.accentInk : p.brand} />
      <T v="small" style={{ textAlign: 'center' }}>
        {label}
      </T>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: 20, paddingTop: 24 },
  back: { position: 'absolute', alignSelf: 'center', width: '100%', maxWidth: 520, paddingHorizontal: 16 },
  actions: { flexDirection: 'row', marginTop: 20, borderTopWidth: 1, borderBottomWidth: 1, paddingVertical: 8 },
  action: { flex: 1, alignItems: 'center', gap: 4, minHeight: 64, paddingVertical: 8, paddingHorizontal: 4 },
  servings: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  ingredient: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 52, paddingVertical: 10 },
  bar: { borderTopWidth: 1, paddingTop: 12, paddingHorizontal: 20, alignItems: 'center' },
  day: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 8 },
});
