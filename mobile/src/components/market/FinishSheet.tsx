import { useState } from 'react';
import { View } from 'react-native';

import { ExpiryPicker } from '@/src/components/pantry/Expiry';
import { TextButton } from '@/src/components/parts';
import { Sheet } from '@/src/components/Sheet';
import { Button, T } from '@/src/components/ui';
import type { MarketLine } from '@/src/engine';
import { expiryText } from '@/src/lib/pantry';
import { capitalize } from '@/src/lib/recipes';
import { useStore } from '@/src/state/store';
import type { ShoppingSnapshot } from '@/src/state/store';
import { font, usePalette } from '@/src/theme/tokens';

/** Alışverişi bitirme: alınanlar dolaba girer; son kullanma tarihi istenirse burada yazılır. */
export function FinishSheet({ visible, lines, onClose, onDone }: { visible: boolean; lines: MarketLine[]; onClose: () => void; onDone: (count: number, before: ShoppingSnapshot) => void }) {
  const p = usePalette();
  const s = useStore();
  const [expiries, setExpiries] = useState<Record<string, string>>({});
  const [open, setOpen] = useState<string | null>(null);
  const items = s.checked.map((name) => ({ name, amount: lines.find((line) => line.name === name)?.amounts.join(' + ') ?? s.listAmounts[name] ?? '' }));
  const finish = () => {
    const before = s.finishShopping(items, expiries);
    setExpiries({});
    setOpen(null);
    onDone(items.length, before);
  };
  return (
    <Sheet visible={visible} onClose={onClose} title="Alışverişi bitir" footer={<Button label={`${items.length} ürünü dolaba koy`} icon="file-tray-stacked-outline" onPress={finish} disabled={!items.length} />}>
      <T muted style={{ marginBottom: 8 }}>
        Alınanlar dolabına girer ve listeden düşer. Son kullanma tarihi yazmak isteğe bağlı.
      </T>
      {items.map(({ name, amount }) => (
        <View key={name} style={{ borderTopWidth: 1, borderTopColor: p.line, paddingVertical: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <T style={{ fontFamily: font.semi }}>{capitalize(name)}</T>
              {amount || expiries[name] ? (
                <T v="small" muted>
                  {[amount, expiries[name] && expiryText(expiries[name])].filter(Boolean).join(' · ')}
                </T>
              ) : null}
            </View>
            <TextButton icon={open === name ? 'chevron-up' : 'calendar-outline'} label={open === name ? 'Kapat' : expiries[name] ? 'Tarihi değiştir' : 'Tarih ekle'} onPress={() => setOpen(open === name ? null : name)} />
          </View>
          {open === name ? <ExpiryPicker value={expiries[name] ?? ''} onChange={(expiry) => setExpiries((all) => ({ ...all, [name]: expiry }))} /> : null}
        </View>
      ))}
    </Sheet>
  );
}
