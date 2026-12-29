import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { hasPhoto } from '@/src/components/DishArt';
import { PhotoCard, Rail } from '@/src/components/Rail';
import { BackLink, Chip, Empty, SwitchRow, T } from '@/src/components/ui';
import { allowedRecipes } from '@/src/engine';
import type { Recipe } from '@/src/engine';
import { DESSERT_KINDS, DessertKind, isKind, isLight, LIGHT_KCAL } from '@/src/lib/desserts';
import { kcalText } from '@/src/lib/recipes';
import { appScreenMetadata } from '@/src/seo/config';
import { useStore } from '@/src/state/store';
import { font, usePalette } from '@/src/theme/tokens';

export function generateMetadata() {
  return appScreenMetadata('Tatlı', 'Sütlü, şerbetli, meyveli ve hamur işi ev tatlıları.');
}

export default function Desserts() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const p = usePalette();
  const { ready, prefs, recipes } = useStore();
  const [kind, setKind] = useState<DessertKind | 'hepsi'>('hepsi');
  const [light, setLight] = useState(false);

  const pool = useMemo(() => (ready ? allowedRecipes(recipes, prefs) : recipes).filter((r) => r.role === 'tatli'), [ready, prefs, recipes]);
  const list = pool.filter((r) => (kind === 'hepsi' || isKind(r, kind)) && (!light || isLight(r)));
  if (light) list.sort((a, b) => a.nutrition!.kcal - b.nutrition!.kcal);
  // Fotoğraflılar ızgarada, fotoğrafsızlar altında sade satır.
  const pictured = list.filter((r) => hasPhoto(r.id));
  const plain = list.filter((r) => !hasPhoto(r.id));
  const metaOf = (recipe: Recipe) => [`${recipe.mins} dk`, light || (ready && prefs.fitOn) ? (recipe.nutrition ? kcalText(recipe.nutrition.kcal) : 'kalori hesaplanamadı') : null].filter(Boolean).join(' · ');

  return (
    <ScrollView style={{ flex: 1, backgroundColor: p.bg }} showsVerticalScrollIndicator={false} contentContainerStyle={{ width: '100%', maxWidth: 520, alignSelf: 'center', paddingBottom: 48 }}>
      <View style={{ paddingHorizontal: 20, paddingTop: insets.top + 12 }}>
        <BackLink label="Geri" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        <T v="title" accessibilityRole="header">
          Tatlılar
        </T>
      </View>

      <View style={{ paddingHorizontal: 20, paddingTop: 16, gap: 14 }}>
        <Rail>
          {[{ key: 'hepsi' as const, label: 'Hepsi' }, ...DESSERT_KINDS].map((item) => (
            <Chip key={item.key} label={item.label} selected={kind === item.key} onPress={() => setKind(item.key)} />
          ))}
        </Rail>
        <SwitchRow title="Daha hafif" sub={`Porsiyonu ~${LIGHT_KCAL} kcal ve altı, en hafiften`} value={light} onChange={setLight} />

        {list.length ? (
          <>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 24 }}>
              {pictured.map((recipe, i) => (
                <PhotoCard key={recipe.id} recipe={recipe} meta={metaOf(recipe)} width={i === 0 ? '100%' : '47.5%'} height={i === 0 ? 236 : 172} />
              ))}
            </View>
            {plain.length ? (
              <View>
                {pictured.length ? (
                  <T v="h2" accessibilityRole="header" style={{ marginTop: 12, marginBottom: 4 }}>
                    Diğer tatlılar
                  </T>
                ) : null}
                {plain.map((recipe) => (
                  <Pressable key={recipe.id} onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: recipe.id } })} accessibilityRole="link" accessibilityLabel={[recipe.title, metaOf(recipe), recipe.draft && 'taslak'].filter(Boolean).join(', ')} style={({ pressed }) => ({ minHeight: 60, justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: p.line, opacity: pressed ? 0.6 : 1 })}>
                    <T style={{ fontFamily: font.semi }}>{recipe.title}</T>
                    <T v="small" muted>{[metaOf(recipe), recipe.draft && 'Taslak'].filter(Boolean).join(' · ')}</T>
                  </Pressable>
                ))}
              </View>
            ) : null}
          </>
        ) : (
          <Empty
            icon={pool.length ? 'ice-cream-outline' : 'shield-outline'}
            title={pool.length ? 'Bu süzgece uyan tatlı yok' : 'Şimdilik önerebileceğimiz tatlı yok'}
            text={pool.length ? 'Başka bir tür seç ya da “Daha hafif” seçimini kapat.' : prefs.allergies.length ? 'Alerji seçtin; yalnız doğrulanmış tarifleri gösteririz ve henüz doğrulanmış tarifimiz yok.' : 'Tercihlerine uyan tatlı kalmadı.'}
          />
        )}
        <T v="small" muted>
          “Taslak” yazanlar henüz mutfakta denenmedi.
        </T>
      </View>
    </ScrollView>
  );
}
