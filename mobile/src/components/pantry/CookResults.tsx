import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { DishArt } from '@/src/components/DishArt';
import { Notice, TextButton } from '@/src/components/parts';
import { Button, Card, T } from '@/src/components/ui';
import { sameIngredient } from '@/src/engine';
import type { CookIdea, MenuContext } from '@/src/engine';
import { todayKey } from '@/src/lib/dates';
import { capitalize, recipeById } from '@/src/lib/recipes';
import { suggestPictured } from '@/src/lib/suggest';
import { useStore } from '@/src/state/store';
import { font, usePalette } from '@/src/theme/tokens';

type Ideas = { ready: CookIdea[]; almost: CookIdea[]; more: CookIdea[] };

export function CookResults({ ideas, picked, onRecipe, onAdd, onClear }: { ideas: Ideas; picked: string[]; onRecipe: (id: string) => void; onAdd: (name: string) => void; onClear: () => void }) {
  const s = useStore();
  const listed = (name: string) => s.extras.some((extra) => sameIngredient(extra.name, name));
  const none = !ideas.ready.length && !ideas.almost.length && !(picked.length && ideas.more.length);
  return (
    <View>
      {picked.length ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <T style={{ flex: 1, fontFamily: font.semi }}>Seçtiklerin: {picked.map(capitalize).join(', ')}</T>
          <TextButton label="Seçimi kaldır" onPress={onClear} />
        </View>
      ) : null}
      {s.prefs.allergies.length ? (
        <Notice icon="alert-circle-outline" tone="warm" style={{ marginTop: 8 }}>
          Alerji seçili olduğu için yalnız doğrulanmış tarif önerilir; henüz doğrulanmış tarif yok.
        </Notice>
      ) : none ? (
        <T muted style={{ marginTop: 8 }}>
          {picked.length ? 'Bu seçimle tarif bulamadık. Başka bir malzeme dene.' : 'Henüz yeterli eşleşme yok. Dolaba birkaç ana malzeme daha ekle.'}
        </T>
      ) : null}
      <Group title="Hemen yapılır" note="Yağ, baharat gibi temel şeyler evde sayıldı." list={ideas.ready} listed={listed} onRecipe={onRecipe} onAdd={onAdd} />
      <Group title="1–2 eksik" note="Eksik: dolabında kayıtlı olmayan. Evde varsa eklemene gerek yok." list={ideas.almost} listed={listed} onRecipe={onRecipe} onAdd={onAdd} />
      {picked.length ? <Group title="Biraz daha alışveriş" list={ideas.more} listed={listed} onRecipe={onRecipe} onAdd={onAdd} /> : null}
    </View>
  );
}

function Group({ title, note, list, listed, onRecipe, onAdd }: { title: string; note?: string; list: CookIdea[]; listed: (name: string) => boolean; onRecipe: (id: string) => void; onAdd: (name: string) => void }) {
  const p = usePalette();
  const [all, setAll] = useState(false);
  if (!list.length) return null;
  return (
    <View style={{ marginTop: 22 }}>
      <T v="h2" accessibilityRole="header">
        {title} <T v="h2" color={p.brand}>{list.length}</T>
      </T>
      {note ? (
        <T v="small" muted>
          {note}
        </T>
      ) : null}
      {list.slice(0, all ? 30 : 4).map(({ recipe, have, missing }) => (
        <View key={recipe.id} style={[styles.idea, { backgroundColor: p.surface, borderColor: p.line }]}>
          <Pressable onPress={() => onRecipe(recipe.id)} accessibilityRole="link" style={({ pressed }) => [styles.ideaMain, { opacity: pressed ? 0.7 : 1 }]}>
            <DishArt recipe={recipe} size={52} style={styles.art} />
            <View style={{ flex: 1 }}>
              <T style={{ fontFamily: font.semi, lineHeight: 21 }}>{recipe.title}</T>
              <T v="tiny" muted>
                {recipe.mins} dk{recipe.draft ? ' · Taslak' : ''}
              </T>
              <T numberOfLines={1} v="small" color={p.brandDark}>
                Dolabından: {have.join(', ')}
              </T>
            </View>
            <Ionicons name="chevron-forward" size={18} color={p.inkMuted} />
          </Pressable>
          {missing.length ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
              {missing.map((name) => {
                const on = listed(name);
                return (
                  <Pressable key={name} disabled={on} onPress={() => onAdd(name)} accessibilityRole="button" accessibilityLabel={on ? `${capitalize(name)} market listesinde` : `${capitalize(name)}: market listesine ekle`} style={({ pressed }) => [styles.missing, { backgroundColor: on ? p.brandSoft : p.accentSoft, opacity: pressed ? 0.6 : 1 }]}>
                    <Ionicons name={on ? 'checkmark' : 'cart-outline'} size={16} color={on ? p.brandDark : p.accentInk} />
                    <T style={{ fontFamily: font.semi, fontSize: 14, lineHeight: 18, color: on ? p.brandDark : p.accentInk }}>{on ? `${capitalize(name)} listede` : `${capitalize(name)} ekle`}</T>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
        </View>
      ))}
      {list.length > 4 ? <TextButton label={all ? 'Daha az göster' : `Tümünü göster (${Math.min(list.length, 30)})`} onPress={() => setAll(!all)} /> : null}
    </View>
  );
}

/** Motorun akşam menüsü önerisi; dolap ürünlerini öne çeker. Plana yalnız düğmeyle yazılır. */
export function PantryMenu({ context, onRecipe, onSaved }: { context: MenuContext; onRecipe: (id: string) => void; onSaved: (undo: () => void) => void }) {
  const s = useStore();
  const p = usePalette();
  const [seed, setSeed] = useState(0);
  const day = todayKey();
  const plan = { ...context.plan };
  delete plan[day];
  const found = suggestPictured({ ...context, plan, seed }, day);
  if (!found) return null;
  const current = s.plan[day];
  const same = current?.dishes.join() === found.menu.dishes.join();
  return (
    <Card tone="soft" style={{ marginTop: 16, gap: 8 }}>
      <T v="label" color={p.brandDark}>
        Bu akşam için menü
      </T>
      <T v="small">{found.reason.text}</T>
      {found.menu.dishes.map((id) => (
        <Pressable key={id} onPress={() => onRecipe(id)} accessibilityRole="link" style={({ pressed }) => [styles.dish, { backgroundColor: p.surface, opacity: pressed ? 0.7 : 1 }]}>
          <DishArt recipe={recipeById(id)!} size={40} style={styles.thumb} />
          <T style={{ flex: 1, fontFamily: font.semi, fontSize: 15, lineHeight: 20 }}>{recipeById(id)?.title}</T>
        </Pressable>
      ))}
      <Button
        label={same ? 'Bugünün planında' : current ? 'Bu akşamın menüsünü değiştir' : 'Bugünün planına koy'}
        disabled={same}
        onPress={() => {
          s.setMenu(day, found.menu);
          onSaved(() => s.setMenu(day, current ?? null));
        }}
      />
      <TextButton icon="refresh" label="Başka öner" onPress={() => setSeed(seed + 1)} style={{ alignSelf: 'center' }} />
    </Card>
  );
}

const styles = StyleSheet.create({
  idea: { borderRadius: 18, borderWidth: 1, padding: 10, marginTop: 10 },
  ideaMain: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64 },
  art: { width: 64, height: 64, borderRadius: 14 },
  missing: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, borderRadius: 22, paddingHorizontal: 14 },
  thumb: { width: 40, height: 40, borderRadius: 12 },
  dish: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6 },
});
