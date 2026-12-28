import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DishArt } from '@/src/components/DishArt';
import { PhotoCard, Rail } from '@/src/components/Rail';
import { Chip, Empty, IconButton, SwitchRow, T } from '@/src/components/ui';
import { allowedRecipes } from '@/src/engine';
import { DESSERT_KINDS, DessertKind, isKind, isLight, LIGHT_KCAL } from '@/src/lib/desserts';
import { kcalText, recipeById } from '@/src/lib/recipes';
import { appScreenMetadata } from '@/src/seo/config';
import { useStore } from '@/src/state/store';
import { useScheme } from '@/src/theme/tokens';

export function generateMetadata() {
  return appScreenMetadata('Tatlı', 'Sütlü, şerbetli, meyveli ve hamur işi ev tatlıları.');
}

export default function Desserts() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const dark = useScheme() === 'dark';
  const { ready, prefs, recipes } = useStore();
  const [kind, setKind] = useState<DessertKind | 'hepsi'>('hepsi');
  const [light, setLight] = useState(false);
  const bg = dark ? '#21171A' : '#FBF1EC';

  const pool = useMemo(() => (ready ? allowedRecipes(recipes, prefs) : recipes).filter((r) => r.role === 'tatli'), [ready, prefs, recipes]);
  const list = pool.filter((r) => (kind === 'hepsi' || isKind(r, kind)) && (!light || isLight(r)));
  if (light) list.sort((a, b) => a.nutrition!.kcal - b.nutrition!.kcal);
  const hero = recipeById('recipe_kazandibi')!;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: bg }} showsVerticalScrollIndicator={false} contentContainerStyle={{ width: '100%', maxWidth: 520, alignSelf: 'center', paddingBottom: 48 }}>
      <View style={{ height: 300 }}>
        <DishArt recipe={hero} size={150} lift={90} style={StyleSheet.absoluteFill} />
        <LinearGradient colors={['rgba(40,12,22,0.25)', 'rgba(40,12,22,0.8)']} style={StyleSheet.absoluteFill} />
        <View style={{ position: 'absolute', top: insets.top + 12, left: 16 }}>
          <IconButton icon="chevron-back" label="Geri" color="#FFF4EC" style={{ backgroundColor: 'rgba(40,12,22,0.45)' }} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        </View>
        <View style={{ position: 'absolute', left: 20, right: 20, bottom: 20, gap: 6 }}>
          <T v="label" color="#FFD9C7">
            Tatlı köşesi
          </T>
          <T v="headline" color="#FFF4EC" accessibilityRole="header">
            Tatlıya da yer var
          </T>
          <T v="small" color="#F6DED6">
            Bayramlık değil, evde her gün yapılanlardan.
          </T>
        </View>
      </View>

      <View style={{ paddingHorizontal: 20, paddingTop: 16, gap: 14 }}>
        <Rail>
          {[{ key: 'hepsi' as const, label: 'Hepsi' }, ...DESSERT_KINDS].map((item) => (
            <Chip key={item.key} label={item.label} selected={kind === item.key} onPress={() => setKind(item.key)} />
          ))}
        </Rail>
        <SwitchRow title="Daha hafif" sub={`Porsiyonu ~${LIGHT_KCAL} kcal ve altı, en hafiften`} value={light} onChange={setLight} />

        {list.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 24 }}>
            {list.map((recipe, i) => {
              const wide = i === 0;
              const meta = [`${recipe.mins} dk`, light || (ready && prefs.fitOn) ? (recipe.nutrition ? kcalText(recipe.nutrition.kcal) : 'kalori hesaplanamadı') : null].filter(Boolean).join(' · ');
              return <PhotoCard key={recipe.id} recipe={recipe} meta={meta} width={wide ? '100%' : '47.5%'} height={wide ? 236 : 188} />;
            })}
          </View>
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
