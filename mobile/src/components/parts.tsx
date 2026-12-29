import { Ionicons } from '@expo/vector-icons';
import { ReactNode, useEffect } from 'react';
import { Pressable, StyleProp, StyleSheet, TextInput, TextInputProps, View, ViewStyle } from 'react-native';

import { IconButton, T } from '@/src/components/ui';
import type { IconName } from '@/src/components/ui';
import { font, radius, usePalette } from '@/src/theme/tokens';

/** Liste içi reyon başlığı; satırlara yakın durur. */
export function AisleTitle({ children }: { children: string }) {
  return (
    <T v="h3" accessibilityRole="header" style={{ marginTop: 28, marginBottom: 2 }}>
      {children}
    </T>
  );
}

export function TextButton({ label, onPress, icon, tone = 'brand', style }: { label: string; onPress: () => void; icon?: IconName; tone?: 'brand' | 'danger'; style?: StyleProp<ViewStyle> }) {
  const p = usePalette();
  const color = tone === 'danger' ? p.danger : p.brand;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.textButton, { opacity: pressed ? 0.6 : 1 }, style]}>
      {icon ? <Ionicons name={icon} size={19} color={color} /> : null}
      <T style={{ fontFamily: font.semi, fontSize: 15, lineHeight: 20, color, flexShrink: 1 }}>{label}</T>
    </Pressable>
  );
}

