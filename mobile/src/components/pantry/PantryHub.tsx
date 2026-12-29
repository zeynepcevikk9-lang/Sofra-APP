import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';

import { EmojiBadge } from '@/src/components/Emoji';
import { ReadyRail, useReady } from '@/src/components/pantry/ReadyRail';
import { DatePrompt } from '@/src/components/pantry/Expiry';
import { QuickAdd } from '@/src/components/pantry/QuickAdd';
import { SectionRow, T } from '@/src/components/ui';
import type { PantryItem } from '@/src/engine';
import { ingredientEmoji } from '@/src/lib/emoji';
import { COMMON } from '@/src/lib/pantry';
import { capitalize } from '@/src/lib/recipes';
import { useStore } from '@/src/state/store';
import { radius, usePalette } from '@/src/theme/tokens';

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
    <View>
      <SectionRow title="Dolabım" right={stocked.length ? 'Ne pişer?' : 'Aç'} onRight={() => router.push(stocked.length ? { pathname: '/dolap', params: { gorunum: 'pisir' } } : '/dolap')} />
      <View style={{ gap: 14, padding: 14, borderRadius: radius.xl, backgroundColor: p.tint.cupboard.bg, borderWidth: 1, borderColor: p.tint.cupboard.line }}>
        <Pressable onPress={() => router.push('/dolap')} accessibilityRole="button" accessibilityLabel="Dolabımı aç" style={{ minHeight: 44, justifyContent: 'center', gap: 6 }}>
          {stocked.length ? (
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {stocked.slice(0, 7).map((item) => (
                <EmojiBadge key={item.id} emoji={ingredientEmoji(item.name)} size={40} bg={p.surface} />
              ))}
            </View>
          ) : null}
          <T v="small">
            {stocked.length ? `${stocked.length} ürün · ${count} tarif hemen yapılır` : 'Evde olanlara dokun, pişebilecekleri gösterelim.'}
          </T>
          {urgent.length ? (
            <T v="small" color={p.tint.tomato.fg} numberOfLines={1}>
              {`Azalan: ${urgent.slice(0, 4).map((item) => capitalize(item.name)).join(', ')}`}
            </T>
          ) : null}
        </Pressable>

        {stocked.length ? (
          list.length ? (
            <>
              <ReadyRail list={list} />
              <T v="tiny" muted>
                Yağ, baharat gibi temeller evde sayıldı.
              </T>
            </>
          ) : (
            <T v="small" muted>
              {s.prefs.allergies.length ? 'Alerji seçili; yalnız doğrulanmış tarif önerilir ve henüz yok.' : 'Eşleşme için birkaç malzeme daha ekle.'}
            </T>
          )
        ) : null}

        <QuickAdd names={quick} wrap={!stocked.length} onToggle={toggle} />
        <DatePrompt name={dating} onClose={() => setDating(null)} />
      </View>
    </View>
  );
}
