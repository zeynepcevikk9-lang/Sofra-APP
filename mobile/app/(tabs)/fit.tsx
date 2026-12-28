import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Banner } from '@/src/components/Banner';
import { photoFirst } from '@/src/components/DishArt';
import { DishRow, menuRecipes } from '@/src/components/MenuCard';
import { Field, Notice, Segmented, TextButton } from '@/src/components/parts';
import { PhotoCard, Rail } from '@/src/components/Rail';
import { Button, Chip, SectionRow, Skeleton, SwitchRow, T } from '@/src/components/ui';
import { allowedRecipes, menuNutrition } from '@/src/engine';
import type { FitProfile, Recipe } from '@/src/engine';
import { dayName, todayKey, weekKeys } from '@/src/lib/dates';
import { kcalText, recipeById } from '@/src/lib/recipes';
import { appScreenMetadata } from '@/src/seo/config';
import { useStore } from '@/src/state/store';
import { font, onPhoto, onPhotoAccent, usePalette } from '@/src/theme/tokens';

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
// Hesap 13 yaşından başlar; daha küçük bir yaş yazılırsa da kalori sınırı ve kilo verme sıralaması gösterilmez.
const isChild = (age: string) => Number(age) > 0 && Number(age) < 18;

// Fit panosu iki temada da koyu yaprak yeşili.
const PANEL = ['#123F27', '#1F6B41'] as const;
const PANEL_SOFT = '#DDF0D5';
const LIMITS = [350, 450, 550];

export default function Fit() {
  const p = usePalette();
  const { ready } = useStore();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: p.bg }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ width: '100%', maxWidth: 520, alignSelf: 'center', paddingBottom: 48 }}>
      {ready ? (
        <FitBody />
      ) : (
        <View style={{ padding: 20, gap: 16 }}>
          <T v="headline" accessibilityRole="header">
            Fit
          </T>
          <Skeleton heights={[320, 24, 120]} />
        </View>
      )}
    </ScrollView>
  );
}

