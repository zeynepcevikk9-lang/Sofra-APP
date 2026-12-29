import { View } from 'react-native';

import { Segmented, TextButton } from '@/src/components/parts';
import { QtyEditor } from '@/src/components/QtyEditor';
import { ExpiryOffer, ExpiryPicker } from '@/src/components/pantry/Expiry';
import { Button, Chip, T } from '@/src/components/ui';
import { SHELVES, shelfOf } from '@/src/engine';
import type { PantryItem, StockState } from '@/src/engine';
import { capitalize } from '@/src/lib/recipes';
import { font } from '@/src/theme/tokens';

export const STATE_LABEL: Record<StockState, string> = { available: 'Var', low: 'Azaldı', finished: 'Bitti' };
const STATES = (['available', 'low', 'finished'] as const).map((value) => ({ value, label: STATE_LABEL[value] }));
type Patch = Partial<Pick<PantryItem, 'quantity' | 'state' | 'expiry' | 'shelf'>>;

export function ItemSheet({ item, onChange, onRemove, onDone, onRecipes }: { item: PantryItem; onChange: (patch: Patch) => void; onRemove: () => void; onDone: () => void; onRecipes: () => void }) {
  return (
    <View style={{ gap: 18, paddingTop: 4 }}>
      <Segmented label="Durum" options={STATES} value={item.state} onChange={(state) => onChange({ state })} />
      <View style={{ gap: 8 }}>
        <Label>Ne kadar? (isteğe bağlı)</Label>
        <QtyEditor name={item.name} value={item.quantity} onChange={(quantity) => onChange({ quantity })} />
      </View>
      <View style={{ gap: 8 }}>
        <Label>Son kullanma (paketten bakarak, isteğe bağlı)</Label>
        <ExpiryPicker value={item.expiry} onChange={(expiry) => onChange({ expiry })} />
        {item.expiry ? <ExpiryOffer /> : null}
      </View>
      <View style={{ gap: 8 }}>
        <Label>Nerede duruyor?</Label>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {SHELVES.map((shelf) => (
            <Chip key={shelf.key} label={shelf.label} selected={shelfOf(item) === shelf.key} onPress={() => onChange({ shelf: shelf.key })} />
          ))}
        </View>
      </View>
      <Button label="Tamam" onPress={onDone} />
      <View>
        <TextButton icon="restaurant-outline" label={`${capitalize(item.name)} ile ne pişer?`} onPress={onRecipes} />
        <TextButton icon="trash-outline" tone="danger" label="Dolaptan sil" onPress={onRemove} />
      </View>
    </View>
  );
}

function Label({ children }: { children: string }) {
  return <T style={{ fontFamily: font.medium, fontSize: 14, lineHeight: 19 }}>{children}</T>;
}
