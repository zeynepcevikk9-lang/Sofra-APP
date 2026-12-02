import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Text, TextInput, View } from 'react-native';

import { recommend } from '@/src/engine/algorithm';
import { TileGrid } from '@/src/components/FoodTile';
import { Screen } from '@/src/components/Screen';
import { BackLink, Button, Card, Chip, Empty, ScreenHead, SectionRow, T } from '@/src/components/ui';
import { appScreenMetadata } from '@/src/seo/config';
import { useStore } from '@/src/state/store';
import { font, usePalette } from '@/src/theme/tokens';

export function generateMetadata() {
  return appScreenMetadata('Sofra Fit', 'Hedefine uygun tarif fikirleri ve yaklaşık günlük hedef.');
}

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

export default function Fit() {
  const p = usePalette();
  const router = useRouter();
  const s = useStore();
  const t = s.fitTarget;
  const picks = useMemo(() => recommend({ mode: 'fit', inventory: s.pantry, fitGoal: s.fit.goal }).slice(0, 6), [s.pantry, s.fit.goal]);

  const field = { fontFamily: font.heavy, fontSize: 17, color: p.ink, backgroundColor: p.surface, borderWidth: 1, borderColor: p.line, borderRadius: 12, paddingHorizontal: 12, height: 46, textAlign: 'center' as const, outlineStyle: 'none' as never };
  const num = (v: string) => v.replace(/[^0-9.]/g, '');

  return (
    <Screen>
      <BackLink label="Ana sayfa" onPress={() => router.push('/')} />
      <ScreenHead eyebrow="Sofra'nın dengeli hâli" title="Sofra" accent="Fit" sub="Hedeflerine uygun tariflerle daha kolay plan yap. Antrenman takibi yok; odak tarif." />

      <Card tone="soft" style={{ borderRadius: 20, padding: 18, marginBottom: 14 }}>
        <T v="h3" style={{ marginBottom: 6 }}>Lezzet yerinde. Denge yanında.</T>
        <T v="small" color={p.subtitle} style={{ lineHeight: 19 }}>
          Kalori ve makro değerleri, tariflerin besin verisi kaynaklı olarak doğrulandığında gösterilir. Şimdilik hedefine uygun fikirleri ve yaklaşık günlük hedefini görebilirsin.
        </T>
      </Card>

      <SectionRow title="Hedefin" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {GOALS.map((g) => (
          <Chip key={g.key} label={g.label} selected={s.fit.goal === g.key} onPress={() => s.setFit({ goal: g.key })} />
        ))}
      </View>

      <SectionRow title="Profilin" />
      <Card style={{ gap: 14, borderRadius: 18 }}>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {[
            { k: 'age', l: 'Yaş', v: s.fit.age },
            { k: 'heightCm', l: 'Boy (cm)', v: s.fit.heightCm },
            { k: 'weightKg', l: 'Kilo (kg)', v: s.fit.weightKg },
          ].map((f) => (
            <View key={f.k} style={{ flex: 1, gap: 6 }}>
              <T v="label" color={p.eyebrow} style={{ letterSpacing: 1 }}>{f.l}</T>
              <TextInput value={f.v} onChangeText={(x) => s.setFit({ [f.k]: num(x) } as never)} keyboardType="numeric" accessibilityLabel={f.l} placeholder="—" placeholderTextColor={p.eyebrow} style={field} />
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

      <SectionRow title="Yaklaşık günlük hedef" />
      {t.ready ? (
        <View style={{ backgroundColor: p.brand, borderRadius: 18, padding: 18, gap: 12 }}>
          <View style={{ flexDirection: 'row', gap: 28 }}>
            <View>
              <T v="num" color={p.brandInk}>{t.targetKcal}</T>
              <T v="label" color={p.brandInk} style={{ opacity: 0.8 }}>kcal</T>
            </View>
            <View>
              <T v="num" color={p.brandInk}>{t.proteinTargetG}</T>
              <T v="label" color={p.brandInk} style={{ opacity: 0.8 }}>g protein</T>
            </View>
          </View>
          <Text style={{ fontFamily: font.medium, fontSize: 11.5, lineHeight: 17, color: p.brandInk, opacity: 0.88 }}>{t.warning}</Text>
        </View>
      ) : (
        <Empty icon="leaf-outline" title="Hedef için üç bilgi yeter" text="Yaş, boy ve kiloyu girince yaklaşık hedefini hesaplarız. Bu tıbbi bir değerlendirme değildir." />
      )}

      <SectionRow title="Hedefine uygun fikirler" right="Tüm tarifler →" onRight={() => router.push('/recipes')} />
      <TileGrid items={picks as never[]} onOpen={(id) => router.push(`/recipe/${id}`)} />
      <T v="tiny" color={p.inkMuted} style={{ marginTop: 14, fontFamily: font.medium }}>
        “Fit uyumlu” işareti şimdilik yazarın değerlendirmesidir; besin değeri doğrulanınca sayıyla desteklenecek.
      </T>
      <View style={{ marginTop: 16 }}>
        <Button label="Tarifleri keşfet →" kind="ghost" onPress={() => router.push('/recipes')} />
      </View>
    </Screen>
  );
}
