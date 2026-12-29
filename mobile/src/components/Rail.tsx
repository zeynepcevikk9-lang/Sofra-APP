import { useRouter } from 'expo-router';
import { ReactNode } from 'react';
import { Pressable, ScrollView, StyleProp, StyleSheet, ViewStyle } from 'react-native';

import { DishArt } from '@/src/components/DishArt';
import { T } from '@/src/components/ui';
import type { Recipe } from '@/src/engine';
import { font, radius, usePalette } from '@/src/theme/tokens';

/** Yatay, kenardan kenara kayan şerit. 20'lik sayfa boşluğu içinde kullanılır. */
export function Rail({ children }: { children: ReactNode }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20, flexGrow: 0 }} contentContainerStyle={{ gap: 12, paddingHorizontal: 20 }}>
      {children}
    </ScrollView>
  );
}

/** Dik yemek fotoğrafı, altında adı ve kısa bilgisi. */
export function PhotoCard({ recipe, meta, note, width = 164, height, style }: { recipe: Recipe; meta?: string; note?: string; width?: number | `${number}%`; height?: number; style?: StyleProp<ViewStyle> }) {
  const p = usePalette();
  const router = useRouter();
  const info = meta ?? `${recipe.mins} dk`;
  const art = height ?? (typeof width === 'number' ? Math.round(width * 1.24) : 208);
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: recipe.id } })}
      accessibilityRole="link"
      accessibilityLabel={[recipe.title, info, note, recipe.draft && 'taslak'].filter(Boolean).join(', ')}
      style={({ pressed }) => [{ width, opacity: pressed ? 0.85 : 1 }, style]}>
      <DishArt recipe={recipe} size={Math.round(art * 0.6)} style={{ height: art, borderRadius: radius.lg }} />
      <T numberOfLines={2} style={styles.title}>
        {recipe.title}
      </T>
      <T style={[styles.meta, { color: p.inkMuted }]}>{[info, recipe.draft && 'Taslak'].filter(Boolean).join(' · ')}</T>
      {note ? (
        <T numberOfLines={2} style={[styles.meta, { color: p.brand, fontFamily: font.semi }]}>
          {note}
        </T>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: font.semi, fontSize: 15, lineHeight: 20, marginTop: 8 },
  meta: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, marginTop: 2 },
});
