import { Ionicons } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { STATE_LABEL } from '@/src/components/pantry/ItemSheet';
import { T } from '@/src/components/ui';
import { daysLeft, findIngredient, SHELVES, shelfOf } from '@/src/engine';
import type { PantryItem, Rescue } from '@/src/engine';
import { capitalize } from '@/src/lib/recipes';
import { font, usePalette } from '@/src/theme/tokens';

export const emojiOf = (name: string) => findIngredient(name)?.emoji ?? '🧺';

export function dayBadge(days: number) {
  return days < 0 ? 'Tarihi geçti' : days === 0 ? 'Son gün' : days === 1 ? 'Yarın' : `${days} gün`;
}

/** Dört raf; her ürün bir kutucuk. Seçim kipinde dokunmak ürünü işaretler. */
export function Shelves({ pantry, picking, picked, onPress }: { pantry: PantryItem[]; picking: boolean; picked: string[]; onPress: (item: PantryItem) => void }) {
  const p = usePalette();
  return (
    <View style={{ gap: 14 }}>
      {SHELVES.map((shelf) => {
        const items = pantry.filter((item) => shelfOf(item) === shelf.key).sort((a, b) => Number(a.state === 'finished') - Number(b.state === 'finished') || a.name.localeCompare(b.name, 'tr'));
        if (!items.length) return null;
        return (
          <View key={shelf.key} style={[styles.shelf, { backgroundColor: p.surfaceAlt, borderColor: p.line }]}>
            <View style={styles.shelfHead}>
              <T style={{ fontSize: 18, lineHeight: 24 }}>{shelf.emoji}</T>
              <T v="h3" accessibilityRole="header" style={{ flex: 1 }}>
                {shelf.label}
              </T>
              <T v="small" muted>
                {items.length}
              </T>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {items.map((item) => (
                <Tile key={item.id} item={item} picking={picking} on={picked.includes(item.name)} onPress={() => onPress(item)} />
              ))}
            </View>
            <View style={[styles.board, { backgroundColor: p.brandBorder }]} />
          </View>
        );
      })}
    </View>
  );
}

function Tile({ item, picking, on, onPress }: { item: PantryItem; picking: boolean; on: boolean; onPress: () => void }) {
  const p = usePalette();
  const days = item.state === 'finished' ? null : daysLeft(item);
  const badge = item.state !== 'available' ? STATE_LABEL[item.state] : days !== null && days <= 7 ? dayBadge(days) : null;
  const urgent = item.state === 'low' || (days !== null && days <= 3);
  const off = item.state === 'finished' || (picking && days !== null && days < 0);
  return (
    <View style={{ width: '33.33%', padding: 4 }}>
      <Pressable
        onPress={onPress}
        disabled={picking && off}
        accessibilityRole={picking ? 'checkbox' : 'button'}
        {...(picking ? { 'aria-checked': on } : null)}
        accessibilityLabel={[capitalize(item.name), item.quantity, badge].filter(Boolean).join(', ')}
        style={({ pressed }) => [styles.tile, { backgroundColor: on ? p.brandSoft : p.surface, borderColor: on ? p.brand : urgent ? p.accent : p.line, opacity: off ? 0.55 : pressed ? 0.7 : 1 }]}>
        <T style={{ fontSize: 28, lineHeight: 36 }}>{emojiOf(item.name)}</T>
        <T numberOfLines={2} style={styles.name}>
          {capitalize(item.name)}
        </T>
        {item.quantity ? (
          <T numberOfLines={1} style={[styles.qty, { color: p.inkMuted }]}>
            {item.quantity}
          </T>
        ) : null}
        {badge ? (
          <View style={[styles.badge, { backgroundColor: urgent ? p.accentSoft : p.surfaceAlt }]}>
            <T style={[styles.badgeText, { color: urgent ? p.accentInk : p.inkMuted }]}>{badge}</T>
          </View>
        ) : null}
        {on ? <Ionicons name="checkmark-circle" size={20} color={p.brand} style={{ position: 'absolute', top: 5, right: 5 }} /> : null}
      </Pressable>
    </View>
  );
}

/** "Önce bunu kullan": tarihi yaklaşan ve azalanlar, yanında somut tarif. */
export function RescueStrip({ list, onItem, onRecipe }: { list: Rescue[]; onItem: (item: PantryItem) => void; onRecipe: (id: string) => void }) {
  const p = usePalette();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}>
      {list.map(({ item, kind, days, recipes }) => (
        <View key={item.id} style={[styles.rescue, { backgroundColor: p.accentSoft }]}>
          <Pressable onPress={() => onItem(item)} accessibilityRole="button" accessibilityHint="Ürünü düzenle" style={({ pressed }) => [styles.rescueHead, { opacity: pressed ? 0.6 : 1 }]}>
            <T style={{ fontSize: 26, lineHeight: 34 }}>{emojiOf(item.name)}</T>
            <View style={{ flex: 1 }}>
              <T style={{ fontFamily: font.bold, fontSize: 15, lineHeight: 20 }}>{capitalize(item.name)}</T>
              <T v="tiny" color={p.accentInk}>
                {kind === 'low' ? 'Azaldı' : days! < 0 ? 'Tarihi geçti' : days === 0 ? 'Son günü bugün' : days === 1 ? 'Son günü yarın' : `${days} gün kaldı`}
              </T>
            </View>
          </Pressable>
          {recipes.map((idea) => (
            <Pressable key={idea.recipe.id} onPress={() => onRecipe(idea.recipe.id)} accessibilityRole="link" style={({ pressed }) => [styles.rescueRecipe, { backgroundColor: p.surface, opacity: pressed ? 0.7 : 1 }]}>
              <T numberOfLines={1} style={{ fontFamily: font.semi, fontSize: 14, lineHeight: 18 }}>
                {idea.recipe.title}
              </T>
              <T v="tiny" muted>
                {idea.missing.length ? `${idea.missing.length} eksik` : 'Hemen yapılır'} · {idea.recipe.mins} dk
              </T>
            </Pressable>
          ))}
          {!recipes.length ? (
            <T v="small" muted>
              {kind === 'expired' ? 'Kullanmadan önce kontrol et. Tarihi geçen ürüne tarif önermiyoruz.' : 'Buna uyan tarif bulamadık.'}
            </T>
          ) : null}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  shelf: { borderRadius: 20, borderWidth: 1, paddingHorizontal: 8, paddingTop: 12, paddingBottom: 6 },
  shelfHead: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 6, marginBottom: 6 },
  board: { height: 5, borderRadius: 3, marginTop: 4 },
  tile: { minHeight: 104, flexGrow: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 16, borderWidth: 1, paddingHorizontal: 4, paddingVertical: 8 },
  name: { fontFamily: font.semi, fontSize: 13, lineHeight: 17, textAlign: 'center' },
  qty: { fontFamily: font.regular, fontSize: 12, lineHeight: 16, textAlign: 'center' },
  badge: { borderRadius: 8, paddingHorizontal: 7, paddingVertical: 1, marginTop: 3 },
  badgeText: { fontFamily: font.bold, fontSize: 12, lineHeight: 16 },
  rescue: { width: 232, borderRadius: 20, padding: 12, gap: 8 },
  rescueHead: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  rescueRecipe: { borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6, minHeight: 48, justifyContent: 'center' },
});
