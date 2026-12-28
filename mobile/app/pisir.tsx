import { Ionicons } from '@expo/vector-icons';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, Pressable, ScrollView, ScrollViewInstance, TextInput, Vibration, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DishArt } from '@/src/components/DishArt';
import { AllergyWarning, DishRow, menuRecipes } from '@/src/components/MenuCard';
import { Screen } from '@/src/components/Screen';
import { Sheet } from '@/src/components/Sheet';
import { Button, Empty, IconButton, IconName, selectedProps, Skeleton, Stepper, T } from '@/src/components/ui';
import { scaleQuantity, stepTimers } from '@/src/engine';
import type { Recipe } from '@/src/engine';
import { todayKey } from '@/src/lib/dates';
import { capitalize, recipeById } from '@/src/lib/recipes';
import { appScreenMetadata } from '@/src/seo/config';
import { CookLog, useStore } from '@/src/state/store';
import { font, radius, usePalette } from '@/src/theme/tokens';

export function generateMetadata() {
  return appScreenMetadata('Pişirme', 'Adım adım, zamanlayıcılı pişirme ekranı.');
}

type Timer = { id: string; label: string; recipeId: string; step: number; minutes: number; endsAt: number };
type Timers = ReturnType<typeof useTimers>;
const where = (timer: Timer, current: string) => `${timer.recipeId === current ? '' : `${recipeById(timer.recipeId)?.title}, `}adım ${timer.step + 1}`;
const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export default function CookScreen() {
  const params = useLocalSearchParams<{ id?: string; people?: string }>();
  const router = useRouter();
  const { ready, prefs } = useStore();
  const timer = useTimers(); // burada durur ki sofranın öbür yemeğine geçince de çalışmaya devam etsin

  useEffect(() => {
    const tag = 'sofra-pisir';
    activateKeepAwakeAsync(tag).catch(() => {}); // desteklemeyen tarayıcıda ekran kapanabilir, akış bozulmaz
    return () => {
      Promise.resolve(deactivateKeepAwake(tag)).catch(() => {});
    };
  }, []);

  if (!ready) {
    return (
      <Screen>
        <Skeleton heights={[44, 24, 220, 60]} />
      </Screen>
    );
  }
  const recipe = recipeById(one(params.id) ?? '');
  if (!recipe) {
    return (
      <Screen>
        <Empty icon="restaurant-outline" title="Pişirilecek tarif bulunamadı" text="Bağlantı eski olabilir. Tariflerden birini seçip yeniden dene.">
          <Button label="Tariflere git" onPress={() => router.replace('/tarifler')} style={{ marginTop: 8 }} />
        </Empty>
      </Screen>
    );
  }
  const asked = Number(one(params.people));
  return <Cook key={recipe.id} recipe={recipe} timer={timer} initialPeople={Number.isInteger(asked) && asked > 0 && asked <= 12 ? asked : prefs.people} />;
}

