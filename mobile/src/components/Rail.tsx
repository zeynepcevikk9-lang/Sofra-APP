import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { ReactNode } from 'react';
import { Pressable, ScrollView, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { DishArt } from '@/src/components/DishArt';
import { T } from '@/src/components/ui';
import type { Recipe } from '@/src/engine';
import { font, onPhoto, onPhotoAccent, onPhotoSoft, shade, usePalette } from '@/src/theme/tokens';

/** Yatay, kenardan kenara kayan şerit. 20'lik sayfa boşluğu içinde kullanılır. */
export function Rail({ children }: { children: ReactNode }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20, flexGrow: 0 }} contentContainerStyle={{ gap: 14, paddingHorizontal: 20 }}>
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
      <DishArt recipe={recipe} size={Math.round(art * 0.6)} style={{ height: art, borderRadius: 22 }} />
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

/** Fotoğraflı giriş kapısı: başlık görüntünün üstünde. */
export function Tile({ recipe, eyebrow, title, text, height = 168, onPress, style }: { recipe: Recipe; eyebrow?: string; title: string; text?: string; height?: number; onPress: () => void; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={[title, text].filter(Boolean).join('. ')} style={({ pressed }) => [{ height, borderRadius: 26, overflow: 'hidden', opacity: pressed ? 0.9 : 1 }, style]}>
      <DishArt recipe={recipe} strong style={StyleSheet.absoluteFill} />
      <LinearGradient colors={[shade(0.05), shade(0.82)]} style={StyleSheet.absoluteFill} />
      <View style={styles.tileText}>
        {eyebrow ? (
          <T v="label" color={onPhotoAccent}>
            {eyebrow}
          </T>
        ) : null}
        <T v="h2" color={onPhoto} accessibilityRole="header">
          {title}
        </T>
        {text ? (
          <T v="small" color={onPhotoSoft}>
            {text}
          </T>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: font.display, fontSize: 17, lineHeight: 22, letterSpacing: -0.2, marginTop: 10 },
  meta: { fontFamily: font.medium, fontSize: 13, lineHeight: 18, marginTop: 2 },
  tileText: { position: 'absolute', left: 16, right: 16, bottom: 14, gap: 3 },
});
