import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, useRouter } from 'expo-router';
import { ReactNode, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Banner } from '@/src/components/Banner';
import { CuisineRail } from '@/src/components/CuisineRail';
import { DishArt, hasPhoto, photoFirst } from '@/src/components/DishArt';
import { AllergyWarning, DishRow, MenuKcal, menuRecipes, SwapList } from '@/src/components/MenuCard';
import { MarketCard } from '@/src/components/market/MarketCard';
import { AddDish, appendDish, backToMenu, MealControls, mealModeOf, UsedFromPantry } from '@/src/components/Meal';
import { ExpiryReminder } from '@/src/components/pantry/Expiry';
import { PantryHub } from '@/src/components/pantry/PantryHub';
import { PrepCard } from '@/src/components/PrepCard';
import { PhotoCard, Rail, Tile } from '@/src/components/Rail';
import { Sheet } from '@/src/components/Sheet';
import { SofraSaati } from '@/src/components/SofraSaati';
import { Button, Chip, Empty, IconButton, SectionRow, Skeleton, T } from '@/src/components/ui';
import type { IconName } from '@/src/components/ui';
import { allowedRecipes, kidNotes, type Menu, type Recipe } from '@/src/engine';
import { useOwnPhoto } from '@/src/lib/ownPhotos';
import { dayName, dayShort, fromKey, shortDate, weekKeys } from '@/src/lib/dates';
import { kcalText, recipeById } from '@/src/lib/recipes';
import { suggestPictured } from '@/src/lib/suggest';
import { useToday } from '@/src/lib/useToday';
import { appScreenMetadata } from '@/src/seo/config';
import { MealMode, useStore } from '@/src/state/store';
import { font, onPhoto, onPhotoSoft, radius, shade, usePalette } from '@/src/theme/tokens';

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
            Bugün ne pişirsek?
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
      <Banner
        image="sofra"
        eyebrow={`Sofra · ${dayName(today)}, ${shortDate(today)}`}
        title="Bugün ne pişirsek?"
        height={180}
        action={<IconButton icon="person-outline" label="Profil ve tercihler" color={onPhoto} style={{ backgroundColor: shade(0.5) }} onPress={() => router.push('/profil')} />}
      />

      <View style={{ paddingHorizontal: 20 }}>
        <ExpiryReminder />
        <Entries />
        <MarketCard />

        {menu && main ? (
          <View style={{ gap: 10 }}>
            <SectionRow title={saved ? 'Bu akşam sofrada' : 'Bu akşam için öneri'} />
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
            {saved ? (
              <View accessibilityLiveRegion="polite" style={styles.line}>
                <Ionicons name="checkmark-circle" size={18} color={p.ok} />
                <T v="small" color={p.brandDark} style={{ flex: 1 }}>
                  {cooked ? 'Bugün pişirdin. Afiyet olsun!' : 'Bu akşamın menüsü hazır.'}
                </T>
                {cooked ? null : <TextLink label="Başka öner" icon="refresh" onPress={another} />}
              </View>
            ) : !edited && suggestion?.reason.text && !['expiry', 'low_stock', 'pantry'].includes(suggestion.reason.code) ? (
              <View style={styles.line}>
                <Ionicons name="leaf-outline" size={18} color={p.brand} />
                <T v="small" color={p.brandDark} style={{ flex: 1 }}>
                  {suggestion.reason.text}
                </T>
              </View>
            ) : null}
            <AllergyWarning recipes={[main, ...sides]} />
            {mode === 'menu' ? (
              <View>
                <T v="label" color={p.eyebrow} style={{ marginTop: 8, marginBottom: 2 }}>
                  Menüde yanında
                </T>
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
                <Button label="Yemek ekle (çorba, salata, tatlı…)" icon="add" kind="soft" onPress={() => setAdding(true)} style={{ marginTop: 6 }} />
              </View>
            ) : null}
            <MenuKcal menu={menu} />
          </View>
        ) : (
          <NoSuggestion />
        )}

        <View style={{ marginTop: 20 }}>
          <PantryHub />
        </View>

        <View style={{ marginTop: 20, gap: 12 }}>
          {menu && main && !cooked ? <SofraSaati day={today} today={today} menu={menu} collapsed /> : null}
          <PrepCard today={today} tonight />
        </View>

        <SectionRow title="Dünya mutfağı" right="Tarifler" onRight={() => router.push('/tarifler')} />
        <CuisineRail recipes={allowed} onSelect={(mutfak) => router.push({ pathname: '/tarifler', params: { mutfak } })} />

        <Mood allowed={allowed} skip={main?.id} />
        {main && s.prefs.kidAge ? <KidSummary recipeId={main.id} /> : null}
        <Doors />
        <Desserts allowed={allowed} />
        <WeekTeaser today={today} />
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

