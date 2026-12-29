import { useState } from 'react';
import { View } from 'react-native';

import { ExpiryPicker } from '@/src/components/pantry/Expiry';
import { TextButton } from '@/src/components/parts';
import { QtyEditor } from '@/src/components/QtyEditor';
import { Sheet } from '@/src/components/Sheet';
import { Button, T } from '@/src/components/ui';
import { buyLine } from '@/src/engine';
import type { MarketLine } from '@/src/engine';
import { expiryText } from '@/src/lib/pantry';
import { capitalize } from '@/src/lib/recipes';
import { useStore } from '@/src/state/store';
import type { ShoppingSnapshot } from '@/src/state/store';
import { font, usePalette } from '@/src/theme/tokens';

/** Alışverişi bitirme: alınanlar dolaba girer; miktar ve son kullanma tarihi istenirse burada yazılır. */
export function FinishSheet({ visible, lines, onClose, onDone }: { visible: boolean; lines: MarketLine[]; onClose: () => void; onDone: (count: number, before: ShoppingSnapshot) => void }) {
  const p = usePalette();
  const s = useStore();
  const [expiries, setExpiries] = useState<Record<string, string>>({});
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [open, setOpen] = useState<{ name: string; what: 'qty' | 'date' } | null>(null);
  // Dolaba yalnız kullanıcının yazdığı miktar girer; geçmişte o yoksa listedeki alınacak miktar durur.
  const items = s.checked.map((name) => {
    const line = lines.find((entry) => entry.name === name);
    const quantity = quantities[name] ?? s.listAmounts[name] ?? '';
    return { name, quantity, amount: quantity || (line ? buyLine(line).buy : '') };
  });
  const toggle = (name: string, what: 'qty' | 'date') => setOpen(open?.name === name && open.what === what ? null : { name, what });
  const finish = () => {
    const before = s.finishShopping(items, expiries);
    setExpiries({});
    setQuantities({});
    setOpen(null);
    onDone(items.length, before);
  };
  return (
    <Sheet visible={visible} onClose={onClose} title="Alışverişi bitir" footer={<Button label={`${items.length} ürünü dolaba koy`} icon="file-tray-stacked-outline" onPress={finish} disabled={!items.length} />}>
      <T muted style={{ marginBottom: 8 }}>
        Alınanlar dolabına girer ve listeden düşer. Miktar ve tarih yazmak isteğe bağlı.
      </T>
      {items.map(({ name, quantity }) => (
        <View key={name} style={{ borderTopWidth: 1, borderTopColor: p.line, paddingVertical: 6, gap: 4 }}>
          <T style={{ fontFamily: font.semi }}>{capitalize(name)}</T>
          {expiries[name] ? (
            <T v="small" muted>
              {expiryText(expiries[name])}
            </T>
          ) : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 24 }}>
            <TextButton icon="scale-outline" label={quantity || 'Miktar ekle'} onPress={() => toggle(name, 'qty')} />
            <TextButton icon="calendar-outline" label={expiries[name] ? 'Tarihi değiştir' : 'Tarih ekle'} onPress={() => toggle(name, 'date')} />
          </View>
          {open?.name === name && open.what === 'qty' ? <QtyEditor name={name} value={quantity} onChange={(value) => setQuantities((all) => ({ ...all, [name]: value }))} /> : null}
          {open?.name === name && open.what === 'date' ? <ExpiryPicker value={expiries[name] ?? ''} onChange={(expiry) => setExpiries((all) => ({ ...all, [name]: expiry }))} /> : null}
        </View>
      ))}
    </Sheet>
  );
}
