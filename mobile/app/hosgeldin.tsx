import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, ScrollViewInstance, View } from 'react-native';
import Animated, { FadeInDown, FadeInLeft, FadeInRight, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Intro } from '@/src/components/Intro';

import { Button, Chip, IconButton, selectedProps, Skeleton, Stepper, SwitchRow, T } from '@/src/components/ui';
import { findIngredient } from '@/src/engine';
import type { Prefs } from '@/src/engine';
import { cloudConfigured } from '@/src/lib/cloud';
import { capitalize } from '@/src/lib/recipes';
import { appScreenMetadata } from '@/src/seo/config';
import { useStore } from '@/src/state/store';
import { font, radius, usePalette } from '@/src/theme/tokens';

export function generateMetadata() {
  return appScreenMetadata('Hoş geldin', 'Sofrana göre öneriler için birkaç kısa soru.');
}

const KIDS: { value: Prefs['kidAge']; label: string }[] = [
  { value: null, label: 'Yok' },
  { value: '12-23ay', label: '12-23 aylık' },
  { value: '2-3yas', label: '2-3 yaş' },
  { value: '4+', label: '4 yaş ve üstü' },
];
const TIMES = [
  { value: 30, label: '30 dakika' },
  { value: 45, label: '45 dakika' },
  { value: 60, label: '1 saat' },
  { value: 0, label: 'Fark etmez' },
];
const DISLIKES = [
  ['grup:balik', 'Balık'], ['grup:kirmizi-et', 'Kırmızı et'], ['grup:tavuk', 'Tavuk'], ['patlıcan', 'Patlıcan'], ['bamya', 'Bamya'], ['kereviz', 'Kereviz'],
  ['ıspanak', 'Ispanak'], ['pırasa', 'Pırasa'], ['kabak', 'Kabak'], ['karnabahar', 'Karnabahar'], ['mantar', 'Mantar'], ['nohut', 'Nohut'],
];
const COMMON = ['yumurta', 'soğan', 'patates', 'domates', 'salça', 'yoğurt', 'pirinç', 'bulgur', 'makarna', 'kırmızı mercimek', 'nohut', 'kıyma', 'tavuk göğsü', 'havuç', 'beyaz peynir', 'limon'];
const STEPS = 4;
const INTRO_KEY = 'sofra.intro';

export default function Welcome() {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const { ready } = useStore();
  const reduced = useReducedMotion();
  // Açılış animasyonu bir kez oynar; hareket azaltılmışsa hiç oynamaz.
  const [intro, setIntro] = useState<'bak' | 'oynat' | 'bitti'>('bak');
  useEffect(() => {
    AsyncStorage.getItem(INTRO_KEY)
      .catch(() => null)
      .then((seen) => {
        setIntro(seen || reduced ? 'bitti' : 'oynat');
        if (!seen) AsyncStorage.setItem(INTRO_KEY, '1').catch(() => {});
      });
  // eslint-disable-next-line react-hooks/exhaustive-deps -- bilerek yalnız bu tetikleyiciler
  }, []);
  if (ready && intro === 'oynat') return <Intro onDone={() => setIntro('bitti')} />;
  if (ready && intro === 'bitti') return <Flow />;
  return (
    <View style={{ flex: 1, backgroundColor: p.bg, paddingTop: insets.top + 80, paddingHorizontal: 24, width: '100%', maxWidth: 520, alignSelf: 'center' }}>
      <Skeleton heights={[200, 24, 52]} />
    </View>
  );
}

