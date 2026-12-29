import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';

import { T } from '@/src/components/ui';
import type { IconName } from '@/src/components/ui';
import { usePalette } from '@/src/theme/tokens';
import type { Palette } from '@/src/theme/tokens';

const AISLE_ICONS: Record<string, { icon: IconName; fg: keyof Palette; bg: keyof Palette }> = {
  sebze: { icon: 'leaf', fg: 'brand', bg: 'brandSoft' },
  et: { icon: 'fish', fg: 'accentInk', bg: 'accentSoft' },
  sut: { icon: 'egg', fg: 'saffronInk', bg: 'saffronSoft' },
  bakliyat: { icon: 'bag', fg: 'saffronInk', bg: 'saffronSoft' },
  firin: { icon: 'pizza', fg: 'accentInk', bg: 'accentSoft' },
  temel: { icon: 'flask', fg: 'plum', bg: 'plumSoft' },
  diger: { icon: 'basket', fg: 'plum', bg: 'plumSoft' },
  alinan: { icon: 'checkmark-done', fg: 'brand', bg: 'brandSoft' },
};

export function AisleHead({ aisle, label, count }: { aisle: string; label: string; count: number }) {
  const p = usePalette();
  const style = AISLE_ICONS[aisle] ?? AISLE_ICONS.diger;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 24, marginBottom: 8 }}>
      <View style={{ width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: p[style.bg] }}>
        <Ionicons name={style.icon} size={19} color={p[style.fg]} />
      </View>
      <T v="h3" accessibilityRole="header" style={{ flex: 1 }}>
        {label}
      </T>
      <T v="small" muted>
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
