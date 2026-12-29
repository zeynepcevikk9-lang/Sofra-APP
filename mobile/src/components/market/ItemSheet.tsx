import { useState } from 'react';
import { View } from 'react-native';

import { StoreChips } from '@/src/components/market/StoreChips';
import { Field, TextButton } from '@/src/components/parts';
import { QtyEditor } from '@/src/components/QtyEditor';
import { Sheet } from '@/src/components/Sheet';
import { Button, IconButton, T } from '@/src/components/ui';
import { isStale, normalizeQuantity, parseQty, priceAge, priceKey, pricesFor, storeLabel } from '@/src/engine';
import type { MarketLine, Price, StoreKey } from '@/src/engine';
import { dayName, shortDate, todayKey } from '@/src/lib/dates';
import { ageText, formatPrice, openMarketSearch, parsePrice } from '@/src/lib/market';
import { capitalize, recipeById } from '@/src/lib/recipes';
import { useStore } from '@/src/state/store';
import { font, usePalette } from '@/src/theme/tokens';

/** Bir ürünün ayrıntısı: neden listede, ne kadar, hangi markette kaça. */
export function ItemSheet({ line, days, onClose, onSaved, onRemove }: { line?: MarketLine; days: string[]; onClose: () => void; onSaved: () => void; onRemove: (line: MarketLine) => void }) {
  return (
    <Sheet visible={!!line} onClose={onClose} title={line ? capitalize(line.name) : ''}>
      {line ? <Details key={line.name} line={line} days={days} onSaved={onSaved} onRemove={line.extraId ? () => onRemove(line) : undefined} /> : null}
    </Sheet>
  );
}

function Details({ line, days, onSaved, onRemove }: { line: MarketLine; days: string[]; onSaved: () => void; onRemove?: () => void }) {
  const p = usePalette();
  const s = useStore();
  const records = pricesFor(s.prices, line.name);
  const [latest] = records;
  const planned = line.planAmounts.join(' + ');
  // Plan miktarı yalnız alınabilir tek ölçüyse hazır gelir; mutfak ölçüsü miktar yapılmaz.
  const suggested = line.planAmounts.length === 1 && parseQty(line.planAmounts[0]) ? normalizeQuantity(line.planAmounts[0]) : '';
  const [quantity, setQuantity] = useState(line.edited ? line.amounts[0] : suggested);
  const [store, setStore] = useState<StoreKey | null>(latest?.store ?? null);
  const [storeName, setStoreName] = useState(latest?.storeName ?? '');
  const [amount, setAmount] = useState(latest ? formatPrice(latest.price) : '');
  const [pack, setPack] = useState(latest?.packText ?? '');
  const value = parsePrice(amount);
  const recordAt = (key: StoreKey, name: string) => records.find((record) => priceKey(record) === priceKey({ store: key, storeName: name }));
  // Başka market seçilince onun kaydı gelir; kaydı yoksa fiyat boş kalır, bir marketin fiyatı ötekine yazılmaz.
  const choose = (key: StoreKey) => {
    const name = key === 'diger' ? (records.find((record) => record.store === 'diger')?.storeName ?? '') : '';
    const found = recordAt(key, name);
    // Markete henüz bağlanmamış yazı korunur.
    const unsaved = store === null && !latest;
    setStore(key);
    setStoreName(name);
    if (unsaved) return;
    setAmount(found ? formatPrice(found.price) : '');
    setPack(found?.packText ?? pack);
  };
  const meals = days.flatMap((day) =>
    (s.plan[day]?.dishes ?? []).filter((id) => line.recipeIds.includes(id)).map((id) => `${dayName(day)}: ${recipeById(id)?.title ?? ''}`),
  );
  const save = () => {
    s.setListAmount(line.name, quantity.trim() === suggested ? '' : quantity);
    // Fiyat alanı boşsa kayıtlara dokunulmaz; silmek için her kaydın yanında düğme var.
    if (value) {
      const where = { store: store ?? 'diger', storeName: store === 'diger' ? storeName.trim() : '' } as const;
      const old = recordAt(where.store, where.storeName);
      const same = old && old.price === value && old.packText === pack.trim();
      s.setPrice(line.name, { price: value, packText: pack.trim(), ...where, date: same ? old.date : todayKey(), source: 'user' });
    }
    onSaved();
  };
  return (
    <View style={{ gap: 16, paddingTop: 4 }}>
      <View style={{ gap: 2 }}>
        <T style={{ fontFamily: font.semi }}>Neden listede?</T>
        {meals.length ? meals.map((meal, i) => <T key={i} muted>{meal}</T>) : <T muted>Sen ekledin.</T>}
      </View>
      <View style={{ gap: 8 }}>
        <T style={{ fontFamily: font.semi }}>Ne kadar alacaksın?</T>
        {planned ? (
          <T v="small" muted>
            {line.recipeIds.length ? 'Tarifte' : 'Sofrana göre'} {planned}
          </T>
        ) : null}
        <QtyEditor name={line.name} value={quantity} onChange={setQuantity} />
      </View>
      <StoreChips store={store} storeName={storeName} onStore={choose} onStoreName={setStoreName} />
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Field label="Ödediğin (TL)" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="42,50" hint={amount.trim() && !value ? 'Yalnız rakam yaz' : undefined} style={{ flex: 1 }} />
        <Field label="Paket (isteğe bağlı)" value={pack} onChangeText={setPack} placeholder="1 kg" style={{ flex: 1 }} />
      </View>
      {records.length ? (
        <View>
          <T style={{ fontFamily: font.semi }}>Yazdığın fiyatlar</T>
          {records.map((record: Price) => (
            <View key={priceKey(record)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderBottomWidth: 1, borderBottomColor: p.line, minHeight: 52 }}>
              <View style={{ flex: 1 }}>
                <T v="label">{[storeLabel(record), `${formatPrice(record.price)} TL`, record.packText].filter(Boolean).join(' · ')}</T>
                <T v="tiny" color={isStale(record.date) ? p.accentInk : p.inkMuted}>
                  {shortDate(record.date)}, {ageText(priceAge(record.date))}
                  {isStale(record.date) ? ' · eski olabilir' : ''}
                </T>
              </View>
              <IconButton
                icon="close"
                label={`${storeLabel(record)} fiyatını sil`}
                onPress={() => {
                  s.deletePrice(line.name, priceKey(record));
                  if (store && priceKey(record) === priceKey({ store, storeName })) setAmount('');
                }}
              />
            </View>
          ))}
        </View>
      ) : null}
      <Button label="Kaydet" disabled={!!amount.trim() && !value} onPress={save} />
      <View>
        <TextButton icon="search-outline" label="A101 sitesinde ara" onPress={() => openMarketSearch(line.name)} />
        {onRemove ? <TextButton icon="trash-outline" tone="danger" label="Listeden çıkar" onPress={onRemove} /> : null}
      </View>
    </View>
  );
}
