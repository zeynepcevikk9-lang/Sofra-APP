import { Ionicons } from '@expo/vector-icons';
import { Redirect, useRouter } from 'expo-router';
import { ReactNode, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CuisineRail } from '@/src/components/CuisineRail';
import { DishArt, hasPhoto, photoFirst } from '@/src/components/DishArt';
import { AllergyWarning, DishRow, MenuKcal, menuRecipes, SwapList } from '@/src/components/MenuCard';
import { MarketCard } from '@/src/components/market/MarketCard';
import { AddDish, appendDish, backToMenu, MealControls, mealModeOf, UsedFromPantry } from '@/src/components/Meal';
import { ExpiryReminder } from '@/src/components/pantry/Expiry';
import { PantryHub } from '@/src/components/pantry/PantryHub';
import { PrepCard } from '@/src/components/PrepCard';
import { PhotoCard, Rail } from '@/src/components/Rail';
import { Sheet } from '@/src/components/Sheet';
import { SofraSaati } from '@/src/components/SofraSaati';
import { Button, Chip, Empty, IconButton, SectionRow, Skeleton, T } from '@/src/components/ui';
import type { IconName } from '@/src/components/ui';
import { allowedRecipes, kidNotes, type Menu, type Recipe } from '@/src/engine';
import { useOwnPhoto } from '@/src/lib/ownPhotos';
import { dayName, fromKey, shortDate, weekKeys } from '@/src/lib/dates';
import { kcalText, recipeById } from '@/src/lib/recipes';
import { suggestPictured } from '@/src/lib/suggest';
import { useToday } from '@/src/lib/useToday';
import { appScreenMetadata } from '@/src/seo/config';
import { MealMode, useStore } from '@/src/state/store';
import { font, radius, usePalette } from '@/src/theme/tokens';

export function generateMetadata() {
  return appScreenMetadata('Bugün ne pişirsek?', 'Dolabına, vaktine ve damak zevkine göre bu akşamın menüsü.');
}

export default function Today() {
  const p = usePalette();
  const { ready, onboarded } = useStore();
  if (ready && !onboarded) return <Redirect href="/hosgeldin" />;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: p.bg }} showsVerticalScrollIndicator={false} contentContainerStyle={{ width: '100%', maxWidth: 520, alignSelf: 'center', paddingBottom: 48 }}>
      {ready ? (
        <Content />
      ) : (
        <View style={{ padding: 20, gap: 16 }}>
          <T v="headline" accessibilityRole="header">
            Bugün
          </T>
          <Skeleton heights={[190, 96, 260]} />
        </View>
      )}
    </ScrollView>
  );
}

