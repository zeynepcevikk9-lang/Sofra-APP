import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';

import { DishRow } from '@/src/components/MenuCard';
import { Field, Notice, Segmented, TextButton } from '@/src/components/parts';
import { Screen } from '@/src/components/Screen';
import { BackLink, Button, Chip, SectionRow, Skeleton, T } from '@/src/components/ui';
import { allowedRecipes, menuNutrition } from '@/src/engine';
import type { FitProfile, Recipe } from '@/src/engine';
import { dayName, todayKey, weekKeys } from '@/src/lib/dates';
import { possessive } from '@/src/lib/market';
import { kcalText, RECIPES, recipeById } from '@/src/lib/recipes';
import { appScreenMetadata } from '@/src/seo/config';
import { useStore } from '@/src/state/store';
import { font, usePalette } from '@/src/theme/tokens';

export function generateMetadata() {
  return appScreenMetadata('Fit', 'Yaklaşık günlük hedefin ve akşam yemeklerinin payı.');
}

const GOALS = [
  { value: 'balanced', label: 'Dengede kal' },
  { value: 'lose', label: 'Kilo ver' },
  { value: 'gain', label: 'Kilo al' },
] as const;
const ACTIVITY = [
  { value: 1.2, label: 'Çoğunlukla oturarak' },
  { value: 1.375, label: 'Biraz hareketli' },
  { value: 1.55, label: 'Hareketli' },
  { value: 1.725, label: 'Çok hareketli' },
];
const GENDERS = [
  { value: 'female', label: 'Kadın' },
  { value: 'male', label: 'Erkek' },
  { value: 'unspecified', label: 'Belirtme' },
] as const;
const SHORT_DAY = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
const isMinor = (age: string) => Number(age) >= 13 && Number(age) < 18;

export default function Fit() {
  const { ready } = useStore();
  const router = useRouter();
  return (
    <Screen>
      <BackLink label="Geri" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      <T v="title" accessibilityRole="header">
        Fit
      </T>
      <T muted style={{ marginTop: 6 }}>
        Sofra yalnız akşam yemeğini planlar. Buradaki sayılar günün tamamı değil, akşamın payıdır.
      </T>
      {ready ? <FitBody /> : <View style={{ marginTop: 24 }}><Skeleton heights={[180, 24, 120]} /></View>}
    </Screen>
  );
}

