import { Redirect, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DishArt } from '@/src/components/DishArt';
import { AllergyWarning, DishRow, MenuKcal, menuRecipes, SwapList } from '@/src/components/MenuCard';
import { MarketCard } from '@/src/components/market/MarketCard';
import { AddDish, appendDish, backToMenu, MealControls, mealModeOf, UsedFromPantry } from '@/src/components/Meal';
import { PantryHub } from '@/src/components/pantry/PantryHub';
import { TextButton } from '@/src/components/parts';
import { Sheet } from '@/src/components/Sheet';
import { BackLink, Button, Empty, IconButton, Skeleton, T } from '@/src/components/ui';
import { type Menu, upcomingPrep } from '@/src/engine';
import { RECIPE_PHOTOS } from '@/src/content/photos';
import { dayName, shortDate } from '@/src/lib/dates';
import { useOwnPhoto } from '@/src/lib/ownPhotos';
import { kcalText } from '@/src/lib/recipes';
import { suggestPictured } from '@/src/lib/suggest';
import { useToday } from '@/src/lib/useToday';
import { appScreenMetadata } from '@/src/seo/config';
import { MealMode, useStore } from '@/src/state/store';
import { font, radius, usePalette } from '@/src/theme/tokens';

export function generateMetadata() {
  return appScreenMetadata('Bugün ne pişirsek?', 'Dolabına, vaktine ve damak zevkine göre bu akşamın menüsü.');
}

/** Ana sayfa üç bloktur: bu akşam, market, dolap. */
export default function Today() {
  const p = usePalette();
  const { ready, onboarded } = useStore();
  if (ready && !onboarded) return <Redirect href="/hosgeldin" />;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: p.bg }} showsVerticalScrollIndicator={false} contentContainerStyle={{ width: '100%', maxWidth: 520, alignSelf: 'center', paddingBottom: 16 }}>
      {ready ? (
        <Content />
      ) : (
        <View style={{ padding: 20, gap: 24 }}>
          <T v="title" accessibilityRole="header">
            Bugün
          </T>
          <Skeleton heights={[300, 150, 72]} />
        </View>
      )}
    </ScrollView>
  );
}