function Content() {
  const p = usePalette();
  const router = useRouter();
  const today = useToday();
  const s = useStore();
  const [seen, setSeen] = useState<string[]>([]); // "Başka öneri" ile geçilen ana yemekler
  const [adding, setAdding] = useState(false);
  const [showSides, setShowSides] = useState(false);
  const [edited, setEdited] = useState<Menu | null>(null); // öneride elle yapılan değişiklik, henüz plana yazılmadı
  const [swapping, setSwapping] = useState<string | null>(null);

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
  const allowed = useMemo(() => allowedRecipes(s.recipes, s.prefs), [s.recipes, s.prefs]);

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
    setSwapping(null);
    setAdding(false);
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

  return (
    <>
      <Greeting />

      <View style={{ paddingHorizontal: 20 }}>
        <ExpiryReminder />

        {menu && main ? (
          <View style={{ gap: 12 }}>
            <SectionRow title={saved ? 'Bu akşam' : 'Bu akşam için öneri'} right="Planım" onRight={() => router.push('/hafta')} />
            <Tonight
              main={main}
              people={people}
              planned={!!saved}
              cooked={cooked}
              onSwap={() => setSwapping(main.id)}
              onAnother={another}
              onPlan={() => {
                s.setMealMode(today, mode);
                if (mode === 'tek' && full && full.dishes.length > 1) s.stashMeal(today, full.dishes);
                s.setMenu(today, menu);
              }}>
              <MealControls day={today} mode={mode} onMode={setMode} />
              <UsedFromPantry recipes={[main, ...sides]} />
            </Tonight>
            {cooked ? (
              <T v="small" muted accessibilityLiveRegion="polite">
                Bugün pişirdin.
              </T>
            ) : !saved && !edited && suggestion?.reason.text && !['expiry', 'low_stock', 'pantry'].includes(suggestion.reason.code) ? (
              <T v="small" muted>
                {suggestion.reason.text}
              </T>
            ) : null}
            <AllergyWarning recipes={[main, ...sides]} />
            {mode === 'menu' ? (
              <View>
                <Pressable onPress={() => setShowSides(!showSides)} accessibilityRole="button" aria-expanded={showSides} accessibilityLabel="Menüdeki diğer yemekler" style={({ pressed }) => [styles.sides, { borderColor: p.line, opacity: pressed ? 0.6 : 1 }]}>
                  <T v="small" numberOfLines={2} style={{ flex: 1 }}>
                    {sides.length ? `Yanında: ${sides.map((dish) => dish.title).join(', ')}` : 'Yanına yemek ekle'}
                  </T>
                  <Ionicons name={showSides ? 'chevron-up' : 'chevron-down'} size={18} color={p.inkMuted} />
                </Pressable>
                {showSides ? (
                  <>
                    {sides.map((dish) => (
                      <DishRow
                        key={dish.id}
                        recipe={dish}
                        hint="Tarifi açar"
                        onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: dish.id, kisi: people } })}
                        right={
                          <>
                            <IconButton icon="swap-horizontal" label={`${dish.title} yerine başka yemek seç`} onPress={() => setSwapping(dish.id)} />
                            <IconButton icon="trash-outline" label={`${dish.title} yemeğini çıkar`} onPress={() => removeDish(dish.id)} />
                          </>
                        }
                      />
                    ))}
                    <TextLink label="Yemek ekle" icon="add" onPress={() => setAdding(true)} />
                    <MenuKcal menu={menu} />
                  </>
                ) : null}
              </View>
            ) : (
              <MenuKcal menu={menu} />
            )}
          </View>
        ) : (
          <NoSuggestion />
        )}
        <MarketCard />
        <View style={{ marginTop: 16, gap: 12 }}>
          {menu && main && !cooked ? <SofraSaati day={today} today={today} menu={menu} collapsed /> : null}
          <PrepCard today={today} tonight />
        </View>
        <PantryHub />

        <SectionRow title="Dünya mutfağı" right="Tarifler" onRight={() => router.push('/tarifler')} />
        <CuisineRail recipes={allowed} onSelect={(mutfak) => router.push({ pathname: '/tarifler', params: { mutfak } })} />

        <Mood allowed={allowed} skip={main?.id} />
        {main && s.prefs.kidAge ? <KidSummary recipeId={main.id} /> : null}
        <Links today={today} />
      </View>

      <Sheet visible={!!swapping && !!menu} onClose={() => setSwapping(null)} title="Yerine ne olsun?">
        {swapping && menu ? <SwapList day={today} menu={menu} dishId={swapping} onPick={pick} /> : null}
      </Sheet>
      <Sheet visible={adding && !!menu} onClose={() => setAdding(false)} title="Menüye yemek ekle">
        {adding && menu ? <AddDish taken={menu.dishes} onPick={(id) => pick(appendDish(menu, id))} /> : null}
      </Sheet>
    </>
  );
}

