import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, useFocusEffect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DishArt } from '@/src/components/DishArt';
import { AllergyWarning, DishRow, MenuKcal, menuRecipes, SwapList } from '@/src/components/MenuCard';
import { PrepCard } from '@/src/components/PrepCard';
import { PhotoCard, Rail, Tile } from '@/src/components/Rail';
import { Sheet } from '@/src/components/Sheet';
import { SofraSaati } from '@/src/components/SofraSaati';
import { Button, Chip, Empty, IconButton, SectionRow, Skeleton, T } from '@/src/components/ui';
import type { IconName } from '@/src/components/ui';
import { RECIPE_PHOTOS } from '@/src/content/photos';
import { allowedRecipes, cookFromPantry, kidNotes, suggestDinner, type Menu, type MenuContext, type Recipe } from '@/src/engine';
import { useOwnPhoto } from '@/src/lib/ownPhotos';
import { dayName, dayShort, fromKey, shortDate, weekKeys } from '@/src/lib/dates';
import { kcalText, recipeById } from '@/src/lib/recipes';
import { useToday } from '@/src/lib/useToday';
import { appScreenMetadata } from '@/src/seo/config';
import { useStore } from '@/src/state/store';
import { font, radius, usePalette } from '@/src/theme/tokens';

export function generateMetadata() {
  return appScreenMetadata('Bugün ne pişirsek?', 'Dolabına, vaktine ve damak zevkine göre bu akşamın menüsü.');
}

const ON_PHOTO = '#FFF8EC';

/** Ana sayfanın büyük görseli için fotoğraflı ana yemeği tercih eder; dolapta bozulacak ya da azalan ürün varsa öneriye dokunmaz. */
function suggestPictured(ctx: MenuContext, day: string) {
  const first = suggestDinner(ctx, day);
  if (!first || first.reason.code === 'expiry' || first.reason.code === 'low_stock') return first;
  for (let step = 0; step < 12; step++) {
    const next = step ? suggestDinner({ ...ctx, seed: (ctx.seed ?? 0) + step * 101 }, day) : first;
    if (next && RECIPE_PHOTOS[next.menu.dishes[0]]) return next;
  }
  return first;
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
          <Skeleton heights={[440, 24, 200]} />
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
  const [seed, setSeed] = useState(0);
  const [seen, setSeen] = useState<string[]>([]); // bu oturumda gösterilen ana yemekler
  const [edited, setEdited] = useState<Menu | null>(null); // öneride elle yapılan değişiklik, henüz plana yazılmadı
  const [swapping, setSwapping] = useState<string | null>(null);

  const saved = s.plan[today] ?? null;
  const suggestion = useMemo(() => (saved ? null : suggestPictured({ ...s.menuContext, seed }, today)), [saved, s.menuContext, seed, today]);
  const menu = saved ?? edited ?? suggestion?.menu ?? null;
  const [main, ...sides] = menu ? menuRecipes(menu) : [];
  const cooked = !!main && s.cookLog.some((log) => log.date === today && log.recipeId === main.id);
  const allowed = useMemo(() => allowedRecipes(s.recipes, s.prefs), [s.recipes, s.prefs]);

  const another = () => {
    if (saved) s.setMenu(today, null);
    setEdited(null);
    // Komşu tohumlar bazen aynı ana yemeği verir; bu oturumda gösterilmemiş olanı ara.
    const shown = main ? [...seen, main.id] : seen;
    const plan = { ...s.plan };
    delete plan[today];
    let next = seed + 1;
    const fresh = (n: number) => !shown.includes(suggestPictured({ ...s.menuContext, plan, seed: n }, today)?.menu.dishes[0] ?? '');
    while (next < seed + 20 && !fresh(next)) next++;
    setSeen(fresh(next) ? shown : []);
    setSeed(next);
  };
  const pick = (next: Menu) => {
    if (saved) s.setMenu(today, next);
    else setEdited(next);
    setSwapping(null);
  };

  return (
    <>
      {menu && main ? (
        <Hero
          main={main}
          today={today}
          planned={!!saved}
          cooked={cooked}
          onSwap={() => setSwapping(main.id)}
          onAnother={another}
          onPlan={() => s.setMenu(today, menu)}
        />
      ) : (
        <NoSuggestion />
      )}

      <View style={{ paddingHorizontal: 20 }}>
        {menu && main ? (
          <View style={{ marginTop: 16, gap: 10 }}>
            {saved ? (
              <View accessibilityLiveRegion="polite" style={styles.line}>
                <Ionicons name="checkmark-circle" size={18} color={p.ok} />
                <T v="small" color={p.brandDark} style={{ flex: 1 }}>
                  {cooked ? 'Bugün pişirdin. Afiyet olsun!' : 'Bu akşamın menüsü hazır.'}
                </T>
                {cooked ? null : <TextLink label="Başka öner" icon="refresh" onPress={another} />}
              </View>
            ) : !edited && suggestion?.reason.text ? (
              <View style={styles.line}>
                <Ionicons name="leaf-outline" size={18} color={p.brand} />
                <T v="small" color={p.brandDark} style={{ flex: 1 }}>
                  {suggestion.reason.text}
                </T>
              </View>
            ) : null}
            <AllergyWarning recipes={[main, ...sides]} />
            {sides.length ? (
              <View>
                <T v="label" color={p.eyebrow} style={{ marginTop: 8, marginBottom: 2 }}>
                  Yanında
                </T>
                {sides.map((dish) => (
                  <DishRow
                    key={dish.id}
                    recipe={dish}
                    hint="Tarifi açar"
                    onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: dish.id } })}
                    right={<IconButton icon="swap-horizontal" label={`${dish.title} yerine başka yemek seç`} onPress={() => setSwapping(dish.id)} />}
                  />
                ))}
              </View>
            ) : null}
            <MenuKcal menu={menu} />
          </View>
        ) : null}

        <View style={{ marginTop: 24, gap: 12 }}>
          {menu && main && !cooked ? <SofraSaati day={today} today={today} menu={menu} collapsed /> : null}
          <PrepCard today={today} tonight />
        </View>

        <Quick allowed={allowed} skip={main?.id} />
        <FromPantry />
        {main && s.prefs.kidAge ? <KidSummary recipeId={main.id} /> : null}
        <Doors />
        <Mood allowed={allowed} />
        <Desserts allowed={allowed} />
        <WeekTeaser today={today} />
      </View>

      <Sheet visible={!!swapping && !!menu} onClose={() => setSwapping(null)} title="Yerine ne olsun?">
        {swapping && menu ? <SwapList day={today} menu={menu} dishId={swapping} seed={seed} onPick={pick} /> : null}
      </Sheet>
    </>
  );
}

