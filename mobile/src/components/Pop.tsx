import { ReactNode, useEffect, useState } from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';

/** Küçük giriş hareketi: hafifçe büyüyerek belirir. Cihazda "hareketi azalt" açıksa hiç oynamaz. */
export function Pop({ children, delay = 0, style }: { children: ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) {
  const [start] = useState(() => delay);
  const shown = useSharedValue(0);
  useEffect(() => {
    shown.value = withDelay(start, withSpring(1, { damping: 14, stiffness: 160, reduceMotion: ReduceMotion.System }), ReduceMotion.System);
  }, [shown, start]);
  const animated = useAnimatedStyle(() => ({ opacity: withTiming(shown.value > 0 ? 1 : 0, { duration: 120, reduceMotion: ReduceMotion.System }), transform: [{ scale: 0.92 + shown.value * 0.08 }] }));
  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}
