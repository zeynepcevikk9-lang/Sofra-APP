import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ReactNode, useState } from 'react';
import { Image, Pressable, StyleProp, StyleSheet, Text, TextInput, TextProps, TextStyle, View, ViewStyle } from 'react-native';

import { font, radius, usePalette } from '@/src/theme/tokens';

type Variant = 'headline' | 'title' | 'h2' | 'h3' | 'body' | 'small' | 'tiny' | 'label' | 'num';
const sizes: Record<Variant, TextStyle> = {
  headline: { fontFamily: font.display, fontSize: 42, lineHeight: 46, letterSpacing: -1.45 },
  title: { fontFamily: font.display, fontSize: 32, lineHeight: 38, letterSpacing: -1 },
  h2: { fontFamily: font.display, fontSize: 21, lineHeight: 25, letterSpacing: -0.5 },
  h3: { fontFamily: font.display, fontSize: 18, lineHeight: 23, letterSpacing: -0.3 },
  body: { fontFamily: font.regular, fontSize: 14, lineHeight: 22 },
  small: { fontFamily: font.medium, fontSize: 12.5, lineHeight: 18 },
  tiny: { fontFamily: font.bold, fontSize: 10.5, lineHeight: 14 },
  label: { fontFamily: font.heavy, fontSize: 11, lineHeight: 14, letterSpacing: 1.7, textTransform: 'uppercase' },
  num: { fontFamily: font.display, fontSize: 38, lineHeight: 42, letterSpacing: -1 },
};

export function T({ v = 'body', muted, color, style, ...rest }: TextProps & { v?: Variant; muted?: boolean; color?: string }) {
  const p = usePalette();
  return <Text {...rest} style={[sizes[v], { color: color ?? (muted ? p.subtitle : p.ink) }, style]} />;
}

export function Eyebrow({ children, color }: { children: string; color?: string }) {
  const p = usePalette();
  return (
    <T v="label" color={color ?? p.eyebrow} style={{ marginBottom: 9 }}>
      {children}
    </T>
  );
}

/** Ekran başlığı: eyebrow + büyük başlık + alt metin. `accent` başlığın adaçayı renkli son kelimesidir. */
export function ScreenHead({ eyebrow, title, accent, sub }: { eyebrow?: string; title: string; accent?: string; sub?: string }) {
  const p = usePalette();
  return (
    <View style={{ marginBottom: 18 }}>
      {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
      <T v="title">
        {title}
        {accent ? <T v="title" color={p.brand}>{` ${accent}`}</T> : null}
      </T>
      {sub ? (
        <T v="small" color={p.eyebrow} style={{ marginTop: 8, lineHeight: 19 }}>
          {sub}
        </T>
      ) : null}
    </View>
  );
}

export function Card({
  children,
  style,
  onPress,
  tone = 'paper',
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  tone?: 'paper' | 'soft' | 'terra' | 'dashed';
}) {
  const p = usePalette();
  const base: ViewStyle = {
    backgroundColor: tone === 'soft' ? p.brandSoft : tone === 'terra' ? p.accentSoft : p.surface,
    borderRadius: radius.lg,
    borderWidth: tone === 'soft' ? 1 : 1,
    borderStyle: tone === 'dashed' ? 'dashed' : 'solid',
    borderColor: tone === 'soft' ? p.brandBorder : tone === 'terra' ? p.line : p.line,
    padding: 15,
  };
  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [base, pressed && { opacity: 0.88 }, style]}>
        {children}
      </Pressable>
    );
  }
  return <View style={[base, style]}>{children}</View>;
}

export function Chip({
  label,
  icon,
  selected,
  onPress,
  tone = 'neutral',
}: {
  label: string;
  icon?: keyof typeof Ionicons.glyphMap;
  selected?: boolean;
  onPress?: () => void;
  tone?: 'neutral' | 'ok' | 'warn' | 'clay';
}) {
  const p = usePalette();
  const bg = selected ? p.brand : tone === 'ok' ? p.brandSoft : tone === 'warn' ? p.accentSoft : tone === 'clay' ? p.accent : p.surfaceAlt;
  const fg = selected ? p.brandInk : tone === 'ok' ? p.brandDark : tone === 'warn' ? p.accent : tone === 'clay' ? '#FFFFFF' : p.chipText;
  const border = selected ? p.brand : tone === 'warn' ? p.accent : p.chipBorder;
  const body = (
    <View style={[styles.chip, { backgroundColor: bg, borderColor: border }]}>
      {icon ? <Ionicons name={icon} size={12} color={fg} style={{ marginRight: 4 }} /> : null}
      <Text style={{ fontFamily: font.bold, fontSize: 11.5, color: fg }}>{label}</Text>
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

/** Dolu adaçayı düğme (eski `.cta` / `.mic`). */
export function Button({ label, onPress, icon, kind = 'primary', style }: { label: string; onPress?: () => void; icon?: keyof typeof Ionicons.glyphMap; kind?: 'primary' | 'ghost' | 'accent'; style?: StyleProp<ViewStyle> }) {
  const p = usePalette();
  const bg = kind === 'primary' ? p.brand : kind === 'accent' ? p.accent : 'transparent';
  const fg = kind === 'ghost' ? p.chipText : '#FFFFFF';
  const fgPrimary = kind === 'primary' ? p.brandInk : fg;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.btn,
        { backgroundColor: bg, borderColor: kind === 'ghost' ? p.chipBorder : bg, opacity: pressed ? 0.85 : 1 },
        style,
      ]}>
      {icon ? <Ionicons name={icon} size={15} color={fgPrimary} style={{ marginRight: 6 }} /> : null}
      <Text style={{ fontFamily: font.bold, fontSize: 13, color: fgPrimary }}>{label}</Text>
    </Pressable>
  );
}

