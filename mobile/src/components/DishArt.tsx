import { LinearGradient } from 'expo-linear-gradient';
import { Image, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';

import { RECIPE_PHOTOS } from '@/src/content/photos';
import type { Recipe } from '@/src/engine';
import { useOwnPhoto } from '@/src/lib/ownPhotos';
import { font, useScheme } from '@/src/theme/tokens';

// Fotoğraf yoksa: yemeğin türüne göre zengin bir renk geçişi ve soyut sofra düzeni; küçük karelerde adın baş harfi.
const TONES: Record<Recipe['role'], [string, string, string]> = {
  ana: ['#C98A5E', '#9A4F35', '#57281C'],
  corba: ['#D9A441', '#A96A22', '#5E3612'],
  yan: ['#A6A66A', '#6B7342', '#373E22'],
  salata: ['#84A878', '#4C7356', '#23402F'],
  kahvalti: ['#E0B45C', '#B77A2E', '#6B431A'],
  tatli: ['#CF8A80', '#94485A', '#4E2238'],
  icecek: ['#7FAAA0', '#46736F', '#213F42'],
};
const CREAM = '#FFF4E2';

const seedOf = (id: string) => [...id].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 997, 7);

/**
 * `size` çizimin ölçeğidir; kap alanı `style` ile verilir. Fotoğraf varsa kabı tamamen kaplar.
 * `plain`: üstüne yazı gelecek yerlerde süs çizilmez.
 * `lift`: altında yazı olan büyük başlıklarda alttan bu kadar boşluk bırakıp ortaya tabak halkaları çizer.
 */
export function DishArt({ recipe, size = 92, style, plain, lift }: { recipe: Pick<Recipe, 'id' | 'role' | 'emoji'> & { title?: string }; size?: number; style?: StyleProp<ViewStyle>; plain?: boolean; lift?: number }) {
  const dark = useScheme() === 'dark';
  const own = useOwnPhoto(recipe.id);
  const photo = own ? { source: { uri: own } } : RECIPE_PHOTOS[recipe.id];
  const seed = seedOf(recipe.id);
  const flip = seed % 2 === 0;
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" style={[styles.box, { backgroundColor: TONES[recipe.role][1] }, style]}>
      {photo ? (
        <Image source={photo.source} style={[StyleSheet.absoluteFill, styles.image]} resizeMode="cover" />
      ) : (
        <>
          <LinearGradient colors={TONES[recipe.role]} start={{ x: flip ? 0 : 1, y: 0 }} end={{ x: flip ? 1 : 0, y: 1 }} style={StyleSheet.absoluteFill} />
          {plain || size <= 48 ? null : lift != null ? <Plate size={size} lift={lift} /> : <Composition kind={seed % 3} size={size} flip={flip} />}
          {!plain && size <= 48 ? (
            <Text allowFontScaling={false} style={{ fontFamily: font.display, fontSize: Math.max(14, size * 0.5), lineHeight: Math.max(18, size * 0.66), color: CREAM }}>
              {(recipe.title ?? 'S').charAt(0).toLocaleUpperCase('tr-TR')}
            </Text>
          ) : null}
          {dark ? <View style={[StyleSheet.absoluteFill, { backgroundColor: '#00000030' }]} /> : null}
        </>
      )}
    </View>
  );
}

/** Büyük başlıklar için: tepeden görünen tabak halkaları. */
function Plate({ size, lift }: { size: number; lift: number }) {
  const ring = (d: number, extra: ViewStyle): ViewStyle => ({ position: 'absolute', width: d, height: d, borderRadius: d / 2, ...extra });
  return (
    <View style={[StyleSheet.absoluteFill, { bottom: lift, alignItems: 'center', justifyContent: 'center' }]}>
      <View style={ring(size * 1.7, { borderWidth: 1, borderColor: '#FFF4E226' })} />
      <View style={ring(size * 1.25, { backgroundColor: '#FFF4E214', borderWidth: 1, borderColor: '#FFF4E255' })} />
      <View style={ring(size * 0.88, { backgroundColor: '#00000018', borderWidth: 1, borderColor: '#FFF4E235' })} />
    </View>
  );
}

/** Soyut sofra düzeni: kemer, tepeden tabak ya da doğan güneş. Tarif kimliğine göre seçilir. */
function Composition({ kind, size, flip }: { kind: number; size: number; flip: boolean }) {
  const side = flip ? 'left' : 'right';
  const other = flip ? 'right' : 'left';
  const disc = (d: number, extra: ViewStyle): ViewStyle => ({ position: 'absolute', width: d, height: d, borderRadius: d / 2, ...extra });
  const arch = (w: number, extra: ViewStyle): ViewStyle => ({ position: 'absolute', bottom: -2, width: w, borderTopLeftRadius: w / 2, borderTopRightRadius: w / 2, ...extra });
  if (kind === 0) {
    return (
      <>
        <View style={arch(size * 1.05, { height: size * 1.25, borderWidth: 1, borderColor: '#FFF4E255' })} />
        <View style={arch(size * 0.85, { height: size * 1.12, backgroundColor: '#FFF4E21F' })} />
        <View style={disc(size * 0.36, { backgroundColor: '#FFF4E2D0', bottom: size * 0.55 })} />
      </>
    );
  }
  if (kind === 1) {
    return (
      <>
        <View style={disc(size * 1.45, { [side]: -size * 0.5, bottom: -size * 0.45, backgroundColor: '#FFF4E21C', borderWidth: 1, borderColor: '#FFF4E250' })} />
        <View style={disc(size * 1.05, { [side]: -size * 0.3, bottom: -size * 0.25, backgroundColor: '#00000022', borderWidth: 1, borderColor: '#FFF4E240' })} />
        <View style={disc(size * 0.2, { [other]: size * 0.14, top: size * 0.16, backgroundColor: '#FFF4E2B0' })} />
      </>
    );
  }
  return (
    <>
      {[1.7, 1.25, 0.8].map((scale, i) => (
        <View key={scale} style={arch(size * scale, { height: size * scale * 0.5, backgroundColor: i === 2 ? '#FFF4E2C0' : '#FFF4E21C' })} />
      ))}
      <View style={disc(size * 1.3, { [side]: -size * 0.75, top: -size * 0.75, borderWidth: size * 0.1, borderColor: '#00000014' })} />
    </>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
});
