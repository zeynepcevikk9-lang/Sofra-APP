import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { TextInput, View } from 'react-native';

import { Screen } from '@/src/components/Screen';
import { Card, Chip, Empty, Photo, T } from '@/src/components/ui';
import { catalog, heroPhoto, isDraft, matchesRecipeSearch } from '@/src/lib/recipes';
import { appScreenMetadata } from '@/src/seo/config';
import { useStore } from '@/src/state/store';
import { font, radius, usePalette } from '@/src/theme/tokens';

const FILTERS = [
  { key: 'all', label: 'Hepsi' },
  { key: 'sofra', label: 'Sofra' },
  { key: 'fit', label: 'Fit' },
  { key: 'tatli', label: 'Tatlı' },
  { key: 'pratik', label: 'Pratik' },
];

export function generateMetadata() {
  return appScreenMetadata('Tarifler', 'Sofra tarif listesi: ada, malzemeye ya da süreye göre ara.');
}

export default function Recipes() {
  const p = usePalette();
  const router = useRouter();
  const s = useStore();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');

  const results = useMemo(() => {
    const score = new Map(s.ranked.map((r: any) => [r.id, r.matchedCount as number]));
    return (catalog as any[])
      .filter((r) => (filter === 'all' ? true : r.tags.includes(filter)))
      .filter((r) => !q.trim() || matchesRecipeSearch(r, q))
      .sort((a, b) => (score.get(b.id) ?? 0) - (score.get(a.id) ?? 0));
  }, [q, filter, s.ranked]);

  return (
    <Screen>
      <T v="title">Tarifler</T>
      <T v="body" muted style={{ marginTop: 4 }}>
        Ada, malzemeye ya da süreye göre ara.
      </T>
      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: p.surface, borderWidth: 1, borderColor: p.line, borderRadius: radius.pill, paddingHorizontal: 16, height: 50, marginTop: 16 }}>
        <Ionicons name="search" size={18} color={p.inkMuted} />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="örn. domates, pasta, tomato"
          placeholderTextColor={p.inkMuted}
          accessibilityLabel="Tarif ara"
          style={{ flex: 1, marginLeft: 10, fontFamily: font.medium, fontSize: 15, color: p.ink, outlineStyle: 'none' as any }}
        />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
        {FILTERS.map((f) => (
          <Chip key={f.key} label={f.label} selected={filter === f.key} onPress={() => setFilter(f.key)} />
        ))}
      </View>

      <View style={{ gap: 14, marginTop: 18 }}>
        {results.length === 0 ? (
          <Empty icon="search-outline" title="Sonuç yok" text="Başka bir sözcük ya da filtre dene." />
        ) : (
          results.map((r) => {
            const inPantry = s.ranked.find((x: any) => x.id === r.id)?.matchedCount ?? 0;
            return (
              <Card key={r.id} onPress={() => router.push(`/recipe/${r.id}`)} style={{ padding: 0, overflow: 'hidden', flexDirection: 'row' }}>
                <Photo uri={heroPhoto(r.id, 400)} emoji={r.emoji} round={0} style={{ width: 118 }} />
                <View style={{ flex: 1, padding: 14, gap: 6 }}>
                  <T v="h2" numberOfLines={2}>
                    {r.title}
                  </T>
                  <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                    <Chip label={`${r.mins} dk`} icon="time-outline" />
                    {r.fit ? <Chip label="Fit" tone="ok" /> : null}
                    {isDraft(r.id) ? <Chip label="Taslak" tone="warn" /> : null}
                    {inPantry ? <Chip label={`${inPantry} dolapta`} tone="accent" /> : null}
                  </View>
                  <T v="small" muted numberOfLines={1}>
                    {r.ingredients.join(' · ')}
                  </T>
                </View>
              </Card>
            );
          })
        )}
      </View>
    </Screen>
  );
}
