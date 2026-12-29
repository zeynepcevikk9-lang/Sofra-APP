import { useState } from 'react';
import { View } from 'react-native';

import { StoreChips } from '@/src/components/market/StoreChips';
import { ExpiryPicker } from '@/src/components/pantry/Expiry';
import { Field, TextButton } from '@/src/components/parts';
import { QtyEditor } from '@/src/components/QtyEditor';
import { Sheet } from '@/src/components/Sheet';
import { Button, T } from '@/src/components/ui';
import { buyLine } from '@/src/engine';
import type { MarketLine, StoreKey } from '@/src/engine';
import { todayKey } from '@/src/lib/dates';
import { formatPrice, parsePrice } from '@/src/lib/market';
import { expiryText } from '@/src/lib/pantry';
import { capitalize } from '@/src/lib/recipes';
import { useStore } from '@/src/state/store';
import type { ShoppingSnapshot } from '@/src/state/store';
import { font, usePalette } from '@/src/theme/tokens';

/** Alışverişi bitirme: alınanlar dolaba girer; miktar son kullanma tarihi ve ödenen fiyat istenirse burada yazılır. */
export function FinishSheet({ visible, lines, onClose, onDone }: { visible: boolean; lines: MarketLine[]; onClose: () => void; onDone: (count: number, before: ShoppingSnapshot) => void }) {
  const p = usePalette();
  const s = useStore();
  const [expiries, setExpiries] = useState<Record<string, string>>({});
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [open, setOpen] = useState<{ name: string; what: 'qty' | 'date' | 'price' } | null>(null);
  const [store, setStore] = useState<StoreKey | null>(null);
  const [storeName, setStoreName] = useState('');
  const [paid, setPaid] = useState<Record<string, string>>({});
  const [packs, setPacks] = useState<Record<string, string>>({});
  // Dolaba yalnız kullanıcının yazdığı miktar girer; geçmişte o yoksa listedeki alınacak miktar durur.
  const items = s.checked.map((name) => {
    const line = lines.find((entry) => entry.name === name);
    const quantity = quantities[name] ?? s.listAmounts[name] ?? '';
    const value = parsePrice(paid[name] ?? '');
    // Fiyat yazıldıysa o markete kaydedilir; paket boş bırakılırsa yalnız kullanıcının yazdığı miktar kullanılır.
    const price = value
      ? { price: value, packText: (packs[name] ?? quantity).trim(), store: store ?? ('diger' as const), storeName: store === 'diger' ? storeName.trim() : '', date: todayKey(), source: 'user' as const }
      : undefined;
    return { name, quantity, amount: quantity || (line ? buyLine(line).buy : ''), price };
  });
  const toggle = (name: string, what: 'qty' | 'date' | 'price') => setOpen(open?.name === name && open.what === what ? null : { name, what });
  const finish = () => {
    const before = s.finishShopping(items, expiries, store ?? undefined);
    setPaid({});
    setPacks({});
    setStore(null);
    setStoreName('');
    setExpiries({});
    setQuantities({});
    setOpen(null);
    onDone(items.length, before);
  };
  return (
    <Sheet visible={visible} onClose={onClose} title="Alışverişi bitir" footer={<Button label={`${items.length} ürünü dolaba koy`} icon="file-tray-stacked-outline" onPress={finish} disabled={!items.length || Object.values(paid).some((text) => text.trim() && !parsePrice(text))} />}>
      <T muted style={{ marginBottom: 8 }}>
        Alınanlar dolabına girer ve listeden düşer. Market, miktar, tarih ve fiyat isteğe bağlı.
      </T>
      <View style={{ marginBottom: 12 }}>
        <StoreChips store={store} storeName={storeName} onStore={(key) => setStore(key === store ? null : key)} onStoreName={setStoreName} />
      </View>
      {items.map(({ name, quantity, price }) => (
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
            <TextButton icon="pricetag-outline" label={price ? `${formatPrice(price.price)} TL` : 'Fiyat ekle'} onPress={() => toggle(name, 'price')} />
          </View>
          {open?.name === name && open.what === 'qty' ? <QtyEditor name={name} value={quantity} onChange={(value) => setQuantities((all) => ({ ...all, [name]: value }))} /> : null}
          {open?.name === name && open.what === 'date' ? <ExpiryPicker value={expiries[name] ?? ''} onChange={(expiry) => setExpiries((all) => ({ ...all, [name]: expiry }))} /> : null}
          {open?.name === name && open.what === 'price' ? (
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Field label="Ödediğin (TL)" value={paid[name] ?? ''} onChangeText={(text) => setPaid((all) => ({ ...all, [name]: text }))} keyboardType="decimal-pad" placeholder="42,50" hint={paid[name]?.trim() && !parsePrice(paid[name]) ? 'Yalnız rakam yaz' : undefined} style={{ flex: 1 }} />
              <Field label="Paket (isteğe bağlı)" value={packs[name] ?? quantity} onChangeText={(text) => setPacks((all) => ({ ...all, [name]: text }))} placeholder="1 kg" style={{ flex: 1 }} />
            </View>
          ) : null}
        </View>
      ))}
    </Sheet>
  );
}
