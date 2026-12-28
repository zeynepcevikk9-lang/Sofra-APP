import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AisleTitle, Collapse, Field, SearchField, Segmented, TextButton, Toast } from '@/src/components/parts';
import type { ToastState } from '@/src/components/parts';
import { AllergyWarning, menuRecipes } from '@/src/components/MenuCard';
import { PlanHead } from '@/src/components/PlanHead';
import { Screen } from '@/src/components/Screen';
import { Sheet } from '@/src/components/Sheet';
import { Button, Empty, IconButton, Skeleton, T } from '@/src/components/ui';
import { buildShoppingList, estimateBasket, findIngredient, sameIngredient } from '@/src/engine';
import type { Price, ShoppingItem } from '@/src/engine';
import { fromKey, shortDate, todayKey } from '@/src/lib/dates';
import { formatPrice, listAsText, marketDays, openMarketSearch, openPriceComparison, parsePrice, possessive, shopHint } from '@/src/lib/market';
import { suggestIngredients } from '@/src/lib/pantry';
import { capitalize, recipeById } from '@/src/lib/recipes';
import { shareFeedback, shareText } from '@/src/lib/share';
import { appScreenMetadata } from '@/src/seo/config';
import { useStore } from '@/src/state/store';
import { font, radius, usePalette } from '@/src/theme/tokens';

export function generateMetadata() {
  return appScreenMetadata('Market', 'Haftalık planından çıkan alışveriş listesi.');
}

type Line = { name: string; amounts: string[]; usedIn: string; extraId?: string };
const canonical = (name: string) => findIngredient(name)?.name ?? name;
const mealsOf = (item: ShoppingItem) => item.recipeIds.map((id) => recipeById(id)?.title).filter(Boolean).join(', ');

export default function Market() {
  const { ready } = useStore();
  return ready ? (
    <MarketList />
  ) : (
    <Screen>
      <PlanHead current="market" />
      <Skeleton heights={[52, 60, 24, 60, 60, 60]} />
    </Screen>
  );
}

