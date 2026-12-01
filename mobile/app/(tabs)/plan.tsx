import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { Screen } from '@/src/components/Screen';
import { Button, Card, Empty, Photo, Section, T } from '@/src/components/ui';
import { catalog, heroPhoto, normalize } from '@/src/lib/recipes';
import { appScreenMetadata } from '@/src/seo/config';
import { useStore } from '@/src/state/store';
import { font, radius, usePalette } from '@/src/theme/tokens';

const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function weekDays() {
  const now = new Date();
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d;
  });
}

export function generateMetadata() {
  return appScreenMetadata('Planım', 'Haftalık yemek planı ve alışveriş adayları.');
}

export default function Plan() {
  const p = usePalette();
  const router = useRouter();
  const s = useStore();
  const days = useMemo(() => weekDays(), []);
  const [sel, setSel] = useState(key(new Date()));
  const recipeId = s.plan[sel];
  const recipe = (catalog as any[]).find((r) => r.id === recipeId);
  const suggestion = s.ranked[0];

  // Alışveriş: plandaki tariflerin, dolapta aktif görünmeyen malzemeleri (miktar uydurulmaz).
  const shopping = useMemo(() => {
    const have = s.pantry.filter((i) => i.stock_state !== 'finished').map((i) => normalize(i.canonical_name));
    const set = new Map<string, string[]>();
    Object.values(s.plan).forEach((id) => {
      const r = (catalog as any[]).find((x) => x.id === id);
      r?.ingredients.forEach((ing: string) => {
        const n = normalize(ing);
        if (!have.some((h) => h.includes(n) || n.includes(h))) set.set(ing, [...(set.get(ing) ?? []), r.title]);
      });
    });
    return [...set.entries()];
  }, [s.plan, s.pantry]);

  return (
    <Screen>
      <T v="title">Planım</T>
      <T v="body" muted style={{ marginTop: 4 }}>
        Bu haftanın sofrasını kur. Öneri yalnızca başlangıç; karar senin.
      </T>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginTop: 18 }}>
        {days.map((d) => {
          const k = key(d);
          const on = k === sel;
          const has = !!s.plan[k];
          return (
            <Pressable key={k} onPress={() => setSel(k)} accessibilityRole="button" accessibilityState={{ selected: on }} style={{ width: 54, paddingVertical: 10, borderRadius: radius.lg, alignItems: 'center', backgroundColor: on ? p.brand : p.surface, borderWidth: 1, borderColor: on ? p.brand : p.line }}>
              <T v="label" color={on ? p.brandInk : p.inkMuted}>
                {d.toLocaleDateString('tr-TR', { weekday: 'short' })}
              </T>
              <T v="h2" color={on ? p.brandInk : p.ink}>
                {d.getDate()}
              </T>
              <View style={{ width: 6, height: 6, borderRadius: 3, marginTop: 4, backgroundColor: has ? (on ? p.butter : p.accent) : 'transparent' }} />
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={{ marginTop: 18 }}>
        {recipe ? (
          <Card style={{ padding: 0, overflow: 'hidden' }}>
            <Photo uri={heroPhoto(recipe.id, 900)} emoji={recipe.emoji} emojiSize={80} round={0} style={{ height: 170 }} />
            <View style={{ padding: 16, gap: 8 }}>
              <T v="label" color={p.accent}>
                Senin planın
              </T>
              <T v="title">{recipe.title}</T>
              <T v="small" muted>
                {recipe.mins} dk · {recipe.ingredients.join(', ')}
              </T>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
                <Button label="Tarife bak" style={{ flex: 1 }} onPress={() => router.push(`/recipe/${recipe.id}`)} />
                <Button label="Kaldır" kind="ghost" icon="trash-outline" onPress={() => s.planDay(sel, null)} />
              </View>
            </View>
          </Card>
        ) : (
          <Empty icon="calendar-outline" title="Boş gün" text="Bu gün için henüz bir şey seçmedin.">
            {suggestion ? (
              <View style={{ alignItems: 'center', gap: 8, marginTop: 8 }}>
                <T v="small" muted>
                  Sistem önerisi: {suggestion.title}
                </T>
                <Button label="Bunu ekle" icon="add" kind="accent" onPress={() => s.planDay(sel, suggestion.id)} />
              </View>
            ) : null}
            <Button label="Tariflerden seç" kind="ghost" onPress={() => router.push('/recipes')} style={{ marginTop: 6 }} />
          </Empty>
        )}
      </View>

      <Section title="Alışveriş adayları">
        {Object.keys(s.plan).length === 0 ? (
          <T v="body" muted>
            Plana tarif ekleyince eksik olabilecek malzemeler burada listelenir.
          </T>
        ) : shopping.length === 0 ? (
          <Card tone="alt">
            <T v="body">Planındaki tarifler için dolabın yeterli görünüyor. 🎉</T>
          </Card>
        ) : (
          <Card style={{ gap: 4, paddingVertical: 8 }}>
            {shopping.map(([ing, from]) => {
              const done = !!s.checked[ing];
              return (
                <Pressable key={ing} onPress={() => s.toggleChecked(ing)} accessibilityRole="checkbox" accessibilityState={{ checked: done }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 }}>
                  <Ionicons name={done ? 'checkmark-circle' : 'ellipse-outline'} size={22} color={done ? p.ok : p.inkMuted} />
                  <View style={{ flex: 1 }}>
                    <T v="body" style={{ fontFamily: font.semi, textDecorationLine: done ? 'line-through' : 'none', opacity: done ? 0.5 : 1 }}>
                      {ing.charAt(0).toLocaleUpperCase('tr-TR') + ing.slice(1)}
                    </T>
                    <T v="small" muted>
                      {[...new Set(from)].join(', ')}
                    </T>
                  </View>
                </Pressable>
              );
            })}
            <T v="small" muted style={{ marginTop: 6 }}>
              Miktarlar tarife göre değişir; dolabındaki tam miktarı bilmediğimiz için tahmin yürütmüyoruz.
            </T>
          </Card>
        )}
      </Section>
    </Screen>
  );
}
