import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { FinishSheet } from '@/src/components/market/FinishSheet';
import { ItemSheet } from '@/src/components/market/ItemSheet';
import { AisleHead, ProgressBar } from '@/src/components/market/parts';
import { StoreCompare } from '@/src/components/market/StoreCompare';
import { AllergyWarning, menuRecipes } from '@/src/components/MenuCard';
import { Collapse, Field, SearchField, Segmented, TextButton, Toast } from '@/src/components/parts';
import type { ToastState } from '@/src/components/parts';
import { Screen } from '@/src/components/Screen';
import { Button, Chip, Empty, IconButton, Skeleton, T } from '@/src/components/ui';
import { buyLine, cheaperAt, findIngredient, pricesFor, sameIngredient, spentOn, STORES, suggestBuys } from '@/src/engine';
import type { MarketLine, Price, ShoppingItem } from '@/src/engine';
import { shortDate, weekKeys } from '@/src/lib/dates';
import { cheaperText, formatPrice, listAsText, parsePrice, pricedNote, shopHint } from '@/src/lib/market';
import { suggestIngredients } from '@/src/lib/pantry';
import { capitalize, recipeById } from '@/src/lib/recipes';
import { shareFeedback, shareText } from '@/src/lib/share';
import { useDefaultWeek, useMarket } from '@/src/lib/useMarket';
import type { Week } from '@/src/lib/useMarket';
import { appScreenMetadata } from '@/src/seo/config';
import { useStore } from '@/src/state/store';
import { font, radius, usePalette } from '@/src/theme/tokens';
import { Emoji, EmojiBadge } from '@/src/components/Emoji';
import { ingredientEmoji } from '@/src/lib/emoji';

export function generateMetadata() {
  return appScreenMetadata('Market', 'Haftalık planından çıkan alışveriş listesi.');
}

export default function Market() {
  const { ready } = useStore();
  return ready ? (
    <MarketList />
  ) : (
    <Screen>
      <Head />
      <Skeleton heights={[52, 180, 52, 24, 60, 60]} />
    </Screen>
  );
}

function Head({ right }: { right?: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44, marginBottom: 14 }}>
      <T v="headline" accessibilityRole="header" style={{ flex: 1 }}>
        Market
      </T>
      {right}
    </View>
  );
}

const mealsOf = (ids: string[]) => ids.map((id) => recipeById(id)?.title).filter(Boolean).join(', ');