function Content() {
  const router = useRouter();
  const today = useToday();
  const s = useStore();
  const [seen, setSeen] = useState<string[]>([]); // "Başka öneri" ile geçilen ana yemekler
  const [edited, setEdited] = useState<Menu | null>(null); // öneride elle yapılan değişiklik, henüz plana yazılmadı
  // Tek alt pencere: seçenekler, yemek değiştirme ya da ekleme.
  const [sheet, setSheet] = useState<null | 'secenek' | 'ekle' | { swap: string }>(null);

  const saved = s.plan[today] ?? null;
  const suggestion = useMemo(() => {
    if (saved) return null;
    const context = s.menuContext;
    // Geçilen yemekler tükenirse baştan başlanır.
    return suggestPictured({ ...context, disliked: [...(context.disliked ?? []), ...seen] }, today) ?? suggestPictured(context, today);
  }, [saved, s.menuContext, seen, today]);
  const full = saved ?? edited ?? suggestion?.menu ?? null;
  const mode = mealModeOf(saved?.dishes.length ?? 1, s.mealMode[today], saved ? 'tek' : 'menu');
  const menu = full && mode === 'tek' ? { dishes: full.dishes.slice(0, 1) } : full;
  const people = String(s.mealPeople[today] ?? s.prefs.people);
  const [main, ...sides] = menu ? menuRecipes(menu) : [];
  const cooked = !!main && s.cookLog.some((log) => log.date === today && log.recipeId === main.id);

  const another = () => {
    if (saved) s.setMenu(today, null);
    setEdited(null);
    if (!main) return;
    // Uygun yemek kalmadıysa geçilenler sıfırlanır.
    const shown = [...seen, main.id];
    const context = s.menuContext;
    const plan = { ...context.plan };
    delete plan[today];
    setSeen(suggestPictured({ ...context, plan, disliked: [...(context.disliked ?? []), ...shown] }, today) ? shown : []);
  };
  const pick = (next: Menu) => {
    if (saved) s.setMenu(today, next);
    else setEdited(next);
    setSheet('secenek');
  };
  const setMode = (next: MealMode) => {
    s.setMealMode(today, next);
    if (!full) return;
    if (next === 'menu') {
      const filled = backToMenu(s.menuContext, today, full, s.mealStash[today]);
      if (filled !== full) pick(filled);
    } else if (saved) {
      if (full.dishes.length > 1) s.stashMeal(today, full.dishes);
      pick({ dishes: full.dishes.slice(0, 1) });
    }
  };
  const removeDish = (id: string) => {
    if (!menu) return;
    s.setMealMode(today, 'menu');
    pick({ dishes: menu.dishes.filter((dish) => dish !== id) });
  };

  const ownPhoto = useOwnPhoto(main?.id ?? '');
  const prep = useMemo(
    () => upcomingPrep({ recipes: s.recipes, plan: s.plan, pantry: s.pantry, today, people: s.prefs.people, peopleByDay: s.mealPeople }).filter((task) => task.due === today && !task.optional && !s.prepDone.includes(task.id)).length,
    [s.recipes, s.plan, s.pantry, today, s.prefs.people, s.mealPeople, s.prepDone],
  );
  const plan = () => {
    if (!menu) return;
    s.setMealMode(today, mode);
    if (mode === 'tek' && full && full.dishes.length > 1) s.stashMeal(today, full.dishes);
    s.setMenu(today, menu);
  };
  const open = () => main && router.push({ pathname: '/recipe/[id]', params: { id: main.id, kisi: people } });
  const meta = main ? [`${main.mins} dk`, `${people} kişi`, s.prefs.fitOn && main.nutrition ? kcalText(main.nutrition.kcal) : null, main.draft ? 'Taslak tarif' : null, cooked ? 'Pişirdin' : null].filter(Boolean).join(' · ') : '';

  return (
    <View style={{ paddingHorizontal: 20, gap: 16 }}>
      <Greeting />

      {menu && main ? (
        <View style={{ gap: 12, marginTop: -4 }}>
          <Pressable onPress={open} accessibilityRole="link" accessibilityLabel={`${saved ? 'Bu akşam' : 'Bu akşam için öneri'}: ${main.title}, ${meta}. Tarifi aç`} style={({ pressed }) => ({ gap: 8, opacity: pressed ? 0.85 : 1 })}>
            {/* Fotoğraf yoksa büyük alanı emojiyle doldurma: küçük bir şerit yeter. */}
            <DishArt recipe={main} size={RECIPE_PHOTOS[main.id] || ownPhoto ? 96 : 40} style={RECIPE_PHOTOS[main.id] || ownPhoto ? styles.art : styles.artBare} />
            <View>
              <T v="label" muted>
                {saved ? 'Bu akşam' : 'Bu akşam için öneri'}
              </T>
              <T numberOfLines={1} style={styles.name}>
                {main.title}
              </T>
              <T v="small" muted numberOfLines={1}>
                {meta}
              </T>
              {sides.length ? (
                <T v="small" muted numberOfLines={1}>{`Yanında: ${sides.map((dish) => dish.title).join(', ')}`}</T>
              ) : null}
            </View>
          </Pressable>
          <AllergyWarning recipes={[main, ...sides]} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button label={saved ? (cooked ? 'Yeniden pişir' : 'Pişirmeye başla') : 'Bu akşam bunu yapalım'} onPress={saved ? () => router.push({ pathname: '/pisir', params: { id: main.id, people } }) : plan} style={{ flex: 1 }} />
            <Button label="Değiştir" kind="soft" hint="Başka öneri, kişi sayısı ve menü seçenekleri" onPress={() => setSheet('secenek')} />
          </View>
          {prep ? <TextButton icon="moon-outline" tone="danger" label={`Bu akşam ${prep} ön hazırlık var`} onPress={() => router.push('/hafta')} /> : null}
        </View>
      ) : (
        <NoSuggestion />
      )}

      <MarketCard />
      <PantryHub />

      <Sheet visible={!!sheet && !!menu} onClose={() => setSheet(null)} title={sheet === 'ekle' ? 'Menüye yemek ekle' : typeof sheet === 'object' && sheet ? 'Yerine ne olsun?' : 'Bu akşamı değiştir'}>
        {!menu || !main || !sheet ? null : sheet === 'secenek' ? (
          <View style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {cooked ? null : <Button label={saved ? 'Başka öner' : 'Başka öneri'} kind="soft" style={{ flex: 1 }} onPress={() => (another(), setSheet(null))} />}
              <Button label="Kendim seçeyim" kind="soft" hint={`${main.title} yerine başka yemek seç`} style={{ flex: 1 }} onPress={() => setSheet({ swap: main.id })} />
            </View>
            <MealControls day={today} mode={mode} onMode={setMode} />
            {mode === 'menu' ? (
              <View>
                {sides.map((dish) => (
                  <DishRow
                    key={dish.id}
                    recipe={dish}
                    hint="Tarifi açar"
                    onPress={() => (setSheet(null), router.push({ pathname: '/recipe/[id]', params: { id: dish.id, kisi: people } }))}
                    right={
                      <>
                        <IconButton icon="swap-horizontal" label={`${dish.title} yerine başka yemek seç`} onPress={() => setSheet({ swap: dish.id })} />
                        <IconButton icon="trash-outline" label={`${dish.title} yemeğini çıkar`} onPress={() => removeDish(dish.id)} />
                      </>
                    }
                  />
                ))}
                <TextButton label="Yemek ekle" icon="add" onPress={() => setSheet('ekle')} />
              </View>
            ) : null}
            <MenuKcal menu={menu} />
            <UsedFromPantry recipes={[main, ...sides]} />
            {!saved && !edited && suggestion?.reason.text ? (
              <T v="small" muted>
                {suggestion.reason.text}
              </T>
            ) : null}
          </View>
        ) : (
          <>
            <BackLink label="Seçenekler" onPress={() => setSheet('secenek')} />
            {sheet === 'ekle' ? <AddDish taken={menu.dishes} onPick={(id) => pick(appendDish(menu, id))} /> : <SwapList day={today} menu={menu} dishId={sheet.swap} onPick={pick} />}
          </>
        )}
      </Sheet>
    </View>
  );
}

