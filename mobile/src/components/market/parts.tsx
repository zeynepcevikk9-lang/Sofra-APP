import { View } from 'react-native';

import { Emoji } from '@/src/components/Emoji';
import { T } from '@/src/components/ui';
import { AISLE_EMOJI } from '@/src/lib/emoji';
import { usePalette } from '@/src/theme/tokens';
import type { TintKey } from '@/src/theme/tokens';

const AISLE_TINT: Record<string, TintKey> = { sebze: 'leaf', et: 'tomato', sut: 'fridge', bakliyat: 'cupboard', firin: 'cupboard', temel: 'freezer', diger: 'freezer', sepette: 'leaf', alinan: 'leaf' };

/** Reyon başlığı: reyonun renginde bant, emojisi ve kalan ürün sayısı. */
export function AisleHead({ aisle, label, count }: { aisle: string; label: string; count: number }) {
  const p = usePalette();
  const tint = p.tint[AISLE_TINT[aisle] ?? 'freezer'];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 20, marginBottom: 6, minHeight: 44, paddingHorizontal: 12, borderRadius: 14, backgroundColor: tint.bg }}>
      <Emoji size={22}>{AISLE_EMOJI[aisle] ?? AISLE_EMOJI.diger}</Emoji>
      <T v="h3" accessibilityRole="header" color={tint.fg} style={{ flex: 1 }}>
        {label}
      </T>
      <T v="h3" color={tint.fg}>
        {count}
      </T>
    </View>
  );
}

export function ProgressBar({ value, max, label, color, track }: { value: number; max: number; label: string; color: string; track: string }) {
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.min(value, max)} style={{ height: 10, borderRadius: 5, backgroundColor: track, overflow: 'hidden' }}>
      <View style={{ height: 10, borderRadius: 5, backgroundColor: color, width: `${max ? Math.min(100, (value / max) * 100) : 0}%` }} />
    </View>
  );
}
