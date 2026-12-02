import { Pressable, View } from 'react-native';

import { Chip, Photo, T } from '@/src/components/ui';
import { heroPhoto, isDraft, kindLabel } from '@/src/lib/recipes';
import { font, usePalette } from '@/src/theme/tokens';

type R = { id: string; title: string; mins: number; emoji: string; tags: string[] };

/** Eski prototipteki yemek karosu (`.foodtile`): fotoğraf + ad + "20 dk · Hafif". */
export function FoodTile({ r, onPress, extra }: { r: R; onPress: () => void; extra?: string }) {
  const p = usePalette();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={{ flex: 1, minWidth: 0 }}>
      <View>
        <Photo uri={heroPhoto(r.id, 500)} emoji={r.emoji} emojiSize={46} style={{ height: 128 }} />
        {isDraft(r.id) ? (
          <View style={{ position: 'absolute', left: 8, top: 8 }}>
            <Chip label="Taslak" tone="warn" />
          </View>
        ) : null}
      </View>
      <T v="small" style={{ fontFamily: font.heavy, marginTop: 10, marginBottom: 4, lineHeight: 17 }} numberOfLines={2}>
        {r.title}
      </T>
      <T v="tiny" color={p.inkMuted} style={{ fontFamily: font.medium }}>
        {r.mins} dk · {kindLabel(r.tags)}
        {extra ? ` · ${extra}` : ''}
      </T>
    </Pressable>
  );
}

/** İki sütunlu karo ızgarası. */
export function TileGrid<T extends R>({ items, onOpen, extra }: { items: T[]; onOpen: (id: string) => void; extra?: (r: T) => string | undefined }) {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += 2) rows.push(items.slice(i, i + 2));
  return (
    <View style={{ gap: 18 }}>
      {rows.map((row, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 12 }}>
          {row.map((r) => (
            <FoodTile key={r.id} r={r} onPress={() => onOpen(r.id)} extra={extra?.(r)} />
          ))}
          {row.length === 1 ? <View style={{ flex: 1 }} /> : null}
        </View>
      ))}
    </View>
  );
}