function MarketList() {
  const p = usePalette();
  const router = useRouter();
  const s = useStore();
  // Hafta adreste durur: Planım'daki "Haftanın market listesi" doğru haftayı açar.
  const { hafta } = useLocalSearchParams<{ hafta?: string }>();
  const fallback = useDefaultWeek();
  const week: Week = hafta === '1' ? 1 : hafta === '0' ? 0 : fallback;
  const { sections, have, lines, left, done, basket, stores, days } = useMarket(week);
  const [typed, setTyped] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [finishing, setFinishing] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);
  const hideToast = useCallback(() => setToast(null), []);

  const add = (name: string) => {
    const clean = findIngredient(name.trim())?.name ?? name.trim();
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
  const remove = (line: MarketLine) => {
    const before = s.extras;
    if (s.checked.includes(line.name)) s.toggleChecked(line.name);
    s.removeExtra(line.extraId!);
    setSelected(null);
    setToast({ text: `${capitalize(line.name)} listeden çıktı.`, action: 'Geri al', onAction: () => s.restoreExtras(before) });
  };
  const eaters = [...new Set(days.map((day) => s.mealPeople[day] ?? s.prefs.people))].sort((a, b) => a - b);
  const range = days.length ? `${shortDate(days[0])}${days.length > 1 ? ` – ${shortDate(days[days.length - 1])}` : ''} · ${days.length} akşam · ${eaters.join('-')} kişilik` : 'Planlanmış akşam yok';
  const have1 = have.filter((item) => item.status === 'maybe_have');
  const staples = have.filter((item) => item.status === 'staple');

  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <Screen>
        <Head right={left.length ? <IconButton icon="share-outline" label="Listeyi paylaş" onPress={share} /> : null} />

        <View style={{ gap: 8, padding: 16, borderRadius: radius.xl, backgroundColor: p.tint.leaf.bg, borderWidth: 1, borderColor: p.tint.leaf.line }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <EmojiBadge emoji={left.length || !lines.length ? '🛒' : '🎉'} size={52} bg={p.surface} />
            <View style={{ flex: 1 }}>
              <T v="h2">{left.length ? `${left.length} ürün kaldı` : lines.length ? 'Hepsi sepette' : 'Listen boş'}</T>
              <T v="small" muted>
                {range}
              </T>
            </View>
          </View>
          {lines.length ? <ProgressBar label="Alınan ürünler" value={done} max={lines.length} color={p.brand} track={p.surface} /> : null}
          {basket.known ? (
            <View>
              <T style={{ fontFamily: font.bold }}>Senin fiyatlarına göre tahmini {formatPrice(basket.total)} TL</T>
              <T v="tiny" muted>
                {pricedNote(basket.known, basket.count)}.{basket.single ? ` ${basket.single} üründe bir paket sayıldı; paket boyunu yazarsan miktara göre hesaplanır.` : ' Paket boyuna ve miktara göre hesaplandı.'}
                {basket.stale.length ? ` 45 günden eski fiyat: ${basket.stale.map(capitalize).join(', ')}.` : ''}
              </T>
            </View>
          ) : null}
          {stores.common ? (
            // Karşılaştırmanın özeti listenin üstünde; ayrıntısı aşağıdaki "Marketlere göre"de.
            <T v="small" style={{ fontFamily: font.semi }}>
              Ortak {stores.common.names.length} üründe: {stores.common.totals.map((row) => `${row.label} ${formatPrice(row.total)} TL`).join(' · ')}
              {stores.common.totals.some((row) => row.stale) ? ' (eski fiyat var)' : ''}
            </T>
          ) : null}
          {lines.length ? <Button label="Alışverişe başla" icon="cart-outline" kind={s.checked.length ? 'soft' : 'primary'} onPress={() => router.push({ pathname: '/alisveris', params: { hafta: String(week) } })} style={{ marginTop: 4 }} /> : null}
        </View>

        <View style={{ marginTop: 14 }}>
          <Segmented
            label="Hafta"
            value={week}
            onChange={(next: Week) => router.setParams({ hafta: String(next) })}
            options={[
              { value: 0, label: 'Bu hafta' },
              { value: 1, label: 'Gelecek hafta' },
            ]}
          />
        </View>

        <View style={{ marginTop: 14, gap: 8 }}>
          <SearchField icon="add" value={typed} maxLength={60} onChangeText={setTyped} placeholder="Listeye ürün ekle" returnKeyType="done" onSubmitEditing={() => add(typed)} submitBehavior="submit" />
          {typed.trim() ? (
            <View>
              {[...suggestIngredients(typed, 4).map((item) => item.name), ...(findIngredient(typed) ? [] : [typed.trim()])].map((name) => (
                <TextButton key={name} icon="add" label={capitalize(name)} onPress={() => add(name)} style={{ alignSelf: 'stretch', paddingLeft: 16 }} />
              ))}
            </View>
          ) : (
            <Suggestions exclude={[...lines.map((line) => line.name), ...s.extras.map((extra) => extra.name)]} onAdd={add} />
          )}
        </View>

        {!lines.length ? (
          <View style={{ marginTop: 20 }}>
            <Empty icon="basket-outline" emoji="🛒" title={week === 0 ? 'Bu hafta için liste boş' : 'Gelecek hafta için liste boş'} text="Akşam yemeklerini seçince malzemeleri reyon reyon burada toplarız. İstersen yukarıdan kendin de ekle.">
              <Button label="Haftamı kur" icon="calendar-outline" onPress={() => router.push('/hafta')} style={{ marginTop: 8 }} />
            </Empty>
          </View>
        ) : null}

        <View style={{ marginTop: 12 }}>
          <AllergyWarning recipes={days.flatMap((day) => menuRecipes(s.plan[day]))} />
        </View>

        {sections.map((section) => (
          <View key={section.key}>
            <AisleHead aisle={section.key} label={section.label} count={section.items.length} />
            <View>
              {section.items.map((line, i) => (
                <Row key={line.name} line={line} first={!i} checked={s.checked.includes(line.name)} records={pricesFor(s.prices, line.name)} onToggle={() => s.toggleChecked(line.name)} onDetails={() => setSelected(line.name)} />
              ))}
            </View>
          </View>
        ))}

        {have1.length || staples.length ? (
          <View style={styles.have}>
            <T v="h3" accessibilityRole="header">
              Evde var mı?
            </T>
            <T v="small" color={p.inkMuted}>
              Listeye girmedi; yetmeyecekse ekle.
            </T>
            {have1.length ? (
              <View>
                <T v="label" color={p.inkMuted} style={{ marginTop: 10 }}>
                  Dolabında görünüyor
                </T>
                {have1.map((item) => (
                  <Optional key={item.name} item={item} onAdd={() => add(item.name)} />
                ))}
              </View>
            ) : null}
            {staples.length ? <Staples items={staples} onAdd={add} /> : null}
          </View>
        ) : null}

        {lines.length ? <StoreCompare data={stores} /> : null}

        <Budget week={week} estimate={basket.total} />
        <History />

      </Screen>

      {s.checked.length ? (
        <View style={[styles.bar, { backgroundColor: p.bg, borderTopColor: p.line }]}>
          <Button label={`Alışverişi bitir (${s.checked.length} ürün)`} icon="checkmark-done-outline" onPress={() => setFinishing(true)} style={{ width: '100%', maxWidth: 480 }} />
        </View>
      ) : null}
      <Toast toast={toast} onHide={hideToast} bottom={s.checked.length ? 88 : 12} />

      <ItemSheet
        line={lines.find((line) => line.name === selected)}
        days={days}
        onClose={() => setSelected(null)}
        onSaved={() => {
          setSelected(null);
          setToast({ text: 'Kaydedildi.' });
        }}
        onRemove={remove}
      />
      <FinishSheet
        visible={finishing}
        lines={lines}
        onClose={() => setFinishing(false)}
        onDone={(count, before) => {
          setFinishing(false);
          setToast({ text: `${count} ürün dolabına kondu.`, action: 'Geri al', onAction: () => s.restoreShopping(before) });
        }}
      />
    </View>
  );
}

