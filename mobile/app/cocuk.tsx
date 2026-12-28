import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, View } from 'react-native';

import { DishArt } from '@/src/components/DishArt';
import { Notice, Segmented } from '@/src/components/parts';
import { Screen } from '@/src/components/Screen';
import { BackLink, Skeleton, T } from '@/src/components/ui';
import { allowedRecipes, kidNotes } from '@/src/engine';
import { RECIPES } from '@/src/lib/recipes';
import { appScreenMetadata } from '@/src/seo/config';
import { useStore } from '@/src/state/store';
import { font, usePalette } from '@/src/theme/tokens';

export function generateMetadata() {
  return appScreenMetadata('Miniklerin sofrası', 'Aynı yemeği çocuğun tabağına göre hazırlama notları.');
}

const AGES = [
  { value: '12-23ay', label: '12-23 ay' },
  { value: '2-3yas', label: '2-3 yaş' },
  { value: '4+', label: '4 yaş ve üstü' },
] as const;

export default function Kids() {
  const p = usePalette();
  const router = useRouter();
  const { ready, prefs, setPrefs } = useStore();
  const age = prefs.kidAge;
  const list = useMemo(
    () =>
      age
        ? allowedRecipes(RECIPES, prefs)
            .filter((r) => (r.role === 'ana' || r.role === 'corba') && r.mins <= 45)
            .map((recipe) => ({ recipe, notes: kidNotes(recipe, age) }))
            .filter((row) => row.notes.length && !row.notes.some((n) => n.kind === 'verme'))
            .slice(0, 16)
        : [],
    [age, prefs],
  );

  return (
    <Screen>
      <BackLink label="Geri" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      <T v="headline" accessibilityRole="header">
        Miniklerin sofrası
      </T>
      <T muted style={{ marginTop: 8, marginBottom: 20 }}>
        Ayrı yemek yok: sofradaki yemeği çocuğun tabağına göre nasıl ayıracağını söyleriz.
      </T>
      {ready ? (
        <>
          <Segmented label="Çocuğun yaşı" options={AGES} value={age ?? ('' as (typeof AGES)[number]['value'])} onChange={(kidAge) => setPrefs({ kidAge })} />
          {!age ? (
            <T muted style={{ marginTop: 16 }}>
              Yaşı seç; notlar bütün tariflerde ve Bugün ekranında da görünür.
            </T>
          ) : list.length ? (
            <View style={{ marginTop: 20, gap: 20 }}>
              {list.map(({ recipe, notes }) => (
                <Pressable key={recipe.id} onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: recipe.id } })} accessibilityRole="link" style={({ pressed }) => ({ flexDirection: 'row', gap: 14, opacity: pressed ? 0.8 : 1 })}>
                  <DishArt recipe={recipe} size={72} style={{ width: 96, height: 112, borderRadius: 20 }} />
                  <View style={{ flex: 1, gap: 4 }}>
                    <T v="h3">{recipe.title}</T>
                    <T v="small" muted>{`${recipe.mins} dk${recipe.draft ? ' · Taslak' : ''}`}</T>
                    <T v="small" color={p.brandDark} style={{ fontFamily: font.medium }}>
                      {notes[0].text}
                    </T>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={p.inkMuted} style={{ alignSelf: 'center' }} />
                </Pressable>
              ))}
            </View>
          ) : (
            <T muted style={{ marginTop: 16 }}>
              {prefs.allergies.length ? 'Alerji seçtiğin için yalnız doğrulanmış tarifleri gösteririz; henüz böyle bir tarifimiz yok.' : 'Tercihlerine uyan tarif kalmadı.'}
            </T>
          )}
          <Notice icon="information-circle-outline" style={{ marginTop: 28 }}>
            Genel mutfak bilgisidir, tıbbi tavsiye değildir. Beslenme ve alerji için çocuk doktoruna danış.
          </Notice>
        </>
      ) : (
        <Skeleton heights={[52, 112, 112]} />
      )}
    </Screen>
  );
}