/** Üç net giriş: tek tarif, bütün menü, dolaptan. */
function Entries() {
  const p = usePalette();
  const router = useRouter();
  const entries: { label: string; sub: string; icon: IconName; bg: string; fg: string; go: () => void }[] = [
    { label: 'Tek tarif', sub: 'Ara ve seç', icon: 'book', bg: p.accentInk, fg: p.brandInk, go: () => router.push('/tarifler') },
    { label: 'Menü oluştur', sub: 'Haftanı kur', icon: 'restaurant', bg: p.saffron, fg: p.saffronOn, go: () => router.push('/hafta') },
    { label: 'Dolabımdan bul', sub: 'Evdekilerle', icon: 'basket', bg: p.plum, fg: p.brandInk, go: () => router.push({ pathname: '/dolap', params: { gorunum: 'pisir' } }) },
  ];
  return (
    <View style={{ flexDirection: 'row', gap: 8, marginVertical: 14 }}>
      {entries.map((entry) => (
        <Pressable key={entry.label} onPress={entry.go} accessibilityRole="button" accessibilityLabel={`${entry.label}: ${entry.sub}`} style={({ pressed }) => [styles.entry, { backgroundColor: entry.bg, opacity: pressed ? 0.85 : 1 }]}>
          <Ionicons name={entry.icon} size={22} color={entry.fg} />
          <View>
            <T numberOfLines={2} style={[styles.entryLabel, { color: entry.fg }]}>
              {entry.label}
            </T>
            <T v="tiny" color={entry.fg}>
              {entry.sub}
            </T>
          </View>
        </Pressable>
      ))}
    </View>
  );
}

/** Bu akşamın yemeği: fotoğraf üstünde adı, altında yapılacaklar. */
function Tonight({ main, people, children, planned, cooked, onSwap, onAnother, onPlan }: { main: Recipe; people: string; children: ReactNode; planned: boolean; cooked: boolean; onSwap: () => void; onAnother: () => void; onPlan: () => void }) {
  const p = usePalette();
  const router = useRouter();
  const { prefs } = useStore();
  const own = useOwnPhoto(main.id);
  const pictured = !!own || hasPhoto(main.id);
  const meta = [`${main.mins} dk`, prefs.fitOn && main.nutrition ? kcalText(main.nutrition.kcal) : null, main.draft ? 'Taslak tarif' : null].filter(Boolean).join('  ·  ');
  return (
    <View style={[styles.tonight, { backgroundColor: p.surface, borderColor: p.line }]}>
      <Pressable onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: main.id, kisi: people } })} accessibilityRole="link" accessibilityLabel={`${main.title} tarifini aç`} style={{ height: pictured ? 250 : 128 }}>
        <DishArt recipe={main} strong style={StyleSheet.absoluteFill} />
        <LinearGradient colors={[shade(0), shade(0.1), shade(0.88)]} locations={[0, 0.4, 1]} style={StyleSheet.absoluteFill} />
        <View style={styles.tonightText}>
          <T numberOfLines={2} style={styles.tonightTitle} color={onPhoto}>
            {main.title}
          </T>
          <T v="small" color={onPhotoSoft}>
            {meta}
          </T>
        </View>
      </Pressable>
      <View style={{ gap: 12, paddingHorizontal: 14, paddingTop: 12 }}>{children}</View>
      <View style={{ flexDirection: 'row', gap: 8, padding: 10 }}>
        <Button
          kind="accent"
          label={planned ? (cooked ? 'Yeniden pişir' : 'Pişirmeye başla') : 'Bu akşam bunu yapalım'}
          onPress={planned ? () => router.push({ pathname: '/pisir', params: { id: main.id, people } }) : onPlan}
          style={{ flex: 1, paddingHorizontal: 8 }}
        />
        {planned ? (
          <IconButton icon="basket-outline" tone="soft" label="Eksikleri gör" style={styles.square} onPress={() => router.push('/market')} />
        ) : (
          <IconButton icon="refresh" tone="soft" label="Başka öneri" style={styles.square} onPress={onAnother} />
        )}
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
            ? 'Alerji seçtin. Bu durumda yalnız denenip doğrulanmış tarifleri öneriyoruz ve henüz böyle bir tarifimiz yok. Riske atmak yerine boş bırakmayı seçtik.'
            : 'Sevmediklerin arasından birkaçını çıkarırsan ya da süreyi biraz uzatırsan yeniden önerebiliriz.'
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
      style={({ pressed }) => ({ marginTop: 28, padding: 18, borderRadius: radius.xl, backgroundColor: p.accentSoft, flexDirection: 'row', alignItems: 'center', gap: 12, opacity: pressed ? 0.85 : 1 })}>
      <View style={{ flex: 1, gap: 4 }}>
        <T v="small" color={p.accentInk} style={{ fontFamily: font.bold }}>
          {AGE_LABEL[prefs.kidAge]}
        </T>
        <T style={{ fontSize: 15, lineHeight: 22 }}>{first.text}</T>
        {notes.length > 1 ? <T v="small" color={p.accentInk}>{`${notes.length - 1} not daha tarifte`}</T> : null}
      </View>
      <Ionicons name="chevron-forward" size={20} color={p.accentInk} />
    </Pressable>
  );
}