function Suggestions({ exclude, onAdd }: { exclude: string[]; onAdd: (name: string) => void }) {
  const s = useStore();
  const { low, frequent, recent } = suggestBuys({ pantry: s.pantry, trips: s.trips, exclude, limit: 6 });
  // Tek sarmalda: azalan/biten (uyarı), sık alınan (tekrar), son alınan (saat).
  const chips = [
    ...low.map((name) => ({ name, icon: 'alert-circle-outline' as const })),
    ...frequent.map((name) => ({ name, icon: 'repeat' as const })),
    ...recent.map((name) => ({ name, icon: 'time-outline' as const })),
  ];
  return chips.length ? (
    <View style={{ gap: 6 }}>
      <T v="tiny" muted>
        Hızlı ekle
      </T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {chips.map(({ name, icon }) => (
          <Chip key={name} icon={icon === 'alert-circle-outline' ? icon : undefined} emoji={ingredientEmoji(name)} label={capitalize(name)} onPress={() => onAdd(name)} />
        ))}
      </View>
    </View>
  ) : null;
}

function Row({ line, first, checked, records, onToggle, onDetails }: { line: MarketLine; first: boolean; checked: boolean; records: Price[]; onToggle: () => void; onDetails: () => void }) {
  const p = usePalette();
  const { buy, recipe } = buyLine(line);
  const measure = recipe && `${line.recipeIds.length ? 'tarifte' : 'sofrada'} ${recipe}`;
  const hint = line.edited ? '' : shopHint(line.name, line.amounts);
  const price = records[0]?.price;
  const found = cheaperAt(records);
  const cheaper = found ? cheaperText(found) : '';
  const why = mealsOf(line.recipeIds) || (line.extraId ? 'Sen ekledin' : '');
  // Satırda ilk yemek ve kalanların sayısı; tamamı ürün ayrıntısında.
  const [firstMeal] = line.recipeIds.map((id) => recipeById(id)?.title).filter(Boolean);
  const whyShort = firstMeal && line.recipeIds.length > 1 ? `${firstMeal} +${line.recipeIds.length - 1} yemek` : why;
  return (
    <View style={[styles.row, !first && { borderTopWidth: 1, borderTopColor: p.line }]}>
      {/* Kutu ve emoji işaretler; yazıya dokunmak ayrıntıyı açar. */}
      <Pressable onPress={onToggle} accessibilityRole="checkbox" aria-checked={checked} accessibilityLabel={[capitalize(line.name), buy, measure, line.pantryNote, hint, why].filter(Boolean).join(', ')} style={({ pressed }) => [styles.check, { opacity: pressed ? 0.6 : 1 }]}>
        <View style={[styles.box, { borderColor: checked ? p.brand : p.inkMuted, backgroundColor: checked ? p.brand : 'transparent' }]}>{checked ? <Ionicons name="checkmark" size={19} color={p.brandInk} /> : null}</View>
        <EmojiBadge emoji={ingredientEmoji(line.name)} size={40} bg={p.surfaceAlt} />
      </Pressable>
      <Pressable onPress={onDetails} accessibilityRole="button" accessibilityLabel={`${capitalize(line.name)}: ${buy ? `${buy}, ` : ''}${measure ? `${measure}, ` : ''}${price ? `${formatPrice(price)} TL, ` : ''}${cheaper ? `${cheaper}, ` : ''}miktar ve fiyatı düzenle`} style={({ pressed }) => [styles.rowMain, { opacity: pressed ? 0.6 : 1 }]}>
        <View style={{ flex: 1 }}>
          <T style={{ fontFamily: font.semi, color: checked ? p.inkMuted : p.ink, textDecorationLine: checked ? 'line-through' : 'none' }}>{capitalize(line.name)}</T>
          {line.pantryNote && !checked ? (
            <T v="small" color={p.accentInk}>
              {line.pantryNote}
            </T>
          ) : null}
          {cheaper && !checked ? (
            <T v="small" color={found?.stale ? p.accentInk : p.brand} style={{ fontFamily: font.semi }}>
              {cheaper}
            </T>
          ) : null}
          {why && !checked ? (
            <T v="small" muted numberOfLines={2}>
              {whyShort}
            </T>
          ) : null}
          {hint && !checked ? (
            <T v="tiny" color={p.inkMuted}>
              {hint}
            </T>
          ) : null}
        </View>
        <View style={styles.side}>
          {buy ? (
            <View style={[styles.qty, { backgroundColor: p.surfaceAlt }]}>
              <T v="label" numberOfLines={2} style={{ textAlign: 'center' }}>
                {buy}
              </T>
            </View>
          ) : !checked && (!price || cheaper) ? (
            <Ionicons name="chevron-forward" size={18} color={p.inkMuted} />
          ) : null}
          {price && !(cheaper && !checked) ? <T v="tiny" color={p.brand}>{`${formatPrice(price)} TL`}</T> : null}
        </View>
      </Pressable>
    </View>
  );
}

