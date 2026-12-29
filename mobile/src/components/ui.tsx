import { Ionicons } from '@expo/vector-icons';
import { ReactNode } from 'react';
import { Platform, Pressable, StyleProp, StyleSheet, Text, TextInput, TextProps, TextStyle, View, ViewStyle } from 'react-native';

import { Emoji } from '@/src/components/Emoji';
import { font, radius, usePalette } from '@/src/theme/tokens';

export type IconName = keyof typeof Ionicons.glyphMap;
type Variant = 'headline' | 'title' | 'h2' | 'h3' | 'body' | 'small' | 'tiny' | 'label' | 'num';
// Ölçek: 28 Fraunces başlık · 18 kalın bölüm · 15 metin · 13 bilgi · 12 en küçük.
const sizes: Record<Variant, TextStyle> = {
  headline: { fontFamily: font.display, fontSize: 28, lineHeight: 34, letterSpacing: -0.4 },
  title: { fontFamily: font.display, fontSize: 28, lineHeight: 34, letterSpacing: -0.4 },
  h2: { fontFamily: font.bold, fontSize: 18, lineHeight: 24, letterSpacing: -0.2 },
  h3: { fontFamily: font.bold, fontSize: 15, lineHeight: 20 },
  body: { fontFamily: font.regular, fontSize: 15, lineHeight: 22 },
  small: { fontFamily: font.regular, fontSize: 13, lineHeight: 18 },
  tiny: { fontFamily: font.medium, fontSize: 12, lineHeight: 16 },
  label: { fontFamily: font.semi, fontSize: 13, lineHeight: 18 },
  num: { fontFamily: font.bold, fontSize: 28, lineHeight: 34, letterSpacing: -0.6 },
};
const LEVEL: Partial<Record<Variant, number>> = { headline: 1, title: 1, h2: 2, h3: 3 };

/** `accessibilityRole="header"` verilince web'de doğru düzeyde h1-h3 üretir. */
export function T({ v = 'body', muted, color, style, ...rest }: TextProps & { v?: Variant; muted?: boolean; color?: string }) {
  const p = usePalette();
  const level = Platform.OS === 'web' && rest.accessibilityRole === 'header' ? { 'aria-level': LEVEL[v] ?? 2 } : null;
  return <Text {...rest} {...level} style={[sizes[v], { color: color ?? (muted ? p.subtitle : p.ink) }, style]} />;
}

/** Seçili/açık durumunu hem telefonda hem web'de okutur (react-native-web `accessibilityState`i yok sayar). */
export const selectedProps = (selected: boolean) => (Platform.OS === 'web' ? ({ 'aria-pressed': selected } as object) : { accessibilityState: { selected } });

/** Ekran başlığı: büyük başlık + isteğe bağlı kısa alt metin. */
export function ScreenHead({ title, sub }: { title: string; sub?: string }) {
  return (
    <View style={{ marginBottom: 20 }}>
      <T v="title" accessibilityRole="header">
        {title}
      </T>
      {sub ? (
        <T muted style={{ marginTop: 4 }}>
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
    backgroundColor: tone === 'soft' ? p.surfaceAlt : tone === 'terra' ? p.accentSoft : p.surface,
    borderRadius: radius.lg,
    borderWidth: tone === 'soft' || tone === 'terra' ? 0 : 1,
    borderStyle: tone === 'dashed' ? 'dashed' : 'solid',
    borderColor: p.line,
    padding: 16,
  };
  if (onPress) {
    return (
      <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [base, pressed && { opacity: 0.88 }, style]}>
        {children}
      </Pressable>
    );
  }
  return <View style={[base, style]}>{children}</View>;
}

export function Chip({
  label,
  icon,
  emoji,
  selected,
  onPress,
  tone = 'neutral',
}: {
  label: string;
  icon?: IconName;
  emoji?: string;
  selected?: boolean;
  onPress?: () => void;
  tone?: 'neutral' | 'ok' | 'warn' | 'clay';
}) {
  const p = usePalette();
  const bg = selected ? p.brandSoft : tone === 'ok' ? p.brandSoft : tone === 'warn' ? p.accentSoft : tone === 'clay' ? p.accentInk : p.surface;
  const fg = selected ? p.brand : tone === 'ok' ? p.brandDark : tone === 'warn' ? p.accentInk : tone === 'clay' ? p.brandInk : p.chipText;
  const border = selected ? p.brand : tone === 'warn' ? p.accentSoft : p.chipBorder;
  const body = (
    <View style={[styles.chip, onPress && styles.chipTap, { backgroundColor: bg, borderColor: border }]}>
      {emoji ? (
        <View style={{ marginRight: 6 }}>
          <Emoji size={17}>{emoji}</Emoji>
        </View>
      ) : null}
      {icon ? <Ionicons name={icon} size={onPress ? 17 : 14} color={fg} style={{ marginRight: 6 }} /> : null}
      <Text style={{ fontFamily: font.semi, fontSize: 13, color: fg }}>{label}</Text>
    </View>
  );
  return onPress ? (
    <Pressable onPress={onPress} accessibilityRole="button" {...(selected === undefined ? null : selectedProps(selected))} style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}>
      {body}
    </Pressable>
  ) : (
    body
  );
}

