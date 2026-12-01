import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { TileGrid } from '@/src/components/FoodTile';
import { Screen } from '@/src/components/Screen';
import { Button, Chip, Empty, ScreenHead, SearchRow, SectionRow, T } from '@/src/components/ui';
import { catalog, matchesRecipeSearch } from '@/src/lib/recipes';
import { appScreenMetadata } from '@/src/seo/config';
import { useStore } from '@/src/state/store';

export function generateMetadata() {
  return appScreenMetadata('Tarifler', 'Sofra tarif listesi: ada, malzemeye ya da süreye göre ara.');
}

const FILTERS = [
  { key: 'all', label: 'Hepsi' },
  { key: 'sofra', label: 'Sofra' },
  { key: 'fit', label: 'Fit' },
  { key: 'tatli', label: 'Tatlı' },
  { key: 'pratik', label: 'Pratik' },
  { key: 'corba', label: 'Çorba' },
  { key: 'kahvalti', label: 'Kahvaltı' },
  { key: 'sebze', label: 'Sebze' },
];
const PAGE = 24;

export default function Recipes() {
  const router = useRouter();
  const s = useStore();
  const params = useLocalSearchParams<{ q?: string }>();
  // Ana sayfadaki aramadan gelen ?q= değeri; kullanıcı yazarken yerel değer kazanır.
  const [typed, setTyped] = useState<string | null>(null);
  const q = typed ?? (typeof params.q === 'string' ? params.q : '');
  const setQ = (v: string) => setTyped(v);
  const [filter, setFilter] = useState('all');
  const [shown, setShown] = useState(PAGE);

  const results = useMemo(() => {
    const score = new Map((s.ranked as any[]).map((r) => [r.id, r.matchedCount as number]));
    return (catalog as any[])
      .filter((r) => (filter === 'all' ? true : r.tags.includes(filter)))
      .filter((r) => !q.trim() || matchesRecipeSearch(r, q))
      .sort((a, b) => (score.get(b.id) ?? 0) - (score.get(a.id) ?? 0));
  }, [q, filter, s.ranked]);

  const inPantry = (r: { id: string }) => {
    const n = (s.ranked as any[]).find((x) => x.id === r.id)?.matchedCount ?? 0;
    return n ? `${n} dolapta` : undefined;
  };

  return (
    <Screen>
      <ScreenHead eyebrow="Keşfetmenin tadı" title="Tarifler" sub="Tanıdık lezzetler ve yeni mutfaklar." />
      <SearchRow value={q} onChange={(v) => { setQ(v); setShown(PAGE); }} placeholder="Tarif veya malzeme ara..." label="Tarif ara" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 4 }}>
        {FILTERS.map((f) => (
          <Chip key={f.key} label={f.label} selected={filter === f.key} onPress={() => { setFilter(f.key); setShown(PAGE); }} />
        ))}
      </ScrollView>

      <SectionRow title={q.trim() ? `“${q.trim()}” sonuçları` : 'Seçtiklerimiz'} right={`${results.length} tarif`} />
      {results.length === 0 ? (
        <Empty icon="search-outline" title="Sonuç yok" text="Başka bir sözcük ya da filtre dene." />
      ) : (
        <>
          <TileGrid items={results.slice(0, shown)} onOpen={(id) => router.push(`/recipe/${id}`)} extra={inPantry} />
          {shown < results.length ? (
            <View style={{ marginTop: 20, alignItems: 'center' }}>
              <Button label={`Daha fazla göster (${results.length - shown})`} kind="ghost" onPress={() => setShown((n) => n + PAGE)} />
            </View>
          ) : null}
        </>
      )}
      <T v="tiny" color="#9A9F96" style={{ marginTop: 22, textAlign: 'center' }}>
        “Taslak” etiketli tarifler henüz pişirilip doğrulanmadı.
      </T>
    </Screen>
  );
}
