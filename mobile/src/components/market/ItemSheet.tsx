import { useState } from 'react';
import { View } from 'react-native';

import { Field, TextButton } from '@/src/components/parts';
import { QtyEditor } from '@/src/components/QtyEditor';
import { Sheet } from '@/src/components/Sheet';
import { Button, T } from '@/src/components/ui';
import { normalizeQuantity, parseQty } from '@/src/engine';
import type { MarketLine, Price } from '@/src/engine';
import { dayName, fromKey, shortDate, todayKey } from '@/src/lib/dates';
import { formatPrice, openMarketSearch, parsePrice } from '@/src/lib/market';
import { capitalize, recipeById } from '@/src/lib/recipes';
import { useStore } from '@/src/state/store';
import { font } from '@/src/theme/tokens';

/** Bir ürünün ayrıntısı: neden listede, ne kadar, kaça aldın. */
export function ItemSheet({ line, days, onClose, onSaved, onRemove }: { line?: MarketLine; days: string[]; onClose: () => void; onSaved: () => void; onRemove: (line: MarketLine) => void }) {
  return (
    <Sheet visible={!!line} onClose={onClose} title={line ? capitalize(line.name) : ''}>
      {line ? <Details key={line.name} line={line} days={days} onSaved={onSaved} onRemove={line.extraId ? () => onRemove(line) : undefined} /> : null}
    </Sheet>
  );
}

function Details({ line, days, onSaved, onRemove }: { line: MarketLine; days: string[]; onSaved: () => void; onRemove?: () => void }) {
  const s = useStore();
  const price: Price | undefined = s.prices[line.name];
  const planned = line.planAmounts.join(' + ');
  // Plan miktarı yalnız alınabilir tek ölçüyse hazır gelir; mutfak ölçüsü miktar yapılmaz.
  const suggested = line.planAmounts.length === 1 && parseQty(line.planAmounts[0]) ? normalizeQuantity(line.planAmounts[0]) : '';
  const [quantity, setQuantity] = useState(line.edited ? line.amounts[0] : suggested);
  const [amount, setAmount] = useState(price ? formatPrice(price.price) : '');
  const [pack, setPack] = useState(price?.packText ?? '');
  const [store, setStore] = useState(price?.store ?? '');
  const value = parsePrice(amount);
  const meals = days.flatMap((day) =>
    (s.plan[day]?.dishes ?? []).filter((id) => line.recipeIds.includes(id)).map((id) => `${dayName(day)}: ${recipeById(id)?.title ?? ''}`),
  );
  const save = () => {
    s.setListAmount(line.name, quantity.trim() === suggested ? '' : quantity);
    // Fiyat alanı boşsa eski kayda dokunulmaz; silmek için ayrı düğme var.
    if (value) s.setPrice(line.name, { price: value, packText: pack.trim(), store: store.trim(), date: price && price.price === value ? price.date : todayKey() });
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
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Field label="Ödediğin (TL)" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="42,50" hint={amount.trim() && !value ? 'Yalnız rakam yaz' : undefined} style={{ flex: 1 }} />
        <Field label="Paket" value={pack} onChangeText={setPack} placeholder="1 kg" style={{ flex: 1 }} />
      </View>
      <Field label="Nereden (isteğe bağlı)" value={store} onChangeText={setStore} placeholder="Mahalle marketi" />
      {price ? (
        <T v="small" muted>
          Son yazdığın: {formatPrice(price.price)} TL, {shortDate(price.date)} {fromKey(price.date).getFullYear()}
        </T>
      ) : null}
      <Button label="Kaydet" disabled={!!amount.trim() && !value} onPress={save} />
      <View>
        <TextButton icon="search-outline" label="A101 sitesinde ara" onPress={() => openMarketSearch(line.name)} />
        {price ? (
          <TextButton
            icon="close-outline"
            label="Yazdığım fiyatı sil"
            onPress={() => {
              s.setPrice(line.name, null);
              onSaved();
            }}
          />
        ) : null}
        {onRemove ? <TextButton icon="trash-outline" tone="danger" label="Listeden çıkar" onPress={onRemove} /> : null}
      </View>
    </View>
  );
}
