import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Screen } from '@/src/components/Screen';
import { Button, Card, Chip, Empty, Photo, Section, T } from '@/src/components/ui';
import { catalog, detailFor, heroPhoto, isDraft, scaleQuantity, stepPhoto } from '@/src/lib/recipes';
import { canonicalFor, isRecipeIndexable, robots, SITE_NAME } from '@/src/seo/config';
import { useStore } from '@/src/state/store';
import { font, usePalette } from '@/src/theme/tokens';

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Statik dışa aktarma: her tarif kendi adresinde gerçek bir HTML sayfası olur (/recipe/<id>).
export function generateStaticParams() {
  return (catalog as { id: string }[]).map((r) => ({ id: r.id }));
}

// İlk HTML'deki meta etiketleri. Varsayılan noindex; yalnızca beyaz listedeki doğrulanmış tarif indekslenir.
export function generateMetadata(_request: unknown, params: Record<string, string | string[]>): Metadata {
  const id = String(params.id ?? '');
  const r = (catalog as { id: string; title: string; mins: number; ingredients: string[] }[]).find((x) => x.id === id);
  if (!r) return { title: `Tarif bulunamadı · ${SITE_NAME}`, description: 'Bu tarif bulunamadı.', robots: robots(false) };
  const title = `${r.title} tarifi · ${SITE_NAME}`;
  const base = `${r.title}: ${r.mins} dakikalık tarif. Malzemeler: ${r.ingredients.slice(0, 5).join(', ')}.`;
  const description = isDraft(id) ? `${base} Taslak tarif; henüz pişirilip doğrulanmadı.` : base;
  const canonical = canonicalFor(`/recipe/${id}`);
  return {
    title,
    description,
    robots: robots(isRecipeIndexable(id)),
    alternates: canonical ? { canonical } : undefined,
    openGraph: { title, description, siteName: SITE_NAME, locale: 'tr_TR', type: 'article', url: canonical },
  };
}

