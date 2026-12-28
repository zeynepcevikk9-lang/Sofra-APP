import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ReadyRail, useReady } from '@/src/components/pantry/ReadyRail';
import { DatePrompt } from '@/src/components/pantry/Expiry';
import { QuickAdd } from '@/src/components/pantry/QuickAdd';
import { Rail } from '@/src/components/Rail';
import { T } from '@/src/components/ui';
import type { PantryItem } from '@/src/engine';
import { COMMON } from '@/src/lib/pantry';
import { capitalize } from '@/src/lib/recipes';
import { useStore } from '@/src/state/store';
import { font, radius, usePalette } from '@/src/theme/tokens';

const unstocked = (names: string[]) => COMMON.filter((name) => !names.includes(name)).slice(0, 8);

/** Ana sayfanın merkezi: evde ne var, ne bozulmak üzere, şimdi ne pişer, tek dokunuşla ekle. */
export function PantryHub() {
  const p = usePalette();
  const router = useRouter();
  const s = useStore();
  const stocked = s.pantry.filter((item) => item.state !== 'finished');
  // Tarihi yaklaşanlar ana sayfanın üstündeki hatırlatmadadır.
  const urgent: PantryItem[] = stocked.filter((item) => item.state === 'low' && !item.expiry);
  const [dating, setDating] = useState<string | null>(null);
  const toggle = (name: string) => {
    const item = s.pantry.find((entry) => entry.name === name);
    if (item) return s.removePantry(item.id);
    s.addPantry(name);
    setDating(name);
  };
  const { list, count } = useReady(s.menuContext);

  // Hızlı ekleme listesi ekrana gelince sabitlenir; dokundukça çipler kayıp yanlış dokunuşa yol açmasın.
  const names = useRef<string[]>([]);
  useEffect(() => {
    names.current = s.pantry.map((item) => item.name);
  }, [s.pantry]);
  const [quick, setQuick] = useState(() => unstocked(s.pantry.map((item) => item.name)));
  useFocusEffect(useCallback(() => () => setQuick(unstocked(names.current)), []));

  return (
    <View style={[styles.box, { backgroundColor: p.brandSoft, borderColor: p.brandBorder }]}>
      <Pressable onPress={() => router.push('/dolap')} accessibilityRole="button" accessibilityLabel="Dolabımı aç" style={styles.head}>
        <View style={[styles.icon, { backgroundColor: p.brand }]}>
          <Ionicons name="file-tray-stacked" size={22} color={p.brandInk} />
        </View>
        <View style={{ flex: 1 }}>
          <T v="h2" color={p.brandDark} accessibilityRole="header">
            Dolabım
          </T>
          <T v="small" color={p.brandDark}>
            {stocked.length ? `${stocked.length} ürün kayıtlı · ${count} tarif hemen yapılır` : 'Henüz boş'}
          </T>
        </View>
        <Ionicons name="chevron-forward" size={22} color={p.brandDark} />
      </Pressable>

      {!stocked.length ? (
        <T v="small" color={p.ink}>
          Evde ne olduğunu bilmeden “bunu yapabilirsin” demiyoruz. Birkaç ürüne dokun, yemekleri burada gösterelim.
        </T>
      ) : null}

      {urgent.length ? (
        <View style={{ gap: 8 }}>
          <T v="label" color={p.accentInk}>
            Azalanlar
          </T>
          <Rail>
            {urgent.slice(0, 6).map((item) => (
                <Pressable key={item.id} onPress={() => router.push('/dolap')} accessibilityRole="button" style={[styles.urgent, { backgroundColor: p.accentSoft, borderColor: p.accent }]}>
                  <T style={styles.urgentName}>{capitalize(item.name)}</T>
                  <T v="tiny" color={p.accentInk}>
                    Azaldı
                  </T>
                </Pressable>
            ))}
          </Rail>
        </View>
      ) : null}

      {stocked.length ? (
        <View style={{ gap: 8 }}>
          <T v="h3" accessibilityRole="header">
            Şimdi ne pişirebilirsin?
          </T>
          {list.length ? (
            <>
              <ReadyRail list={list} />
              <T v="tiny" color={p.brandDark}>
                Yağ, baharat gibi temel şeyler evde sayıldı.
              </T>
            </>
          ) : (
            <T v="small">
              {s.prefs.allergies.length ? 'Alerji seçili; yalnız doğrulanmış tarif önerilir ve henüz yok.' : 'Henüz yeterli eşleşme yok. Birkaç ana malzeme daha ekle.'}
            </T>
          )}
        </View>
      ) : null}

      <View style={{ gap: 8 }}>
        <T v="label" color={p.brandDark}>
          Tek dokunuşla ekle
        </T>
        <QuickAdd names={quick} wrap={!stocked.length} onToggle={toggle} />
        <DatePrompt name={dating} onClose={() => setDating(null)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: radius.xl + 3, borderWidth: 1, padding: 16, gap: 14, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  icon: { width: 44, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  urgent: { minHeight: 48, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 6, justifyContent: 'center' },
  urgentName: { fontFamily: font.bold, fontSize: 14, lineHeight: 18 },
});