/** Tek seçimlik eşit genişlikte seçenekler. */
export function Segmented<V extends string | number>({ options, value, onChange, label }: { options: readonly { value: V; label: string }[]; value: V; onChange: (value: V) => void; label: string }) {
  const p = usePalette();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: 'row', backgroundColor: p.surfaceAlt, borderRadius: radius.lg, padding: 3 }}>
      {options.map((option) => {
        const on = option.value === value;
        return (
          <Pressable key={option.value} onPress={() => onChange(option.value)} accessibilityRole="radio" aria-checked={on} style={[styles.segment, on && { backgroundColor: p.surface, borderColor: p.line }]}>
            <T style={{ fontFamily: font.semi, fontSize: 13, lineHeight: 18, textAlign: 'center', color: on ? p.ink : p.inkMuted }}>{option.label}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Field({ label, hint, style, ...input }: TextInputProps & { label?: string; hint?: string }) {
  const p = usePalette();
  return (
    <View style={[{ gap: 6 }, style as StyleProp<ViewStyle>]}>
      {label ? <T style={{ fontFamily: font.medium, fontSize: 13, lineHeight: 18 }}>{label}</T> : null}
      <TextInput
        accessibilityLabel={label ?? input.placeholder}
        placeholderTextColor={p.inkMuted}
        {...input}
        style={[styles.input, { color: p.ink, backgroundColor: p.surface, borderColor: p.chipBorder }]}
      />
      {hint ? <T style={[styles.note, { color: p.inkMuted }]}>{hint}</T> : null}
    </View>
  );
}

/** Arama ve hızlı ekleme alanı: solda simge, doluyken sağda temizleme düğmesi. */
export function SearchField({ value, onChangeText, icon = 'search', ...input }: TextInputProps & { value: string; onChangeText: (value: string) => void; icon?: IconName }) {
  const p = usePalette();
  return (
    <View style={[styles.search, { backgroundColor: p.surface, borderColor: p.chipBorder }]}>
      <Ionicons name={icon} size={20} color={p.inkMuted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        accessibilityLabel={input.placeholder}
        placeholderTextColor={p.inkMuted}
        autoCorrect={false}
        {...input}
        style={{ flex: 1, minWidth: 0, height: 50, fontFamily: font.regular, fontSize: 16, color: p.ink, outlineStyle: 'none' as never }}
      />
      {value ? <IconButton icon="close-circle" label="Yazıyı temizle" color={p.inkMuted} onPress={() => onChangeText('')} /> : null}
    </View>
  );
}

/** Kısa açıklama kutusu. `warm` dikkat isteyen, `soft` sakin bilgi. */
export function Notice({ icon, children, tone = 'soft', style }: { icon: IconName; children: ReactNode; tone?: 'soft' | 'warm'; style?: StyleProp<ViewStyle> }) {
  const p = usePalette();
  return (
    <View style={[styles.notice, { backgroundColor: tone === 'warm' ? p.accentSoft : p.surfaceAlt }, style]}>
      <Ionicons name={icon} size={20} color={tone === 'warm' ? p.accentInk : p.inkMuted} style={{ marginTop: 1 }} />
      <View style={{ flex: 1, gap: 6 }}>{typeof children === 'string' ? <T style={styles.noticeText}>{children}</T> : children}</View>
    </View>
  );
}

/** Açılıp kapanan bölüm başlığı. */
export function Collapse({ title, note, open, onToggle, children }: { title: string; note?: string; open: boolean; onToggle: () => void; children: ReactNode }) {
  const p = usePalette();
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: p.line }}>
      <Pressable onPress={onToggle} accessibilityRole="button" aria-expanded={open} style={({ pressed }) => [styles.collapse, { opacity: pressed ? 0.6 : 1 }]}>
        <View style={{ flex: 1 }}>
          <T style={{ fontFamily: font.semi, fontSize: 15, lineHeight: 20 }}>{title}</T>
          {note ? <T style={[styles.note, { color: p.inkMuted }]}>{note}</T> : null}
        </View>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={20} color={p.inkMuted} />
      </Pressable>
      {open ? <View style={{ paddingBottom: 12 }}>{children}</View> : null}
    </View>
  );
}

export type ToastState = { text: string; action?: string; onAction?: () => void } | null;

/** Altta kısa süre duran onay satırı; "Geri al" gibi tek eylem taşıyabilir. Kaydırılan alanın DIŞINA konur. */
export function Toast({ toast, onHide, bottom = 12 }: { toast: ToastState; onHide: () => void; bottom?: number }) {
  const p = usePalette();
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(onHide, toast.action ? 7000 : 4000);
    return () => clearTimeout(timer);
  }, [toast, onHide]);
  return (
    <View aria-live="polite" pointerEvents="box-none" style={[styles.toastBox, { bottom }]}>
      {toast ? (
        <View style={[styles.toast, { backgroundColor: p.ink }]}>
          <T style={{ flex: 1, fontSize: 15, lineHeight: 20, color: p.bg, paddingVertical: 12 }}>{toast.text}</T>
          {toast.action ? (
            <Pressable
              onPress={() => {
                toast.onAction?.();
                onHide();
              }}
              accessibilityRole="button"
              style={styles.toastAction}>
              <T style={{ fontFamily: font.bold, fontSize: 15, color: p.bg, textDecorationLine: 'underline' }}>{toast.action}</T>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  note: { fontSize: 13, lineHeight: 18 },
  textButton: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 44, alignSelf: 'flex-start' },
  segment: { flex: 1, minHeight: 44, borderRadius: radius.md, borderWidth: 1, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2, paddingVertical: 4 },
  input: { height: 48, borderRadius: radius.md, borderWidth: 1, paddingHorizontal: 14, fontFamily: font.regular, fontSize: 16 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 16, paddingRight: 4, minHeight: 48, borderRadius: radius.lg, borderWidth: 1 },
  notice: { flexDirection: 'row', gap: 12, padding: 14, borderRadius: radius.lg },
  noticeText: { fontSize: 13, lineHeight: 18 },
  collapse: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 10 },
  toastBox: { position: 'absolute', left: 16, right: 16, alignItems: 'center' },
  toast: { flexDirection: 'row', alignItems: 'center', gap: 12, width: '100%', maxWidth: 488, borderRadius: 16, paddingHorizontal: 18, minHeight: 50 },
  toastAction: { minHeight: 44, minWidth: 44, justifyContent: 'center' },
});
