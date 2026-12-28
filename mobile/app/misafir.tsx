import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { DishArt } from '@/src/components/DishArt';
import { AisleTitle, Field, Notice, Segmented, TextButton, Toast } from '@/src/components/parts';
import type { ToastState } from '@/src/components/parts';
import { Screen } from '@/src/components/Screen';
import { Sheet } from '@/src/components/Sheet';
import { StepList } from '@/src/components/SofraSaati';
import { BackLink, Button, Card, Chip, ScreenHead, SectionRow, Skeleton, Stepper, T } from '@/src/components/ui';
import { buildShoppingList, COURSES, GUEST_STYLES, guestMenu, guestOptions, guestSchedule, guestTimeline } from '@/src/engine';
import type { Course, GuestDishes, GuestStyle, ShoppingItem } from '@/src/engine';
import { capitalize, recipeById } from '@/src/lib/recipes';
import { appScreenMetadata } from '@/src/seo/config';
import { useStore } from '@/src/state/store';
import { font, usePalette } from '@/src/theme/tokens';

export function generateMetadata() {
  return appScreenMetadata('Misafir sofrası', 'Kişi sayısına göre sofra, alışveriş listesi ve hazırlık sırası.');
}

const TIMES = ['13:00', '18:00', '19:00', '20:00'];
const TIME = /^([01]?\d|2[0-3])[:.]([0-5]\d)$/;
const TABS = [{ value: 'menu', label: 'Sofra' }, { value: 'shop', label: 'Alışveriş' }, { value: 'plan', label: 'Hazırlık' }] as const;
const courseLabel = (key: Course) => COURSES.find((course) => course.key === key)!.label;

export default function Guests() {
  const { ready } = useStore();
  return ready ? (
    <GuestTable />
  ) : (
    <Screen>
      <ScreenHead title="Misafir sofrası" />
      <Skeleton heights={[220, 52, 80, 80]} />
    </Screen>
  );
}

