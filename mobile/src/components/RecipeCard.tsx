import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { DishArt } from '@/src/components/DishArt';
import { T } from '@/src/components/ui';
import type { Recipe } from '@/src/engine';
import { kcalText } from '@/src/lib/recipes';
import { font, usePalette } from '@/src/theme/tokens';

type Props = { recipe: Recipe; showKcal?: boolean; saved?: boolean; note?: string };

/** İki sütunlu ızgarada tek tarif. `note` süre satırının altına kısa bir ek yazar ("2 eksik" gibi). */
export const RecipeCard = memo(function RecipeCard({ recipe, showKcal, saved, note }: Props) {
  const p = usePalette();
  const router = useRouter();
  const kcal = showKcal && recipe.nutrition ? kcalText(recipe.nutrition.kcal) : null;
  const label = [recipe.title, `${recipe.mins} dakika`, kcal && `yaklaşık ${kcal.slice(1)}`, note, recipe.draft && 'taslak', recipe.own && 'senin tarifin', saved && 'kaydedildi'].filter(Boolean).join(', ');
  return (
    <Pressable onPress={() => router.push(`/recipe/${recipe.id}`)} accessibilityRole="link" accessibilityLabel={label} style={({ pressed }) => [styles.card, { opacity: pressed ? 0.8 : 1 }]}>
      <View>
        <DishArt recipe={recipe} size={120} style={styles.art} />
        {recipe.draft ? (
          <View style={[styles.tag, { backgroundColor: p.surface }]}>
            <T style={[styles.tagText, { color: p.inkMuted }]}>Taslak</T>
          </View>
        ) : null}
        {saved ? (
          <View style={[styles.heart, { backgroundColor: p.surface }]}>
            <Ionicons name="heart" size={15} color={p.accentInk} />
          </View>
        ) : null}
      </View>
      <T numberOfLines={2} style={styles.title}>
        {recipe.title}
      </T>
      <T style={[styles.meta, { color: p.inkMuted }]}>
        {recipe.mins} dk{kcal ? ` · ${kcal}` : ''}
      </T>
      {note ? <T style={[styles.meta, { color: p.brand, fontFamily: font.semi }]}>{note}</T> : null}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: { flex: 1 },
  art: { height: 200, borderRadius: 22 },
  tag: { position: 'absolute', left: 8, bottom: 8, borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2 },
  tagText: { fontFamily: font.medium, fontSize: 12, lineHeight: 16 },
  heart: { position: 'absolute', right: 8, top: 8, width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: font.display, fontSize: 17, lineHeight: 22, letterSpacing: -0.2, marginTop: 10 },
  meta: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, marginTop: 2 },
});
