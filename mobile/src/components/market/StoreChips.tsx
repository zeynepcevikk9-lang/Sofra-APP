import { View } from 'react-native';

import { Field } from '@/src/components/parts';
import { Chip, T } from '@/src/components/ui';
import { STORES } from '@/src/engine';
import type { StoreKey } from '@/src/engine';
import { font } from '@/src/theme/tokens';

/** "Nereden aldın?": listedeki marketler; "Diğer" seçilince adı yazılabilir. */
export function StoreChips({ store, storeName, onStore, onStoreName }: { store: StoreKey | null; storeName: string; onStore: (store: StoreKey) => void; onStoreName: (name: string) => void }) {
  return (
    <View style={{ gap: 8 }}>
      <T style={{ fontFamily: font.semi }}>Nereden aldın?</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {STORES.map((item) => (
          <Chip key={item.key} label={item.label} selected={store === item.key} onPress={() => onStore(item.key)} />
        ))}
      </View>
      {store === 'diger' ? <Field accessibilityLabel="Market adı" value={storeName} onChangeText={onStoreName} maxLength={40} placeholder="Market adı (isteğe bağlı)" /> : null}
    </View>
  );
}