/** Tarih, selamlama, arama. */
function Greeting() {
  const p = usePalette();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const today = useToday();
  const { profile } = useStore();
  const hour = new Date().getHours();
  const hello = hour < 5 || hour >= 18 ? 'İyi akşamlar' : hour < 11 ? 'Günaydın' : 'İyi günler';
  return (
    <View style={{ paddingHorizontal: 20, paddingTop: insets.top + 16, gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <T v="small" muted>{`${dayName(today)}, ${shortDate(today)}`}</T>
          <T v="title" accessibilityRole="header" numberOfLines={1}>
            {profile.name ? `${hello}, ${profile.name}` : hello}
          </T>
        </View>
        <IconButton icon="person-outline" tone="soft" label="Profil ve tercihler" onPress={() => router.push('/profil')} />
      </View>
      <Pressable onPress={() => router.push('/tarifler')} accessibilityRole="search" accessibilityLabel="Tariflerde ara" style={({ pressed }) => [styles.search, { backgroundColor: p.surfaceAlt, opacity: pressed ? 0.8 : 1 }]}>
        <Ionicons name="search" size={20} color={p.inkMuted} />
        <T muted>Yemek ya da malzeme ara</T>
      </Pressable>
    </View>
  );
}

/** Bu akşamın yemeği: fotoğraf üstünde adı, altında yapılacaklar. */
function Tonight({ main, people, children, planned, cooked, onSwap, onAnother, onPlan }: { main: Recipe; people: string; children: ReactNode; planned: boolean; cooked: boolean; onSwap: () => void; onAnother: () => void; onPlan: () => void }) {
  const router = useRouter();
  const { prefs } = useStore();
  const own = useOwnPhoto(main.id);
  const pictured = !!own || hasPhoto(main.id);
  const meta = [`${main.mins} dk`, prefs.fitOn && main.nutrition ? kcalText(main.nutrition.kcal) : null, main.draft ? 'Taslak tarif' : null].filter(Boolean).join(' · ');
  return (
    <View style={{ gap: 12 }}>
      <Pressable onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: main.id, kisi: people } })} accessibilityRole="link" accessibilityLabel={`${main.title} tarifini aç`} style={({ pressed }) => ({ gap: 10, opacity: pressed ? 0.85 : 1 })}>
        {pictured ? <DishArt recipe={main} style={styles.tonightArt} /> : null}
        <View>
          <T numberOfLines={2} style={styles.tonightTitle}>
            {main.title}
          </T>
          <T v="small" muted>
            {meta}
          </T>
        </View>
      </Pressable>
      {children}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Button
          label={planned ? (cooked ? 'Yeniden pişir' : 'Pişirmeye başla') : 'Bu akşam bunu yapalım'}
          onPress={planned ? () => router.push({ pathname: '/pisir', params: { id: main.id, people } }) : onPlan}
          style={{ flex: 1, paddingHorizontal: 8 }}
        />
        {planned ? <IconButton icon="basket-outline" tone="soft" label="Eksikleri gör" style={styles.square} onPress={() => router.push('/market')} /> : null}
        {cooked ? null : <IconButton icon="refresh" tone="soft" label={planned ? 'Başka öner' : 'Başka öneri'} style={styles.square} onPress={onAnother} />}
        <IconButton icon="swap-horizontal" tone="soft" label={`${main.title} yerine başka yemek seç`} style={styles.square} onPress={onSwap} />
      </View>
    </View>
  );
}

function TextLink({ label, icon, onPress }: { label: string; icon?: IconName; onPress: () => void }) {
  const p = usePalette();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => ({ minHeight: 44, flexDirection: 'row', gap: 6, alignItems: 'center', opacity: pressed ? 0.6 : 1 })}>
      {icon ? <Ionicons name={icon} size={17} color={p.brand} /> : null}
      <T v="small" color={p.brand} style={{ fontFamily: font.bold }}>
        {label}
      </T>
    </Pressable>
  );
}

function NoSuggestion() {
  const router = useRouter();
  const { prefs } = useStore();
  const allergy = prefs.allergies.length > 0;
  return (
    <View style={{ marginTop: 24 }}>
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

const AGE_LABEL = { '12-23ay': '12-23 aylık çocuk için', '2-3yas': '2-3 yaş için', '4+': '4 yaş ve üstü için' } as const;

function KidSummary({ recipeId }: { recipeId: string }) {
  const p = usePalette();
  const router = useRouter();
  const { prefs } = useStore();
  const recipe = recipeById(recipeId);
  const notes = recipe && prefs.kidAge ? kidNotes(recipe, prefs.kidAge) : [];
  if (!notes.length || !prefs.kidAge) return null;
  const first = notes.find((note) => note.kind === 'verme') ?? notes[0];
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: recipeId } })}
      accessibilityRole="button"
      accessibilityHint="Tarifi ve bütün notları açar"
      style={({ pressed }) => ({ marginTop: 28, padding: 16, borderRadius: radius.xl, backgroundColor: p.surfaceAlt, flexDirection: 'row', alignItems: 'center', gap: 12, opacity: pressed ? 0.85 : 1 })}>
      <View style={{ flex: 1, gap: 4 }}>
        <T v="small" style={{ fontFamily: font.bold }}>
          {AGE_LABEL[prefs.kidAge]}
        </T>
        <T style={{ fontSize: 15, lineHeight: 22 }}>{first.text}</T>
        {notes.length > 1 ? <T v="small" muted>{`${notes.length - 1} not daha tarifte`}</T> : null}
      </View>
      <Ionicons name="chevron-forward" size={20} color={p.inkMuted} />
    </Pressable>
  );
}

