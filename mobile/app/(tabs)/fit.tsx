import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { TextInput, View } from 'react-native';

import { recommend } from '@/src/engine/algorithm';
import { Screen } from '@/src/components/Screen';
import { Card, Chip, Empty, Photo, Section, T } from '@/src/components/ui';
import { heroPhoto } from '@/src/lib/recipes';
import { appScreenMetadata } from '@/src/seo/config';
import { useStore } from '@/src/state/store';
import { font, radius, usePalette } from '@/src/theme/tokens';

const GOALS = [
  { key: 'balanced', label: 'Dengede kal' },
  { key: 'lose', label: 'Kilo ver' },
  { key: 'gain', label: 'Kilo al' },
] as const;
const ACTIVITY = [
  { v: 1.2, label: 'Az hareketli' },
  { v: 1.375, label: 'Hafif' },
  { v: 1.55, label: 'Orta' },
  { v: 1.725, label: 'Çok hareketli' },
];
const GENDERS = [
  { key: 'female', label: 'Kadın' },
  { key: 'male', label: 'Erkek' },
  { key: 'unspecified', label: 'Belirtmem' },
];

export function generateMetadata() {
  return appScreenMetadata('Sofra Fit', 'Hedefine uygun tarif fikirleri ve yaklaşık günlük hedef.');
}

export default function Fit() {
  const p = usePalette();
  const router = useRouter();
  const s = useStore();
  const t = s.fitTarget;
  const picks = useMemo(() => recommend({ mode: 'fit', inventory: s.pantry, fitGoal: s.fit.goal }).slice(0, 4), [s.pantry, s.fit.goal]);

  const field = { fontFamily: font.bold, fontSize: 18, color: p.ink, backgroundColor: p.surface, borderWidth: 1, borderColor: p.line, borderRadius: radius.md, paddingHorizontal: 14, height: 48, textAlign: 'center' as const, outlineStyle: 'none' as any };
  const num = (v: string) => v.replace(/[^0-9.]/g, '');

  return (
    <Screen>
      <T v="title">Sofra Fit</T>
      <T v="body" muted style={{ marginTop: 4 }}>
        Hedefine uygun, daha hafif ya da doyurucu fikirler. Antrenman takibi yok; odak tarif.
      </T>

      <Section title="Hedefin">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {GOALS.map((g) => (
            <Chip key={g.key} label={g.label} selected={s.fit.goal === g.key} onPress={() => s.setFit({ goal: g.key })} />
          ))}
        </View>
      </Section>

      <Section title="Profilin">
        <Card style={{ gap: 14 }}>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {[
              { k: 'age', l: 'Yaş', v: s.fit.age },
              { k: 'heightCm', l: 'Boy (cm)', v: s.fit.heightCm },
              { k: 'weightKg', l: 'Kilo (kg)', v: s.fit.weightKg },
            ].map((f) => (
              <View key={f.k} style={{ flex: 1, gap: 6 }}>
                <T v="label" muted>
                  {f.l}
                </T>
                <TextInput value={f.v} onChangeText={(x) => s.setFit({ [f.k]: num(x) } as any)} keyboardType="numeric" accessibilityLabel={f.l} placeholder="—" placeholderTextColor={p.inkMuted} style={field} />
              </View>
            ))}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {GENDERS.map((g) => (
              <Chip key={g.key} label={g.label} selected={s.fit.gender === g.key} onPress={() => s.setFit({ gender: g.key })} />
            ))}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {ACTIVITY.map((a) => (
              <Chip key={a.v} label={a.label} selected={s.fit.activityFactor === a.v} onPress={() => s.setFit({ activityFactor: a.v })} />
            ))}
          </View>
        </Card>
      </Section>

      <Section title="Yaklaşık günlük hedef">
        {t.ready ? (
          <Card tone="brand" style={{ gap: 14 }}>
            <View style={{ flexDirection: 'row', gap: 24 }}>
              <View>
                <T v="num" color={p.brandInk}>
                  {t.targetKcal}
                </T>
                <T v="label" color={p.brandInk} style={{ opacity: 0.8 }}>
                  kcal
                </T>
              </View>
              <View>
                <T v="num" color={p.brandInk}>
                  {t.proteinTargetG}
                </T>
                <T v="label" color={p.brandInk} style={{ opacity: 0.8 }}>
                  g protein
                </T>
              </View>
            </View>
            <T v="small" color={p.brandInk} style={{ opacity: 0.85 }}>
              {t.warning}
            </T>
          </Card>
        ) : (
          <Empty icon="leaf-outline" title="Hedef için üç bilgi yeter" text="Yaş, boy ve kiloyu girince yaklaşık hedefini hesaplarız. Bu tıbbi bir değerlendirme değildir." />
        )}
      </Section>

      <Section title="Hedefine uygun fikirler">
        <View style={{ gap: 12 }}>
          {picks.map((r: any) => (
            <Card key={r.id} onPress={() => router.push(`/recipe/${r.id}`)} style={{ padding: 0, overflow: 'hidden', flexDirection: 'row' }}>
              <Photo uri={heroPhoto(r.id, 400)} emoji={r.emoji} round={0} style={{ width: 100 }} />
              <View style={{ flex: 1, padding: 14, gap: 6 }}>
                <T v="h2" numberOfLines={2}>
                  {r.title}
                </T>
                <T v="small" muted>
                  {r.mins} dk
                </T>
                <T v="small" muted>
                  Besin değeri doğrulanınca gösterilir.
                </T>
              </View>
            </Card>
          ))}
        </View>
      </Section>
    </Screen>
  );
}
