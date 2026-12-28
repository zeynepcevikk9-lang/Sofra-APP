import { View } from 'react-native';

import { Field, Segmented, TextButton } from '@/src/components/parts';
import { ExpiryOffer, ExpiryPicker } from '@/src/components/pantry/Expiry';
import { Button, Chip, Stepper, T } from '@/src/components/ui';
import { SHELVES, shelfOf } from '@/src/engine';
import type { PantryItem, StockState } from '@/src/engine';
import { capitalize } from '@/src/lib/recipes';
import { font } from '@/src/theme/tokens';

export const STATE_LABEL: Record<StockState, string> = { available: 'Var', low: 'Azaldı', finished: 'Bitti' };
const STATES = (['available', 'low', 'finished'] as const).map((value) => ({ value, label: STATE_LABEL[value] }));
const UNITS = ['adet', 'g', 'kg', 'ml', 'litre', 'paket', 'demet', 'kavanoz'];
const STEP: Record<string, number> = { g: 100, ml: 100, kg: 0.5, litre: 0.5 };
type Patch = Partial<Pick<PantryItem, 'quantity' | 'state' | 'expiry' | 'shelf'>>;

export function ItemSheet({ item, onChange, onRemove, onDone, onRecipes }: { item: PantryItem; onChange: (patch: Patch) => void; onRemove: () => void; onDone: () => void; onRecipes: () => void }) {
  // "2 adet" gibi yazılmış miktar sayaçla değiştirilebilir; serbest not ("yarım paket") olduğu gibi kalır.
  const match = item.quantity.match(/^(\d+(?:,\d+)?)\s+(.+)$/);
  const amount = match && UNITS.includes(match[2]) ? { value: Number(match[1].replace(',', '.')), unit: match[2] } : null;
  const write = (value: number, unit: string) => onChange({ quantity: `${String(value).replace('.', ',')} ${unit}` });
  const step = amount ? (STEP[amount.unit] ?? 1) : 1;
  return (
    <View style={{ gap: 18, paddingTop: 4 }}>
      <Segmented label="Durum" options={STATES} value={item.state} onChange={(state) => onChange({ state })} />
      <View style={{ gap: 8 }}>
        <Label>Ne kadar? (isteğe bağlı)</Label>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {UNITS.map((unit) => (
            <Chip key={unit} label={unit} selected={amount?.unit === unit} onPress={() => (amount?.unit === unit ? onChange({ quantity: '' }) : write(STEP[unit] ? (unit === 'g' || unit === 'ml' ? 500 : 1) : 1, unit))} />
          ))}
        </View>
        {amount ? <Stepper label="Miktar" value={amount.value} min={step} max={step * 100} onChange={(value) => write(Math.max(step, Math.round((amount.value + (value > amount.value ? step : -step)) * 10) / 10), amount.unit)} /> : null}
        <Field accessibilityLabel="Miktar notu" value={item.quantity} onChangeText={(quantity) => onChange({ quantity })} placeholder="ya da yaz: yarım paket" />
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