function MarketList() {
  const p = usePalette();
  const router = useRouter();
  const s = useStore();
  const planned = useCallback((week: 0 | 1) => marketDays(week).filter((day) => s.plan[day]?.dishes.length), [s.plan]);
  const [week, setWeek] = useState<0 | 1>(() => (!planned(0).length && planned(1).length ? 1 : 0));
  const [typed, setTyped] = useState('');
  const [openGroup, setOpenGroup] = useState<'have' | 'staple' | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState>(null);
  const hideToast = useCallback(() => setToast(null), []);

  const days = planned(week);
  const list = useMemo(
    () => buildShoppingList({ recipes: s.recipes, plan: s.plan, dateKeys: marketDays(week), pantry: s.pantry, people: s.prefs.people, peopleByDay: s.mealPeople }),
    [s.recipes, s.plan, week, s.pantry, s.prefs.people, s.mealPeople],
  );

  const { sections, have, staples } = useMemo(() => {
    const optional = [...list.maybeHave, ...list.staples];
    const needed = new Set(list.sections.flatMap((section) => section.items.map((item) => item.name)));
    const inExtras = (item: ShoppingItem) => s.extras.some((extra) => extra.name === canonical(item.name));
    const extraLines: Line[] = s.extras
      .filter((extra) => !needed.has(extra.name))
      .map((extra) => {
        const item = optional.find((other) => canonical(other.name) === extra.name);
        return { name: extra.name, amounts: extra.note ? [extra.note] : item?.amounts ?? [], usedIn: item ? mealsOf(item) : '', extraId: extra.id };
      });
    const groups: { label: string; items: Line[] }[] = list.sections.map((section) => ({ label: section.label, items: section.items.map((item) => ({ name: item.name, amounts: item.amounts, usedIn: mealsOf(item) })) }));
    if (extraLines.length) groups.push({ label: 'Senin eklediklerin', items: extraLines });
    // Alınan ürün, plan değişse de listeden kaybolmaz. Öteki haftanın listesindekiler orada görünür.
    const other = buildShoppingList({ recipes: s.recipes, plan: s.plan, dateKeys: marketDays(week === 0 ? 1 : 0), pantry: s.pantry, people: s.prefs.people, peopleByDay: s.mealPeople });
    const elsewhere = new Set([...groups, ...other.sections].flatMap((section) => section.items.map((item) => item.name)));
    const bought = s.checked.filter((name) => !elsewhere.has(name));
    if (bought.length) groups.push({ label: 'Daha önce aldıkların', items: bought.map((name) => ({ name, amounts: [], usedIn: '' })) });
    return {
      sections: groups,
      have: list.maybeHave.filter((item) => !inExtras(item)),
      staples: list.staples.filter((item) => !inExtras(item)),
    };
  }, [list, week, s.recipes, s.plan, s.pantry, s.prefs.people, s.mealPeople, s.checked, s.extras]);

  const lines = sections.flatMap((section) => section.items);
  const done = lines.filter((line) => s.checked.includes(line.name)).length;
  const basket = estimateBasket(lines.map((line) => line.name), s.prices);
  const current = lines.find((line) => line.name === selected);

  const add = (name: string) => {
    const clean = canonical(name.trim());
    if (!clean) return;
    const exists = lines.some((line) => line.name === clean) || s.extras.some((extra) => sameIngredient(extra.name, clean));
    if (!exists) s.addExtra(clean);
    setTyped('');
    setToast({ text: exists ? `${capitalize(clean)} zaten listede.` : `${capitalize(clean)} listeye eklendi.` });
  };
  const share = async () => {
    const title = week === 0 ? 'Bu haftanın alışveriş listesi' : 'Gelecek haftanın alışveriş listesi';
    const text = shareFeedback(await shareText(listAsText(title, sections, new Set(s.checked)), title));
    if (text) setToast({ text });
  };
  const stock = () => {
    const count = s.checked.length;
    // Yeni alınan ürüne eski paketin miktarı ve tarihi kalmasın.
    s.pantry.filter((item) => s.checked.includes(item.name)).forEach((item) => s.updatePantry(item.id, { quantity: '', expiry: '' }));
    s.moveCheckedToPantry();
    setToast({ text: `${count} ürün dolabına kondu, listeden düştü.`, action: 'Dolabı aç', onAction: () => router.push('/dolap') });
  };

  const suggestions = suggestIngredients(typed, 4);
  const eaters = [...new Set(days.map((day) => s.mealPeople[day] ?? s.prefs.people))].sort((a, b) => a - b);
  const range = days.length ? `${shortDate(days[0])}${days.length > 1 ? ` - ${shortDate(days[days.length - 1])}` : ''} arası ${days.length} akşam, ${eaters.join('-')} kişi` : 'Bu günlerde planlanmış akşam yok';

  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <Screen>
        <PlanHead current="market" right={done < lines.length ? <IconButton icon="share-outline" label="Listeyi paylaş" onPress={share} /> : null} />
        <Segmented
          label="Hafta"
          value={week}
          onChange={setWeek}
          options={[
            { value: 0, label: 'Bu hafta' },
            { value: 1, label: 'Gelecek hafta' },
          ]}
        />

        {lines.length ? (
          <View style={{ marginTop: 20 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
              <T v="h2">{done === lines.length ? 'Hepsi alındı' : `${lines.length - done} ürün kaldı`}</T>
              <T v="small" muted>
                {done} / {lines.length}
              </T>
            </View>
            <View accessibilityRole="progressbar" accessibilityLabel="Alınan ürünler" aria-valuemin={0} aria-valuemax={lines.length} aria-valuenow={done} style={{ height: 8, borderRadius: 4, backgroundColor: p.brandSoft, marginTop: 10, overflow: 'hidden' }}>
              <View style={{ height: 8, borderRadius: 4, backgroundColor: p.brand, width: `${(done / lines.length) * 100}%` }} />
            </View>
            <T v="small" muted style={{ marginTop: 10 }}>
              {range}
            </T>
            {basket.known ? (
              <View style={{ marginTop: 14 }}>
                <T style={{ fontFamily: font.semi }}>Senin fiyatlarına göre tahmini {formatPrice(basket.total)} TL</T>
                <T v="small" muted>
                  {basket.count} ürünün {possessive(basket.known)}
                  {basket.known < basket.count ? '; kalanların fiyatını yazmadın' : ''}. Her birinden yazdığın fiyatla bir paket sayıldı.
                </T>
                {basket.stale.length ? (
                  <T v="small" color={p.accentInk}>
                    {basket.stale.map(capitalize).join(', ')} fiyatı 45 günden eski
                  </T>
                ) : null}
              </View>
            ) : (
              <T v="small" muted style={{ marginTop: 4 }}>
                Ödediğin fiyatları yazdıkça sepetin yaklaşık tutarı burada görünür.
              </T>
            )}
          </View>
        ) : null}

        {!lines.length && !have.length && !staples.length ? (
          <View style={{ marginTop: 24 }}>
            <Empty icon="basket-outline" title={week === 0 ? 'Bu hafta için plan yok' : 'Gelecek hafta için plan yok'} text="Akşam yemeklerini seçince malzemeleri reyon reyon burada toplarız.">
              <Button label="Haftamı kur" icon="calendar-outline" onPress={() => router.push('/hafta')} style={{ marginTop: 8 }} />
            </Empty>
          </View>
        ) : null}

        <View style={{ marginTop: 12 }}>
          <AllergyWarning recipes={days.flatMap((day) => menuRecipes(s.plan[day]))} />
        </View>

        {sections.map((section) => (
          <View key={section.label}>
            <AisleTitle>{section.label}</AisleTitle>
            {section.items.map((line, i) => (
              <Row key={line.name} line={line} first={!i} checked={s.checked.includes(line.name)} price={s.prices[line.name]} onToggle={() => s.toggleChecked(line.name)} onDetails={() => setSelected(line.name)} />
            ))}
          </View>
        ))}

        <View style={{ marginTop: 32 }}>
          <SearchField icon="add" value={typed} maxLength={60} onChangeText={setTyped} placeholder="Listeye başka bir şey ekle" returnKeyType="done" onSubmitEditing={() => add(typed)} submitBehavior="submit" />
          {typed.trim() ? (
            <View style={{ marginTop: 4 }}>
              {[...suggestions.map((item) => item.name), ...(findIngredient(typed) ? [] : [typed.trim()])].map((name) => (
                <TextButton key={name} icon="add" label={capitalize(name)} onPress={() => add(name)} style={{ alignSelf: 'stretch', paddingLeft: 16 }} />
              ))}
            </View>
          ) : null}
        </View>

        {have.length || staples.length ? (
          <View style={{ marginTop: 28 }}>
            {have.length ? (
              <Collapse title={`Dolabında görünüyor (${have.length})`} note="Yetmeyecekse listeye ekle" open={openGroup === 'have'} onToggle={() => setOpenGroup(openGroup === 'have' ? null : 'have')}>
                {have.map((item) => (
                  <Optional key={item.name} item={item} onAdd={() => add(item.name)} />
                ))}
              </Collapse>
            ) : null}
            {staples.length ? (
              <Collapse title={`Evde vardır belki (${staples.length})`} note="Yağ, baharat gibi temel ürünler" open={openGroup === 'staple'} onToggle={() => setOpenGroup(openGroup === 'staple' ? null : 'staple')}>
                {staples.map((item) => (
                  <Optional key={item.name} item={item} onAdd={() => add(item.name)} />
                ))}
              </Collapse>
            ) : null}
          </View>
        ) : null}

        {lines.length ? (
          <View style={{ marginTop: 24, borderTopWidth: 1, borderTopColor: p.line, paddingTop: 12 }}>
            <TextButton icon="open-outline" label="Güncel fiyatları marketfiyati.org.tr’de karşılaştır" onPress={openPriceComparison} />
            <T v="small" muted>
              Başka bir siteye gidersin. Sofra market fiyatı toplamaz ve hiçbir marketle ortaklığı yoktur.
            </T>
          </View>
        ) : null}
      </Screen>

      {s.checked.length ? (
        <View style={[styles.bar, { backgroundColor: p.bg, borderTopColor: p.line }]}>
          <Button label={`Alınan ${s.checked.length} ürünü dolaba koy`} icon="file-tray-stacked-outline" onPress={stock} style={{ width: '100%', maxWidth: 480 }} />
        </View>
      ) : null}
      <Toast toast={toast} onHide={hideToast} bottom={s.checked.length ? 88 : 12} />

      <Sheet visible={!!current} onClose={() => setSelected(null)} title={current ? capitalize(current.name) : ''}>
        {current ? (
          <ItemDetails
            key={current.name}
            line={current}
            price={s.prices[current.name]}
            onPrice={(price) => {
              s.setPrice(current.name, price);
              setSelected(null);
              setToast({ text: price ? 'Fiyat kaydedildi.' : 'Fiyat silindi.' });
            }}
            onRemove={
              current.extraId
                ? () => {
                    if (s.checked.includes(current.name)) s.toggleChecked(current.name);
                    s.removeExtra(current.extraId!);
                    setSelected(null);
                    setToast({ text: `${capitalize(current.name)} listeden çıktı.`, action: 'Geri al', onAction: () => s.addExtra(current.name) });
                  }
                : undefined
            }
          />
        ) : null}
      </Sheet>
    </View>
  );
}

function Row({ line, first, checked, price, onToggle, onDetails }: { line: Line; first: boolean; checked: boolean; price?: Price; onToggle: () => void; onDetails: () => void }) {
  const p = usePalette();
  const amount = line.amounts.join(' + ');
  const hint = shopHint(line.name, line.amounts);
  return (
    <View style={[styles.row, !first && { borderTopWidth: 1, borderTopColor: p.line }]}>
      <Pressable
        onPress={onToggle}
        accessibilityRole="checkbox"
        aria-checked={checked}
        accessibilityLabel={[capitalize(line.name), amount, hint, line.usedIn && `${line.usedIn} için`].filter(Boolean).join(', ')}
        style={({ pressed }) => [styles.rowMain, { opacity: pressed ? 0.6 : 1 }]}>
        <View style={[styles.box, { borderColor: checked ? p.brand : p.inkMuted, backgroundColor: checked ? p.brand : 'transparent' }]}>{checked ? <Ionicons name="checkmark" size={19} color={p.brandInk} /> : null}</View>
        <View style={{ flex: 1 }}>
          <T style={{ fontFamily: font.semi, color: checked ? p.inkMuted : p.ink, textDecorationLine: checked ? 'line-through' : 'none' }}>
            {capitalize(line.name)}
            {amount ? <T style={{ color: p.inkMuted }}>{`  ${amount}`}</T> : null}
          </T>
          {hint && !checked ? (
            <T v="small" color={p.brandDark}>
              {hint}
            </T>
          ) : null}
          {line.usedIn && !checked ? (
            <T v="small" muted numberOfLines={1}>
              {line.usedIn}
            </T>
          ) : null}
        </View>
      </Pressable>
      <Pressable onPress={onDetails} accessibilityRole="button" accessibilityLabel={`${capitalize(line.name)}: ${price ? `${formatPrice(price.price)} TL, ` : ''}fiyat ve market araması`} style={({ pressed }) => [styles.price, { opacity: pressed ? 0.6 : 1 }]}>
        {price ? <T style={{ fontFamily: font.semi, fontSize: 15, color: p.brand }}>{formatPrice(price.price)} TL</T> : <Ionicons name="pricetag-outline" size={20} color={p.inkMuted} />}
      </Pressable>
    </View>
  );
}

function Optional({ item, onAdd }: { item: ShoppingItem; onAdd: () => void }) {
  const p = usePalette();
  return (
    <Pressable onPress={onAdd} accessibilityRole="button" accessibilityLabel={`${capitalize(item.name)} listeye ekle`} style={({ pressed }) => [styles.optional, { opacity: pressed ? 0.6 : 1 }]}>
      <View style={{ flex: 1 }}>
        <T>
          {capitalize(item.name)}
          {item.amounts.length ? <T style={{ color: p.inkMuted }}>{`  ${item.amounts.join(' + ')}`}</T> : null}
        </T>
        {item.pantryNote ? (
          <T v="small" muted>
            {item.pantryNote}
          </T>
        ) : null}
      </View>
      <Ionicons name="add-circle-outline" size={24} color={p.brand} />
    </Pressable>
  );
}

function ItemDetails({ line, price, onPrice, onRemove }: { line: Line; price?: Price; onPrice: (price: Price | null) => void; onRemove?: () => void }) {
  const [amount, setAmount] = useState(price ? formatPrice(price.price) : '');
  const [pack, setPack] = useState(price?.packText ?? '');
  const [store, setStore] = useState(price?.store ?? '');
  const value = parsePrice(amount);
  return (
    <View style={{ gap: 16, paddingTop: 4 }}>
      {line.amounts.length || line.usedIn ? (
        <T muted>{[line.amounts.length && `${line.amounts.join(' + ')} gerekiyor`, line.usedIn].filter(Boolean).join(' · ')}</T>
      ) : null}
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Field label="Ödediğin (TL)" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="42,50" style={{ flex: 1 }} />
        <Field label="Paket" value={pack} onChangeText={setPack} placeholder="1 kg" style={{ flex: 1 }} />
      </View>
      <Field label="Nereden (isteğe bağlı)" value={store} onChangeText={setStore} placeholder="Mahalle marketi" />
      {price ? (
        <T v="small" muted>
          Son yazdığın: {formatPrice(price.price)} TL, {shortDate(price.date)} {fromKey(price.date).getFullYear()}
        </T>
      ) : null}
      <Button label="Fiyatı kaydet" disabled={!value} onPress={() => value && onPrice({ price: value, packText: pack.trim(), store: store.trim(), date: todayKey() })} />
      <View>
        <TextButton icon="search-outline" label="A101 sitesinde ara" onPress={() => openMarketSearch(line.name)} />
        {price ? <TextButton icon="close-outline" label="Yazdığım fiyatı sil" onPress={() => onPrice(null)} /> : null}
        {onRemove ? <TextButton icon="trash-outline" tone="danger" label="Listeden çıkar" onPress={onRemove} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'stretch' },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 64, paddingVertical: 10 },
  box: { width: 28, height: 28, borderRadius: radius.sm, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  price: { minWidth: 48, paddingLeft: 12, alignItems: 'flex-end', justifyContent: 'center' },
  optional: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingVertical: 6 },
  bar: { borderTopWidth: 1, paddingVertical: 12, paddingHorizontal: 20, alignItems: 'center' },
});
