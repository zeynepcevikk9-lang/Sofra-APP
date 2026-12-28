import { Ionicons } from '@expo/vector-icons';
import { Redirect, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { DishArt } from '@/src/components/DishArt';
import { MenuCard, MenuKcal, menuRecipes, SwapList } from '@/src/components/MenuCard';
import { Screen } from '@/src/components/Screen';
import { Sheet } from '@/src/components/Sheet';
import { Button, Empty, IconButton, SectionRow, Skeleton, T } from '@/src/components/ui';
import { cookFromPantry, kidNotes, suggestDinner } from '@/src/engine';
import type { Menu } from '@/src/engine';
import { dayShort, fromKey, weekKeys } from '@/src/lib/dates';
import { recipeById } from '@/src/lib/recipes';
import { useToday } from '@/src/lib/useToday';
import { appScreenMetadata } from '@/src/seo/config';
import { useStore } from '@/src/state/store';
import { font, radius, usePalette } from '@/src/theme/tokens';

export function generateMetadata() {
  return appScreenMetadata('Bugün ne pişirsek?', 'Dolabına, vaktine ve damak zevkine göre bu akşamın menüsü.');
}

export default function Today() {
  const { ready, onboarded } = useStore();
  const router = useRouter();
  if (ready && !onboarded) return <Redirect href="/hosgeldin" />;
  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 20 }}>
        <T v="headline" accessibilityRole="header" style={{ flex: 1 }}>
          Bugün ne pişirsek?
        </T>
        <IconButton icon="person-outline" tone="soft" label="Profil ve tercihler" onPress={() => router.push('/profil')} />
      </View>
      {ready ? <Content /> : <Skeleton heights={[400, 52, 24, 120]} />}
    </Screen>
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
  const suggestion = useMemo(() => (saved ? null : suggestDinner({ ...s.menuContext, seed }, today)), [saved, s.menuContext, seed, today]);
  const menu = saved ?? edited ?? suggestion?.menu ?? null;
  const main = menu ? menuRecipes(menu)[0] : null;
  const cooked = !!main && s.cookLog.some((log) => log.date === today && log.recipeId === main.id);

  const another = () => {
    if (saved) s.setMenu(today, null);
    setEdited(null);
    // Komşu tohumlar bazen aynı ana yemeği verir; bu oturumda gösterilmemiş olanı ara.
    const shown = main ? [...seen, main.id] : seen;
    const plan = { ...s.plan };
    delete plan[today];
    let next = seed + 1;
    const fresh = (n: number) => !shown.includes(suggestDinner({ ...s.menuContext, plan, seed: n }, today)?.menu.dishes[0] ?? '');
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
        <MenuCard menu={menu} onSwap={setSwapping}>
          {!saved && !edited && suggestion?.reason.text ? (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Ionicons name="leaf-outline" size={18} color={p.brand} style={{ marginTop: 1 }} />
              <T v="small" color={p.brandDark} style={{ flex: 1 }}>
                {suggestion.reason.text}
              </T>
            </View>
          ) : null}
          <MenuKcal menu={menu} />
          {saved ? (
            <View style={{ gap: 10, marginTop: 8 }}>
              <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                <Ionicons name="checkmark-circle" size={18} color={p.ok} />
                <T v="small" color={p.brandDark}>
                  {cooked ? 'Bugün pişirdin. Afiyet olsun!' : 'Bu akşamın menüsü hazır.'}
                </T>
              </View>
              <Button label={cooked ? 'Yeniden pişir' : 'Pişirmeye başla'} kind={cooked ? 'soft' : 'primary'} onPress={() => router.push({ pathname: '/pisir', params: { id: main.id } })} />
              <Button label="Eksikleri gör" icon="basket-outline" kind="soft" onPress={() => router.push('/market')} />
              {cooked ? null : <TextLink label="Vazgeçtim, başka öner" onPress={another} />}
            </View>
          ) : (
            <View style={{ gap: 4, marginTop: 8 }}>
              <Button label="Bu akşam bunu yapalım" onPress={() => s.setMenu(today, menu)} />
              <TextLink label="Başka öneri" icon="refresh" onPress={another} />
            </View>
          )}
        </MenuCard>
      ) : (
        <NoSuggestion />
      )}

      {main && s.prefs.kidAge ? <KidSummary recipeId={main.id} /> : null}
      <FromPantry />
      <WeekTeaser today={today} />

      <Sheet visible={!!swapping && !!menu} onClose={() => setSwapping(null)} title="Yerine ne olsun?">
        {swapping && menu ? <SwapList day={today} menu={menu} dishId={swapping} seed={seed} onPick={pick} /> : null}
      </Sheet>
    </>
  );
}

