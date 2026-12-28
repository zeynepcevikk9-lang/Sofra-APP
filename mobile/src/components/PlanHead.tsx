import { useRouter } from 'expo-router';
import { ReactNode } from 'react';
import { View } from 'react-native';

import { Segmented } from '@/src/components/parts';
import { T } from '@/src/components/ui';

const SECTIONS = [
  { value: 'hafta', label: 'Haftam' },
  { value: 'market', label: 'Market' },
  { value: 'gecmis', label: 'Geçmiş' },
] as const;

/** Planım sekmesinin ortak başlığı. `right` başlık satırının sonundaki düğmedir. */
export function PlanHead({ current, right }: { current: 'hafta' | 'market' | 'gecmis'; right?: ReactNode }) {
  const router = useRouter();
  return (
    <View style={{ gap: 14, marginBottom: 20 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44 }}>
        <T v="headline" accessibilityRole="header" style={{ flex: 1 }}>
          Planım
        </T>
        {right}
      </View>
      <Segmented label="Planım bölümü" options={SECTIONS} value={current} onChange={(next) => next !== current && router.replace(`/${next}`)} />
    </View>
  );
}
