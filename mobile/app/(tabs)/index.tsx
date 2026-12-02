import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { TileGrid } from '@/src/components/FoodTile';
import { Screen } from '@/src/components/Screen';
import { Button, Card, Chip, Eyebrow, Photo, SearchRow, SectionRow, T, WhiteButton } from '@/src/components/ui';
import { heroPhoto, isDraft, kindLabel, MODE_LABEL, Mode, REASONS } from '@/src/lib/recipes';
import { appScreenMetadata } from '@/src/seo/config';
import { useStore } from '@/src/state/store';
import { font, radius, usePalette } from '@/src/theme/tokens';

export function generateMetadata() {
  return appScreenMetadata('Bugün ne pişirsek?', 'Sofra: dolabındaki malzemelere, süreye ve hedefine göre yemek önerisi.');
}

type ChipKey = 'senin' | 'pratik' | 'dunya' | 'fit' | 'mevsim';
const CHIPS: { key: ChipKey; label: string }[] = [
  { key: 'senin', label: '✦ Senin için' },
  { key: 'pratik', label: '⚡ 30 dakikada' },
  { key: 'dunya', label: '🌍 Dünya mutfağı' },
  { key: 'fit', label: '🥬 Hafif' },
  { key: 'mevsim', label: '🌱 Mevsimlik' },
];
const MODES: Mode[] = ['sofra', 'fit', 'tatli'];

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function Home() {
  const p = usePalette();
  const router = useRouter();
  const s = useStore();
  const [q, setQ] = useState('');
  const [chip, setChip] = useState<ChipKey>('senin');
  const [skip, setSkip] = useState(0);

  const list = useMemo(() => {
    const all = s.ranked as any[];
    switch (chip) {
      case 'pratik':
        return all.filter((r) => r.mins <= 30);
      case 'dunya':
        return all.filter((r) => r.tags.includes('dunya'));
      case 'fit':
        return all.filter((r) => r.fit);
      case 'mevsim':
        return all.filter((r) => r.tags.includes('mevsim'));
      default:
        return all;
    }
  }, [s.ranked, chip]);

  const pick = list.length ? list[skip % list.length] : null;
  const more = useMemo(() => list.filter((r) => r.id !== pick?.id).slice(0, 4), [list, pick?.id]);
  const dessert = useMemo(() => (s.ranked as any[]).find((r) => r.tags.includes('tatli')) ?? null, [s.ranked]);

  const known = s.pantry.filter((i) => i.stock_state !== 'finished');
  const names = known.map((i) => i.display_name);
  const planned = Object.keys(s.plan).length;
  const open = (id: string) => {
    s.seen(id);
    router.push(`/recipe/${id}`);
  };

  const sentence = (n: string[]) => {
    const l = n.map((x, i) => (i === 0 ? x : x.toLocaleLowerCase('tr-TR')));
    return l.length <= 1 ? `${l[0]} var.` : `${l.slice(0, -1).join(', ')} ve ${l[l.length - 1]} var.`;
  };

  return (
    <Screen>
      <Eyebrow>Mutfağından güzel şeyler çıkar</Eyebrow>
      <T v="headline" style={{ marginBottom: 11 }}>
        Bugün ne{'\n'}
        <T v="headline" color={p.brand}>
          pişirsek?
        </T>
      </T>
      <T v="small" color={p.subtitle} style={{ lineHeight: 22, marginBottom: 24, maxWidth: 320 }}>
        Lezzetli bir fikir için uzağa bakma.{'\n'}İlham, tam da mutfağında.
      </T>

      <SearchRow
        value={q}
        onChange={setQ}
        placeholder="Tarif veya malzeme ara..."
        label="Tarif ara"
        onSubmit={() => router.push({ pathname: '/recipes', params: { q } })}
        onMic={() => router.push('/pantry')}
      />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 4 }} style={{ marginBottom: 14 }}>
        {CHIPS.map((c) => (
          <Chip key={c.key} label={c.label} selected={chip === c.key} onPress={() => { setChip(c.key); setSkip(0); }} />
        ))}
      </ScrollView>

      {/* Bugün sofrada ne olsun? */}
      <View style={{ marginTop: 10 }}>
        <T v="h2" style={{ marginBottom: 5 }}>
          Bugün sofrada ne olsun?
        </T>
        <T v="small" color={p.subtitle} style={{ marginBottom: 12 }}>
          İstersen tek tarif seç, istersen bütün sofrayı birlikte kuralım.
        </T>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[
            { icon: '🍽️', title: 'Tek tarif', sub: 'Canın ne çekiyorsa', href: '/recipes' as const },
            { icon: '📋', title: 'Menü oluştur', sub: 'Sofranı birlikte kur', href: '/plan' as const },
            { icon: '🗄️', title: 'Dolabımdan bul', sub: 'Elindekilerle başla', href: '/pantry' as const },
          ].map((c) => (
            <Pressable key={c.title} onPress={() => router.push(c.href)} accessibilityRole="button" style={{ flex: 1, minHeight: 82, borderWidth: 1, borderColor: p.line, backgroundColor: p.surface, borderRadius: 15, paddingVertical: 11, paddingHorizontal: 9 }}>
              <Text style={{ fontSize: 17, marginBottom: 5 }}>{c.icon}</Text>
              <Text style={{ fontFamily: font.heavy, fontSize: 11.5, color: p.ink }}>{c.title}</Text>
              <Text style={{ fontFamily: font.medium, fontSize: 9.5, color: p.inkMuted, marginTop: 3 }}>{c.sub}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Dolap durumu */}
      <Card tone="soft" style={{ marginTop: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingVertical: 14 }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          {known.length >= 2 ? (
            <>
              <T v="tiny" color={p.brand}>🗄️ Dolabında neler var?</T>
              <T v="h3" style={{ marginVertical: 6 }}>{sentence(names.slice(0, 4))}</T>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginBottom: 6 }}>
                {names.slice(0, 5).map((n) => (
                  <View key={n} style={{ borderRadius: 99, backgroundColor: p.surface, borderWidth: 1, borderColor: p.brandBorder, paddingHorizontal: 8, paddingVertical: 4 }}>
                    <Text style={{ fontFamily: font.heavy, fontSize: 10, color: p.chipText }}>{n}</Text>
                  </View>
                ))}
              </View>
              <T v="tiny" color={p.subtitle} style={{ fontFamily: font.medium }}>Bildiğimiz ürünlerle bir sofra kurabiliriz; eksikleri birlikte tamamlarız.</T>
            </>
          ) : known.length === 1 ? (
            <>
              <T v="tiny" color={p.brand}>🗄️ Dolabından küçük bir ipucu</T>
              <T v="h3" style={{ marginVertical: 6 }}>1 malzemeni biliyoruz.</T>
              <T v="tiny" color={p.subtitle} style={{ fontFamily: font.medium }}>Daha iyi öneri için biraz daha ekleyebilirsin; şart değil.</T>
            </>
          ) : (
            <>
              <T v="tiny" color={p.brand}>🗄️ Dolabını doldurmak şart değil</T>
              <T v="h3" style={{ marginVertical: 6 }}>Genel önerilerle başlayalım.</T>
              <T v="tiny" color={p.subtitle} style={{ fontFamily: font.medium }}>Süre ve moduna göre sana uygun sofralar bulalım. Eklemediğin ürünü “yok” saymayız.</T>
            </>
          )}
        </View>
        <Button label={known.length >= 2 ? 'Menü kur ↗' : known.length === 1 ? 'Hızlı ekle ↗' : 'Dolap ekle ↗'} onPress={() => router.push(known.length >= 2 ? '/plan' : '/pantry')} style={{ height: 38, paddingHorizontal: 12 }} />
      </Card>

      <SectionRow title="Bugünün ilhamı" right="Özenle seçildi" />
      {pick ? (
        <>
          <Pressable onPress={() => open(pick.id)} accessibilityRole="button" accessibilityLabel={`${pick.title} tarifini aç`} style={{ height: 227, borderRadius: 21, overflow: 'hidden' }}>
            <Photo uri={heroPhoto(pick.id, 1000)} emoji={pick.emoji} emojiSize={90} tint="warm" round={21} style={{ ...{ height: 227 } }} />
            <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.62)']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 150 }} />
            <View style={{ position: 'absolute', left: 16, right: 52, bottom: 14 }}>
              <View style={{ alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.8)', borderRadius: 40, paddingHorizontal: 10, paddingVertical: 6, marginBottom: 9 }}>
                <Text style={{ fontFamily: font.heavy, fontSize: 10.5, color: '#304D37' }}>✦ Bugünün tarifi{isDraft(pick.id) ? ' · Taslak' : ''}</Text>
              </View>
              <Text style={{ fontFamily: font.display, fontSize: 26, lineHeight: 28, letterSpacing: -0.8, color: '#FFFFFF', marginBottom: 6 }}>{pick.title}</Text>
              <Text style={{ fontFamily: font.medium, fontSize: 11.5, color: 'rgba(255,255,255,0.92)' }}>◷ {pick.mins} dk  ·  {kindLabel(pick.tags)}</Text>
              <Text style={{ fontFamily: font.medium, fontSize: 10.5, color: 'rgba(255,251,220,0.88)', marginTop: 5 }}>
                {REASONS[pick.reasonCode] ?? REASONS.general}
                {pick.matchedCount > 0 && pick.missing.length ? ` · ${pick.missing.length} malzeme gerekebilir` : ''}
              </Text>
            </View>
            <View style={{ position: 'absolute', right: 12, bottom: 12, width: 30, height: 30, borderRadius: 15, borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#fff', fontSize: 16 }}>↗</Text>
            </View>
          </Pressable>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
            <WhiteButton label="↻ Başka fikir" onPress={() => { s.rate(pick.id, 'not_helpful'); setSkip((n) => n + 1); }} />
            <WhiteButton label="👍 İşe yaradı" onPress={() => s.rate(pick.id, 'helpful')} />
            <WhiteButton label="＋ Planıma ekle" onPress={() => { s.planDay(todayKey(), pick.id); router.push('/plan'); }} />
          </View>
        </>
      ) : (
        <Card tone="soft"><T v="body" muted>Bu filtreyle tarif yok. Başka bir seçenek dene.</T></Card>
      )}

      {/* Plan özeti */}
      <Card onPress={() => router.push('/plan')} style={{ marginTop: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingVertical: 12 }}>
        <View style={{ flex: 1 }}>
          <T v="tiny" color={p.eyebrow}>Bu haftanın planı</T>
          <T v="small" style={{ fontFamily: font.heavy, marginVertical: 3 }}>{planned ? `${planned} gün planlandı.` : 'İlk sofranı birlikte kuralım.'}</T>
          <T v="tiny" color={p.inkMuted} style={{ fontFamily: font.medium }}>{planned ? 'Alışveriş adayların hazır.' : 'Henüz plan yok · 2 dakikada hazır'}</T>
        </View>
        <WhiteButton label="Planım ↗" onPress={() => router.push('/plan')} />
      </Card>

      {more.length > 0 ? (
        <>
          <SectionRow title="Bir de bunlara bak" right="Tüm tarifler →" onRight={() => router.push('/recipes')} />
          <TileGrid items={more} onOpen={open} />
        </>
      ) : null}

      {/* Tatlı keşfi */}
      {dessert ? (
        <Card tone="terra" style={{ marginTop: 24, borderRadius: 20, padding: 16 }}>
          <T v="label" color={p.accent} style={{ marginBottom: 6, letterSpacing: 1.2 }}>Tatlıya da yer var</T>
          <T v="h2" style={{ marginBottom: 4 }}>Bugünün tatlı keşfi</T>
          <T v="small" color={p.subtitle}>{dessert.title}{isDraft(dessert.id) ? ' · Taslak' : ''}</T>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
            <Pressable onPress={() => open(dessert.id)} style={{ flex: 1, backgroundColor: p.accent, borderRadius: 11, paddingVertical: 11, alignItems: 'center' }}>
              <Text style={{ fontFamily: font.heavy, fontSize: 11.5, color: '#fff' }}>Tarifi aç ↗</Text>
            </Pressable>
            <Pressable onPress={() => router.push('/fit')} style={{ flex: 1, backgroundColor: p.surface, borderRadius: 11, borderWidth: 1, borderColor: p.line, paddingVertical: 11, alignItems: 'center' }}>
              <Text style={{ fontFamily: font.heavy, fontSize: 11.5, color: p.chipText }}>Fit tarifleri ↗</Text>
            </Pressable>
          </View>
        </Card>
      ) : null}

      {/* Sofra modu */}
      <Card style={{ marginTop: 21, borderRadius: radius.lg }}>
        <T v="label" color={p.eyebrow} style={{ marginBottom: 4 }}>Sofra modu</T>
        <T v="small" color={p.subtitle} style={{ marginBottom: 10 }}>Nasıl ilerleyelim? Bunu istediğin zaman değiştirebilirsin.</T>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {MODES.map((m) => (
            <Chip key={m} label={`${m === 'sofra' ? '🍲' : m === 'fit' ? '🌿' : '🧁'} ${MODE_LABEL[m]}`} selected={s.mode === m} onPress={() => { s.setMode(m); setSkip(0); }} />
          ))}
        </View>
      </Card>
    </Screen>
  );
}
