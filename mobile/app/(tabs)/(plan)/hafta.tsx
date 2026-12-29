import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { DishArt } from '@/src/components/DishArt';
import { AllergyWarning, DishRow, MenuKcal, menuRecipes, SwapList } from '@/src/components/MenuCard';
import { AddDish, appendDish, backToMenu, MealControls, mealModeOf, UsedFromPantry } from '@/src/components/Meal';
import { PlanHead } from '@/src/components/PlanHead';
import { PrepCard } from '@/src/components/PrepCard';
import { Screen } from '@/src/components/Screen';
import { Sheet } from '@/src/components/Sheet';
import { SofraSaati } from '@/src/components/SofraSaati';
import { TextButton } from '@/src/components/parts';
import { BackLink, Button, IconButton, Skeleton, T } from '@/src/components/ui';
import { menuNutrition, suggestWeek } from '@/src/engine';
import { dayName, dayShort, fromKey, shortDate, weekKeys } from '@/src/lib/dates';
import { kcalText } from '@/src/lib/recipes';
import { suggestPictured } from '@/src/lib/suggest';
import { useToday } from '@/src/lib/useToday';
import { appScreenMetadata } from '@/src/seo/config';
import { MealMode, useStore } from '@/src/state/store';
import { font, radius, usePalette } from '@/src/theme/tokens';

export function generateMetadata() {
  return appScreenMetadata('Haftam', 'Haftanın akşam menülerini tek dokunuşla kur, dilediğini değiştir.');
}

export default function Week() {
  const { ready } = useStore();
  return (
    <Screen>
      <PlanHead current="hafta" />
      {ready ? <Content /> : <Skeleton heights={[44, 72, 72, 72, 72, 72, 72, 72]} />}
    </Screen>
  );
}

const weekName = (offset: number) => (offset === 0 ? 'Bu hafta' : offset === 1 ? 'Gelecek hafta' : offset === -1 ? 'Geçen hafta' : offset > 0 ? `${offset} hafta sonra` : `${-offset} hafta önce`);

function Content() {
  const p = usePalette();
  const router = useRouter();
  const today = useToday();
  const s = useStore();
  const [offset, setOffset] = useState(0);
  const [openDay, setOpenDay] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [notice, setNotice] = useState('');

  const days = useMemo(() => weekKeys(offset, fromKey(today)), [offset, today]);
  const ahead = days.filter((day) => day >= today); // geçmiş günler hiçbir zaman otomatik doldurulmaz
  const empty = ahead.filter((day) => !s.plan[day]);
  const planned = days.length - days.filter((day) => !s.plan[day]).length;
  const tonight = s.plan[today];
  const cooked = !!tonight && s.cookLog.some((log) => log.date === today && tonight.dishes.includes(log.recipeId));

  const move = (step: number) => {
    setOffset((n) => n + step);
    setNotice('');
  };
  const fill = (targets: string[], freshSeed?: number) => {
    const plan = { ...s.plan };
    if (freshSeed) for (const day of targets) delete plan[day];
    const next = suggestWeek({ ...s.menuContext, plan, seed: freshSeed ?? 0 }, targets);
    const made = targets.filter((day) => next[day]?.dishes.length);
    // "Tek yemek" seçilen akşama eşlikçi konmaz.
    s.mergePlan(Object.fromEntries(made.map((day) => [day, s.mealMode[day] === 'tek' ? { dishes: next[day].dishes.slice(0, 1) } : next[day]])));
    setNotice(
      made.length === targets.length
        ? `${made.length} akşam hazır. Beğenmediğin güne dokunup değiştirebilirsin.`
        : made.length
          ? `${targets.length} günden ${made.length} tanesini kurabildik. Tercihlerine uyan başka yemek kalmadı.`
          : s.prefs.allergies.length
            ? 'Alerji seçtiğin için yalnız denenip doğrulanmış tarifleri önerebiliriz; henüz böyle bir tarifimiz yok.'
            : 'Tercihlerine uyan yemek bulamadık. Profilden sevmediklerini veya süreyi gözden geçirebilirsin.',
    );
  };

  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
        <View style={{ flex: 1 }} accessibilityLiveRegion="polite">
          <T style={{ fontFamily: font.semi }}>{weekName(offset)}</T>
          <T v="small" muted>{`${shortDate(days[0])} – ${shortDate(days[6])}`}</T>
        </View>
        {offset !== 0 ? <Button label="Bugün" kind="ghost" onPress={() => move(-offset)} style={{ minHeight: 44, paddingVertical: 4, marginRight: 4 }} /> : null}
        <IconButton icon="chevron-back" label="Önceki hafta" onPress={() => move(-1)} />
        <IconButton icon="chevron-forward" label="Sonraki hafta" onPress={() => move(1)} />
      </View>

      <View>
        {days.map((day, i) => (
          <DayRow key={day} day={day} today={today} first={i === 0} onPress={() => setOpenDay(day)} />
        ))}
      </View>

      <View style={{ marginTop: 16, gap: 8 }}>
        {ahead.length && empty.length ? <Button label={empty.length === ahead.length ? 'Haftamı kur' : 'Boş günleri doldur'} onPress={() => fill(empty)} /> : null}
        {notice ? (
          <T v="small" color={p.ink} accessibilityLiveRegion="polite">
            {notice}
          </T>
        ) : null}
        {planned > 0 && ahead.length && offset <= 1 ? <Button label="Haftanın market listesi" icon="basket-outline" kind="soft" onPress={() => router.push({ pathname: '/market', params: { hafta: String(offset) } })} /> : null}
        {ahead.some((day) => s.plan[day]) ? <TextButton label="Baştan kur" icon="refresh" onPress={() => setConfirm(true)} style={{ alignSelf: 'center' }} /> : null}
      </View>

      {offset === 0 ? (
        <View style={{ marginTop: 24, gap: 12 }}>
          {tonight && !cooked ? <SofraSaati day={today} today={today} menu={tonight} collapsed /> : null}
          <PrepCard today={today} />
        </View>
      ) : null}

      <Pressable onPress={() => router.push('/misafir')} accessibilityRole="link" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, marginTop: 24, borderTopWidth: 1, borderBottomWidth: 1, borderColor: p.line, opacity: pressed ? 0.6 : 1 })}>
        <Ionicons name="people-outline" size={22} color={p.ink} />
        <T style={{ flex: 1, fontFamily: font.semi }}>Misafir sofrası</T>
        <Ionicons name="chevron-forward" size={18} color={p.inkMuted} />
      </Pressable>

      <DaySheet key={openDay ?? 'kapali'} day={openDay} today={today} onClose={() => setOpenDay(null)} />

      <Sheet visible={confirm} onClose={() => setConfirm(false)} title="Haftayı baştan kuralım mı?">
        <T muted>{`${ahead.length === 1 ? dayName(ahead[0]) : `${dayName(ahead[0])} gününden ${dayName(ahead[ahead.length - 1])} gününe kadar`} planladığın menüler yenileriyle değişecek. Geçmiş günlere dokunulmaz.`}</T>
        <View style={{ gap: 10, marginTop: 20 }}>
          <Button
            label="Evet, baştan kur"
            onPress={() => {
              setConfirm(false);
              fill(ahead, Date.now() % 100000);
            }}
          />
          <Button label="Vazgeç" kind="ghost" onPress={() => setConfirm(false)} />
        </View>
      </Sheet>
    </>
  );
}

