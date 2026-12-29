import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SearchField } from '@/src/components/parts';
import { CuisineRail } from '@/src/components/CuisineRail';
import { CollectionBar } from '@/src/components/CollectionBar';
import { hasPhoto } from '@/src/components/DishArt';
import { RecipeCard } from '@/src/components/RecipeCard';
import { PhotoCard, Rail } from '@/src/components/Rail';
import { Emoji } from '@/src/components/Emoji';
import { Button, Chip, Empty, IconButton, T } from '@/src/components/ui';
import { allowedRecipes, cookFromPantry, searchRecipes } from '@/src/engine';
import type { Recipe } from '@/src/engine';
import { CUISINES, CuisineKey, inCuisine } from '@/src/lib/cuisine';
import { ROLE_EMOJI } from '@/src/lib/emoji';
import { appScreenMetadata } from '@/src/seo/config';
import { useStore } from '@/src/state/store';
import { font, usePalette } from '@/src/theme/tokens';
import type { TintKey } from '@/src/theme/tokens';

export function generateMetadata() {
  return appScreenMetadata('Tarifler', 'Ev yemekleri: ara, süreye ya da dolabına göre süz.');
}

type RoleKey = 'hepsi' | Recipe['role'];
const ROLES: { key: RoleKey; label: string }[] = [
  { key: 'hepsi', label: 'Hepsi' },
  { key: 'ana', label: 'Ana yemek' },
  { key: 'corba', label: 'Çorba' },
  { key: 'yan', label: 'Yanına' },
  { key: 'salata', label: 'Salata ve meze' },
  { key: 'kahvalti', label: 'Kahvaltı' },
  { key: 'tatli', label: 'Tatlı' },
  { key: 'icecek', label: 'İçecek' },
];
const FILTERS = [
  { key: 'dolap', label: 'Elindekilerle' },
  { key: 'hizli', label: '30 dk altı' },
  { key: 'fit', label: 'Fit' },
  { key: 'kayitli', label: 'Kaydettiklerim' },
  { key: 'benim', label: 'Kendi tariflerim' },
] as const;
type FilterKey = (typeof FILTERS)[number]['key'];
const ROLE_TINT: Record<RoleKey, TintKey> = { hepsi: 'leaf', ana: 'tomato', corba: 'cupboard', yan: 'fridge', salata: 'leaf', kahvalti: 'cupboard', tatli: 'freezer', icecek: 'fridge' };
type Row = { recipe: Recipe; note?: string };