function FitBody() {
  const p = usePalette();
  const router = useRouter();
  const s = useStore();
  const { fit, fitTarget } = s;
  const minor = isChild(fit.age);
  const bmi = Number(fit.weightKg) / (Number(fit.heightCm) / 100) ** 2;
  const underweight = !minor && fitTarget.ready && fit.goal === 'lose' && bmi < 18.5;
  const target = fitTarget.ready && !minor && !underweight ? fitTarget : null;
  const [editing, setEditing] = useState(false);
  const [limit, setLimit] = useState(450);
  const filled = !!(fit.age && fit.heightCm && fit.weightKg);

  const dinner = s.plan[todayKey()];
  const dishes = dinner ? menuRecipes(dinner) : [];
  const tonight = dinner?.dishes.length ? menuNutrition(s.recipes, dinner) : null;
  const known = tonight && tonight.total.kcal > 0 ? tonight : null;
  const share = known?.complete && target ? known.total.kcal / target.targetKcal! : 0;

  const allowed = useMemo(() => allowedRecipes(s.recipes, s.prefs), [s.recipes, s.prefs]);
  const protein = useMemo(() => suggestFor(allowed, minor || underweight ? 'balanced' : fit.goal), [allowed, minor, underweight, fit.goal]);
  const under = photoFirst(allowed.filter((r) => (r.role === 'ana' || r.role === 'corba') && r.nutrition && r.nutrition.kcal > 0 && r.nutrition.kcal <= limit).sort((a, b) => b.nutrition!.protein_g - a.nutrition!.protein_g), (r) => r.id, 4).slice(0, 10);

  return (
    <>
      <Banner image="fit" title="Fit" sub="Akşam yemeğinin günündeki payı. Günün tamamı değildir." />

      <View style={{ paddingHorizontal: 20, marginTop: 14 }}>
        <LinearGradient colors={PANEL} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.panel}>
          {known || target ? (
            <>
              <Ring share={share} label={target ? `Akşam yemeği günlük hedefin yaklaşık yüzde ${Math.round(share * 100)} kadarı` : 'Bu akşamın kalorisi'}>
                <T v="num" color={onPhoto}>
                  {known ? `~${Math.round(known.total.kcal / 5) * 5}` : '–'}
                </T>
                <T v="small" color={PANEL_SOFT} style={{ textAlign: 'center' }}>
                  {known ? (known.complete ? 'kcal bu akşam' : 'kcal, en az') : tonight ? 'hesaplanamadı' : 'bu akşam plan yok'}
                </T>
              </Ring>
              <View style={{ flexDirection: 'row' }}>
                <Stat value={target ? kcalText(target.targetKcal!).replace(' kcal', '') : '–'} label="günlük hedef, kcal" />
                <Stat value={share ? `~%${Math.round(share * 100)}` : '–'} label="akşamın payı" />
                <Stat value={known ? `~${Math.round(known.total.protein_g)} g` : '–'} label={target ? `protein, hedef ~${target.proteinTargetG} g` : 'protein'} />
              </View>
            </>
          ) : (
            <View style={{ gap: 4 }}>
              <T v="h2" color={onPhoto}>
                {tonight ? 'Bu akşam hesaplanamadı' : 'Bu akşam plan yok'}
              </T>
              <T v="small" color={PANEL_SOFT}>
                Akşama bir yemek koyunca yaklaşık kalorisini ve proteinini burada görürsün.
              </T>
            </View>
          )}
        </LinearGradient>
      </View>

      <View style={{ paddingHorizontal: 20 }}>
        {tonight && !tonight.complete ? (
          <T v="small" muted style={{ marginTop: 12 }}>
            {`${tonight.missing.map((id) => recipeById(id)?.title ?? id).join(', ')} hesaplanamadı${known ? '; sayılar yalnız kalan yemekleri gösterir, gerçek toplam daha yüksektir' : ''}.`}
          </T>
        ) : null}
        {minor ? (
          <Notice icon="heart-outline" style={{ marginTop: 20 }}>
            Büyüme çağında kalori hedefi vermiyoruz; ihtiyacın yaşına ve gelişimine göre değişir. Aklında bir hedef varsa bunu ailenle birlikte bir hekim ya da diyetisyenle konuşmak en iyisi.
          </Notice>
        ) : null}
        {underweight ? (
          <Notice icon="heart-outline" style={{ marginTop: 20 }}>
            Boyuna göre kilon zaten düşük görünüyor; bu yüzden kilo verme hedefi göstermiyoruz. Bir hekim ya da diyetisyenle konuşmanı öneririz.
          </Notice>
        ) : null}
        {target ? (
          <T v="small" muted style={{ marginTop: 12 }}>
            {target.warning}
          </T>
        ) : null}

        {editing ? (
          <View style={{ marginTop: 24, gap: 20 }}>
            <T>Yaş, boy ve kilonu yazınca yaklaşık günlük hedefini hesaplarız. Bilgiler yalnız bu cihazda kalır.</T>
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
            <Button label="Tamam" onPress={() => setEditing(false)} />
          </View>
        ) : (
          <Button label={fitTarget.ready ? 'Bilgilerimi ve hedefimi değiştir' : 'Günlük hedefimi hesapla'} icon="create-outline" kind={fitTarget.ready ? 'soft' : 'primary'} onPress={() => setEditing(true)} style={{ marginTop: 16 }} />
        )}

        <SectionRow title="Bu akşamın sofrası" />
        {dishes.length ? (
          dishes.map((dish) => <DishRow key={dish.id} recipe={dish} onPress={() => router.push(`/recipe/${dish.id}`)} />)
        ) : (
          <View>
            <T muted>Bu akşam için plan yok.</T>
            <TextButton icon="calendar-outline" label="Haftamı kur" onPress={() => router.push('/hafta')} />
          </View>
        )}

        {protein.length ? (
          <>
            <SectionRow title={minor || underweight || fit.goal === 'balanced' ? 'Dengeli ana yemekler' : 'Proteini yüksek'} />
            <Rail>
              {protein.map((recipe) => (
                <PhotoCard key={recipe.id} recipe={recipe} width={164} meta={`~${Math.round(recipe.nutrition!.protein_g)} g protein${minor ? '' : ` · ${kcalText(recipe.nutrition!.kcal)}`}`} />
              ))}
            </Rail>
          </>
        ) : s.prefs.allergies.length ? (
          <Notice icon="shield-outline" style={{ marginTop: 32 }}>
            Alerji seçtiğin için tarif önermiyoruz: alerjen bilgisi doğrulanmış tarifimiz henüz yok.
          </Notice>
        ) : null}

        {!minor && !underweight && allowed.length ? (
          <>
            <SectionRow title={`~${limit} kcal ve altı`} />
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
              {LIMITS.map((value) => (
                <Chip key={value} label={`~${value}`} selected={limit === value} onPress={() => setLimit(value)} />
              ))}
            </View>
            {under.length ? (
              <Rail key={limit}>
                {under.map((recipe) => (
                  <PhotoCard key={recipe.id} recipe={recipe} width={164} meta={`${kcalText(recipe.nutrition!.kcal)} · ~${Math.round(recipe.nutrition!.protein_g)} g protein`} />
                ))}
              </Rail>
            ) : (
              <T muted>Bu sınırın altında hesaplanmış ana yemek ya da çorba yok.</T>
            )}
          </>
        ) : null}
        <T v="small" muted style={{ marginTop: 10 }}>
          Bir porsiyon için, malzemelerden hesaplandı.
        </T>

        <SectionRow title="Haftanın akşamları" />
        <WeekBars />

        <View style={{ marginTop: 28, borderTopWidth: 1, borderTopColor: p.line, paddingTop: 8 }}>
          <SwitchRow title="Kaloriyi her yerde göster" sub="Tarif kartlarında ve planında yaklaşık kalori yazar; önerilerde hedefin de gözetilir." value={s.prefs.fitOn} onChange={(fitOn) => s.setPrefs({ fitOn })} />
        </View>
      </View>
    </>
  );
}

