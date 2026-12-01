import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { Screen } from '@/src/components/Screen';
import { Button, Card, Chip, Empty, Photo, Section, T } from '@/src/components/ui';
import { heroPhoto, isDraft, MODE_LABEL, Mode, REASONS } from '@/src/lib/recipes';
import { appScreenMetadata } from '@/src/seo/config';
import { useStore } from '@/src/state/store';
import { font, radius, usePalette } from '@/src/theme/tokens';

const MODES: Mode[] = ['sofra', 'fit', 'tatli'];
const TIMES = [
  { label: 'Süre fark etmez', v: 0 },
  { label: '15 dk', v: 15 },
  { label: '30 dk', v: 30 },
];

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function generateMetadata() {
  return appScreenMetadata('Bugün ne pişirsek?', 'Sofra: dolabındaki malzemelere, süreye ve hedefine göre yemek önerisi.');
}

export default function Today() {
  const p = usePalette();
  const router = useRouter();
  const s = useStore();
  const [skip, setSkip] = useState(0);

  const list = s.ranked;
  const pick = list.length ? list[skip % list.length] : null;
  const others = useMemo(() => list.filter((r) => r.id !== pick?.id).slice(0, 6), [list, pick?.id]);
  const low = s.pantry.filter((i) => i.stock_state === 'low').length;
  const plannedThisWeek = Object.keys(s.plan).length;

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <T v="label" color={p.accent}>
          Sofra
        </T>
        <T v="small" muted>
          {new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })}
        </T>
      </View>
      <T v="display" style={{ marginTop: 8 }}>
        Bugün ne{'\n'}pişirsek?
      </T>

      {/* Mod seçici */}
      <View style={{ flexDirection: 'row', backgroundColor: p.surfaceAlt, borderRadius: radius.pill, padding: 4, marginTop: 20 }}>
        {MODES.map((m) => {
          const on = s.mode === m;
          return (
            <Pressable key={m} onPress={() => { s.setMode(m); setSkip(0); }} accessibilityRole="button" accessibilityState={{ selected: on }} style={{ flex: 1, paddingVertical: 10, borderRadius: radius.pill, backgroundColor: on ? p.brand : 'transparent', alignItems: 'center' }}>
              <T v="small" color={on ? p.brandInk : p.ink} style={{ fontFamily: font.bold }}>
                {MODE_LABEL[m]}
              </T>
            </Pressable>
          );
        })}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginTop: 12 }}>
        {TIMES.map((t) => (
          <Chip key={t.v} label={t.label} icon={t.v ? 'time-outline' : undefined} selected={s.maxMinutes === t.v} onPress={() => { s.setMaxMinutes(t.v); setSkip(0); }} />
        ))}
      </ScrollView>

      {/* Ana öneri */}
      <View style={{ marginTop: 20 }}>
        {pick ? (
          <Card style={{ padding: 0, overflow: 'hidden' }}>
            <Pressable onPress={() => { s.seen(pick.id); router.push(`/recipe/${pick.id}`); }}>
              <Photo uri={heroPhoto(pick.id, 1000)} emoji={pick.emoji} emojiSize={96} round={0} style={{ height: 230 }} />
              <View style={{ position: 'absolute', left: 14, top: 14, flexDirection: 'row', gap: 6 }}>
                <Chip label={`${pick.mins} dk`} icon="time-outline" />
                {pick.fit ? <Chip label="Fit uyumlu" tone="ok" icon="leaf-outline" /> : null}
                {isDraft(pick.id) ? <Chip label="Taslak" tone="warn" /> : null}
              </View>
            </Pressable>
            <View style={{ padding: 18, gap: 10 }}>
              <T v="title">{pick.title}</T>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name="sparkles-outline" size={15} color={p.accent} />
                <T v="small" color={p.accent} style={{ fontFamily: font.bold }}>
                  {REASONS[pick.reasonCode] ?? REASONS.general}
                </T>
              </View>
              {pick.matchedCount > 0 ? (
                <T v="small" muted>
                  Uyumlu: {pick.matchedIngredients.join(', ')}
                  {pick.missing.length ? ` · Tamamlamak için gerekebilir: ${pick.missing.join(', ')}` : ''}
                </T>
              ) : (
                <T v="small" muted>
                  Dolabına bir şey eklediğinde öneri sana göre şekillenir.
                </T>
              )}
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
                <Button label="Tarife bak" icon="arrow-forward" style={{ flex: 1 }} onPress={() => { s.seen(pick.id); router.push(`/recipe/${pick.id}`); }} />
                <Button label="Başka fikir" kind="ghost" icon="shuffle" onPress={() => { s.rate(pick.id, 'not_helpful'); setSkip((n) => n + 1); }} />
              </View>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Button label="Planıma ekle" kind="ghost" icon="calendar-outline" style={{ flex: 1 }} onPress={() => { s.planDay(todayKey(), pick.id); router.push('/plan'); }} />
                <Button label="İşe yaradı" kind="ghost" icon="thumbs-up-outline" onPress={() => s.rate(pick.id, 'helpful')} />
              </View>
            </View>
          </Card>
        ) : (
          <Empty icon="restaurant-outline" title="Bu filtreyle tarif yok" text="Süre sınırını gevşetmeyi ya da başka bir mod seçmeyi dene." />
        )}
      </View>

      {/* Dolap özeti */}
      <Section title="Dolabın" action={s.pantry.length ? 'Düzenle' : undefined} onAction={() => router.push('/pantry')}>
        {s.pantry.length === 0 ? (
          <Empty icon="file-tray-stacked-outline" title="Dolabın boş" text="Malzeme eklersen öneriler sana göre şekillenir. Eklemediğin ürünü 'yok' saymayız.">
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
              <Button label="Malzeme ekle" icon="add" onPress={() => router.push('/pantry')} />
              <Button label="Örnek yükle" kind="ghost" onPress={s.loadDemoPantry} />
            </View>
          </Empty>
        ) : (
          <Card>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {s.pantry.slice(0, 10).map((i) => (
                <Chip key={i.id} label={i.display_name} tone={i.stock_state === 'low' ? 'warn' : i.stock_state === 'finished' ? 'neutral' : 'ok'} />
              ))}
            </View>
            <T v="small" muted style={{ marginTop: 12 }}>
              {s.pantry.length} ürün{low ? ` · ${low} tanesi azalıyor` : ''}
            </T>
          </Card>
        )}
      </Section>

      {others.length > 0 ? (
        <Section title="Diğer fikirler">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
            {others.map((r) => (
              <Card key={r.id} onPress={() => { s.seen(r.id); router.push(`/recipe/${r.id}`); }} style={{ width: 170, padding: 0, overflow: 'hidden' }}>
                <Photo uri={heroPhoto(r.id, 500)} emoji={r.emoji} round={0} style={{ height: 110 }} />
                <View style={{ padding: 12, gap: 4 }}>
                  <T v="small" style={{ fontFamily: font.bold }} numberOfLines={2}>
                    {r.title}
                  </T>
                  <T v="small" muted>
                    {r.mins} dk{r.matchedCount ? ` · ${r.matchedCount} uyumlu` : ''}
                  </T>
                </View>
              </Card>
            ))}
          </ScrollView>
        </Section>
      ) : null}

      <Section title="Bu hafta">
        <Card tone="brand" onPress={() => router.push('/plan')} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <T v="num" color={p.brandInk}>
            {plannedThisWeek}
          </T>
          <View style={{ flex: 1 }}>
            <T v="small" color={p.brandInk} style={{ fontFamily: font.bold }}>
              günün planı hazır
            </T>
            <T v="small" color={p.brandInk} style={{ opacity: 0.8 }}>
              Planına tarif ekle, alışveriş listen otomatik çıksın.
            </T>
          </View>
          <Ionicons name="arrow-forward" size={20} color={p.brandInk} />
        </Card>
      </Section>
    </Screen>
  );
}
