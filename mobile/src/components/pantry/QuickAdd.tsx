import { Ionicons } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Emoji } from '@/src/components/Emoji';
import { T } from '@/src/components/ui';
import { ingredientEmoji } from '@/src/lib/emoji';
import { capitalize } from '@/src/lib/recipes';
import { useStore } from '@/src/state/store';
import { font, usePalette } from '@/src/theme/tokens';

/** Tek dokunuşla ekle, bir daha dokununca geri al. `wrap`: kaydırmak yerine alt alta dizilir. */
export function QuickAdd({ names, wrap, onToggle }: { names: string[]; wrap?: boolean; onToggle?: (name: string) => void }) {
  const p = usePalette();
  const s = useStore();
  const toggle = (name: string) => {
    if (onToggle) return onToggle(name);
    const item = s.pantry.find((entry) => entry.name === name);
    if (item) s.removePantry(item.id);
    else s.addPantry(name);
  };
  const chips = names.map((name) => {
    const on = s.pantry.some((item) => item.name === name);
    return (
      <Pressable
        key={name}
        onPress={() => toggle(name)}
        accessibilityRole="checkbox"
        aria-checked={on}
        accessibilityLabel={capitalize(name)}
        style={({ pressed }) => [styles.chip, { backgroundColor: on ? p.brand : p.surface, borderColor: on ? p.brand : p.chipBorder, opacity: pressed ? 0.6 : 1 }]}>
        <Emoji size={18}>{ingredientEmoji(name)}</Emoji>
        <T style={{ fontFamily: font.medium, fontSize: 14, lineHeight: 18, color: on ? p.brandInk : p.ink }}>{capitalize(name)}</T>
        <Ionicons name={on ? 'checkmark' : 'add'} size={16} color={on ? p.brandInk : p.inkMuted} />
      </Pressable>
    );
  });
  return wrap ? (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{chips}</View>
  ) : (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ marginHorizontal: -16, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
      {chips}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, minWidth: 44, paddingLeft: 12, paddingRight: 12, borderRadius: 22, borderWidth: 1 },
});