/** primary: dolu adaçayı · soft: ikincil · ghost: çerçeveli · accent: kil. Ekranda tek primary olsun. */
export function Button({ label, onPress, icon, kind = 'primary', style, disabled, hint }: { label: string; onPress?: () => void; icon?: IconName; kind?: 'primary' | 'ghost' | 'accent' | 'soft'; style?: StyleProp<ViewStyle>; disabled?: boolean; hint?: string }) {
  const p = usePalette();
  const bg = kind === 'primary' ? p.brand : kind === 'accent' ? p.accentInk : kind === 'soft' ? p.surfaceAlt : 'transparent';
  const fg = kind === 'ghost' || kind === 'soft' ? p.ink : p.brandInk;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityHint={hint}
      style={({ pressed }) => [styles.btn, { backgroundColor: bg, borderColor: kind === 'ghost' ? p.chipBorder : bg, opacity: disabled ? 0.45 : pressed ? 0.85 : 1 }, style]}>
      {icon ? <Ionicons name={icon} size={20} color={fg} style={{ marginRight: 8 }} /> : null}
      <Text style={{ fontFamily: font.bold, fontSize: 15, color: fg, textAlign: 'center', flexShrink: 1 }}>{label}</Text>
    </Pressable>
  );
}

/** Küçük, sakin düğme (kart içi ikincil iş). */
export function WhiteButton({ label, onPress, style }: { label: string; onPress?: () => void; style?: StyleProp<ViewStyle> }) {
  const p = usePalette();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [{ backgroundColor: p.surface, borderColor: p.chipBorder, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: 16, minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start', opacity: pressed ? 0.85 : 1 }, style]}>
      <Text style={{ fontFamily: font.bold, fontSize: 13, color: p.chipText }}>{label}</Text>
    </Pressable>
  );
}

/** Yalnız simgeli 44'lük düğme; `label` ekran okuyucu içindir ve zorunludur. */
export function IconButton({ icon, label, onPress, tone = 'plain', color, disabled, style }: { icon: IconName; label: string; onPress?: () => void; tone?: 'plain' | 'soft'; color?: string; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  const p = usePalette();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: tone === 'soft' ? p.surfaceAlt : 'transparent', opacity: disabled ? 0.35 : pressed ? 0.6 : 1 }, style]}>
      <Ionicons name={icon} size={22} color={color ?? p.ink} />
    </Pressable>
  );
}

/** Eksi/artı sayaç. */
export function Stepper({ value, onChange, min = 1, max = 12, label, unit }: { value: number; onChange: (value: number) => void; min?: number; max?: number; label: string; unit?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <IconButton icon="remove" tone="soft" label={`${label}: azalt`} disabled={value <= min} onPress={() => onChange(value - 1)} />
      <T v={unit ? 'h3' : 'h2'} accessibilityLiveRegion="polite" accessibilityLabel={`${label}: ${value}`} style={{ minWidth: 34, textAlign: 'center' }}>
        {unit ? `${value} ${unit}` : value}
      </T>
      <IconButton icon="add" tone="soft" label={`${label}: artır`} disabled={value >= max} onPress={() => onChange(value + 1)} />
    </View>
  );
}