function GuestTable() {
  const p = usePalette();
  const router = useRouter();
  const s = useStore();
  const [guests, setGuests] = useState(6);
  const [time, setTime] = useState('19:00');
  const [custom, setCustom] = useState(false);
  const [style, setStyle] = useState<GuestStyle>('klasik');
  const [seed, setSeed] = useState(0);
  const [dishes, setDishes] = useState<GuestDishes | null>(null);
  const [tab, setTab] = useState<'menu' | 'shop' | 'plan'>('menu');
  const [swap, setSwap] = useState<Course | null>(null);
  const [flipped, setFlipped] = useState<string[]>([]);
  const [toast, setToast] = useState<ToastState>(null);
  const hideToast = useCallback(() => setToast(null), []);

  const input = { ...s.menuContext, style, seed };
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const build = (nextStyle: GuestStyle, nextSeed: number) => {
    setStyle(nextStyle);
    setSeed(nextSeed);
    setDishes(guestMenu({ ...s.menuContext, style: nextStyle, seed: nextSeed }).dishes);
    setFlipped([]);
  };
  const served = COURSES.filter(({ key }) => dishes?.[key]);
  const absent = COURSES.filter(({ key }) => dishes && !dishes[key]);
  const shopping = useMemo(
    () => (dishes ? buildShoppingList({ recipes: s.recipes, plan: { sofra: { dishes: Object.values(dishes) } }, dateKeys: ['sofra'], pantry: s.pantry, people: guests }) : null),
    [dishes, s.recipes, s.pantry, guests],
  );
  const groups = shopping
    ? [...shopping.sections.map((section) => ({ label: section.label, items: section.items, on: true })), { label: 'Dolabında kayıtlı (miktarını kontrol et)', items: shopping.maybeHave, on: false }, { label: 'Evde muhtemelen var', items: shopping.staples, on: false }].filter((group) => group.items.length)
    : [];
  const isOn = (item: ShoppingItem, on: boolean) => on !== flipped.includes(item.name);
  const chosen = groups.flatMap((group) => group.items.filter((item) => isOn(item, group.on)));
  const steps = dishes ? guestTimeline(s.recipes, dishes, time, guests) : [];
  const flow = dishes ? guestSchedule(s.recipes, dishes, time) : null;

  const addToMarket = () => {
    const before = s.extras;
    for (const item of chosen) s.addExtra(item.name, `${item.amounts.join(' + ')} (misafir, ${guests} kişi)`);
    setToast({ text: `${chosen.length} ürün market listesine eklendi.`, action: 'Geri al', onAction: () => s.restoreExtras(before) });
  };
  const save = () => {
    if (!dishes) return;
    s.saveGathering({ guests, time, style, dishes });
    setToast({ text: 'Sofra kaydedildi. Aşağıda duruyor.' });
  };

  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <Screen>
        <BackLink label="Geri" onPress={goBack} />
        <ScreenHead eyebrow="Ağırlama" title="Misafir" accent="sofrası" sub="Kaç kişi, saat kaçta? Sofrayı, alışverişi ve hazırlık sırasını çıkaralım." />

        <Card style={{ gap: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <T style={{ fontFamily: font.semi }}>Kaç kişi?</T>
            <Stepper label="Kişi sayısı" value={guests} min={2} max={30} onChange={setGuests} />
          </View>
          <View style={{ gap: 8 }}>
            <T style={{ fontFamily: font.semi }}>Sofraya oturma saati</T>
            <View style={styles.wrap}>
              {TIMES.map((value) => (
                <Chip key={value} label={value} selected={!custom && time === value} onPress={() => (setCustom(false), setTime(value))} />
              ))}
              <Chip label="Başka" icon="time-outline" selected={custom} onPress={() => setCustom(true)} />
            </View>
            {custom ? <Field accessibilityLabel="Servis saati" value={time} onChangeText={setTime} placeholder="19:30" keyboardType="numbers-and-punctuation" hint={TIME.test(time.trim()) ? undefined : 'Saat:dakika olarak yaz, örneğin 19:30'} /> : null}
          </View>
          <View style={{ gap: 8 }}>
            <T style={{ fontFamily: font.semi }}>Nasıl bir sofra?</T>
            <View style={styles.wrap}>
              {GUEST_STYLES.map((item) => (
                <Chip key={item.key} label={item.label} selected={style === item.key} onPress={() => (dishes ? build(item.key, seed) : setStyle(item.key))} />
              ))}
            </View>
            <T v="small" muted>
              {GUEST_STYLES.find((item) => item.key === style)!.hint}
            </T>
          </View>
          {!dishes ? <Button label="Sofrayı kur" icon="sparkles-outline" onPress={() => build(style, seed)} /> : null}
        </Card>

        {s.prefs.allergies.length ? (
          <Notice icon="alert-circle-outline" tone="warm" style={{ marginTop: 12 }}>
            Alerji seçili olduğu için yalnız doğrulanmış tarif önerilir; henüz doğrulanmış tarif yok, bu yüzden sofra kurulamaz. Misafirinin alerjisi varsa mutlaka kendisine sor.
          </Notice>
        ) : (
          <T v="small" muted style={{ marginTop: 10 }}>
            {s.prefs.dislikes.length ? '“Sevmediklerim” uygulandı; bu alerji filtresi değildir. ' : ''}Misafirlerine alerjilerini sor.
          </T>
        )}

        {dishes && served.length ? (
          <>
            <View style={{ marginTop: 24 }}>
              <Segmented label="Bölüm" options={TABS} value={tab} onChange={setTab} />
            </View>

            {tab === 'menu' ? (
              <>
                {served.map(({ key, label }) => {
                  const recipe = recipeById(dishes[key]!)!;
                  return (
                    <View key={key} style={[styles.course, { backgroundColor: p.surface, borderColor: p.line }]}>
                      <Pressable onPress={() => router.push(`/recipe/${recipe.id}`)} accessibilityRole="link" style={({ pressed }) => [styles.courseMain, { opacity: pressed ? 0.7 : 1 }]}>
                        <DishArt recipe={recipe} size={58} style={styles.art} />
                        <View style={{ flex: 1 }}>
                          <T v="tiny" color={p.eyebrow}>
                            {label}
                          </T>
                          <T style={{ fontFamily: font.semi, lineHeight: 21 }}>{recipe.title}</T>
                          <T v="tiny" muted>
                            {recipe.mins} dk{recipe.draft ? ' · Taslak' : ''}
                          </T>
                        </View>
                      </Pressable>
                      <Pressable onPress={() => setSwap(key)} accessibilityRole="button" accessibilityLabel={`${label}: değiştir`} style={({ pressed }) => [styles.swap, { backgroundColor: p.brandSoft, opacity: pressed ? 0.6 : 1 }]}>
                        <Ionicons name="swap-horizontal" size={20} color={p.brandDark} />
                      </Pressable>
                    </View>
                  );
                })}
                {absent.length ? (
                  <T v="small" muted style={{ marginTop: 10 }}>
                    Uygun tarif bulamadığımız için boş: {absent.map((course) => course.label.toLocaleLowerCase('tr-TR')).join(', ')}.
                  </T>
                ) : null}
                <TextButton icon="refresh" label="Başka sofra öner" onPress={() => build(style, seed + 1)} style={{ alignSelf: 'center', marginTop: 6 }} />
              </>
            ) : null}

            {tab === 'shop' ? (
              <>
                <T v="small" muted style={{ marginTop: 10 }}>
                  Miktarlar {guests} kişiye oranlandı; yaklaşık. Almayacaklarının işaretini kaldır.
                </T>
                {groups.map((group) => (
                  <View key={group.label}>
                    <AisleTitle>{group.label}</AisleTitle>
                    {group.items.map((item) => {
                      const on = isOn(item, group.on);
                      return (
                        <Pressable key={item.name} onPress={() => setFlipped(flipped.includes(item.name) ? flipped.filter((name) => name !== item.name) : [...flipped, item.name])} accessibilityRole="checkbox" aria-checked={on} style={({ pressed }) => [styles.line, { borderBottomColor: p.line, opacity: pressed ? 0.6 : 1 }]}>
                          <Ionicons name={on ? 'checkbox' : 'square-outline'} size={22} color={on ? p.brand : p.inkMuted} />
                          <T style={{ flex: 1 }}>{capitalize(item.name)}</T>
                          <T v="small" muted style={{ maxWidth: '45%', textAlign: 'right' }}>
                            {item.amounts.join(' + ')}
                          </T>
                        </Pressable>
                      );
                    })}
                  </View>
                ))}
                <Button label={`${chosen.length} ürünü market listesine ekle`} icon="cart-outline" disabled={!chosen.length} onPress={addToMarket} style={{ marginTop: 18 }} />
              </>
            ) : null}

            {tab === 'plan' ? (
              <>
                <Notice icon="time-outline" style={{ marginTop: 12 }}>
                  Saatler yaklaşıktır: tarifler henüz taslak ve kalabalıkta süre uzayabilir. Kendine pay bırak.
                </Notice>
                {steps.length ? (
                  steps.map((step, i) => (
                    <View key={`${step.recipeId ?? step.title}-${i}`}>
                      {i === 0 || steps[i - 1].day !== step.day ? <AisleTitle>{step.day < 0 ? 'Bir gün önce' : 'Misafir günü'}</AisleTitle> : null}
                      <View style={[styles.step, { borderBottomColor: p.line }]}>
                        <T style={{ width: 52, fontFamily: font.bold, color: p.brandDark }}>{step.start || '•'}</T>
                        <View style={{ flex: 1 }}>
                          <T style={{ fontFamily: font.semi }}>{step.recipeId && step.start ? `${step.title}: başla` : step.title}</T>
                          <T v="small" muted>
                            {step.ready ? `${step.ready} gibi hazır olsun. ` : ''}
                            {step.note}
                          </T>
                        </View>
                      </View>
                    </View>
                  ))
                ) : (
                  <T muted style={{ marginTop: 12 }}>
                    Sırayı çıkarmak için geçerli bir saat gir (örneğin 19:30).
                  </T>
                )}
                {flow ? (
                  <>
                    <AisleTitle>Adım adım mutfak akışı</AisleTitle>
                    <T v="small" muted style={{ marginBottom: 6 }}>
                      Tek kişi pişiriyor diye sıraladık. Bir adıma dokununca pişirme ekranı açılır.
                    </T>
                    <StepList schedule={flow} now={null} onPress={(step) => router.push({ pathname: '/pisir', params: { id: step.recipeId, adim: String(step.index), people: String(Math.min(guests, 12)) } })} />
                  </>
                ) : null}
              </>
            ) : null}

            <Button label="Sofrayı kaydet" icon="bookmark-outline" kind="soft" onPress={save} style={{ marginTop: 24 }} />
          </>
        ) : null}

        {s.gatherings.length ? (
          <>
            <SectionRow title="Kayıtlı sofralar" />
            {s.gatherings.map((entry) => (
              <View key={entry.id} style={[styles.saved, { backgroundColor: p.surface, borderColor: p.line }]}>
                <Pressable
                  onPress={() => {
                    setGuests(entry.guests);
                    setTime(entry.time);
                    setCustom(!TIMES.includes(entry.time));
                    setStyle(entry.style);
                    setDishes(entry.dishes);
                    setFlipped([]);
                    setTab('menu');
                  }}
                  accessibilityRole="button"
                  style={({ pressed }) => ({ flex: 1, minHeight: 56, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
                  <T style={{ fontFamily: font.semi }}>
                    {entry.guests} kişi · {entry.time}
                  </T>
                  <T numberOfLines={1} v="small" muted>
                    {Object.values(entry.dishes).map((id) => recipeById(id)?.title).filter(Boolean).join(', ')}
                  </T>
                </Pressable>
                <Pressable
                  onPress={() => {
                    s.removeGathering(entry.id);
                    setToast({ text: 'Kayıtlı sofra silindi.', action: 'Geri al', onAction: () => s.saveGathering(entry) });
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`${entry.guests} kişilik ${entry.time} sofrasını sil`}
                  style={({ pressed }) => [styles.swap, { opacity: pressed ? 0.6 : 1 }]}>
                  <Ionicons name="trash-outline" size={20} color={p.danger} />
                </Pressable>
              </View>
            ))}
          </>
        ) : null}
      </Screen>
      <Toast toast={toast} onHide={hideToast} />
      <Sheet visible={!!swap} onClose={() => setSwap(null)} title={swap ? `${courseLabel(swap)} seç` : ''}>
        {swap && dishes
          ? guestOptions(input, dishes, swap, 8).map((recipe) => (
              <Pressable
                key={recipe.id}
                onPress={() => {
                  setDishes({ ...dishes, [swap]: recipe.id });
                  setFlipped([]);
                  setSwap(null);
                }}
                accessibilityRole="button"
                style={({ pressed }) => [styles.line, { borderBottomColor: p.line, opacity: pressed ? 0.6 : 1 }]}>
                <T style={{ fontSize: 24, lineHeight: 30 }}>{recipe.emoji}</T>
                <T style={{ flex: 1, fontFamily: font.semi }}>{recipe.title}</T>
                <T v="small" muted>
                  {recipe.mins} dk
                </T>
              </Pressable>
            ))
          : null}
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  course: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 18, borderWidth: 1, padding: 10, marginTop: 10 },
  courseMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 72 },
  art: { width: 72, height: 72, borderRadius: 14 },
  swap: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, borderBottomWidth: 1, paddingVertical: 6 },
  step: { flexDirection: 'row', gap: 12, paddingVertical: 12, borderBottomWidth: 1, minHeight: 56 },
  saved: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 18, borderWidth: 1, paddingLeft: 14, paddingRight: 8, marginTop: 10 },
});
