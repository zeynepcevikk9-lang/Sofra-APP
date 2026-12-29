import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { FinishSheet } from '@/src/components/market/FinishSheet';
import { ItemSheet } from '@/src/components/market/ItemSheet';
import { AisleHead, ProgressBar } from '@/src/components/market/parts';
import { AllergyWarning, menuRecipes } from '@/src/components/MenuCard';
import { Collapse, Field, SearchField, Segmented, TextButton, Toast } from '@/src/components/parts';
import type { ToastState } from '@/src/components/parts';
import { Screen } from '@/src/components/Screen';
import { Button, Chip, Empty, IconButton, Skeleton, T } from '@/src/components/ui';
import { findIngredient, sameIngredient, spentOn, suggestBuys } from '@/src/engine';
import type { MarketLine, ShoppingItem } from '@/src/engine';
import { shortDate, weekKeys } from '@/src/lib/dates';
import { formatPrice, listAsText, openPriceComparison, parsePrice, possessive, shopHint } from '@/src/lib/market';
import { suggestIngredients } from '@/src/lib/pantry';
import { capitalize, recipeById } from '@/src/lib/recipes';
import { shareFeedback, shareText } from '@/src/lib/share';
import { useMarket, useWeekState } from '@/src/lib/useMarket';
import type { Week } from '@/src/lib/useMarket';
import { appScreenMetadata } from '@/src/seo/config';
import { useStore } from '@/src/state/store';
import { font, radius, usePalette } from '@/src/theme/tokens';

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
  const [week, setWeek] = useWeekState();
  const { sections, have, lines, left, done, basket, days } = useMarket(week);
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
  const range = days.length ? `${shortDate(days[0])}${days.length > 1 ? ` - ${shortDate(days[days.length - 1])}` : ''} arası ${days.length} akşam, ${eaters.join('-')} kişi` : 'Planlanmış akşam yok';
  const have1 = have.filter((item) => item.status === 'maybe_have');
  const staples = have.filter((item) => item.status === 'staple');

  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <Screen>
        <Head right={left.length ? <IconButton icon="share-outline" label="Listeyi paylaş" onPress={share} /> : null} />

        <View style={[styles.hero, { backgroundColor: p.accentInk }]}>
          <Ionicons name="basket" size={132} color={p.brandInk} style={styles.heroArt} />
          <T v="title" color={p.brandInk}>
            {left.length ? `${left.length} ürün kaldı` : lines.length ? 'Hepsi sepette' : 'Listen boş'}
          </T>
          <T v="small" color={p.brandInk}>
            {lines.length ? `${done} / ${lines.length} alındı · ${range}` : range}
          </T>
          {lines.length ? <ProgressBar label="Alınan ürünler" value={done} max={lines.length} color={p.saffron} track="rgba(0,0,0,0.28)" /> : null}
          {basket.known ? (
            <View>
              <T color={p.brandInk} style={{ fontFamily: font.bold }}>
                Senin fiyatlarına göre tahmini {formatPrice(basket.total)} TL
              </T>
              <T v="tiny" color={p.brandInk}>
                {basket.count} ürünün {possessive(basket.known)}, her biri bir paket sayıldı.
                {basket.stale.length ? ` 45 günden eski: ${basket.stale.map(capitalize).join(', ')}.` : ''}
              </T>
            </View>
          ) : lines.length ? (
            <T v="tiny" color={p.brandInk}>
              Ödediğin fiyatları yazdıkça sepetin yaklaşık tutarı burada görünür.
            </T>
          ) : null}
          {lines.length ? (
            <Pressable
              onPress={() => router.push({ pathname: '/alisveris', params: { hafta: String(week) } })}
              accessibilityRole="button"
              style={({ pressed }) => [styles.start, { backgroundColor: p.surface, opacity: pressed ? 0.85 : 1 }]}>
              <Ionicons name="cart" size={22} color={p.accentInk} />
              <T style={{ fontFamily: font.bold, color: p.accentInk }}>Alışverişe başla</T>
            </Pressable>
          ) : null}
        </View>

        <View style={{ marginTop: 14 }}>
          <Segmented
            label="Hafta"
            value={week}
            onChange={(next: Week) => setWeek(next)}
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
            <Empty icon="basket-outline" title={week === 0 ? 'Bu hafta için liste boş' : 'Gelecek hafta için liste boş'} text="Akşam yemeklerini seçince malzemeleri reyon reyon burada toplarız. İstersen yukarıdan kendin de ekle.">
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
            <View style={[styles.card, { backgroundColor: p.surface, borderColor: p.line }]}>
              {section.items.map((line, i) => (
                <Row key={line.name} line={line} first={!i} checked={s.checked.includes(line.name)} price={s.prices[line.name]?.price} onToggle={() => s.toggleChecked(line.name)} onDetails={() => setSelected(line.name)} />
              ))}
            </View>
          </View>
        ))}

        {have1.length || staples.length ? (
          <View style={[styles.have, { backgroundColor: p.brandSoft }]}>
            <T v="h2" accessibilityRole="header">
              Evde var mı?
            </T>
            <T v="small" color={p.brandDark}>
              Bunlar listeye girmedi. Bir bak, yetmeyecekse dokunup ekle.
            </T>
            {have1.length ? (
              <View>
                <T v="label" color={p.brandDark} style={{ marginTop: 10 }}>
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

        <Budget week={week} estimate={basket.total} />
        <History />

        {lines.length ? (
          <View style={{ marginTop: 16 }}>
            <TextButton icon="open-outline" label="Güncel fiyatları marketfiyati.org.tr’de karşılaştır" onPress={openPriceComparison} />
            <T v="small" muted>
              Başka bir siteye gidersin. Sofra market fiyatı toplamaz ve hiçbir marketle ortaklığı yoktur.
            </T>
          </View>
        ) : null}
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
        Hızlı ekle: dolapta azalan, sık ve son aldıkların
      </T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {chips.map(({ name, icon }) => (
          <Chip key={name} icon={icon} label={capitalize(name)} onPress={() => onAdd(name)} />
        ))}
      </View>
    </View>
  ) : null;
}

function Row({ line, first, checked, price, onToggle, onDetails }: { line: MarketLine; first: boolean; checked: boolean; price?: number; onToggle: () => void; onDetails: () => void }) {
  const p = usePalette();
  const amount = line.amounts.join(' + ');
  const hint = line.edited ? '' : shopHint(line.name, line.amounts);
  const why = mealsOf(line.recipeIds) || (line.extraId ? 'Sen ekledin' : '');
  return (
    <View style={[styles.row, !first && { borderTopWidth: 1, borderTopColor: p.line }]}>
      <Pressable
        onPress={onToggle}
        accessibilityRole="checkbox"
        aria-checked={checked}
        accessibilityLabel={[capitalize(line.name), amount, hint, why].filter(Boolean).join(', ')}
        style={({ pressed }) => [styles.rowMain, { opacity: pressed ? 0.6 : 1 }]}>
        <View style={[styles.box, { borderColor: checked ? p.brand : p.inkMuted, backgroundColor: checked ? p.brand : 'transparent' }]}>{checked ? <Ionicons name="checkmark" size={19} color={p.brandInk} /> : null}</View>
        <View style={{ flex: 1 }}>
          <T style={{ fontFamily: font.semi, color: checked ? p.inkMuted : p.ink, textDecorationLine: checked ? 'line-through' : 'none' }}>{capitalize(line.name)}</T>
          {why && !checked ? (
            <T v="small" muted numberOfLines={1}>
              {why}
            </T>
          ) : null}
          {hint && !checked ? (
            <T v="tiny" color={p.brandDark}>
              {hint}
            </T>
          ) : null}
        </View>
      </Pressable>
      <Pressable onPress={onDetails} accessibilityRole="button" accessibilityLabel={`${capitalize(line.name)}: ${amount ? `${amount}, ` : ''}${price ? `${formatPrice(price)} TL, ` : ''}miktar ve fiyatı düzenle`} style={({ pressed }) => [styles.side, { opacity: pressed ? 0.6 : 1 }]}>
        {amount ? (
          <View style={[styles.qty, { backgroundColor: p.surfaceAlt }]}>
            <T v="tiny" numberOfLines={2} style={{ textAlign: 'center' }}>
              {amount}
            </T>
          </View>
        ) : null}
        {price ? <T v="tiny" color={p.brand}>{`${formatPrice(price)} TL`}</T> : <Ionicons name="create-outline" size={18} color={p.inkMuted} />}
      </Pressable>
    </View>
  );
}

function Optional({ item, onAdd }: { item: ShoppingItem; onAdd: () => void }) {
  const p = usePalette();
  const meals = mealsOf(item.recipeIds);
  return (
    <Pressable onPress={onAdd} accessibilityRole="button" accessibilityLabel={`${capitalize(item.name)} listeye ekle`} style={({ pressed }) => [styles.optional, { opacity: pressed ? 0.6 : 1 }]}>
      <View style={{ flex: 1 }}>
        <T style={{ fontFamily: font.semi }}>{[capitalize(item.name), item.amounts.join(' + ')].filter(Boolean).join(' · ')}</T>
        <T v="small" color={p.brandDark}>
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
        <Ionicons name="wallet-outline" size={22} color={p.plum} />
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
          <ProgressBar label="Bütçe kullanımı" value={total} max={s.budget} color={over ? p.danger : p.plum} track={p.plumSoft} />
          <T v="small" color={over ? p.danger : p.ink} style={{ fontFamily: font.semi }}>
            {over ? `Bütçeyi tahmini ${formatPrice(total - s.budget)} TL aşıyor` : `Tahmini ${formatPrice(s.budget - total)} TL kalıyor`} (bütçe {formatPrice(s.budget)} TL)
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
          title={`${shortDate(trip.date)} · ${trip.items.length} ürün`}
          note={trip.known ? `${formatPrice(trip.total)} TL (${trip.known} ürünün fiyatı yazılı)` : 'Fiyat yazılmamış'}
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
  hero: { borderRadius: radius.xl + 5, padding: 18, gap: 10, overflow: 'hidden' },
  heroArt: { position: 'absolute', right: -18, top: -14, opacity: 0.14 },
  start: { minHeight: 52, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  card: { borderWidth: 1, borderRadius: radius.xl, paddingHorizontal: 12 },
  row: { flexDirection: 'row', alignItems: 'stretch' },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 10 },
  box: { width: 28, height: 28, borderRadius: radius.sm, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  side: { minWidth: 56, maxWidth: 110, paddingLeft: 8, alignItems: 'flex-end', justifyContent: 'center', gap: 2 },
  qty: { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 },
  have: { marginTop: 28, borderRadius: radius.xl, padding: 16, gap: 2 },
  optional: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 6 },
  budget: { marginTop: 20, borderWidth: 1, borderRadius: radius.xl, padding: 16, gap: 10 },
  bar: { borderTopWidth: 1, paddingVertical: 12, paddingHorizontal: 20, alignItems: 'center' },
});