export default function RecipeDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const p = usePalette();
  const router = useRouter();
  const s = useStore();
  const recipe: any = (catalog as any[]).find((r) => r.id === id);
  const detail = id ? detailFor(id) : undefined;
  const [servings, setServings] = useState(detail?.servings ?? 2);

  if (!recipe || !detail) {
    return (
      <Screen>
        <Empty icon="alert-circle-outline" title="Tarif bulunamadı" text="Bu bağlantı artık geçerli olmayabilir." />
      </Screen>
    );
  }

  const factor = servings / detail.servings;
  const ranked = s.ranked.find((r: any) => r.id === recipe.id);
  const have = new Set((ranked?.matchedIngredients ?? []) as string[]);
  const verified = recipe.safety?.verified === true;
  const allergens: string[] = recipe.safety?.allergens ?? [];

  return (
    <Screen padTop={false}>
      <Photo uri={heroPhoto(recipe.id, 1100)} emoji={recipe.emoji} emojiSize={120} round={0} style={{ height: 300, marginHorizontal: -20 }} />
      <View style={{ marginTop: -28, backgroundColor: p.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: 22 }}>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Chip label={`${recipe.mins} dk`} icon="time-outline" />
          {recipe.fit ? <Chip label="Fit uyumlu" tone="ok" icon="leaf-outline" /> : null}
          {recipe.tags.includes('tatli') ? <Chip label="Tatlı" tone="clay" /> : null}
          {isDraft(recipe.id) ? <Chip label="Taslak" tone="warn" icon="create-outline" /> : null}
        </View>
        <T v="title" style={{ marginTop: 12 }}>
          {recipe.title}
        </T>
        {isDraft(recipe.id) ? (
          <Card tone="terra" style={{ marginTop: 14, gap: 4 }}>
            <T v="small" style={{ fontFamily: font.bold }}>
              Bu tarif taslak
            </T>
            <T v="small" muted>
              Henüz pişirilip doğrulanmadı; miktar ve süreler değişebilir. Besin değeri ve alerjen bilgisi kaynaklı olarak doğrulanana kadar güvenli sayılmaz.
            </T>
          </Card>
        ) : null}

        <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
          <Button label="Bugüne ekle" icon="calendar-outline" style={{ flex: 1 }} onPress={() => { s.planDay(todayKey(), recipe.id); router.push('/plan'); }} />
          <Button label={s.saved.includes(recipe.id) ? '♥ Kayıtlı' : '♡ Kaydet'} kind="ghost" onPress={() => s.toggleSaved(recipe.id)} />
          <Button label="İşe yaradı" kind="ghost" icon="thumbs-up-outline" onPress={() => s.rate(recipe.id, 'helpful')} />
        </View>

        <Section title="Malzemeler">
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <T v="small" muted>
              Porsiyon
            </T>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <Pressable onPress={() => setServings((n) => Math.max(1, n - 1))} accessibilityLabel="Porsiyonu azalt" style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: p.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="remove" size={18} color={p.ink} />
              </Pressable>
              <T v="h2">{servings}</T>
              <Pressable onPress={() => setServings((n) => Math.min(12, n + 1))} accessibilityLabel="Porsiyonu artır" style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: p.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="add" size={18} color={p.ink} />
              </Pressable>
            </View>
          </View>
          <Card style={{ paddingVertical: 6 }}>
            {detail.ingredients.map(([qty, name], i) => {
              const owned = [...have].some((h) => name.toLocaleLowerCase('tr-TR').includes(h.toLocaleLowerCase('tr-TR')));
              return (
                <View key={name} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 11, borderTopWidth: i ? 1 : 0, borderTopColor: p.line, gap: 10 }}>
                  <Ionicons name={owned ? 'checkmark-circle' : 'ellipse-outline'} size={18} color={owned ? p.ok : p.line} />
                  <T v="body" style={{ flex: 1, fontFamily: font.semi }}>
                    {name.charAt(0).toLocaleUpperCase('tr-TR') + name.slice(1)}
                  </T>
                  <T v="body" muted>
                    {scaleQuantity(qty, factor)}
                  </T>
                </View>
              );
            })}
          </Card>
          {have.size > 0 ? (
            <T v="small" muted style={{ marginTop: 8 }}>
              Yeşil işaret dolabındaki malzemelerle uyumlu olanlar; “kesin var” anlamına gelmez.
            </T>
          ) : null}
        </Section>

        <Section title="Hazırlanışı">
          {detail.tip ? (
            <Card tone="soft" style={{ marginBottom: 14, flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
              <Ionicons name="bulb-outline" size={18} color={p.accent} style={{ marginTop: 2 }} />
              <T v="small" style={{ flex: 1 }}>
                {detail.tip}
              </T>
            </Card>
          ) : null}
          <View style={{ gap: 14 }}>
            {detail.instructions.map((text, i) => {
              const photo = stepPhoto(recipe.id, i + 1);
              return (
                <Card key={i} style={{ padding: 0, overflow: 'hidden' }}>
                  {photo ? <Photo uri={photo} round={0} style={{ height: 150 }} /> : null}
                  <View style={{ padding: 16, flexDirection: 'row', gap: 12 }}>
                    <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: p.brand, alignItems: 'center', justifyContent: 'center' }}>
                      <T v="small" color={p.brandInk} style={{ fontFamily: font.bold }}>
                        {i + 1}
                      </T>
                    </View>
                    <T v="body" style={{ flex: 1 }}>
                      {text}
                    </T>
                  </View>
                </Card>
              );
            })}
          </View>
        </Section>

        <Section title="Gıda güvenliği">
          <Card tone={verified ? 'soft' : 'terra'} style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Ionicons name={verified ? 'shield-checkmark' : 'alert-circle-outline'} size={20} color={verified ? p.ok : p.accent} />
              <T v="body" style={{ fontFamily: font.bold }}>
                {verified ? 'Kaynaklı doğrulama var' : 'Alerjen bilgisi henüz doğrulanmadı'}
              </T>
            </View>
            <T v="small" muted>
              {allergens.length ? `Beyan edilen: ${allergens.join(', ')}. ` : ''}
              Alerjin ya da çölyak varsa bu tarifi güvenli saymayız; doğrulanmamış içerik filtrelenir.
            </T>
          </Card>
        </Section>
      </View>
    </Screen>
  );
}