function DayRow({ day, today, first, onPress }: { day: string; today: string; first: boolean; onPress: () => void }) {
  const p = usePalette();
  const { plan, prefs, recipes, mealPeople } = useStore();
  const menu = plan[day];
  const [main, ...sides] = menu ? menuRecipes(menu) : [];
  const isToday = day === today;
  const past = day < today;
  const kcal = menu && prefs.fitOn ? menuNutrition(recipes, menu) : null;
  const meta = main ? [`${main.mins} dk`, kcal ? (kcal.complete ? kcalText(kcal.total.kcal) : 'kalori eksik') : null, mealPeople[day] && mealPeople[day] !== prefs.people ? `${mealPeople[day]} kişi` : null].filter(Boolean).join(' · ') : '';
  const sideText = sides.map((dish) => dish.title).join(', ');
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${isToday ? 'Bugün, ' : ''}${dayName(day)} ${shortDate(day)}: ${main ? `${main.title}${sideText ? `, yanında ${sideText}` : ''}, ${meta}` : 'boş'}`}
      accessibilityHint={main ? 'Menüyü açar' : 'Yemek eklemek için açar'}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 8, borderTopWidth: first ? 0 : 1, borderTopColor: p.line, opacity: pressed ? 0.6 : 1 })}>
      <View style={{ width: 48, height: 52, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: isToday ? p.brandSoft : 'transparent' }}>
        <T v="tiny" color={isToday ? p.brand : p.inkMuted}>
          {dayShort(day)}
        </T>
        <T v="h3" color={isToday ? p.brand : past ? p.inkMuted : p.ink}>
          {fromKey(day).getDate()}
        </T>
      </View>
      {main ? <DishArt recipe={main} size={56} style={{ width: 56, height: 56, borderRadius: radius.md, opacity: past ? 0.55 : 1 }} /> : null}
      <View style={{ flex: 1, gap: 2 }}>
        {main ? (
          <>
            <T color={past ? p.inkMuted : p.ink} style={{ fontFamily: font.semi, lineHeight: 22 }}>
              {main.title}
            </T>
            {sideText ? (
              <T v="small" muted>
                {sideText}
              </T>
            ) : null}
            <T v="small" muted>
              {meta}
            </T>
          </>
        ) : (
          <T muted>{past ? 'Plan yoktu' : 'Boş'}</T>
        )}
      </View>
      <Ionicons name={main || past ? 'chevron-forward' : 'add'} size={22} color={p.inkMuted} />
    </Pressable>
  );
}

function DaySheet({ day, today, onClose }: { day: string | null; today: string; onClose: () => void }) {
  const router = useRouter();
  const s = useStore();
  const [mode, setMode] = useState<'gun' | 'ekle' | 'saat' | { swap: string }>('gun');
  if (!day) return null;
  const menu = s.plan[day] ?? { dishes: [] };
  const dishes = menuRecipes(menu);
  const back = () => setMode('gun');
  const meal = mealModeOf(menu.dishes.length, s.mealMode[day], menu.dishes.length ? 'tek' : 'menu');
  const people = String(s.mealPeople[day] ?? s.prefs.people);
  const setDayMode = (next: MealMode) => {
    s.setMealMode(day, next);
    if (!menu.dishes.length) return;
    if (next === 'tek' && menu.dishes.length > 1) s.stashMeal(day, menu.dishes);
    s.setMenu(day, next === 'tek' ? { dishes: menu.dishes.slice(0, 1) } : backToMenu(s.menuContext, day, menu, s.mealStash[day]));
  };
  const suggest = () => {
    const found = suggestPictured(s.menuContext, day);
    if (found) s.setMenu(day, meal === 'tek' ? { dishes: found.menu.dishes.slice(0, 1) } : found.menu);
  };
  const go = (open: () => void) => {
    onClose();
    open();
  };
  const title = mode === 'ekle' ? 'Yemek ekle' : mode === 'saat' ? `${dayName(day)}, ${shortDate(day)}` : typeof mode === 'object' ? 'Yerine ne olsun?' : `${dayName(day)}, ${shortDate(day)}`;

  return (
    <Sheet visible onClose={onClose} title={title}>
      {mode !== 'gun' ? <BackLink label="Günün menüsü" onPress={back} /> : null}
      {mode === 'ekle' ? (
        <AddDish
          taken={menu.dishes}
          onPick={(id) => {
            s.setMenu(day, appendDish(menu, id));
            back();
          }}
        />
      ) : mode === 'saat' ? (
        <SofraSaati day={day} today={today} menu={menu} onLeave={onClose} />
      ) : typeof mode === 'object' ? (
        <SwapList
          day={day}
          menu={menu}
          dishId={mode.swap}
          onPick={(next) => {
            s.setMenu(day, next);
            back();
          }}
        />
      ) : (
        <>
          {day >= today ? (
            <View style={{ marginBottom: 12 }}>
              <MealControls day={day} mode={meal} onMode={setDayMode} />
            </View>
          ) : null}
          {dishes.length ? null : <T muted>Bu akşam için henüz bir şey seçmedin.</T>}
          {dishes.map((dish) => (
            <DishRow
              key={dish.id}
              recipe={dish}
              hint="Tarifi açar"
              onPress={() => go(() => router.push({ pathname: '/recipe/[id]', params: { id: dish.id, kisi: people } }))}
              right={
                <>
                  <IconButton icon="swap-horizontal" label={`${dish.title} yerine başka yemek seç`} onPress={() => setMode({ swap: dish.id })} />
                  <IconButton icon="trash-outline" label={`${dish.title} yemeğini çıkar`} onPress={() => {
                    s.setMealMode(day, meal);
                    s.setMenu(day, { dishes: menu.dishes.filter((id) => id !== dish.id) });
                  }} />
                </>
              }
            />
          ))}
          {dishes.length ? <MenuKcal menu={menu} /> : null}
          {dishes.length && day >= today ? <UsedFromPantry recipes={dishes} /> : null}
          <AllergyWarning recipes={dishes} />
          <View style={{ gap: 10, marginTop: 20 }}>
            {dishes.length && day >= today ? <Button label="Sofra Saati" icon="time-outline" hint="Hangi yemeğe kaçta başlayacağını gösterir" onPress={() => setMode('saat')} /> : null}
            {!dishes.length && day >= today ? <Button label="Bana öner" onPress={suggest} /> : null}
            {meal === 'menu' || !dishes.length ? <Button label="Yemek ekle" icon="add" kind="soft" onPress={() => setMode('ekle')} /> : null}
            {dishes.length ? <Button label="Şimdi pişir" kind="soft" onPress={() => go(() => router.push({ pathname: '/pisir', params: { id: dishes[0].id, people } }))} /> : null}
            {dishes.length ? <Button label="Bu günü boşalt" kind="ghost" onPress={() => s.setMenu(day, null)} /> : null}
          </View>
        </>
      )}
    </Sheet>
  );
}
