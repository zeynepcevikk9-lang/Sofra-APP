import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ReactNode, useCallback, useState } from 'react';
import { Image, ImageSourcePropType, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { T } from '@/src/components/ui';
import { onPhoto, onPhotoAccent, onPhotoSoft, shade } from '@/src/theme/tokens';

/** Bölüm görselleri: belli bir tarifin fotoğrafı değil, sofra havası. Yanına tarif adı yazılmaz. */
export const BANNERS = {
  sofra: require('@/assets/banners/sofra.jpg') as ImageSourcePropType,
  fit: require('@/assets/banners/fit.jpg') as ImageSourcePropType,
  mutfak: require('@/assets/banners/mutfak.jpg') as ImageSourcePropType,
};

/** Kenardan kenara görsel; başlık altta, koyu geçişin üstünde. `action` sağ üstte durur. */
export function Banner({ image, eyebrow, title, sub, height = 232, action }: { image: keyof typeof BANNERS; eyebrow?: string; title: string; sub?: string; height?: number; action?: ReactNode }) {
  const insets = useSafeAreaInsets();
  const [focused, setFocused] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );
  return (
    <View style={{ height: height + insets.top, overflow: 'hidden', borderBottomLeftRadius: 28, borderBottomRightRadius: 28 }}>
      {focused ? <StatusBar style="light" /> : null}
      <Image source={BANNERS[image]} resizeMode="cover" style={styles.image} accessible={false} />
      <LinearGradient pointerEvents="none" colors={[shade(0.38), shade(0), shade(0.66), shade(0.93)]} locations={[0, 0.3, 0.6, 1]} style={StyleSheet.absoluteFill} />
      <View pointerEvents="box-none" style={[styles.top, { top: insets.top + 12 }]}>
        {action}
      </View>
      <View pointerEvents="none" style={styles.text}>
        {eyebrow ? (
          <T v="label" color={onPhotoAccent}>
            {eyebrow}
          </T>
        ) : null}
        <T v="title" color={onPhoto} accessibilityRole="header">
          {title}
        </T>
        {sub ? (
          <T v="small" color={onPhotoSoft}>
            {sub}
          </T>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  image: { position: 'absolute', width: '100%', height: '100%' },
  top: { position: 'absolute', right: 16 },
  text: { position: 'absolute', left: 20, right: 20, bottom: 16, gap: 2 },
});