/** Açma/kapama satırı; bütün satır dokunulur. */
export function SwitchRow({ title, sub, value, onChange }: { title: string; sub?: string; value: boolean; onChange: (value: boolean) => void }) {
  const p = usePalette();
  return (
    <Pressable onPress={() => onChange(!value)} role="switch" aria-checked={value} accessibilityLabel={title} accessibilityHint={sub} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 56, opacity: pressed ? 0.7 : 1 })}>
      <View style={{ flex: 1, gap: 2 }}>
        <T style={{ fontFamily: font.semi }}>{title}</T>
        {sub ? (
          <T v="small" muted>
            {sub}
          </T>
        ) : null}
      </View>
      <View style={{ width: 52, height: 32, borderRadius: 16, padding: 3, justifyContent: 'center', alignItems: value ? 'flex-end' : 'flex-start', backgroundColor: value ? p.brand : p.inkMuted }}>
        <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: p.surface }} />
      </View>
    </Pressable>
  );
}

/** Cihazdaki veri okunana kadar (statik HTML dahil) gösterilen yer tutucu. */
export function Skeleton({ heights = [220, 24, 64, 64] }: { heights?: number[] }) {
  const p = usePalette();
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel="Yükleniyor" style={{ gap: 16 }}>
      {heights.map((height, i) => (
        <View key={i} style={{ height, width: height < 40 ? '60%' : '100%', borderRadius: height < 40 ? radius.sm : radius.xl, backgroundColor: p.surfaceAlt }} />
      ))}
    </View>
  );
}

export function SectionRow({ title, right, onRight }: { title: string; right?: string; onRight?: () => void }) {
  const p = usePalette();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 24, marginBottom: 8, gap: 12, minHeight: 44 }}>
      <T v="h2" accessibilityRole="header" style={{ flexShrink: 1 }}>
        {title}
      </T>
      {right ? (
        <Pressable onPress={onRight} accessibilityRole="button" style={{ minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'flex-end' }}>
          <Text style={{ fontFamily: font.bold, fontSize: 13, color: p.brand }}>{right}</Text>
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
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, minHeight: 50, backgroundColor: p.surface, borderWidth: 1, borderColor: p.line, borderRadius: radius.md }}>
        <Ionicons name="search" size={20} color={p.inkMuted} />
        <TextInput
          value={value}
          onChangeText={onChange}
          onSubmitEditing={onSubmit}
          placeholder={placeholder}
          placeholderTextColor={p.inkMuted}
          accessibilityLabel={label ?? placeholder}
          returnKeyType="search"
          style={{ flex: 1, fontFamily: font.medium, fontSize: 16, minHeight: 48, color: p.ink, outlineStyle: 'none' as never }}
        />
      </View>
      {onMic ? (
        <Pressable onPress={onMic} accessibilityRole="button" accessibilityLabel="Dolabıma not al" style={{ minWidth: 49, borderRadius: radius.md, backgroundColor: p.brand, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="mic-outline" size={20} color={p.brandInk} />
        </Pressable>
      ) : null}
    </View>
  );
}

export function BackLink({ label, onPress }: { label: string; onPress: () => void }) {
  const p = usePalette();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`Geri: ${label}`} style={{ alignSelf: 'flex-start', minHeight: 44, marginBottom: 8, marginLeft: -6, flexDirection: 'row', alignItems: 'center', gap: 2 }}>
      <Ionicons name="chevron-back" size={22} color={p.ink} />
      <Text style={{ fontFamily: font.bold, fontSize: 15, color: p.ink }}>{label}</Text>
    </Pressable>
  );
}

export function Empty({ icon, emoji, title, text, children }: { icon: IconName; emoji?: string; title: string; text: string; children?: ReactNode }) {
  const p = usePalette();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 28, gap: 8 }}>
      <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: emoji ? p.tint.cupboard.bg : p.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}>
        {emoji ? <Emoji size={32}>{emoji}</Emoji> : <Ionicons name={icon} size={24} color={p.inkMuted} />}
      </View>
      <T v="h3" accessibilityRole="header" style={{ textAlign: 'center' }}>
        {title}
      </T>
      <T v="body" muted style={{ textAlign: 'center', maxWidth: 320 }}>
        {text}
      </T>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, borderWidth: 1 },
  chipTap: { minHeight: 44, paddingHorizontal: 16 },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, paddingVertical: 10, minHeight: 48, borderRadius: radius.md, borderWidth: 1 },
});
