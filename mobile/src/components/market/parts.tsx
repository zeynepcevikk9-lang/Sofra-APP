import { View } from 'react-native';

import { T } from '@/src/components/ui';

export function AisleHead({ label, count }: { label: string; count: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 24, marginBottom: 4 }}>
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
    <View accessibilityRole="progressbar" accessibilityLabel={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.min(value, max)} style={{ height: 6, borderRadius: 3, backgroundColor: track, overflow: 'hidden' }}>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: color, width: `${max ? Math.min(100, (value / max) * 100) : 0}%` }} />
    </View>
  );
}
