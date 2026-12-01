import { Ionicons } from '@expo/vector-icons';
import { ReactNode, useState } from 'react';
import { Image, Pressable, StyleProp, StyleSheet, Text, TextProps, TextStyle, View, ViewStyle } from 'react-native';

import { font, radius, usePalette } from '@/src/theme/tokens';

type Variant = 'display' | 'title' | 'h2' | 'body' | 'small' | 'label' | 'num';
const sizes: Record<Variant, TextStyle> = {
  display: { fontFamily: font.display, fontSize: 36, lineHeight: 40, letterSpacing: -0.8 },
  title: { fontFamily: font.display, fontSize: 28, lineHeight: 32, letterSpacing: -0.5 },
  h2: { fontFamily: font.displaySemi, fontSize: 20, lineHeight: 26, letterSpacing: -0.2 },
  body: { fontFamily: font.regular, fontSize: 15, lineHeight: 22 },
  small: { fontFamily: font.medium, fontSize: 13, lineHeight: 18 },
  label: { fontFamily: font.bold, fontSize: 11, lineHeight: 14, letterSpacing: 0.8, textTransform: 'uppercase' },
  num: { fontFamily: font.display, fontSize: 40, lineHeight: 44, letterSpacing: -1 },
};

export function T({ v = 'body', muted, color, style, ...rest }: TextProps & { v?: Variant; muted?: boolean; color?: string }) {
  const p = usePalette();
  return <Text {...rest} style={[sizes[v], { color: color ?? (muted ? p.inkMuted : p.ink) }, style]} />;
}

export function Card({ children, style, onPress, tone = 'surface' }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; tone?: 'surface' | 'alt' | 'brand' | 'accent' }) {
  const p = usePalette();
  const bg = tone === 'alt' ? p.surfaceAlt : tone === 'brand' ? p.brand : tone === 'accent' ? p.accentSoft : p.surface;
  const base: ViewStyle = {
    backgroundColor: bg,
    borderRadius: radius.lg,
    borderWidth: tone === 'surface' ? 1 : 0,
    borderColor: p.line,
    padding: 16,
    shadowColor: p.shadow,
    shadowOpacity: tone === 'surface' ? 0.07 : 0,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: tone === 'surface' ? 2 : 0,
  };
  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [base, pressed && { opacity: 0.85, transform: [{ scale: 0.99 }] }, style]}>
        {children}
      </Pressable>
    );
  }
  return <View style={[base, style]}>{children}</View>;
}

export function Chip({ label, icon, selected, onPress, tone = 'neutral' }: { label: string; icon?: keyof typeof Ionicons.glyphMap; selected?: boolean; onPress?: () => void; tone?: 'neutral' | 'ok' | 'warn' | 'accent' }) {
  const p = usePalette();
  const bg = selected ? p.brand : tone === 'ok' ? p.brandSoft : tone === 'warn' ? p.accentSoft : tone === 'accent' ? p.butter : p.surfaceAlt;
  const fg = selected ? p.brandInk : tone === 'ok' ? p.brand : tone === 'warn' ? p.accent : tone === 'accent' ? '#3B2C05' : p.ink;
  const body = (
    <View style={[styles.chip, { backgroundColor: bg }]}>
      {icon ? <Ionicons name={icon} size={13} color={fg} style={{ marginRight: 4 }} /> : null}
      <T v="small" color={fg} style={{ fontFamily: font.semi }}>
        {label}
      </T>
    </View>
  );
  return onPress ? (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!selected }}>
      {body}
    </Pressable>
  ) : (
    body
  );
}

export function Button({ label, onPress, icon, kind = 'primary', style }: { label: string; onPress?: () => void; icon?: keyof typeof Ionicons.glyphMap; kind?: 'primary' | 'ghost' | 'accent'; style?: StyleProp<ViewStyle> }) {
  const p = usePalette();
  const bg = kind === 'primary' ? p.brand : kind === 'accent' ? p.accent : 'transparent';
  const fg = kind === 'ghost' ? p.brand : kind === 'accent' ? '#FFFFFF' : p.brandInk;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.btn, { backgroundColor: bg, borderColor: kind === 'ghost' ? p.line : bg, opacity: pressed ? 0.85 : 1 }, style]}>
      {icon ? <Ionicons name={icon} size={16} color={fg} style={{ marginRight: 6 }} /> : null}
      <T v="small" color={fg} style={{ fontFamily: font.bold, fontSize: 14 }}>
        {label}
      </T>
    </Pressable>
  );
}

/** Fotoğraf; yüklenemezse emoji yedeği (yalnızca yedek olarak). */
export function Photo({ uri, emoji, style, round, emojiSize = 44 }: { uri?: string | null; emoji?: string; style?: StyleProp<ViewStyle>; round?: number; emojiSize?: number }) {
  const p = usePalette();
  const [failed, setFailed] = useState(false);
  return (
    <View style={[{ backgroundColor: p.surfaceAlt, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderRadius: round ?? radius.md }, style]}>
      {uri && !failed ? (
        <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="cover" onError={() => setFailed(true)} accessibilityIgnoresInvertColors />
      ) : (
        <Text style={{ fontSize: emojiSize }}>{emoji ?? '🍽️'}</Text>
      )}
    </View>
  );
}

export function Section({ title, action, onAction, children }: { title: string; action?: string; onAction?: () => void; children: ReactNode }) {
  const p = usePalette();
  return (
    <View style={{ marginTop: 26 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 12 }}>
        <T v="h2">{title}</T>
        {action ? (
          <Pressable onPress={onAction}>
            <T v="small" color={p.accent} style={{ fontFamily: font.bold }}>
              {action}
            </T>
          </Pressable>
        ) : null}
      </View>
      {children}
    </View>
  );
}

export function Empty({ icon, title, text, children }: { icon: keyof typeof Ionicons.glyphMap; title: string; text: string; children?: ReactNode }) {
  const p = usePalette();
  return (
    <Card tone="alt" style={{ alignItems: 'center', paddingVertical: 28, gap: 8 }}>
      <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: p.surface, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={24} color={p.brand} />
      </View>
      <T v="h2" style={{ textAlign: 'center' }}>
        {title}
      </T>
      <T v="body" muted style={{ textAlign: 'center', maxWidth: 280 }}>
        {text}
      </T>
      {children}
    </Card>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.pill },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, height: 46, borderRadius: radius.pill, borderWidth: 1 },
});