// Yalnız tarif verisinin gerçekten söylediği süzgeçler: süre, Fit işareti, mutfak etiketi, tür.
const MOODS: { key: string; label: string; filtre?: string; match: (r: Recipe) => boolean }[] = [
  { key: 'hizli', label: '30 dakikada', filtre: 'hizli', match: (r) => r.mins <= 30 && r.role === 'ana' },
  { key: 'hafif', label: 'Hafif', filtre: 'fit', match: (r) => r.fit && (r.role === 'ana' || r.role === 'corba' || r.role === 'salata') },
  { key: 'corba', label: 'Çorba', match: (r) => r.role === 'corba' },
  { key: 'kahvalti', label: 'Kahvaltı', match: (r) => r.role === 'kahvalti' },
];

function Mood({ allowed, skip }: { allowed: Recipe[]; skip?: string }) {
  const router = useRouter();
  const [key, setKey] = useState(MOODS[0].key);
  const mood = MOODS.find((m) => m.key === key)!;
  const list = photoFirst(allowed.filter((r) => r.id !== skip && mood.match(r)), (r) => r.id, 3).slice(0, 10);
  if (!allowed.length) return null;
  return (
    <View>
      <SectionRow title="Ne pişirelim?" right={mood.filtre ? 'Tümü' : undefined} onRight={() => router.push({ pathname: '/tarifler', params: { filtre: mood.filtre } })} />
      <View style={{ marginBottom: 12 }}>
        <Rail>
          {MOODS.map((m) => (
            <Chip key={m.key} label={m.label} selected={m.key === key} onPress={() => setKey(m.key)} />
          ))}
        </Rail>
      </View>
      {list.length ? (
        <Rail key={key}>
          {list.map((recipe) => (
            <PhotoCard key={recipe.id} recipe={recipe} width={168} />
          ))}
        </Rail>
      ) : (
        <T muted>Tercihlerine uyan tarif kalmadı.</T>
      )}
    </View>
  );
}

/** Diğer bölümler: sade satırlar. */
function Links({ today }: { today: string }) {
  const p = usePalette();
  const router = useRouter();
  const { plan } = useStore();
  const count = weekKeys(0, fromKey(today)).filter((day) => plan[day]).length;
  const rows: { icon: IconName; title: string; note: string; go: () => void }[] = [
    { icon: 'calendar-outline', title: 'Haftalık plan', note: count ? `${count} akşam planlı` : 'Bu hafta plan yok', go: () => router.push('/hafta') },
    { icon: 'ice-cream-outline', title: 'Tatlılar', note: 'Sütlü, şerbetli, meyveli', go: () => router.push('/tatli') },
    { icon: 'people-outline', title: 'Misafir sofrası', note: 'Menü, alışveriş, hazırlık saati', go: () => router.push('/misafir') },
    { icon: 'happy-outline', title: 'Miniklerin sofrası', note: 'Yaşa göre tabak notları', go: () => router.push('/cocuk') },
  ];
  return (
    <View style={{ marginTop: 32, borderTopWidth: 1, borderTopColor: p.line }}>
      {rows.map((row) => (
        <Pressable key={row.title} onPress={row.go} accessibilityRole="button" accessibilityLabel={`${row.title}. ${row.note}`} style={({ pressed }) => [styles.linkRow, { borderBottomColor: p.line, opacity: pressed ? 0.6 : 1 }]}>
          <Ionicons name={row.icon} size={22} color={p.ink} />
          <View style={{ flex: 1 }}>
            <T style={{ fontFamily: font.semi }}>{row.title}</T>
            <T v="small" muted>
              {row.note}
            </T>
          </View>
          <Ionicons name="chevron-forward" size={18} color={p.inkMuted} />
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  sides: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, borderTopWidth: 1, borderBottomWidth: 1 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, borderRadius: radius.lg, paddingHorizontal: 14 },
  tonightArt: { height: 160, borderRadius: radius.xl },
  tonightTitle: { fontFamily: font.display, fontSize: 24, lineHeight: 30, letterSpacing: -0.3 },
  square: { width: 48, height: 48, borderRadius: radius.md },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 64, paddingVertical: 10, borderBottomWidth: 1 },
});