/** Hedefteki pay: 48 küçük çizgiden oluşan halka. */
function Ring({ share, label, children }: { share: number; label: string; children: React.ReactNode }) {
  const lit = Math.round(Math.min(1, share) * 48);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} style={styles.ring}>
      {Array.from({ length: 48 }, (_, i) => (
        <View key={i} style={[StyleSheet.absoluteFill, { alignItems: 'center', transform: [{ rotate: `${i * 7.5}deg` }] }]}>
          <View style={{ width: 6, height: 18, borderRadius: 3, backgroundColor: i < lit ? onPhotoAccent : 'rgba(255,248,236,0.22)' }} />
        </View>
      ))}
      {children}
    </View>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
      <T v="h2" color={onPhoto}>
        {value}
      </T>
      <T v="tiny" color={PANEL_SOFT} style={{ textAlign: 'center' }}>
        {label}
      </T>
    </View>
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
  return photoFirst(known.sort((a, b) => score(b) - score(a)), (recipe) => recipe.id, 4).slice(0, 10);
}

function Labelled({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      <T style={{ fontFamily: font.medium, fontSize: 14, lineHeight: 19 }}>{label}</T>
      {children}
    </View>
  );
}

function WeekBars() {
  const p = usePalette();
  const { plan, recipes } = useStore();
  const today = todayKey();
  const days = weekKeys(0).map((key) => {
    const menu = plan[key];
    const sum = menu?.dishes.length ? menuNutrition(recipes, menu) : null;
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
  panel: { borderRadius: 26, padding: 18 },
  ring: { width: 188, height: 188, alignSelf: 'center', alignItems: 'center', justifyContent: 'center', marginTop: 4, marginBottom: 16 },
});