/** Beyaz küçük düğme (eski `.white-btn`). */
export function WhiteButton({ label, onPress, style }: { label: string; onPress?: () => void; style?: StyleProp<ViewStyle> }) {
  const p = usePalette();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [{ backgroundColor: p.surface, borderColor: p.chipBorder, borderWidth: 1, borderRadius: 10, paddingHorizontal: 13, paddingVertical: 10, alignSelf: 'flex-start', opacity: pressed ? 0.85 : 1 }, style]}>
      <Text style={{ fontFamily: font.heavy, fontSize: 11.5, color: p.chipText }}>{label}</Text>
    </Pressable>
  );
}

/** Fotoğraf; yoksa/yüklenemezse eski prototipteki gibi sıcak degrade + büyük emoji. */
export function Photo({ uri, emoji, style, round, emojiSize = 44, tint = 'sage' }: { uri?: string | null; emoji?: string; style?: StyleProp<ViewStyle>; round?: number; emojiSize?: number; tint?: 'sage' | 'warm' }) {
  const p = usePalette();
  const [failed, setFailed] = useState(false);
  const colors: [string, string] = tint === 'warm' ? [p.heroA, p.heroC] : ['#B8BFA3', '#E7C7A2'];
  const showImage = !!uri && !failed;
  return (
    <View style={[{ overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderRadius: round ?? 15 }, style]}>
      <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      {!showImage ? <Text style={{ fontSize: emojiSize }}>{emoji ?? '🍽️'}</Text> : null}
      {showImage ? <Image source={{ uri: uri! }} style={StyleSheet.absoluteFill} resizeMode="cover" onError={() => setFailed(true)} accessibilityIgnoresInvertColors /> : null}
    </View>
  );
}

export function SectionRow({ title, right, onRight }: { title: string; right?: string; onRight?: () => void }) {
  const p = usePalette();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 24, marginBottom: 13, gap: 10 }}>
      <T v="h2" style={{ flexShrink: 1 }}>
        {title}
      </T>
      {right ? (
        <Pressable onPress={onRight} hitSlop={8}>
          <Text style={{ fontFamily: font.heavy, fontSize: 11.5, color: p.brand }}>{right}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Eski `Section` imzası (tarif detayı için). */
export function Section({ title, action, onAction, children }: { title: string; action?: string; onAction?: () => void; children: ReactNode }) {
  return (
    <View>
      <SectionRow title={title} right={action} onRight={onAction} />
      {children}
    </View>
  );
}

export function SearchRow({ value, onChange, placeholder, onSubmit, onMic, label }: { value: string; onChange: (v: string) => void; placeholder: string; onSubmit?: () => void; onMic?: () => void; label?: string }) {
  const p = usePalette();
  return (
    <View style={{ flexDirection: 'row', gap: 9, marginBottom: 17 }}>
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 13, minHeight: 49, backgroundColor: p.surface, borderWidth: 1, borderColor: p.line, borderRadius: radius.md }}>
        <Ionicons name="search" size={17} color={p.eyebrow} />
        <TextInput
          value={value}
          onChangeText={onChange}
          onSubmitEditing={onSubmit}
          placeholder={placeholder}
          placeholderTextColor={p.eyebrow}
          accessibilityLabel={label ?? placeholder}
          returnKeyType="search"
          style={{ flex: 1, fontFamily: font.medium, fontSize: 14, color: p.ink, outlineStyle: 'none' as never }}
        />
      </View>
      {onMic ? (
        <Pressable onPress={onMic} accessibilityLabel="Dolabıma not al" style={{ minWidth: 49, borderRadius: 15, backgroundColor: p.brand, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="mic-outline" size={20} color={p.brandInk} />
        </Pressable>
      ) : null}
    </View>
  );
}

export function BackLink({ label, onPress }: { label: string; onPress: () => void }) {
  const p = usePalette();
  return (
    <Pressable onPress={onPress} hitSlop={8} style={{ alignSelf: 'flex-start', marginBottom: 14 }}>
      <Text style={{ fontFamily: font.heavy, fontSize: 12, color: p.brand }}>← {label}</Text>
    </Pressable>
  );
}

export function Empty({ icon, title, text, children }: { icon: keyof typeof Ionicons.glyphMap; title: string; text: string; children?: ReactNode }) {
  const p = usePalette();
  return (
    <Card tone="soft" style={{ alignItems: 'center', paddingVertical: 26, gap: 8 }}>
      <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: p.surface, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={24} color={p.brand} />
      </View>
      <T v="h3" style={{ textAlign: 'center' }}>
        {title}
      </T>
      <T v="body" muted style={{ textAlign: 'center', maxWidth: 290 }}>
        {text}
      </T>
      {children}
    </Card>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 13, paddingVertical: 9, borderRadius: radius.pill, borderWidth: 1 },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, height: 46, borderRadius: 14, borderWidth: 1 },
});
