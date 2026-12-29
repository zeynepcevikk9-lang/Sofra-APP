import { Ionicons } from '@expo/vector-icons';
import { Image, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { RECIPE_PHOTOS } from '@/src/content/photos';
import type { Recipe } from '@/src/engine';
import { useOwnPhoto } from '@/src/lib/ownPhotos';
import { usePalette } from '@/src/theme/tokens';

/** `strong`: üstüne açık renkli yazı gelen alanlar için koyu nötr zemin. */
const STRONG = '#2A2926';

/** Fotoğrafı (kullanıcının kendi fotoğrafı ya da uygulamadaki) olan tarif mi? */
export const hasPhoto = (id: string) => !!RECIPE_PHOTOS[id];
/** Ana ekranlarda önce fotoğraflı tarifler; sıra içinde korunur. `enough` kadar fotoğraflı varsa yalnız onlar döner. */
export function photoFirst<R>(list: R[], id: (item: R) => string, enough = Infinity): R[] {
  const pictured = list.filter((item) => hasPhoto(id(item)));
  return pictured.length >= enough ? pictured : [...pictured, ...list.filter((item) => !hasPhoto(id(item)))];
}

/**
 * `size` yer tutucu simgesinin ölçeğidir; kap alanı `style` ile verilir. Fotoğraf varsa kabı tamamen kaplar.
 * Fotoğraf yoksa her yerde aynı sessiz yer tutucu: nötr zemin, küçük simge.
 */
export function DishArt({ recipe, size = 92, style, strong }: { recipe: Pick<Recipe, 'id' | 'role'>; size?: number; style?: StyleProp<ViewStyle>; strong?: boolean }) {
  const p = usePalette();
  const own = useOwnPhoto(recipe.id);
  const photo = own ? { source: { uri: own } } : RECIPE_PHOTOS[recipe.id];
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" style={[styles.box, { backgroundColor: strong ? STRONG : p.surfaceAlt }, style]}>
      {photo ? (
        <Image source={photo.source} style={[StyleSheet.absoluteFill, styles.image]} resizeMode="cover" />
      ) : strong ? null : (
        <Ionicons name="restaurant-outline" size={Math.round(Math.max(18, Math.min(28, size * 0.35)))} color={p.inkMuted} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
});
