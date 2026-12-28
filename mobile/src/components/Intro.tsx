import { useEffect, useRef } from 'react';
import { Image, Pressable, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { T } from '@/src/components/ui';
import { font } from '@/src/theme/tokens';

const DURATION = 2900;
// Sistem açılış ekranıyla aynı zemin ve logo boyu: geçiş kesintisiz görünür.
const CREAM = '#FAF8F4';
const LOGO = 240;
const FLOATERS = [
  { emoji: '🍅', x: -132, y: -150, delay: 250 },
  { emoji: '🫑', x: 130, y: -120, delay: 370 },
  { emoji: '🧅', x: -140, y: 70, delay: 490 },
  { emoji: '🌿', x: 134, y: 90, delay: 610 },
  { emoji: '🍋', x: 6, y: -188, delay: 730 },
];

/** İlk açılış: logo nefes alır, halkalar ve malzemeler sofraya gelir, ardından karşılama. Dokununca geçer. */
export function Intro({ onDone }: { onDone: () => void }) {
  const logo = useSharedValue(1);
  const lift = useSharedValue(0);
  const ring = useSharedValue(0);
  const words = useSharedValue(0);
  const out = useSharedValue(1);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);

  useEffect(() => {
    logo.value = withSequence(withTiming(0.9, { duration: 220 }), withSpring(1, { damping: 9, stiffness: 120 }));
    ring.value = withDelay(150, withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) }));
    lift.value = withDelay(1100, withTiming(-40, { duration: 600, easing: Easing.inOut(Easing.cubic) }));
    words.value = withDelay(1300, withTiming(1, { duration: 500 }));
    out.value = withDelay(DURATION - 350, withTiming(0, { duration: 350 }));
    const end = setTimeout(() => done.current(), DURATION);
    return () => clearTimeout(end);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- bilerek yalnız bu tetikleyiciler
  }, []);

  const page = useAnimatedStyle(() => ({ opacity: out.value }));
  const stage = useAnimatedStyle(() => ({ transform: [{ translateY: lift.value }] }));
  const mark = useAnimatedStyle(() => ({ transform: [{ scale: logo.value }] }));
  const outer = useAnimatedStyle(() => ({ opacity: ring.value * 0.6, transform: [{ scale: 0.6 + ring.value * 0.4 }] }));
  const text = useAnimatedStyle(() => ({ opacity: words.value, transform: [{ translateY: (1 - words.value) * 16 }] }));

  return (
    <Pressable onPress={() => done.current()} accessibilityRole="button" accessibilityLabel="Sofra açılıyor. Geçmek için dokun" style={{ flex: 1, backgroundColor: CREAM }}>
      <Animated.View style={[{ flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }, page]}>
        <Animated.View style={[{ width: LOGO, height: LOGO, alignItems: 'center', justifyContent: 'center' }, stage]}>
          <Animated.View style={[{ position: 'absolute', width: 330, height: 330, borderRadius: 165, borderWidth: 1.5, borderColor: '#D48C75' }, outer]} />
          <Animated.View style={[{ position: 'absolute', width: 286, height: 286, borderRadius: 143, backgroundColor: '#FFFEFA' }, outer]} />
          {FLOATERS.map((item) => (
            <Floater key={item.emoji} {...item} />
          ))}
          <Animated.View style={mark}>
            <Image source={require('../../assets/images/logo.png')} resizeMode="contain" style={{ width: LOGO, height: LOGO }} />
          </Animated.View>
        </Animated.View>
        <Animated.View style={[{ alignItems: 'center', paddingHorizontal: 32 }, text]}>
          <T color="#395B42" style={{ fontFamily: font.display, fontSize: 24, lineHeight: 32, textAlign: 'center' }}>
            Soframız hazırlanıyor
          </T>
          <View style={{ height: 6 }} />
          <T color="#5F665F" style={{ fontSize: 15, textAlign: 'center' }}>
            Tarif, plan, market ve dolap tek yerde
          </T>
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

function Floater({ emoji, x, y, delay }: (typeof FLOATERS)[number]) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(delay, withSpring(1, { damping: 11, stiffness: 90 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- yalnız ilk açılışta
  }, []);
  const style = useAnimatedStyle(() => ({ opacity: Math.min(1, t.value), transform: [{ translateX: x * (0.5 + t.value * 0.5) }, { translateY: y * (0.5 + t.value * 0.5) }, { scale: t.value }] }));
  return (
    <Animated.View style={[{ position: 'absolute' }, style]}>
      <T style={{ fontSize: 30, lineHeight: 40 }}>{emoji}</T>
    </Animated.View>
  );
}