function Flow() {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const s = useStore();
  const scroll = useRef<ScrollViewInstance>(null);
  const [step, setStep] = useState(0);
  const [back, setBack] = useState(false);
  const [prefs, setPrefs] = useState<Prefs>(s.prefs);
  const [home, setHome] = useState<string[]>([]);

  const patch = (change: Partial<Prefs>) => setPrefs((old) => ({ ...old, ...change }));
  const toggle = (list: string[], item: string) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  const go = (next: number) => {
    setBack(next < step);
    setStep(next);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };
  const finish = () => {
    s.setPrefs(prefs);
    for (const name of home) s.addPantry(name);
    s.finishOnboarding();
    router.replace('/');
  };

  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <View style={{ flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center', paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, minHeight: 48 }}>
          {step > 0 ? <IconButton icon="chevron-back" label="Geri" onPress={() => go(step - 1)} /> : <View style={{ width: 44 }} />}
          <View accessible accessibilityRole="progressbar" accessibilityLabel={`Adım ${step + 1} / ${STEPS}`} accessibilityValue={{ min: 1, max: STEPS, now: step + 1 }} style={{ flex: 1, flexDirection: 'row', gap: 6 }}>
            {Array.from({ length: STEPS }, (_, i) => (
              <View key={i} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: i <= step ? p.brand : p.line }} />
            ))}
          </View>
          <Pressable onPress={finish} accessibilityRole="button" accessibilityLabel="Soruları atla" style={{ minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'center' }}>
            <T style={{ fontFamily: font.semi, fontSize: 15 }} color={p.brand}>
              Atla
            </T>
          </Pressable>
        </View>

        <ScrollView ref={scroll} contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingTop: 28, paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
          <Animated.View key={step} entering={step === 0 ? undefined : (back ? FadeInLeft : FadeInRight).duration(280)} style={{ flexGrow: 1 }}>
          {step === 0 ? (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16, paddingBottom: 24 }}>
              {/* Logo kahverengi yazılı; koyu temada da okunsun diye hep krem zeminde. */}
              <Animated.View entering={FadeInDown.duration(420)} style={{ width: 264, height: 264, borderRadius: 132, backgroundColor: '#FFFDF8', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
                <Image source={require('../assets/images/logo.png')} accessibilityLabel="Sofra" resizeMode="contain" style={{ width: 214, height: 214 }} />
              </Animated.View>
              <Animated.View entering={FadeInDown.duration(420).delay(120)}>
                <T v="title" accessibilityRole="header" style={{ textAlign: 'center' }}>
                  Akşama ne pişsin derdi bitsin
                </T>
              </Animated.View>
              <Animated.View entering={FadeInDown.duration(420).delay(240)}>
                <T muted style={{ textAlign: 'center', fontSize: 17, lineHeight: 26, maxWidth: 330 }}>
                  Evdekine, vaktine ve damak zevkine göre sofranı kuralım; eksikleri de listeleyelim.
                </T>
              </Animated.View>
            </View>
          ) : null}

          {step === 1 ? (
            <>
              <Question title="Sofrada kaç kişisiniz?" sub="Malzemeleri ve market listesini buna göre hesaplarız." />
              <View style={{ alignItems: 'center', paddingVertical: 12 }}>
                <Stepper label="Kişi sayısı" value={prefs.people} onChange={(people) => patch({ people })} unit="kişi" />
              </View>
              <T v="h2" accessibilityRole="header" style={{ marginTop: 32, marginBottom: 4 }}>
                Küçük çocuk var mı?
              </T>
              <T muted style={{ marginBottom: 16 }}>
                Varsa tarifte onun porsiyonu için hazırlama notları gösteririz. En küçüğünü seç.
              </T>
              <Chips>
                {KIDS.map((kid) => (
                  <Chip key={kid.label} label={kid.label} selected={prefs.kidAge === kid.value} onPress={() => patch({ kidAge: kid.value })} />
                ))}
              </Chips>
            </>
          ) : null}

          {step === 2 ? (
            <>
              <Question title="Hafta içi yemeğe ne kadar vakit var?" sub="Hafta sonu bu sınırı uygulamayız." />
              <Chips>
                {TIMES.map((time) => (
                  <Chip key={time.value} label={time.label} selected={prefs.weekdayMinutes === time.value} onPress={() => patch({ weekdayMinutes: time.value })} />
                ))}
              </Chips>
              <T v="h2" accessibilityRole="header" style={{ marginTop: 36, marginBottom: 4 }}>
                Sevmedikleriniz?
              </T>
              <T muted style={{ marginBottom: 16 }}>
                İçinde bunlar olan yemekleri önermeyiz.
              </T>
              <Chips>
                {DISLIKES.map(([value, label]) => (
                  <Chip key={value} label={label} selected={prefs.dislikes.includes(value)} onPress={() => patch({ dislikes: toggle(prefs.dislikes, value) })} />
                ))}
              </Chips>
              <View style={{ marginTop: 24, padding: 16, borderRadius: radius.lg, backgroundColor: p.accentSoft }}>
                <T style={{ fontSize: 15, lineHeight: 22 }}>Bu bir alerji filtresi değil. Alerjisi olan varsa sonra Profil’den ayrıca seç.</T>
              </View>
            </>
          ) : null}

          {step === 3 ? (
            <>
              <Question title="Evde ne var?" sub="Gördüklerine dokun, önce onları değerlendirelim. Sonra da ekleyebilirsin." />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 }}>
                {COMMON.map((name) => {
                  const on = home.includes(name);
                  return (
                    <View key={name} style={{ width: '25%', padding: 5 }}>
                      <Pressable
                        onPress={() => setHome(toggle(home, name))}
                        accessibilityRole="button"
                        accessibilityLabel={capitalize(name)}
                        {...selectedProps(on)}
                        style={({ pressed }) => ({ minHeight: 88, borderRadius: radius.lg, paddingVertical: 10, paddingHorizontal: 2, alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: on ? p.brandSoft : p.surface, borderWidth: 2, borderColor: on ? p.brand : p.surface, opacity: pressed ? 0.8 : 1 })}>
                        <T style={{ fontSize: 26, lineHeight: 34 }}>{findIngredient(name)?.emoji ?? ''}</T>
                        <T v="tiny" style={{ textAlign: 'center' }}>
                          {capitalize(name)}
                        </T>
                      </Pressable>
                    </View>
                  );
                })}
              </View>
              <View style={{ marginTop: 24 }}>
                <SwitchRow title="Kalorileri de göster" sub="Yaklaşık değerlerdir. İstediğin zaman Profil’den kapatırsın." value={prefs.fitOn} onChange={(fitOn) => patch({ fitOn })} />
              </View>
            </>
          ) : null}
          </Animated.View>
        </ScrollView>

        <View style={{ paddingHorizontal: 24, gap: 10 }}>
          <Button label={step === 0 ? 'Başlayalım' : step === STEPS - 1 ? 'Bu akşamın menüsünü göster' : 'Devam'} onPress={() => (step === STEPS - 1 ? finish() : go(step + 1))} />
          {step === 0 ? (
            <T v="small" muted style={{ textAlign: 'center' }}>
              {cloudConfigured ? 'Üyelik şart değil. Giriş yapmazsan yazdıkların yalnız bu cihazda kalır.' : 'Üyelik yok. Yazdıkların yalnız bu cihazda kalır.'}
            </T>
          ) : null}
        </View>
      </View>
    </View>
  );
}

function Question({ title, sub }: { title: string; sub: string }) {
  return (
    <View style={{ gap: 6, marginBottom: 20 }}>
      <T v="title" accessibilityRole="header">
        {title}
      </T>
      <T muted>{sub}</T>
    </View>
  );
}

const Chips = ({ children }: { children: React.ReactNode }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{children}</View>;