/** Üç ayrı kapı: Tatlı, Misafir sofrası, Çocuk. */
function Doors() {
  const router = useRouter();
  return (
    <View style={{ marginTop: 40, gap: 12 }}>
      <Tile recipe={recipeById('recipe_sutlac')!} eyebrow="Tatlı köşesi" title="Tatlıya da yer var" text="Sütlüden şerbetliye, hafifinden kekine" height={212} onPress={() => router.push('/tatli')} />
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Tile recipe={recipeById('recipe_karniyarik')!} title="Misafir sofrası" text="Sofrayı birlikte kuralım" height={176} style={{ flex: 1 }} onPress={() => router.push('/misafir')} />
        <Tile recipe={recipeById('recipe_meyve_salatasi')!} title="Miniklerin sofrası" text="Yaşına göre notlar" height={176} style={{ flex: 1 }} onPress={() => router.push('/cocuk')} />
      </View>
    </View>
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
      <SectionRow title="Canın ne çekiyor?" right={mood.filtre ? 'Tümü' : undefined} onRight={() => router.push({ pathname: '/tarifler', params: { filtre: mood.filtre } })} />
      <View style={{ marginBottom: 14 }}>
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

function Desserts({ allowed }: { allowed: Recipe[] }) {
  const router = useRouter();
  const list = photoFirst(allowed.filter((r) => r.role === 'tatli'), (r) => r.id, 4).slice(0, 10);
  if (!list.length) return null;
  return (
    <View>
      <SectionRow title="Üstüne tatlı" right="Tatlı köşesi" onRight={() => router.push('/tatli')} />
      <Rail>
        {list.map((recipe) => (
          <PhotoCard key={recipe.id} recipe={recipe} width={140} height={140} />
        ))}
      </Rail>
    </View>
  );
}

function WeekTeaser({ today }: { today: string }) {
  const p = usePalette();
  const router = useRouter();
  const { plan } = useStore();
  const days = weekKeys(0, fromKey(today));
  const count = days.filter((day) => plan[day]).length;
  return (
    <View>
      <SectionRow title="Bu hafta" right="Planım" onRight={() => router.push('/hafta')} />
      <Pressable
        onPress={() => router.push('/hafta')}
        accessibilityRole="button"
        accessibilityLabel={count ? `Bu hafta ${count} akşam planlı. Haftamı aç` : 'Bu hafta planlı akşam yok. Haftamı kur'}
        style={({ pressed }) => ({ gap: 14, padding: 16, borderRadius: 24, backgroundColor: p.brandSoft, opacity: pressed ? 0.8 : 1 })}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {days.map((day) => {
            const main = plan[day] ? recipeById(plan[day].dishes[0]) : null;
            const isToday = day === today;
            return (
              <View key={day} style={{ alignItems: 'center', gap: 8 }}>
                <T v="tiny" color={p.brandDark} style={isToday ? { fontFamily: font.heavy } : null}>
                  {dayShort(day)}
                </T>
                {main ? (
                  <DishArt recipe={main} size={38} style={{ width: 40, height: 40, borderRadius: 20, borderWidth: isToday ? 2 : 0, borderColor: p.ink }} />
                ) : (
                  <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: p.surface, borderWidth: isToday ? 2 : 0, borderColor: p.brand }} />
                )}
              </View>
            );
          })}
        </View>
        <T v="small" color={p.brandDark}>
          {count ? `${count} akşam planlı.` : 'Henüz plan yok. Haftanın akşamlarını tek dokunuşla kurabilirsin.'}
        </T>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  entry: { flex: 1, minHeight: 96, borderRadius: 20, paddingVertical: 10, paddingHorizontal: 8, justifyContent: 'space-between', gap: 8 },
  entryLabel: { fontFamily: font.bold, fontSize: 13, lineHeight: 17 },
  tonight: { borderRadius: 26, borderWidth: 1, overflow: 'hidden' },
  tonightText: { position: 'absolute', left: 16, right: 16, bottom: 12, gap: 2 },
  tonightTitle: { fontFamily: font.displayBold, fontSize: 28, lineHeight: 33, letterSpacing: -0.6 },
  square: { width: 48, height: 52, borderRadius: 18 },
});