function FitBody() {
  const p = usePalette();
  const router = useRouter();
  const s = useStore();
  const { fit, fitTarget } = s;
  const minor = isMinor(fit.age);
  const bmi = Number(fit.weightKg) / (Number(fit.heightCm) / 100) ** 2;
  const underweight = !minor && fitTarget.ready && fit.goal === 'lose' && bmi < 18.5;
  const target = fitTarget.ready && !minor && !underweight ? fitTarget : null;
  const [editing, setEditing] = useState(!fitTarget.ready);
  const filled = !!(fit.age && fit.heightCm && fit.weightKg);

  const dinner = s.plan[todayKey()];
  const tonight = dinner?.dishes.length ? menuNutrition(RECIPES, dinner) : null;
  const picks = useMemo(() => suggestFor(allowedRecipes(RECIPES, s.prefs), minor ? 'balanced' : fit.goal), [s.prefs, minor, fit.goal]);

  return (
    <>
      {target ? (
        <View style={[styles.target, { backgroundColor: p.brandSoft }]}>
          <T v="small" color={p.brandDark}>
            Yaklaşık günlük hedefin
          </T>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 20 }}>
            <T v="num" color={p.brandDark}>
              {kcalText(target.targetKcal!)}
            </T>
            <T color={p.brandDark} style={{ fontFamily: font.semi }}>
              ~{target.proteinTargetG} g protein
            </T>
          </View>
          <T v="small" color={p.brandDark}>
            {target.warning}
          </T>
        </View>
      ) : null}
      {minor ? (
        <Notice icon="heart-outline" style={{ marginTop: 24 }}>
          Büyüme çağında kalori hedefi vermiyoruz; ihtiyacın yaşına ve gelişimine göre değişir. Aklında bir hedef varsa bunu ailenle birlikte bir hekim ya da diyetisyenle konuşmak en iyisi.
        </Notice>
      ) : null}
      {underweight ? (
        <Notice icon="heart-outline" style={{ marginTop: 24 }}>
          Boyuna göre kilon zaten düşük görünüyor; bu yüzden kilo verme hedefi göstermiyoruz. Bir hekim ya da diyetisyenle konuşmanı öneririz.
        </Notice>
      ) : null}

      {editing ? (
        <View style={{ marginTop: 24, gap: 20 }}>
          {!fitTarget.ready ? <T>Yaş, boy ve kilonu yazınca yaklaşık günlük hedefini hesaplarız. Bilgiler yalnız bu cihazda kalır.</T> : null}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Field
              label="Yaş"
              value={fit.age}
              keyboardType="number-pad"
              maxLength={3}
              style={{ flex: 1 }}
              onChangeText={(text) => {
                const age = text.replace(/\D/g, '');
                s.setFit(isMinor(age) && fit.goal === 'lose' ? { age, goal: 'balanced' } : { age });
              }}
            />
            <Field label="Boy (cm)" value={fit.heightCm} keyboardType="decimal-pad" maxLength={5} onChangeText={(text) => s.setFit({ heightCm: decimal(text) })} style={{ flex: 1 }} />
            <Field label="Kilo (kg)" value={fit.weightKg} keyboardType="decimal-pad" maxLength={5} onChangeText={(text) => s.setFit({ weightKg: decimal(text) })} style={{ flex: 1 }} />
          </View>
          {filled && !fitTarget.ready ? (
            <T v="small" color={p.accentInk}>
              Değerleri kontrol et: yaş 13-100, boy 120-230 cm, kilo 35-250 kg arasında olmalı.
            </T>
          ) : null}
          <Labelled label="Cinsiyet (hesap için)">
            <Segmented label="Cinsiyet" options={GENDERS} value={fit.gender} onChange={(gender) => s.setFit({ gender })} />
          </Labelled>
          <Labelled label="Günün nasıl geçiyor?">
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {ACTIVITY.map((item) => (
                <Chip key={item.value} label={item.label} selected={fit.activityFactor === item.value} onPress={() => s.setFit({ activityFactor: item.value })} />
              ))}
            </View>
          </Labelled>
          <Labelled label="Hedefin">
            <Segmented label="Hedef" options={minor ? GOALS.filter((goal) => goal.value !== 'lose') : GOALS} value={fit.goal} onChange={(goal) => s.setFit({ goal })} />
          </Labelled>
          {fitTarget.ready ? <Button label="Tamam" onPress={() => setEditing(false)} /> : null}
        </View>
      ) : (
        <TextButton icon="create-outline" label="Bilgilerimi ve hedefimi değiştir" onPress={() => setEditing(true)} style={{ marginTop: 8 }} />
      )}

      <SectionRow title="Bu akşam" />
      {tonight && dinner ? (
        <View style={{ gap: 14 }}>
          <T style={{ fontFamily: font.semi }}>{dinner.dishes.map((id) => recipeById(id)?.title).filter(Boolean).join(', ')}</T>
          {tonight.total.kcal > 0 ? (
            <>
              <Share label="Kalori" value={tonight.total.kcal} text={kcalText(tonight.total.kcal)} of={tonight.complete ? target?.targetKcal : undefined} complete={tonight.complete} />
              <Share label="Protein" value={tonight.total.protein_g} text={`~${Math.round(tonight.total.protein_g)} g`} of={tonight.complete ? target?.proteinTargetG : undefined} complete={tonight.complete} />
            </>
          ) : null}
          <T v="small" muted>
            {tonight.complete
              ? 'Kişi başı birer porsiyon. Kahvaltı, öğle ve ara öğünler dahil değil.'
              : `${tonight.missing.map((id) => recipeById(id)?.title ?? id).join(', ')} hesaplanamadı${tonight.total.kcal > 0 ? '; sayılar yalnız kalan yemekleri gösterir, gerçek toplam daha yüksektir' : ''}.`}
          </T>
        </View>
      ) : (
        <View>
          <T muted>Bu akşam için plan yok.</T>
          <TextButton icon="calendar-outline" label="Haftamı kur" onPress={() => router.push('/hafta')} />
        </View>
      )}

      <SectionRow title="Haftanın akşamları" />
      <WeekBars />

      {picks.length ? (
        <>
          <SectionRow title={minor || fit.goal === 'balanced' ? 'Dengeli ana yemekler' : fit.goal === 'lose' ? 'Kalorisine göre proteini yüksek' : 'Proteini bol ana yemekler'} />
          {picks.map((recipe) => (
            <DishRow key={recipe.id} recipe={recipe} note={`${s.prefs.fitOn ? '' : `${kcalText(recipe.nutrition!.kcal)}, `}~${Math.round(recipe.nutrition!.protein_g)} g protein`} onPress={() => router.push(`/recipe/${recipe.id}`)} />
          ))}
          <T v="small" muted style={{ marginTop: 6 }}>
            Bir porsiyon için, malzemelerden hesaplandı.
          </T>
        </>
      ) : s.prefs.allergies.length ? (
        <Notice icon="shield-outline" style={{ marginTop: 32 }}>
          Alerji seçtiğin için tarif önermiyoruz: alerjen bilgisi doğrulanmış tarifimiz henüz yok.
        </Notice>
      ) : null}

      <Pressable onPress={() => s.setPrefs({ fitOn: !s.prefs.fitOn })} accessibilityRole="switch" aria-checked={s.prefs.fitOn} accessibilityLabel="Kaloriyi her yerde göster" style={[styles.toggle, { borderTopColor: p.line }]}>
        <View style={{ flex: 1 }}>
          <T style={{ fontFamily: font.semi }}>Kaloriyi her yerde göster</T>
          <T v="small" muted>
            Tarif kartlarında ve planında yaklaşık kalori yazar; önerilerde hedefin de gözetilir.
          </T>
        </View>
        <View pointerEvents="none" aria-hidden importantForAccessibility="no-hide-descendants">
          <Switch value={s.prefs.fitOn} tabIndex={-1} trackColor={{ true: p.brand, false: p.inkMuted }} thumbColor={p.surface} style={{ width: 48, height: 26 }} {...({ activeThumbColor: p.surface } as object)} />
        </View>
      </Pressable>
    </>
  );
}

