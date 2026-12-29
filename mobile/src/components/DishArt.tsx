import { Image, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { Emoji } from '@/src/components/Emoji';
import { RECIPE_PHOTOS } from '@/src/content/photos';
import type { Recipe } from '@/src/engine';
import { ROLE_EMOJI } from '@/src/lib/emoji';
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
 * Fotoğraf yoksa her yerde aynı yer tutucu: açık renkli zemin, yemeğin emojisi.
 */
export function DishArt({ recipe, size = 92, style, strong }: { recipe: Pick<Recipe, 'id' | 'role'> & { emoji?: string }; size?: number; style?: StyleProp<ViewStyle>; strong?: boolean }) {
  const p = usePalette();
  const own = useOwnPhoto(recipe.id);
  const photo = own ? { source: { uri: own } } : RECIPE_PHOTOS[recipe.id];
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" style={[styles.box, { backgroundColor: strong ? STRONG : p.tint.cupboard.bg }, style]}>
      {photo ? (
        <Image source={photo.source} style={[StyleSheet.absoluteFill, styles.image]} resizeMode="cover" />
      ) : strong ? null : (
        <Emoji size={Math.round(Math.max(22, Math.min(56, size * 0.5)))}>{recipe.emoji || ROLE_EMOJI[recipe.role] || ROLE_EMOJI.hepsi}</Emoji>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
});
