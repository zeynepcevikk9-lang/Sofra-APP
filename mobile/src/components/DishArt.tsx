import { Ionicons } from '@expo/vector-icons';
import { Image, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { RECIPE_PHOTOS } from '@/src/content/photos';
import type { Recipe } from '@/src/engine';
import { useOwnPhoto } from '@/src/lib/ownPhotos';
import { usePalette } from '@/src/theme/tokens';

/** `strong`: üstüne açık renkli yazı gelen büyük alanlar için koyu zemin. */
const STRONG: Record<Recipe['role'], string> = { ana: '#7A3322', corba: '#7D5100', yan: '#37521F', salata: '#14492C', kahvalti: '#7D5100', tatli: '#672E5C', icecek: '#14492C' };
const ICON: Record<Recipe['role'], keyof typeof Ionicons.glyphMap> = { ana: 'restaurant-outline', corba: 'restaurant-outline', yan: 'restaurant-outline', salata: 'leaf-outline', kahvalti: 'cafe-outline', tatli: 'ice-cream-outline', icecek: 'cafe-outline' };

/** Fotoğrafı (kullanıcının kendi fotoğrafı ya da uygulamadaki) olan tarif mi? */
export const hasPhoto = (id: string) => !!RECIPE_PHOTOS[id];
/** Ana ekranlarda önce fotoğraflı tarifler; sıra içinde korunur. `enough` kadar fotoğraflı varsa yalnız onlar döner. */
export function photoFirst<R>(list: R[], id: (item: R) => string, enough = Infinity): R[] {
  const pictured = list.filter((item) => hasPhoto(id(item)));
  return pictured.length >= enough ? pictured : [...pictured, ...list.filter((item) => !hasPhoto(id(item)))];
}

/**
 * `size` yer tutucu simgesinin ölçeğidir; kap alanı `style` ile verilir. Fotoğraf varsa kabı tamamen kaplar.
 * Fotoğraf yoksa sade bir renk zemini ve küçük bir simge: fotoğraf yerine geçiyormuş gibi durmaz.
 */
export function DishArt({ recipe, size = 92, style, strong }: { recipe: Pick<Recipe, 'id' | 'role'>; size?: number; style?: StyleProp<ViewStyle>; strong?: boolean }) {
  const p = usePalette();
  const own = useOwnPhoto(recipe.id);
  const photo = own ? { source: { uri: own } } : RECIPE_PHOTOS[recipe.id];
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" style={[styles.box, { backgroundColor: strong ? STRONG[recipe.role] : p.surfaceAlt }, style]}>
      {photo ? (
        <Image source={photo.source} style={[StyleSheet.absoluteFill, styles.image]} resizeMode="cover" />
      ) : strong ? null : (
        <Ionicons name={ICON[recipe.role]} size={Math.round(Math.max(18, Math.min(34, size * 0.4)))} color={p.inkMuted} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
});
