import { Ionicons } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Emoji } from '@/src/components/Emoji';
import { STATE_LABEL } from '@/src/components/pantry/ItemSheet';
import { T } from '@/src/components/ui';
import { daysLeft, SHELVES, shelfOf } from '@/src/engine';
import type { PantryItem, Rescue } from '@/src/engine';
import { ingredientEmoji, SHELF_EMOJI } from '@/src/lib/emoji';
import { capitalize } from '@/src/lib/recipes';
import { font, usePalette } from '@/src/theme/tokens';
import type { TintKey } from '@/src/theme/tokens';

export function dayBadge(days: number) {
  return days < 0 ? 'Tarihi geçti' : days === 0 ? 'Son gün' : days === 1 ? 'Yarın' : `${days} gün`;
}

const SHELF_TINT: Record<string, TintKey> = { buzdolabi: 'fridge', sebzelik: 'leaf', kiler: 'cupboard', dondurucu: 'freezer' };

/** Dört raf, her biri kendi renginde; her ürün iki sütunlu bir kutu. Seçim kipinde dokunmak ürünü işaretler. */
export function Shelves({ pantry, picking, picked, onPress, onQuantity }: { pantry: PantryItem[]; picking: boolean; picked: string[]; onPress: (item: PantryItem) => void; onQuantity: (item: PantryItem) => void }) {
  const p = usePalette();
  return (
    <View style={{ gap: 14 }}>
      {SHELVES.map((shelf) => {
        const items = pantry.filter((item) => shelfOf(item) === shelf.key).sort((a, b) => Number(a.state === 'finished') - Number(b.state === 'finished') || a.name.localeCompare(b.name, 'tr'));
        if (!items.length) return null;
        const tint = p.tint[SHELF_TINT[shelf.key]];
        return (
          <View key={shelf.key} style={[styles.shelf, { backgroundColor: tint.bg, borderColor: tint.line }]}>
            <View style={styles.shelfHead}>
              <Emoji size={20}>{SHELF_EMOJI[shelf.key]}</Emoji>
              <T v="h3" accessibilityRole="header" color={tint.fg} style={{ flex: 1 }}>
                {shelf.label}
              </T>
              <T v="label" color={tint.fg}>
                {items.length} ürün
              </T>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 }}>
              {items.map((item) => (
                <Tile key={item.id} item={item} picking={picking} on={picked.includes(item.name)} onPress={() => onPress(item)} onQuantity={() => onQuantity(item)} />
              ))}
            </View>
          </View>
        );
      })}
    </View>
  );
}

function Tile({ item, picking, on, onPress, onQuantity }: { item: PantryItem; picking: boolean; on: boolean; onPress: () => void; onQuantity: () => void }) {
  const p = usePalette();
  const days = item.state === 'finished' ? null : daysLeft(item);
  const badge = item.state !== 'available' ? STATE_LABEL[item.state] : days !== null && days <= 7 ? dayBadge(days) : null;
  const urgent = item.state === 'low' || (days !== null && days <= 3);
  const off = item.state === 'finished' || (picking && days !== null && days < 0);
  return (
    <View style={{ width: '50%', padding: 4 }}>
      <View style={[styles.tile, { backgroundColor: on ? p.brandSoft : p.surface, borderColor: on ? p.brand : urgent ? p.accent : p.surface, opacity: off ? 0.55 : 1 }]}>
        <Pressable
          onPress={onPress}
          disabled={picking && off}
          accessibilityRole={picking ? 'checkbox' : 'button'}
          {...(picking ? { 'aria-checked': on } : null)}
          accessibilityLabel={[capitalize(item.name), item.quantity, badge].filter(Boolean).join(', ')}
          style={({ pressed }) => [styles.tileMain, { opacity: pressed ? 0.6 : 1 }]}>
          <Emoji size={24}>{ingredientEmoji(item.name)}</Emoji>
          <View style={{ flex: 1 }}>
            <T numberOfLines={2} style={styles.name}>
              {capitalize(item.name)}
            </T>
            {badge ? (
              <T numberOfLines={1} style={[styles.qty, { color: urgent ? p.accentInk : p.inkMuted }]}>
                {badge}
              </T>
            ) : null}
          </View>
          {on ? <Ionicons name="checkmark-circle" size={20} color={p.brand} /> : null}
        </Pressable>
        {picking ? null : (
          <Pressable onPress={onQuantity} accessibilityRole="button" accessibilityLabel={`${capitalize(item.name)}: ${item.quantity ? `${item.quantity}, miktarı değiştir` : 'miktar ekle'}`} style={({ pressed }) => [styles.amount, { backgroundColor: p.surfaceAlt, opacity: pressed ? 0.6 : 1 }]}>
            <T numberOfLines={1} style={[styles.amountText, { color: item.quantity ? p.ink : p.inkMuted }]}>
              {item.quantity || 'Miktar ekle'}
            </T>
            <Ionicons name={item.quantity ? 'chevron-down' : 'add'} size={15} color={p.inkMuted} />
          </Pressable>
        )}
      </View>
    </View>
  );
}

/** Tek satırlık uyarı: tarihi yaklaşan ve azalanlar. Dokununca tarifler açılır. */
export function RescueStrip({ list, onPick }: { list: Rescue[]; onPick: (entry: Rescue) => void }) {
  const p = usePalette();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20, flexGrow: 0, marginTop: 12 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
      {list.map((entry) => {
        const { item, kind, days } = entry;
        const when = kind === 'low' ? 'azaldı' : days! < 0 ? 'tarihi geçti' : days === 0 ? 'son gün bugün' : days === 1 ? 'son gün yarın' : `${days} gün kaldı`;
        return (
          <Pressable key={item.id} onPress={() => onPick(entry)} accessibilityRole="button" accessibilityLabel={`${capitalize(item.name)}, ${when}. Tarif bul`} style={({ pressed }) => [styles.rescue, { backgroundColor: p.accentSoft, opacity: pressed ? 0.6 : 1 }]}>
            <Emoji size={18}>{ingredientEmoji(item.name)}</Emoji>
            <T v="label" color={p.accentInk}>{`${capitalize(item.name)} · ${when}`}</T>
            <Ionicons name="chevron-forward" size={14} color={p.accentInk} />
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  shelf: { borderRadius: 16, borderWidth: 1, padding: 8 },
  shelfHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4, paddingHorizontal: 2 },
  tile: { flexGrow: 1, gap: 6, borderRadius: 12, borderWidth: 1, padding: 6 },
  tileMain: { flexGrow: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4 },
  amount: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 12, paddingHorizontal: 8 },
  amountText: { fontFamily: font.bold, fontSize: 13, lineHeight: 18, flexShrink: 1 },
  name: { fontFamily: font.semi, fontSize: 13, lineHeight: 18 },
  qty: { fontFamily: font.medium, fontSize: 12, lineHeight: 16 },
  rescue: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, borderRadius: 22, paddingHorizontal: 14 },
});