function TextLink({ label, icon, onPress }: { label: string; icon?: 'refresh'; onPress: () => void }) {
  const p = usePalette();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => ({ minHeight: 44, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
      {icon ? <Ionicons name={icon} size={18} color={p.brand} /> : null}
      <T color={p.brand} style={{ fontFamily: font.semi, fontSize: 15 }}>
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
      style={({ pressed }) => ({ marginTop: 20, padding: 18, borderRadius: radius.xl, backgroundColor: p.accentSoft, flexDirection: 'row', alignItems: 'center', gap: 12, opacity: pressed ? 0.85 : 1 })}>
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
  const p = usePalette();
  const router = useRouter();
  const { menuContext, pantry } = useStore();
  const options = useMemo(() => cookFromPantry(menuContext, 8).filter((option) => option.have.length > 0), [menuContext]);
  const stocked = pantry.some((item) => item.state !== 'finished');
  if (stocked && !options.length) return null;
  return (
    <View>
      <SectionRow title="Elindekilerle" right={stocked ? 'Dolabım' : undefined} onRight={() => router.push('/dolap')} />
      {!stocked ? (
        <View style={{ gap: 12 }}>
          <T muted>Evde ne olduğunu söylersen önce onları değerlendiren yemekler öneririz.</T>
          <Button label="Dolabıma ekle" icon="add" kind="soft" onPress={() => router.push('/dolap')} />
        </View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ gap: 14, paddingHorizontal: 20, paddingBottom: 4 }}>
          {options.map(({ recipe, have, missing }) => (
            <Pressable
              key={recipe.id}
              onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: recipe.id } })}
              accessibilityRole="button"
              accessibilityHint="Tarifi açar"
              style={({ pressed }) => ({ width: 164, gap: 4, opacity: pressed ? 0.8 : 1 })}>
              <DishArt recipe={recipe} size={78} style={{ height: 112, borderRadius: radius.xl, marginBottom: 6 }} />
              <T numberOfLines={2} style={{ fontFamily: font.semi, lineHeight: 21 }}>
                {recipe.title}
              </T>
              <T v="small" color={p.brandDark} numberOfLines={2}>
                {`Dolabında: ${have.join(', ')}`}
              </T>
              {/* "Yok" denmez: dolaba yazılmamış olabilir. */}
              <T v="small" muted numberOfLines={2}>
                {missing.length ? `Ayrıca: ${missing.join(', ')}` : 'Gerekenlerin hepsi kayıtlı'}
              </T>
            </Pressable>
          ))}
        </ScrollView>
      )}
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
      <SectionRow title="Bu hafta" right="Haftam" onRight={() => router.push('/hafta')} />
      <Pressable
        onPress={() => router.push('/hafta')}
        accessibilityRole="button"
        accessibilityLabel={count ? `Bu hafta ${count} akşam planlı. Haftamı aç` : 'Bu hafta planlı akşam yok. Haftamı kur'}
        style={({ pressed }) => ({ gap: 14, opacity: pressed ? 0.8 : 1 })}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {days.map((day) => {
            const main = plan[day] ? recipeById(plan[day].dishes[0]) : null;
            const isToday = day === today;
            return (
              <View key={day} style={{ alignItems: 'center', gap: 8 }}>
                <T v="tiny" color={isToday ? p.brandDark : p.inkMuted} style={isToday ? { fontFamily: font.heavy } : null}>
                  {dayShort(day)}
                </T>
                {main ? (
                  <DishArt recipe={main} size={30} style={{ width: 42, height: 42, borderRadius: 21, borderWidth: isToday ? 2 : 0, borderColor: p.brand }} />
                ) : (
                  <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: p.surfaceAlt, borderWidth: isToday ? 2 : 0, borderColor: p.brand }} />
                )}
              </View>
            );
          })}
        </View>
        <T muted>{count ? `${count} akşam planlı.` : 'Henüz plan yok. Haftanın akşamlarını tek dokunuşla kurabilirsin.'}</T>
      </Pressable>
    </View>
  );
}
