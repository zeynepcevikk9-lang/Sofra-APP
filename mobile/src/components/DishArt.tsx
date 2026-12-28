import { Image, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';

import { RECIPE_PHOTOS } from '@/src/content/photos';
import type { Recipe } from '@/src/engine';
import { useScheme } from '@/src/theme/tokens';

// Fotoğraf gelene kadar yemek yerine kendi çizimimiz: örtü rengi + tabak + simge.
const CLOTH: Record<Recipe['role'], [light: string, dark: string]> = {
  ana: ['#E9D3C3', '#4A372C'],
  corba: ['#F0DDB8', '#4A3F28'],
  yan: ['#E6E2CF', '#3D3D2E'],
  salata: ['#D5E2CE', '#2F4234'],
  kahvalti: ['#F3E3C0', '#4B422B'],
  tatli: ['#F0D8D2', '#4A3434'],
  icecek: ['#D6E3DE', '#2C403B'],
};

/** `size` tabağın çapıdır; kap alanı `style` ile verilir. */
export function DishArt({ recipe, size = 92, style }: { recipe: Pick<Recipe, 'id' | 'role' | 'emoji'>; size?: number; style?: StyleProp<ViewStyle> }) {
  const dark = useScheme() === 'dark';
  const photo = RECIPE_PHOTOS[recipe.id];
  const ring = (diameter: number, color: string): ViewStyle => ({ position: 'absolute', width: diameter, height: diameter, borderRadius: diameter / 2, backgroundColor: color });
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" style={[styles.box, { backgroundColor: CLOTH[recipe.role][dark ? 1 : 0] }, style]}>
      {photo ? (
        <Image source={photo.source} style={styles.photo} resizeMode="cover" />
      ) : (
        <>
          <View style={[ring(size * 1.08, dark ? '#00000040' : '#6B4A3B1F'), { transform: [{ translateY: size * 0.05 }] }]} />
          <View style={ring(size, dark ? '#D9D3C6' : '#FFFEFA')} />
          <View style={ring(size * 0.76, dark ? '#C9C2B3' : '#F3EFE6')} />
          <Text style={{ fontSize: size * 0.44, lineHeight: size * 0.56 }}>{recipe.emoji}</Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  // Web'de genişlik ve yükseklik verilmezse fotoğraf kendi boyunda kalıp taşar.
  photo: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
});