const decimal = (text: string) => text.replace(',', '.').replace(/[^\d.]/g, '');

/** Hedefe göre ana yemekler: kilo vermede kalori başına protein, almada protein miktarı, dengede protein ve lif birlikte. */
function suggestFor(recipes: Recipe[], goal: FitProfile['goal']): Recipe[] {
  const known = recipes.filter((recipe) => recipe.role === 'ana' && recipe.nutrition && recipe.nutrition.kcal > 0);
  const score = ({ nutrition }: Recipe) => {
    const n = nutrition!;
    return goal === 'gain' ? n.protein_g : goal === 'lose' ? n.protein_g / n.kcal : (n.protein_g + 2 * n.fiber_g) / n.kcal;
  };
  return known.sort((a, b) => score(b) - score(a)).slice(0, 5);
}

function Labelled({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      <T style={{ fontFamily: font.medium, fontSize: 14, lineHeight: 19 }}>{label}</T>
      {children}
    </View>
  );
}

/** Tek değer ve günlük hedefteki payı. Hedef yoksa çubuk çizilmez. */
function Share({ label, value, text, of, complete }: { label: string; value: number; text: string; of?: number | null; complete: boolean }) {
  const p = usePalette();
  const percent = of ? Math.round((value / of) * 100) : null;
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
        <T style={{ flex: 1 }}>
          {label} <T style={{ fontFamily: font.bold }}>{complete ? text : `en az ${text}`}</T>
        </T>
        {percent != null ? (
          <T v="small" muted>
            günlük hedefin ~%{possessive(percent)}
          </T>
        ) : null}
      </View>
      {percent != null ? (
        <View style={{ height: 10, borderRadius: 5, backgroundColor: p.brandSoft, overflow: 'hidden' }}>
          <View style={{ height: 10, borderRadius: 5, backgroundColor: p.brand, width: `${Math.min(100, percent)}%` }} />
        </View>
      ) : null}
    </View>
  );
}

function WeekBars() {
  const p = usePalette();
  const { plan } = useStore();
  const today = todayKey();
  const days = weekKeys(0).map((key) => {
    const menu = plan[key];
    const sum = menu?.dishes.length ? menuNutrition(RECIPES, menu) : null;
    return { key, kcal: sum?.total.kcal ?? 0, planned: !!sum, complete: sum?.complete ?? false };
  });
  const max = Math.max(...days.map((day) => day.kcal), 1);
  if (!days.some((day) => day.planned)) return <T muted>Bu hafta planlanmış akşam yok.</T>;
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: 150 }}>
        {days.map((day, i) => {
          const value = day.kcal ? `~${Math.round(day.kcal / 5) * 5}${day.complete ? '' : '+'}` : day.planned ? '?' : '–';
          const spoken = !day.planned ? 'plan yok' : !day.kcal ? 'hesaplanamadı' : `${day.complete ? '' : 'en az '}${Math.round(day.kcal / 5) * 5} kilokalori`;
          return (
            <View key={day.key} accessible accessibilityRole="image" accessibilityLabel={`${dayName(day.key)}: ${spoken}`} style={{ flex: 1, alignItems: 'center', gap: 5 }}>
              <T v="tiny" muted={!day.kcal} numberOfLines={1}>
                {value}
              </T>
              <View style={{ width: '70%', maxWidth: 30, height: Math.max(3, (day.kcal / max) * 96), borderTopLeftRadius: 6, borderTopRightRadius: 6, backgroundColor: day.kcal ? p.brand : p.line }} />
              <T v="small" style={{ fontFamily: day.key === today ? font.bold : font.regular, color: day.key === today ? p.ink : p.inkMuted }}>
                {SHORT_DAY[i]}
              </T>
            </View>
          );
        })}
      </View>
      <T v="small" muted style={{ marginTop: 10 }}>
        Kişi başı akşam yemeği, kcal.{days.some((day) => day.kcal && !day.complete) ? ' “+” olan akşamlarda bir yemek hesaplanamadı, toplam daha yüksektir.' : ''}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  target: { marginTop: 24, borderRadius: 24, padding: 20, gap: 8 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 32, paddingTop: 20, borderTopWidth: 1 },
});