function Optional({ item, onAdd }: { item: ShoppingItem; onAdd: () => void }) {
  const p = usePalette();
  const meals = mealsOf(item.recipeIds);
  const { buy, recipe } = buyLine({ amounts: item.amounts, edited: false });
  return (
    <Pressable onPress={onAdd} accessibilityRole="button" accessibilityLabel={`${capitalize(item.name)} listeye ekle`} style={({ pressed }) => [styles.optional, { opacity: pressed ? 0.6 : 1 }]}>
      <Emoji size={22}>{ingredientEmoji(item.name)}</Emoji>
      <View style={{ flex: 1 }}>
        <T style={{ fontFamily: font.semi }}>{[capitalize(item.name), buy || (recipe && `tarifte ${recipe}`)].filter(Boolean).join(' · ')}</T>
        <T v="small" color={p.inkMuted}>
          {[item.pantryNote, meals].filter(Boolean).join(' · ')}
        </T>
      </View>
      <Ionicons name="add-circle" size={28} color={p.brand} />
    </Pressable>
  );
}

function Staples({ items, onAdd }: { items: ShoppingItem[]; onAdd: (name: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <Collapse title={`Yağ, baharat gibi temeller (${items.length})`} open={open} onToggle={() => setOpen(!open)}>
      {items.map((item) => (
        <Optional key={item.name} item={item} onAdd={() => onAdd(item.name)} />
      ))}
    </Collapse>
  );
}

function Budget({ week, estimate }: { week: Week; estimate: number }) {
  const p = usePalette();
  const s = useStore();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState('');
  const spent = spentOn(s.trips, weekKeys(week));
  const total = spent + estimate;
  const over = s.budget > 0 && total > s.budget;
  const value = parsePrice(text);
  const save = () => {
    if (!value && text.trim()) return;
    s.setBudget(value ?? 0);
    setEditing(false);
  };
  return (
    <View style={[styles.budget, { backgroundColor: p.surface, borderColor: p.line }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Ionicons name="wallet-outline" size={22} color={p.ink} />
        <T v="h3" accessibilityRole="header" style={{ flex: 1 }}>
          Haftalık bütçe
        </T>
        <TextButton
          label={editing ? 'Vazgeç' : s.budget ? 'Değiştir' : 'Bütçe koy'}
          onPress={() => {
            setText(s.budget ? formatPrice(s.budget) : '');
            setEditing(!editing);
          }}
        />
      </View>
      {editing ? (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Field accessibilityLabel="Haftalık bütçe (TL)" value={text} onChangeText={setText} keyboardType="decimal-pad" placeholder="1500" onSubmitEditing={save} style={{ flex: 1 }} />
          <Button label="Kaydet" kind="soft" disabled={!value && !!text.trim()} onPress={save} />
        </View>
      ) : s.budget ? (
        <>
          <ProgressBar label="Bütçe kullanımı" value={total} max={s.budget} color={over ? p.danger : p.brand} track={p.surfaceAlt} />
          <T v="small" color={over ? p.danger : p.ink} style={{ fontFamily: font.semi }}>
            {over ? `${formatPrice(s.budget)} TL bütçeyi tahmini ${formatPrice(total - s.budget)} TL aşıyor` : `${formatPrice(s.budget)} TL bütçeden tahmini ${formatPrice(s.budget - total)} TL kalıyor`}
          </T>
        </>
      ) : null}
      <T v="tiny" muted>
        {spent ? `Biten alışveriş ${formatPrice(spent)} TL, listedekiler ${formatPrice(estimate)} TL. ` : ''}Yalnız senin yazdığın fiyatlar sayılır; fiyatsız ürünler hesapta yok.
      </T>
    </View>
  );
}

function History() {
  const p = usePalette();
  const { trips } = useStore();
  const [open, setOpen] = useState<string | null>(null);
  if (!trips.length) return null;
  return (
    <View style={{ marginTop: 24 }}>
      <T v="h2" accessibilityRole="header" style={{ marginBottom: 6 }}>
        Geçmiş alışverişler
      </T>
      {trips.slice(0, 8).map((trip) => (
        <Collapse
          key={trip.id}
          title={[shortDate(trip.date), STORES.find((store) => store.key === trip.store)?.label, `${trip.items.length} ürün`].filter(Boolean).join(' · ')}
          note={trip.known ? `${formatPrice(trip.total)} TL (${trip.known} ürün, senin son fiyatlarınla)` : 'Fiyat yazılmamış'}
          open={open === trip.id}
          onToggle={() => setOpen(open === trip.id ? null : trip.id)}>
          {trip.items.map((item) => (
            <T key={item.name} v="small" color={p.ink}>
              {[capitalize(item.name), item.amount, item.price && `${formatPrice(item.price)} TL`].filter(Boolean).join(' · ')}
            </T>
          ))}
        </Collapse>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'stretch' },
  check: { flexDirection: 'row', alignItems: 'center', gap: 8, minWidth: 76, minHeight: 64, paddingRight: 12 },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', minHeight: 64, paddingVertical: 10 },
  box: { width: 28, height: 28, borderRadius: radius.sm, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  side: { minWidth: 56, maxWidth: 110, paddingLeft: 8, alignItems: 'flex-end', justifyContent: 'center', gap: 2 },
  qty: { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 },
  have: { marginTop: 28, gap: 2 },
  optional: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 6 },
  budget: { marginTop: 20, borderWidth: 1, borderRadius: radius.xl, padding: 16, gap: 10 },
  bar: { borderTopWidth: 1, paddingVertical: 12, paddingHorizontal: 20, alignItems: 'center' },
});
