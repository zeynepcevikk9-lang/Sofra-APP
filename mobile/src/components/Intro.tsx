import { useEffect, useRef } from 'react';
import { Image, Pressable, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { T } from '@/src/components/ui';
import { font } from '@/src/theme/tokens';

const DURATION = 2900;
// Sistem açılış ekranıyla aynı zemin ve logo boyu: geçiş kesintisiz görünür.
const PAPER = '#FFFFFF';
const LOGO = 240;
/** İlk açılış: logo belirir, ardından karşılama. Dokununca geçer. */
export function Intro({ onDone }: { onDone: () => void }) {
  const logo = useSharedValue(1);
  const lift = useSharedValue(0);
  const words = useSharedValue(0);
  const out = useSharedValue(1);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);

  useEffect(() => {
    logo.value = withSequence(withTiming(0.9, { duration: 220 }), withSpring(1, { damping: 9, stiffness: 120 }));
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
  const text = useAnimatedStyle(() => ({ opacity: words.value, transform: [{ translateY: (1 - words.value) * 16 }] }));

  return (
    <Pressable onPress={() => done.current()} accessibilityRole="button" accessibilityLabel="Sofra açılıyor. Geçmek için dokun" style={{ flex: 1, backgroundColor: PAPER }}>
      <Animated.View style={[{ flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }, page]}>
        <Animated.View style={[{ width: LOGO, height: LOGO, alignItems: 'center', justifyContent: 'center' }, stage]}>
          <Animated.View style={mark}>
            <Image source={require('../../assets/images/logo.png')} resizeMode="contain" style={{ width: LOGO, height: LOGO }} />
          </Animated.View>
        </Animated.View>
        <Animated.View style={[{ alignItems: 'center', paddingHorizontal: 32 }, text]}>
          <T color="#14422C" style={{ fontFamily: font.display, fontSize: 24, lineHeight: 32, textAlign: 'center' }}>
            Soframız hazırlanıyor
          </T>
          <View style={{ height: 6 }} />
          <T color="#5E5D58" style={{ fontSize: 15, textAlign: 'center' }}>
            Tarif, plan, market, dolap
          </T>
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}
