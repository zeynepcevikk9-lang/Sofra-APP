import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Screen } from '@/src/components/Screen';
import { Card, Empty, ScreenHead, T, WhiteButton } from '@/src/components/ui';
import { catalog, isDraft, kindLabel, normalize } from '@/src/lib/recipes';
import { appScreenMetadata } from '@/src/seo/config';
import { useStore } from '@/src/state/store';
import { font, usePalette } from '@/src/theme/tokens';

export function generateMetadata() {
  return appScreenMetadata('Planım', 'Haftalık yemek planı ve alışveriş adayları.');
}

type Tab = 'hafta' | 'ay' | 'gecmis';
type Recipe = { id: string; title: string; mins: number; emoji: string; tags: string[]; ingredients: string[] };

const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fromKey = (k: string) => new Date(`${k}T12:00:00`);
const weekdayUp = (d: Date) => d.toLocaleDateString('tr-TR', { weekday: 'long' }).toLocaleUpperCase('tr-TR');
const monthName = (d: Date) => d.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });

function weekOf(offset: number) {
  const now = new Date();
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7) + offset * 7);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d;
  });
}

export default function Plan() {
  const p = usePalette();
  const router = useRouter();
  const s = useStore();
  const [tab, setTab] = useState<Tab>('hafta');
  const [weekOffset, setWeekOffset] = useState(0);
  const [monthOffset, setMonthOffset] = useState(0);

  const byId = useMemo(() => new Map((catalog as Recipe[]).map((r) => [r.id, r])), []);
  const days = useMemo(() => weekOf(weekOffset), [weekOffset]);
  const suggestion = (s.ranked as Recipe[])[0];
  const todayK = key(new Date());

  const periodLabel = `${days[0].getDate()}–${days[6].getDate()} ${days[6].toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })}`;
  const monthRef = useMemo(() => {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() + monthOffset);
    return d;
  }, [monthOffset]);

  const planned = days.filter((d) => s.plan[key(d)]).length;

  // Alışveriş: bugünden itibaren planlanan tariflerin, dolapta aktif görünmeyen malzemeleri (miktar uydurulmaz).
  const shopping = useMemo(() => {
    const have = s.pantry.filter((i) => i.stock_state !== 'finished').map((i) => normalize(i.canonical_name));
    const out = new Map<string, string[]>();
    Object.entries(s.plan)
      .filter(([k]) => k >= todayK)
      .forEach(([, id]) => {
        const r = byId.get(id);
        r?.ingredients.forEach((ing) => {
          const n = normalize(ing);
          if (!have.some((h) => h.includes(n) || n.includes(h))) out.set(ing, [...(out.get(ing) ?? []), r.title]);
        });
      });
    return [...out.entries()];
  }, [s.plan, s.pantry, byId, todayK]);

  const menuLine = (id: string) => {
    const r = byId.get(id);
    if (!r) return null;
    return (
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 9, marginTop: 11 }}>
        <Text style={{ fontSize: 21, lineHeight: 24 }}>{r.emoji}</Text>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: font.heavy, fontSize: 13, color: p.ink }}>{r.title}{isDraft(r.id) ? ' · Taslak' : ''}</Text>
          <Text style={{ fontFamily: font.medium, fontSize: 10.5, color: p.inkMuted, marginTop: 2 }}>{r.mins} dk · {kindLabel(r.tags)}</Text>
        </View>
      </View>
    );
  };

  const dayCard = (d: Date) => {
    const k = key(d);
    const id = s.plan[k];
    if (id) {
      return (
        <Card key={k} style={{ borderRadius: 16, padding: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <T v="tiny" color={p.eyebrow} style={{ letterSpacing: 1, fontFamily: font.heavy }}>{weekdayUp(d)} · AKŞAM MENÜSÜ</T>
            <Pressable onPress={() => router.push(`/recipe/${id}`)} style={{ backgroundColor: p.brandSoft, borderRadius: 9, paddingHorizontal: 9, paddingVertical: 7 }}>
              <Text style={{ fontFamily: font.heavy, fontSize: 10.5, color: p.brandDark }}>Menüyü aç</Text>
            </Pressable>
          </View>
          {menuLine(id)}
          <Pressable onPress={() => s.planDay(k, null)} hitSlop={8} style={{ alignSelf: 'flex-start', marginTop: 10 }}>
            <Text style={{ fontFamily: font.heavy, fontSize: 10.5, color: p.inkMuted }}>Kaldır</Text>
          </Pressable>
        </Card>
      );
    }
    return (
      <Card key={k} tone="dashed" style={{ borderRadius: 16, padding: 14, backgroundColor: p.brandSoft }}>
        <T v="tiny" color={p.eyebrow} style={{ letterSpacing: 1, fontFamily: font.heavy }}>{weekdayUp(d)}</T>
        <T v="h3" style={{ marginTop: 6 }}>Bu günün sofrasını sen kur.</T>
        <T v="small" color={p.subtitle} style={{ marginVertical: 5 }}>Tek tarifle başlayabilir, istersen çorba veya tatlı ekleyebilirsin.</T>
        {suggestion ? <T v="tiny" color={p.inkMuted} style={{ fontFamily: font.medium, marginBottom: 8 }}>Sistem önerisi: {suggestion.title}</T> : null}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {suggestion ? <WhiteButton label="Öneriyi ekle ↗" onPress={() => s.planDay(k, suggestion.id)} /> : null}
          <WhiteButton label="Tariflerden seç" onPress={() => router.push('/recipes')} />
        </View>
      </Card>
    );
  };

  const entries = Object.entries(s.plan).sort((a, b) => a[0].localeCompare(b[0]));
  const monthKey = `${monthRef.getFullYear()}-${String(monthRef.getMonth() + 1).padStart(2, '0')}`;
  const monthEntries = entries.filter(([k]) => k.startsWith(monthKey));
  const pastEntries = entries.filter(([k]) => k < todayK).reverse();

  const listCard = ([k, id]: [string, string]) => (
    <Card key={k} style={{ borderRadius: 16, padding: 14 }}>
      <T v="tiny" color={p.eyebrow} style={{ letterSpacing: 1, fontFamily: font.heavy }}>{fromKey(k).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }).toLocaleUpperCase('tr-TR')} · {weekdayUp(fromKey(k))}</T>
      {menuLine(id)}
    </Card>
  );

  return (
    <Screen>
      <ScreenHead eyebrow="Biraz plan, bolca keyif" title="Planım" sub="Bugünü, bu haftayı ve daha önce kurduğun sofraları tek yerde gör." />

      <View style={{ flexDirection: 'row', gap: 6, padding: 4, backgroundColor: p.brandSoft, borderRadius: 13, marginBottom: 12 }}>
        {([['hafta', 'Hafta'], ['ay', 'Ay'], ['gecmis', 'Geçmiş']] as const).map(([k, label]) => (
          <Pressable key={k} onPress={() => setTab(k)} accessibilityRole="button" accessibilityState={{ selected: tab === k }} style={{ flex: 1, borderRadius: 10, paddingVertical: 9, alignItems: 'center', backgroundColor: tab === k ? p.surface : 'transparent' }}>
            <Text style={{ fontFamily: font.heavy, fontSize: 11, color: tab === k ? p.navActive : p.inkMuted }}>{label}</Text>
          </Pressable>
        ))}
      </View>

      {tab !== 'gecmis' ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 13 }}>
          <Pressable onPress={() => (tab === 'hafta' ? setWeekOffset((n) => n - 1) : setMonthOffset((n) => n - 1))} hitSlop={10} accessibilityLabel="Önceki">
            <Ionicons name="chevron-back" size={20} color={p.chipText} />
          </Pressable>
          <T v="small" style={{ fontFamily: font.heavy }}>{tab === 'hafta' ? periodLabel : monthName(monthRef)}</T>
          <Pressable onPress={() => (tab === 'hafta' ? setWeekOffset((n) => n + 1) : setMonthOffset((n) => n + 1))} hitSlop={10} accessibilityLabel="Sonraki">
            <Ionicons name="chevron-forward" size={20} color={p.chipText} />
          </Pressable>
        </View>
      ) : null}

      {tab === 'hafta' ? (
        <>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 15 }}>
            <Card style={{ flex: 1, padding: 12, borderRadius: 14 }}>
              <T v="tiny" color={p.eyebrow}>Bu haftanın planı</T>
              <T v="small" style={{ fontFamily: font.heavy, marginTop: 4 }}>{planned} sofra · {7 - planned} boş gün</T>
            </Card>
            <Card style={{ flex: 1, padding: 12, borderRadius: 14 }}>
              <T v="tiny" color={p.eyebrow}>Sofra Fit özeti</T>
              <T v="small" style={{ fontFamily: font.heavy, marginTop: 4 }}>Besin değeri doğrulanınca</T>
            </Card>
          </View>
          <View style={{ gap: 12 }}>{days.map(dayCard)}</View>
        </>
      ) : tab === 'ay' ? (
        monthEntries.length ? (
          <View style={{ gap: 12 }}>{monthEntries.map(listCard)}</View>
        ) : (
          <Empty icon="calendar-outline" title="Bu ay plan yok" text="Hafta sekmesinden günleri doldurunca burada görünür." />
        )
      ) : pastEntries.length ? (
        <View style={{ gap: 12 }}>{pastEntries.map(listCard)}</View>
      ) : (
        <Empty icon="time-outline" title="Geçmiş sofra yok" text="Planladığın günler geçtikçe burada birikir." />
      )}

      <Card tone="soft" style={{ marginTop: 18, borderRadius: 20, padding: 19 }}>
        <T v="h3" style={{ marginBottom: 6 }}>Alışveriş listem 🧺</T>
        {Object.keys(s.plan).length === 0 ? (
          <T v="small" color={p.subtitle} style={{ lineHeight: 19 }}>
            Planındaki menülere göre eksik malzemeleri burada görebilirsin. Stok durumu bilinmeyen ürünleri otomatik olarak “yok” saymayacağız.
          </T>
        ) : shopping.length === 0 ? (
          <T v="small" color={p.subtitle}>Planındaki tarifler için dolabın yeterli görünüyor. 🎉</T>
        ) : (
          <View style={{ gap: 2 }}>
            {shopping.map(([ing, from]) => {
              const done = !!s.checked[ing];
              return (
                <Pressable key={ing} onPress={() => s.toggleChecked(ing)} accessibilityRole="checkbox" accessibilityState={{ checked: done }} style={{ flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 9 }}>
                  <Ionicons name={done ? 'checkmark-circle' : 'ellipse-outline'} size={21} color={done ? p.ok : p.inkMuted} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontFamily: font.heavy, fontSize: 13, color: p.ink, textDecorationLine: done ? 'line-through' : 'none', opacity: done ? 0.5 : 1 }}>{ing.charAt(0).toLocaleUpperCase('tr-TR') + ing.slice(1)}</Text>
                    <Text style={{ fontFamily: font.medium, fontSize: 10.5, color: p.inkMuted }}>{[...new Set(from)].join(', ')}</Text>
                  </View>
                </Pressable>
              );
            })}
            <T v="tiny" color={p.inkMuted} style={{ fontFamily: font.medium, marginTop: 6 }}>Miktarlar tarife göre değişir; dolabındaki tam miktarı bilmediğimiz için tahmin yürütmüyoruz.</T>
          </View>
        )}
      </Card>
    </Screen>
  );
}