export default function Recipes() {
  const p = usePalette();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { ready, prefs, pantry, saved, menuContext, recipes, collections, recent } = useStore();
  const params = useLocalSearchParams<{ q?: string; filtre?: string; liste?: string; mutfak?: string }>();
  const [cuisine, setCuisine] = useState<CuisineKey | null>(null);
  const [listId, setListId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [role, setRole] = useState<RoleKey>('hepsi');
  const [filters, setFilters] = useState<FilterKey[]>([]);

  // Adresteki ?q= ve ?filtre= uygulanır, sonra adresten silinir: aynı bağlantıya yeniden basınca yine çalışsın,
  // tariften geri dönünce de kullanıcının değiştirdiği arama ezilmesin.
  useFocusEffect(
    useCallback(() => {
      if (params.q === undefined && params.filtre === undefined && params.liste === undefined && params.mutfak === undefined) return;
      setCuisine(CUISINES.find((item) => item.key === params.mutfak)?.key ?? null);
      setListId(params.liste ? String(params.liste) : null);
      setRole('hepsi');
      setQuery(String(params.q ?? ''));
      setFilters(FILTERS.flatMap((filter) => (filter.key === params.filtre ? [filter.key] : [])));
      router.setParams({ q: undefined, filtre: undefined, liste: undefined, mutfak: undefined });
    }, [params.q, params.filtre, params.liste, params.mutfak, router]),
  );

  const allergic = ready && prefs.allergies.length > 0;
  // Kendi tarifleri listenin başında durur.
  const pool = useMemo(() => [...(allergic ? allowedRecipes(recipes, prefs) : recipes)].sort((a, b) => Number(!!b.own) - Number(!!a.own) || Number(hasPhoto(b.id)) - Number(hasPhoto(a.id))), [allergic, recipes, prefs]);
  const collection = collections.find((c) => c.id === listId);
  const byPantry = filters.includes('dolap');
  const rows = useMemo<Row[]>(() => {
    const inPool = new Set(pool.map((recipe) => recipe.id));
    const list: Row[] = byPantry
      ? cookFromPantry(menuContext, recipes.length)
          .filter((row) => inPool.has(row.recipe.id) && row.have.length)
          .map(({ recipe, missing }) => ({ recipe, note: missing.length ? `${missing.length} eksik` : 'Hepsi dolabında görünüyor' }))
      : pool.map((recipe) => ({ recipe }));
    const found = query.trim() ? searchRecipes(list.map((row) => row.recipe), query) : null;
    const rank = found && new Map(found.map((recipe, i) => [recipe.id, i]));
    const shown = list.filter(
      ({ recipe }) =>
        (!rank || rank.has(recipe.id)) &&
        (role === 'hepsi' || recipe.role === role) &&
        (!cuisine || inCuisine(recipe, cuisine)) &&
        (!filters.includes('hizli') || recipe.mins <= 30) &&
        (!filters.includes('fit') || recipe.fit) &&
        (!filters.includes('kayitli') || saved.includes(recipe.id)) &&
        (!filters.includes('benim') || recipe.own) &&
        (!collection || collection.recipeIds.includes(recipe.id)),
    );
    return rank && !byPantry ? shown.sort((a, b) => rank.get(a.recipe.id)! - rank.get(b.recipe.id)!) : shown;
  }, [pool, byPantry, menuContext, recipes, query, role, filters, saved, collection, cuisine]);

  const toggle = (key: FilterKey) => setFilters((now) => (now.includes(key) ? now.filter((x) => x !== key) : [...now, key]));
  const clear = () => {
    setQuery('');
    setRole('hepsi');
    setFilters([]);
    setListId(null);
    setCuisine(null);
  };
  const filtered = !!query.trim() || role !== 'hepsi' || filters.length > 0 || !!collection || !!cuisine;
  const lately = recent.flatMap((id) => pool.find((recipe) => recipe.id === id) ?? []);

  const header = (
    <View style={{ paddingBottom: 20 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
        <T v="title" accessibilityRole="header" style={{ flex: 1 }}>
          Tarifler
        </T>
        <IconButton icon="add" tone="soft" label="Kendi tarifini ekle" onPress={() => router.push('/tarif-yaz')} />
      </View>
      <SearchField value={query} onChangeText={setQuery} placeholder="Yemek ya da malzeme ara" returnKeyType="search" />
      <T v="h3" accessibilityRole="header" style={{ marginTop: 18, marginBottom: 8 }}>
        Dünya mutfağı
      </T>
      <CuisineRail recipes={pool} selected={cuisine} onSelect={(key) => setCuisine(cuisine === key ? null : key)} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }} accessibilityRole="tablist">
        {ROLES.map((item) => {
          const on = item.key === role;
          return (
            <Pressable key={item.key} onPress={() => setRole(item.key)} accessibilityRole="tab" aria-selected={on} style={styles.tab}>
              <View style={[styles.tile, { backgroundColor: p.tint[ROLE_TINT[item.key]].bg, borderColor: on ? p.brand : 'transparent' }]}>
                <Emoji size={28}>{ROLE_EMOJI[item.key]}</Emoji>
              </View>
              <T v="tiny" style={{ fontFamily: on ? font.bold : font.medium, color: on ? p.brand : p.ink, marginTop: 4, textAlign: 'center' }}>{item.label}</T>
            </Pressable>
          );
        })}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[styles.bleed, { marginTop: 6 }]} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
        {FILTERS.map((item) => (
          <Chip key={item.key} label={item.label} selected={filters.includes(item.key)} onPress={() => toggle(item.key)} />
        ))}
      </ScrollView>
      <CollectionBar selected={collection?.id ?? null} onSelect={setListId} />
      {!filtered && lately.length ? (
        <View style={{ marginTop: 20 }}>
          <T v="h3" accessibilityRole="header" style={{ marginBottom: 10 }}>
            Son baktıkların
          </T>
          <Rail>
            {lately.map((recipe) => (
              <PhotoCard key={recipe.id} recipe={recipe} />
            ))}
          </Rail>
        </View>
      ) : null}
      {rows.length ? (
        <T style={{ fontSize: 14, lineHeight: 20, color: p.inkMuted, marginTop: 14 }}>
          {rows.length} tarif · “Taslak” olanlar henüz denenmedi.
        </T>
      ) : null}
    </View>
  );

  const empty = allergic && !pool.length ? (
    <Empty
      icon="shield-outline"
      title="Şimdilik önerebileceğimiz tarif yok"
      text="Alerji seçiliyken yalnız malzemesi ve üretim bilgisi doğrulanmış tarifler gösterilir; henüz yok.">
      <Button label="Alerji seçimine bak" kind="ghost" onPress={() => router.push('/profil')} />
    </Empty>
  ) : byPantry && ready && !pantry.some((item) => item.state !== 'finished') ? (
    <Empty icon="file-tray-stacked-outline" title="Dolabın henüz boş" text="Evde olan birkaç şeyi ekle, onlarla ne pişeceğini gösterelim.">
      <Button label="Dolaba ekle" onPress={() => router.push('/dolap')} />
    </Empty>
  ) : collection && !collection.recipeIds.length ? (
    <Empty icon="albums-outline" title="Bu liste boş" text="Bir tarifin sayfasında “Koleksiyon”a dokunup bu listeyi seç." />
  ) : filters.includes('benim') && !recipes.some((recipe) => recipe.own) ? (
    <Empty icon="create-outline" title="Henüz kendi tarifin yok" text="Elinle yaz ya da bir tarif metnini yapıştır; planda, market listesinde ve pişirme ekranında çalışır.">
      <Button label="Kendi tarifini ekle" onPress={() => router.push('/tarif-yaz')} />
    </Empty>
  ) : filters.includes('kayitli') && !saved.length ? (
    <Empty icon="heart-outline" title="Kaydettiğin tarif yok" text="Beğendiğin tarifin sayfasındaki kalbe dokun, burada birikir.">
      <Button label="Bütün tarifler" kind="ghost" onPress={clear} />
    </Empty>
  ) : (
    <Empty icon="search-outline" title="Buna uyan tarif yok" text="Aramayı kısaltmayı ya da süzgeçlerden birini kaldırmayı dene.">
      {filtered ? <Button label="Süzgeçleri temizle" kind="ghost" onPress={clear} /> : null}
    </Empty>
  );

  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <FlatList
        data={rows}
        keyExtractor={(row) => row.recipe.id}
        numColumns={2}
        renderItem={({ item }) => (
          <View style={{ width: '50%', paddingHorizontal: 7 }}>
            <RecipeCard recipe={item.recipe} note={item.note} showKcal={ready && prefs.fitOn} saved={saved.includes(item.recipe.id)} />
          </View>
        )}
        extraData={saved}
        columnWrapperStyle={{ marginHorizontal: -7, marginBottom: 24 }}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        initialNumToRender={12}
        maxToRenderPerBatch={12}
        windowSize={7}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 20, paddingTop: insets.top + 16, paddingBottom: 40 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bleed: { marginHorizontal: -20, marginTop: 10, flexGrow: 0 },
  tab: { minHeight: 44, width: 68, alignItems: 'center' },
  tile: { width: 60, height: 56, borderRadius: 18, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