/** Ekranın odağı: kenardan kenara bu akşamın yemeği. */
function Hero({ main, today, planned, cooked, onSwap, onAnother, onPlan }: { main: Recipe; today: string; planned: boolean; cooked: boolean; onSwap: () => void; onAnother: () => void; onPlan: () => void }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { prefs } = useStore();
  const window = useWindowDimensions();
  // Fotoğraf yoksa büyük alan boş bir renk bloğu gibi durur: kapak alçalır, altındaki içerik görünür.
  const own = useOwnPhoto(main.id);
  const pictured = !!(own || RECIPE_PHOTOS[main.id]);
  const height = Math.round(pictured ? Math.min(600, Math.max(460, window.height * 0.66)) : Math.min(440, Math.max(380, window.height * 0.48)));
  const [focused, setFocused] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );
  const open = () => router.push({ pathname: '/recipe/[id]', params: { id: main.id } });
  const meta = [`${main.mins} dk`, prefs.fitOn && main.nutrition ? kcalText(main.nutrition.kcal) : null, main.draft ? 'Taslak tarif' : null].filter(Boolean).join('  ·  ');

  return (
    <View style={{ height }}>
      {focused ? <StatusBar style="light" /> : null}
      <Pressable onPress={open} accessibilityRole="link" accessibilityLabel={`${main.title} tarifini aç`} style={StyleSheet.absoluteFill}>
        <DishArt recipe={main} size={200} lift={Math.round(height * 0.36)} style={StyleSheet.absoluteFill} />
      </Pressable>
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(22,14,10,0.62)', 'rgba(22,14,10,0)', 'rgba(22,14,10,0)', 'rgba(22,14,10,0.72)', 'rgba(22,14,10,0.94)']}
        locations={[0, 0.24, 0.42, 0.72, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View pointerEvents="box-none" style={[styles.heroTop, { paddingTop: insets.top + 14 }]}>
        <View pointerEvents="none" style={{ flex: 1 }}>
          <T v="h2" color={ON_PHOTO}>
            Sofra
          </T>
          <T v="small" color="#F1E4D0">
            {`${dayName(today)}, ${shortDate(today)}`}
          </T>
        </View>
        <IconButton icon="person-outline" label="Profil ve tercihler" color={ON_PHOTO} style={styles.glass} onPress={() => router.push('/profil')} />
      </View>
      <View pointerEvents="box-none" style={styles.heroBottom}>
        <View pointerEvents="none" style={{ gap: 6 }}>
          <T v="label" color="#F4CDB0">
            {planned ? 'Bu akşamın yemeği' : 'Bugünün tarifi'}
          </T>
          <T accessibilityRole="header" numberOfLines={3} style={styles.heroTitle} color={ON_PHOTO}>
            {main.title}
          </T>
          <T v="small" color="#F1E4D0">
            {meta}
          </T>
        </View>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
          <HeroButton
            label={planned ? (cooked ? 'Yeniden pişir' : 'Pişirmeye başla') : 'Bu akşam bunu yapalım'}
            onPress={planned ? () => router.push({ pathname: '/pisir', params: { id: main.id } }) : onPlan}
          />
          {planned ? (
            <IconButton icon="basket-outline" label="Eksikleri gör" color={ON_PHOTO} style={styles.round} onPress={() => router.push('/market')} />
          ) : (
            <IconButton icon="refresh" label="Başka öneri" color={ON_PHOTO} style={styles.round} onPress={onAnother} />
          )}
          <IconButton icon="swap-horizontal" label={`${main.title} yerine başka yemek seç`} color={ON_PHOTO} style={styles.round} onPress={onSwap} />
        </View>
      </View>
    </View>
  );
}

function HeroButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.heroButton, { opacity: pressed ? 0.85 : 1 }]}>
      <T color="#2B231C" style={{ fontFamily: font.bold, textAlign: 'center' }}>
        {label}
      </T>
    </Pressable>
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
  const insets = useSafeAreaInsets();
  const { prefs } = useStore();
  const allergy = prefs.allergies.length > 0;
  return (
    <View style={{ paddingHorizontal: 20, paddingTop: insets.top + 20, gap: 20 }}>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <T v="headline" accessibilityRole="header" style={{ flex: 1 }}>
          Bugün ne pişirsek?
        </T>
        <IconButton icon="person-outline" tone="soft" label="Profil ve tercihler" onPress={() => router.push('/profil')} />
      </View>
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

function Quick({ allowed, skip }: { allowed: Recipe[]; skip?: string }) {
  const router = useRouter();
  const quick = allowed.filter((r) => r.role === 'ana' && r.mins <= 30 && r.id !== skip).slice(0, 10);
  if (!quick.length) return null;
  return (
    <View>
      <SectionRow title="30 dakikada sofrada" right="Tümü" onRight={() => router.push({ pathname: '/tarifler', params: { filtre: 'hizli' } })} />
      <Rail>
        {quick.map((recipe) => (
          <PhotoCard key={recipe.id} recipe={recipe} width={196} height={232} />
        ))}
      </Rail>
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

function FromPantry() {
  const router = useRouter();
  const { menuContext, pantry } = useStore();
  const options = useMemo(() => cookFromPantry(menuContext, 10).filter((option) => option.have.length > 0), [menuContext]);
  const stocked = pantry.some((item) => item.state !== 'finished');
  if (stocked && !options.length) return null;
  return (
    <View>
      <SectionRow title="Dolabından çıkanlar" right={stocked ? 'Dolabım' : undefined} onRight={() => router.push('/dolap')} />
      {!stocked ? (
        <View style={{ gap: 12 }}>
          <T muted>Evde ne olduğunu söylersen önce onları değerlendiren yemekler öneririz.</T>
          <Button label="Dolabıma ekle" icon="add" kind="soft" onPress={() => router.push('/dolap')} />
        </View>
      ) : (
        <Rail>
          {options.map(({ recipe, have, missing }) => (
            // "Yok" denmez: dolaba yazılmamış olabilir.
            <PhotoCard key={recipe.id} recipe={recipe} width={156} meta={`${recipe.mins} dk · ${missing.length ? `+${missing.length} malzeme` : 'hepsi kayıtlı'}`} note={`Dolabında: ${have.join(', ')}`} />
          ))}
        </Rail>
      )}
    </View>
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

const MOODS: { key: string; label: string; match: (r: Recipe) => boolean }[] = [
  { key: 'hafif', label: 'Hafif', match: (r) => r.fit && (r.role === 'ana' || r.role === 'corba' || r.role === 'salata') },
  { key: 'corba', label: 'Çorba', match: (r) => r.role === 'corba' },
  { key: 'dunya', label: 'Dünya mutfağı', match: (r) => r.tags.includes('dunya') },
  { key: 'mevsim', label: 'Mevsimlik', match: (r) => r.tags.includes('mevsim') && r.role !== 'tatli' },
  { key: 'kahvalti', label: 'Kahvaltı', match: (r) => r.role === 'kahvalti' },
];

function Mood({ allowed }: { allowed: Recipe[] }) {
  const [mood, setMood] = useState(MOODS[0].key);
  const list = allowed.filter(MOODS.find((m) => m.key === mood)!.match).slice(0, 10);
  if (!allowed.length) return null;
  return (
    <View>
      <SectionRow title="Canın ne çekiyor?" />
      <View style={{ marginBottom: 14 }}>
        <Rail>
          {MOODS.map((m) => (
            <Chip key={m.key} label={m.label} selected={m.key === mood} onPress={() => setMood(m.key)} />
          ))}
        </Rail>
      </View>
      {list.length ? (
        <Rail key={mood}>
          {list.map((recipe) => (
            <PhotoCard key={recipe.id} recipe={recipe} width={156} />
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
  const list = allowed.filter((r) => r.role === 'tatli').slice(0, 10);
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
  heroTop: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20 },
  heroBottom: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 20 },
  heroTitle: { fontFamily: font.displayBold, fontSize: 40, lineHeight: 46, letterSpacing: -1.2 },
  heroButton: { flex: 1, minHeight: 54, borderRadius: 27, backgroundColor: ON_PHOTO, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  glass: { backgroundColor: 'rgba(20,12,8,0.35)' },
  round: { width: 54, height: 54, borderRadius: 27, backgroundColor: 'rgba(255,248,236,0.16)', borderWidth: 1, borderColor: 'rgba(255,248,236,0.4)' },
});