const clock = (ms: number) => {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const mmss = `${String(Math.floor((total % 3600) / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
  return h ? `${h}:${mmss}` : mmss;
};

/** Web'de tarayıcı ses için önce dokunuş ister; zamanlayıcı başlatılırken hazırlanır. Telefonda titreşim kullanılır. */
let audio: AudioContext | null = null;
function prepareSound() {
  if (Platform.OS !== 'web' || typeof AudioContext === 'undefined') return;
  audio ??= new AudioContext();
  audio.resume().catch(() => {});
}
function alarm() {
  Vibration.vibrate(Platform.OS === 'ios' ? undefined : [0, 500, 250, 500, 250, 500]);
  if (!audio) return;
  for (let i = 0; i < 3; i++) {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    const at = audio.currentTime + i * 0.45;
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.25, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.35);
    osc.connect(gain).connect(audio.destination);
    osc.start(at);
    osc.stop(at + 0.36);
  }
}

function useTimers() {
  const [timers, setTimers] = useState<Timer[]>([]);
  const [now, setNow] = useState(() => Date.now());
  const rung = useRef(new Set<string>());
  const active = timers.some((timer) => timer.endsAt > now);

  // Web'de sayfayı yenilemek ya da kapatmak zamanlayıcıyı siler; tarayıcı önce sorsun.
  useEffect(() => {
    if (!active || Platform.OS !== 'web') return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [active]);

  useEffect(() => {
    if (!active) return;
    const tick = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(tick);
  }, [active]);

  useEffect(() => {
    for (const timer of timers) {
      if (timer.endsAt > now || rung.current.has(timer.id)) continue;
      rung.current.add(timer.id);
      alarm();
      if (Platform.OS !== 'web') AccessibilityInfo.announceForAccessibility(`Süre doldu: ${timer.label}, ${where(timer, '')}`);
    }
  }, [timers, now]);

  return {
    timers,
    now,
    active,
    start: (recipeId: string, step: number, minutes: number, label: string) => {
      prepareSound();
      const at = Date.now();
      setNow(at);
      setTimers((list) => [...list, { id: `${recipeId}-${step}-${minutes}-${at}`, recipeId, label, step, minutes, endsAt: at + minutes * 60000 }]);
    },
    remove: (id: string) => setTimers((list) => list.filter((timer) => timer.id !== id)),
  };
}

function Cook({ recipe, initialPeople, timer }: { recipe: Recipe; initialPeople: number; timer: Timers }) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [people, setPeople] = useState(initialPeople);
  const [sheet, setSheet] = useState<'malzeme' | 'cik' | null>(null);
  const [startedAt] = useState(() => Date.now());
  const scroll = useRef<ScrollViewInstance>(null);

  const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const askLeave = () => (timer.active ? setSheet('cik') : leave());
  const count = recipe.instructions.length;
  const done = step >= count;
  const go = (next: number) => {
    setStep(next);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };
  const text = recipe.instructions[step] ?? '';
  const offers = done ? [] : stepTimers(text).filter((offer) => !timer.timers.some((t) => t.recipeId === recipe.id && t.step === step && t.minutes === offer.minutes));

  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <View style={{ flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center', paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12 }}>
          <IconButton icon="close" label="Pişirme ekranından çık" onPress={askLeave} />
          <T accessibilityRole="header" numberOfLines={2} style={{ flex: 1, fontFamily: font.semi, lineHeight: 20 }}>
            {recipe.title}
          </T>
          <Button label="Malzemeler" kind="soft" hint="Ölçüleri açar" onPress={() => setSheet('malzeme')} style={{ minHeight: 44, paddingVertical: 4, paddingHorizontal: 14, marginRight: 12 }} />
        </View>
        <View style={{ flexDirection: 'row', gap: 4, paddingHorizontal: 24, marginTop: 12 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {recipe.instructions.map((_, i) => (
            <View key={i} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: i <= step ? p.brand : p.line }} />
          ))}
        </View>

        {timer.timers.length ? <TimerBar {...timer} current={recipe.id} /> : null}

        {done ? (
          <Finish recipe={recipe} startedAt={startedAt} onBack={() => go(count - 1)} onLeave={askLeave} />
        ) : (
          <>
            <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 24, gap: 20 }}>
              {step === 0 ? <AllergyWarning recipes={[recipe]} /> : null}
              <View accessibilityLiveRegion="polite" style={{ gap: 12 }}>
                <T style={{ fontFamily: font.bold }} color={p.brand}>{`Adım ${step + 1} / ${count}`}</T>
                <T style={{ fontFamily: font.medium, fontSize: 26, lineHeight: 38 }}>{text}</T>
              </View>
              {offers.length ? (
                <View style={{ gap: 10, alignItems: 'flex-start' }}>
                  {offers.map((offer, i) => (
                    <Button key={i} label={`${offer.label} zamanlayıcı kur`} icon="timer-outline" kind="soft" onPress={() => timer.start(recipe.id, step, offer.minutes, offer.label)} />
                  ))}
                </View>
              ) : null}
              {step === count - 1 && recipe.tip ? <T muted>{`Püf noktası: ${recipe.tip}`}</T> : null}
              {step === 0 && recipe.draft ? (
                <T v="small" muted>
                  Bu tarif taslak: ölçü ve sürelerde ayar gerekebilir. Bitince nasıl olduğunu yazarsan bir dahaki sefere işine yarar.
                </T>
              ) : null}
            </ScrollView>
            <View style={{ flexDirection: 'row', gap: 12, paddingHorizontal: 24, paddingTop: 12 }}>
              {step > 0 ? <Button label="Geri" kind="ghost" onPress={() => go(step - 1)} style={{ minHeight: 60, flex: 1 }} /> : null}
              <Button label={step === count - 1 ? 'Pişti, bitir' : 'Sonraki adım'} onPress={() => go(step + 1)} style={{ minHeight: 60, flex: 2 }} />
            </View>
          </>
        )}
      </View>

      <Sheet visible={sheet === 'malzeme'} onClose={() => setSheet(null)} title="Malzemeler">
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <T muted>Kaç kişilik?</T>
          <Stepper label="Kişi sayısı" value={people} onChange={setPeople} />
        </View>
        {recipe.ingredients.map(([amount, name], i) => (
          <View key={i} style={{ flexDirection: 'row', gap: 16, paddingVertical: 12, borderTopWidth: 1, borderTopColor: p.line }}>
            <T style={{ flex: 1, fontSize: 17 }}>{capitalize(name)}</T>
            <T style={{ fontFamily: font.semi, fontSize: 17, textAlign: 'right', maxWidth: '55%' }}>{scaleQuantity(amount, people / recipe.servings)}</T>
          </View>
        ))}
        {people !== recipe.servings ? (
          <T v="small" muted style={{ marginTop: 12 }}>{`Tarif ${recipe.servings} kişiliktir; miktarlar ${people} kişiye göre çarpıldı. Adımlardaki süreler değişmez, kıvamı gözünle kontrol et.`}</T>
        ) : null}
      </Sheet>

      <Sheet visible={sheet === 'cik'} onClose={() => setSheet(null)} title="Zamanlayıcı çalışıyor">
        <T muted>Çıkarsan çalışan zamanlayıcılar silinir.</T>
        <View style={{ gap: 10, marginTop: 20 }}>
          <Button label="Pişirmeye devam et" onPress={() => setSheet(null)} />
          <Button label="Yine de çık" kind="ghost" onPress={leave} />
        </View>
      </Sheet>
    </View>
  );
}

function TimerBar({ timers, now, remove, current }: Timers & { current: string }) {
  const p = usePalette();
  const finished = timers.filter((timer) => timer.endsAt <= now);
  return (
    <View style={{ paddingHorizontal: 24, marginTop: 14, gap: 8 }}>
      {/* Saniyeler her tikte okunmasın; yalnız dolan süre duyurulur. */}
      <View accessibilityLiveRegion="assertive" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden' }}>
        {Platform.OS === 'web' ? <T>{finished.map((timer) => `Süre doldu: ${timer.label}, ${where(timer, current)}.`).join(' ')}</T> : null}
      </View>
      {timers.map((timer) => {
        const over = timer.endsAt <= now;
        const fg = over ? p.brandInk : p.brandDark;
        return (
          <View key={timer.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: radius.lg, paddingLeft: 16, paddingRight: 4, paddingVertical: 4, minHeight: 52, backgroundColor: over ? p.accentInk : p.brandSoft }}>
            <Ionicons name={over ? 'alarm' : 'timer-outline'} size={22} color={fg} />
            <T color={fg} style={{ flex: 1, fontSize: 15, lineHeight: 20 }}>{over ? `Süre doldu · ${where(timer, current)}` : `${capitalize(where(timer, current))} · ${timer.label}`}</T>
            {over ? null : (
              <T v="h2" color={fg} style={{ fontFamily: font.bold, fontVariant: ['tabular-nums'], letterSpacing: 0 }}>
                {clock(timer.endsAt - now)}
              </T>
            )}
            <IconButton icon={over ? 'checkmark' : 'close'} color={fg} label={over ? 'Tamam, kapat' : `${timer.label} zamanlayıcısını iptal et`} onPress={() => remove(timer.id)} />
          </View>
        );
      })}
    </View>
  );
}

const RATINGS: { value: CookLog['rating']; label: string; icon: IconName }[] = [
  { value: 'iyi', label: 'İyi', icon: 'happy-outline' },
  { value: 'orta', label: 'Orta', icon: 'remove-circle-outline' },
  { value: 'kotu', label: 'Kötü', icon: 'sad-outline' },
];

function Finish({ recipe, startedAt, onBack, onLeave }: { recipe: Recipe; startedAt: number; onBack: () => void; onLeave: () => void }) {
  const p = usePalette();
  const router = useRouter();
  const s = useStore();
  const [elapsed] = useState(() => Math.round((Date.now() - startedAt) / 60000));
  const [rating, setRating] = useState<CookLog['rating'] | null>(null);
  const [minutes, setMinutes] = useState('');
  const [note, setNote] = useState('');
  const [saved, setSaved] = useState(false);
  const today = todayKey();
  const cookedToday = new Set(s.cookLog.filter((log) => log.date === today).map((log) => log.recipeId));
  const menu = s.plan[today];
  const next = menu?.dishes.includes(recipe.id) ? menuRecipes(menu).filter((dish) => dish.id !== recipe.id && !cookedToday.has(dish.id)) : [];
  const input = { fontFamily: font.medium, fontSize: 17, color: p.ink, backgroundColor: p.surface, borderWidth: 1, borderColor: p.inkMuted, borderRadius: radius.md, paddingHorizontal: 14, minHeight: 50 } as const;

  const save = () => {
    if (!rating) return;
    const value = Number(minutes);
    s.addCookLog({ recipeId: recipe.id, date: today, rating, minutes: value > 0 ? value : null, note: note.trim() });
    setSaved(true);
  };

  if (saved) {
    return (
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24, gap: 12 }}>
        <DishArt recipe={recipe} size={120} style={{ width: 168, height: 168, borderRadius: 84, alignSelf: 'center' }} />
        <T v="title" accessibilityRole="header" accessibilityLiveRegion="polite" style={{ textAlign: 'center' }}>
          Afiyet olsun
        </T>
        <T muted style={{ textAlign: 'center' }}>
          {rating === 'iyi' ? 'Kaydettik. Bunu yine öneririz.' : rating === 'kotu' ? 'Kaydettik. Bunu bir daha önermeyiz.' : 'Kaydettik.'}
        </T>
        {next.length ? (
          <View style={{ marginTop: 16 }}>
            <T v="h3" accessibilityRole="header">
              Sofrada sırada
            </T>
            {next.map((dish) => (
              <DishRow key={dish.id} recipe={dish} hint="Pişirme ekranını açar" onPress={() => router.setParams({ id: dish.id })} right={<Ionicons name="chevron-forward" size={22} color={p.inkMuted} />} />
            ))}
          </View>
        ) : null}
        <Button label="Bitti" onPress={onLeave} style={{ marginTop: 16 }} />
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 24, gap: 12 }} keyboardShouldPersistTaps="handled">
      <T v="title" accessibilityRole="header">
        Eline sağlık, nasıl oldu?
      </T>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
        {RATINGS.map((option) => {
          const on = rating === option.value;
          return (
            <Pressable key={option.value} onPress={() => setRating(option.value)} accessibilityRole="button" accessibilityLabel={option.label} {...selectedProps(on)} style={({ pressed }) => ({ flex: 1, minHeight: 92, borderRadius: radius.xl, alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: on ? p.brand : p.surface, opacity: pressed ? 0.8 : 1 })}>
              <Ionicons name={option.icon} size={30} color={on ? p.brandInk : p.brand} />
              <T color={on ? p.brandInk : p.ink} style={{ fontFamily: font.semi }}>
                {option.label}
              </T>
            </Pressable>
          );
        })}
      </View>
      <T style={{ fontFamily: font.semi, marginTop: 16 }}>Gerçekte kaç dakika sürdü?</T>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <TextInput value={minutes} onChangeText={(value) => setMinutes(value.replace(/\D/g, '').slice(0, 3))} inputMode="numeric" accessibilityLabel="Gerçekte kaç dakika sürdü" placeholder={String(recipe.mins)} placeholderTextColor={p.inkMuted} style={[input, { width: 96, textAlign: 'center' }]} />
        <T muted>dakika</T>
        {elapsed >= 5 && elapsed < 300 && !minutes ? <Button label={`${elapsed} yaz`} kind="soft" hint="Bu ekranın açık kaldığı süre" onPress={() => setMinutes(String(elapsed))} style={{ minHeight: 44 }} /> : null}
      </View>
      <T style={{ fontFamily: font.semi, marginTop: 16 }}>Notun (isteğe bağlı)</T>
      <TextInput value={note} onChangeText={setNote} multiline maxLength={500} accessibilityLabel="Notun" placeholder="Tuzunu az buldum, suyu biraz artırdım…" placeholderTextColor={p.inkMuted} style={[input, { minHeight: 96, paddingVertical: 12, textAlignVertical: 'top' }]} />
      <Button label="Kaydet" disabled={!rating} onPress={save} style={{ marginTop: 16 }} />
      <Button label="Kaydetmeden çık" kind="ghost" onPress={onLeave} />
      <Button label="Son adıma dön" kind="ghost" onPress={onBack} style={{ borderColor: 'transparent' }} />
    </ScrollView>
  );
}