/** Tarih, selamlama, profil. */
function Greeting() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const today = useToday();
  const { profile } = useStore();
  const hour = new Date().getHours();
  const hello = hour < 5 || hour >= 18 ? 'İyi akşamlar' : hour < 11 ? 'Günaydın' : 'İyi günler';
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: insets.top + 12 }}>
      <View style={{ flex: 1 }}>
        <T v="small" muted>{`${dayName(today)}, ${shortDate(today)}`}</T>
        <T v="title" accessibilityRole="header" numberOfLines={1}>
          {profile.name ? `${hello}, ${profile.name}` : hello}
        </T>
      </View>
      <IconButton icon="person-outline" tone="soft" label="Profil ve tercihler" onPress={() => router.push('/profil')} />
    </View>
  );
}

function NoSuggestion() {
  const router = useRouter();
  const { prefs } = useStore();
  const allergy = prefs.allergies.length > 0;
  return (
    <View>
      <Empty
        icon={allergy ? 'shield-checkmark-outline' : 'options-outline'}
        title={allergy ? 'Şimdilik öneri yapmıyoruz' : 'Tercihlerine uyan yemek kalmadı'}
        text={
          allergy
            ? 'Alerji seçiliyken yalnız doğrulanmış tarif önerilir; henüz yok.'
            : 'Sevmediklerini ya da süre sınırını gevşet.'
        }>
        <Button label="Tercihlerimi aç" onPress={() => router.push('/profil')} style={{ marginTop: 8 }} />
      </Empty>
    </View>
  );
}

const styles = StyleSheet.create({
  art: { height: 168, borderRadius: radius.xl },
  artBare: { width: '100%', height: 72, borderRadius: radius.lg },
  name: { fontFamily: font.display, fontSize: 28, lineHeight: 34, letterSpacing: -0.4 },
});
