import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useContext, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { TileGrid } from '@/src/components/FoodTile';
import { Screen } from '@/src/components/Screen';
import { Card, Chip, ScreenHead, T, WhiteButton } from '@/src/components/ui';
import { catalog } from '@/src/lib/recipes';
import { appScreenMetadata } from '@/src/seo/config';
import { useStore } from '@/src/state/store';
import { ThemeContext, ThemePref } from '@/src/theme/ThemeContext';
import { font, usePalette } from '@/src/theme/tokens';

export function generateMetadata() {
  return appScreenMetadata('Profil', 'Tercihlerin ve kaydettiğin tarifler.');
}

const THEMES: { key: ThemePref; label: string }[] = [
  { key: 'system', label: 'Sistem' },
  { key: 'light', label: 'Açık' },
  { key: 'dark', label: 'Koyu' },
];

export default function Profile() {
  const p = usePalette();
  const router = useRouter();
  const s = useStore();
  const theme = useContext(ThemeContext);
  const [open, setOpen] = useState<'saved' | 'prefs' | null>(null);

  const saved = (catalog as { id: string; title: string; mins: number; emoji: string; tags: string[] }[]).filter((r) => s.saved.includes(r.id));

  const row = (k: 'saved' | 'prefs', label: string, count?: string) => (
    <Pressable onPress={() => setOpen(open === k ? null : k)} accessibilityRole="button" accessibilityState={{ expanded: open === k }} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: p.surface, borderWidth: 1, borderColor: p.line, borderRadius: 15, padding: 15 }}>
      <Text style={{ fontFamily: font.heavy, fontSize: 13.5, color: p.ink }}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {count ? <Text style={{ fontFamily: font.heavy, fontSize: 11, color: p.inkMuted }}>{count}</Text> : null}
        <Ionicons name={open === k ? 'chevron-down' : 'chevron-forward'} size={17} color={p.inkMuted} />
      </View>
    </Pressable>
  );

  return (
    <Screen>
      <ScreenHead eyebrow="Senin mutfağın" title="Profilim" sub="Tercihlerin, favorilerin ve üyelik bilgilerin." />

      <Card tone="soft" style={{ borderRadius: 20, padding: 19, marginBottom: 14 }}>
        <T v="h3" style={{ marginBottom: 6 }}>Merhaba, Sofra dostu 🌿</T>
        <T v="small" color={p.subtitle} style={{ lineHeight: 19 }}>
          Verilerin şimdilik yalnızca bu cihazda tutulur. Hesap kaydı, giriş ve abonelik sistemi henüz aktif değil.
        </T>
      </Card>

      <View style={{ gap: 10 }}>
        {row('saved', '♥ Kaydettiğim tarifler', String(saved.length))}
        {open === 'saved' ? (
          saved.length ? (
            <View style={{ paddingVertical: 6 }}>
              <TileGrid items={saved} onOpen={(id) => router.push(`/recipe/${id}`)} />
            </View>
          ) : (
            <T v="small" color={p.inkMuted} style={{ paddingHorizontal: 4 }}>Henüz kaydettiğin tarif yok. Tarif sayfasındaki ♥ ile kaydedebilirsin.</T>
          )
        ) : null}

        {row('prefs', '⚙ Tercihlerim')}
        {open === 'prefs' ? (
          <Card style={{ gap: 14 }}>
            <View>
              <T v="label" color={p.eyebrow} style={{ marginBottom: 8 }}>Tema</T>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {THEMES.map((t) => (
                  <Chip key={t.key} label={t.label} selected={(theme?.pref ?? 'system') === t.key} onPress={() => theme?.setPref(t.key)} />
                ))}
              </View>
            </View>
            <View>
              <T v="label" color={p.eyebrow} style={{ marginBottom: 8 }}>Cihazdaki veriler</T>
              <T v="tiny" color={p.inkMuted} style={{ fontFamily: font.medium, marginBottom: 8 }}>Dolap, plan ve tercihlerin bu cihazda saklanır. Silmek geri alınamaz.</T>
              <WhiteButton label="Dolabı temizle" onPress={s.clearPantry} />
            </View>
          </Card>
        ) : null}
      </View>

      <Card tone="terra" style={{ marginTop: 18, borderRadius: 20, padding: 19 }}>
        <T v="h3" style={{ marginBottom: 6 }}>Sofra Plus</T>
        <T v="small" color={p.subtitle} style={{ lineHeight: 19 }}>
          Ücretsiz deneyim değerli kalacak. Plus avantajları ve deneme süresi ayrı ve şeffaf sunulacak. Ödeme henüz bağlı değil.
        </T>
      </Card>
    </Screen>
  );
}
