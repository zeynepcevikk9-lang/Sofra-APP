import { Ionicons } from '@expo/vector-icons';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FinishSheet } from '@/src/components/market/FinishSheet';
import { AisleHead, ProgressBar } from '@/src/components/market/parts';
import { Screen } from '@/src/components/Screen';
import { Button, Empty, IconButton, Skeleton, T } from '@/src/components/ui';
import { buyLine } from '@/src/engine';
import type { MarketLine } from '@/src/engine';
import { capitalize } from '@/src/lib/recipes';
import { useMarket, useWeekState } from '@/src/lib/useMarket';
import { appScreenMetadata } from '@/src/seo/config';
import { useStore } from '@/src/state/store';
import type { ShoppingSnapshot } from '@/src/state/store';
import { font, radius, usePalette } from '@/src/theme/tokens';
import { Emoji, EmojiBadge } from '@/src/components/Emoji';
import { Pop } from '@/src/components/Pop';
import { ingredientEmoji } from '@/src/lib/emoji';

export function generateMetadata() {
  return appScreenMetadata('Alışverişte', 'Markette tek elle işaretlenen alışveriş listesi.');
}

export default function Shopping() {
  const { ready } = useStore();
  return ready ? (
    <StoreMode />
  ) : (
    <Screen>
      <Skeleton heights={[44, 24, 76, 76, 76]} />
    </Screen>
  );
}

/** Market içi mod: büyük satırlar, alınan alta iner, ekran açık kalır. */
function StoreMode() {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const s = useStore();
  const { hafta } = useLocalSearchParams<{ hafta?: string }>();
  const [week] = useWeekState(hafta);
  const { sections, lines, left } = useMarket(week);
  const [finishing, setFinishing] = useState(false);
  const [finished, setFinished] = useState<{ count: number; before: ShoppingSnapshot } | null>(null);
  const inCart = lines.filter((line) => s.checked.includes(line.name));

  useEffect(() => {
    const tag = 'sofra-market';
    activateKeepAwakeAsync(tag).catch(() => {}); // desteklemeyen tarayıcıda ekran kapanabilir
    return () => {
      Promise.resolve(deactivateKeepAwake(tag)).catch(() => {});
    };
  }, []);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/market'));

  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <View style={[styles.head, { paddingTop: insets.top + 10, backgroundColor: p.surface, borderBottomWidth: 1, borderBottomColor: p.line }]}>
        <View style={styles.column}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <T v="h2" accessibilityRole="header">
                Alışverişte
              </T>
              {finished || !lines.length ? null : (
                <T v="small" muted accessibilityLiveRegion="polite">
                  {left.length ? `${left.length} ürün kaldı · ${inCart.length} sepette` : 'Hepsi sepette'}
                </T>
              )}
            </View>
            <IconButton icon="close" label="Alışveriş modunu kapat" onPress={close} style={{ backgroundColor: p.surfaceAlt }} />
          </View>
          {lines.length && !finished ? <ProgressBar label="Alınan ürünler" value={inCart.length} max={lines.length} color={p.brand} track={p.surfaceAlt} /> : null}
        </View>
      </View>

      <ScrollView contentContainerStyle={[styles.column, { paddingHorizontal: 16, paddingBottom: 32 }]}>
        {finished ? (
          <Pop style={[styles.party, { backgroundColor: p.tint.leaf.bg, borderColor: p.tint.leaf.line }]}>
            <Emoji size={56}>🎉</Emoji>
            <T v="title" accessibilityRole="header" style={{ textAlign: 'center' }}>
              Alışveriş bitti
            </T>
            <T style={{ textAlign: 'center' }}>{`${finished.count} ürün dolabına kondu.`}</T>
            <Button label="Listeye dön" onPress={() => router.replace('/market')} style={{ marginTop: 8, alignSelf: 'stretch' }} />
            <Button
              label="Geri al"
              kind="ghost"
              icon="arrow-undo-outline"
              onPress={() => {
                s.restoreShopping(finished.before);
                setFinished(null);
              }}
            />
          </Pop>
        ) : !lines.length ? (
          <View style={{ marginTop: 20 }}>
            <Empty icon="basket-outline" emoji="🛒" title="Liste boş" text="Önce listeye ürün ekle ya da haftanı kur.">
              <Button label="Listeye dön" onPress={() => router.replace('/market')} style={{ marginTop: 8 }} />
            </Empty>
          </View>
        ) : (
          <>
            {!left.length ? (
              <Pop style={[styles.party, { backgroundColor: p.tint.cupboard.bg, borderColor: p.tint.cupboard.line }]}>
                <Emoji size={48}>🎉</Emoji>
                <T v="h2" style={{ textAlign: 'center' }}>
                  Sepet tamam!
                </T>
                <T v="small" style={{ textAlign: 'center' }}>
                  Bitirince aldıkların dolaba girer.
                </T>
              </Pop>
            ) : null}
            {sections.map((section) => {
              const items = section.items.filter((line) => !s.checked.includes(line.name));
              return items.length ? (
                <View key={section.key}>
                  <AisleHead aisle={section.key} label={section.label} count={items.length} />
                  {items.map((line) => (
                    <BigRow key={line.name} line={line} checked={false} onPress={() => s.toggleChecked(line.name)} />
                  ))}
                </View>
              ) : null;
            })}
            {inCart.length ? (
              <View>
                <AisleHead aisle="sepette" label="Sepette" count={inCart.length} />
                {inCart.map((line) => (
                  <BigRow key={line.name} line={line} checked onPress={() => s.toggleChecked(line.name)} />
                ))}
              </View>
            ) : null}
          </>
        )}
      </ScrollView>

      {s.checked.length && !finished ? (
        <View style={[styles.bar, { borderTopColor: p.line, paddingBottom: insets.bottom + 12 }]}>
          <Button label={`Alışverişi bitir (${s.checked.length} ürün)`} icon="checkmark-done-outline" onPress={() => setFinishing(true)} style={{ width: '100%', maxWidth: 480, minHeight: 60 }} />
        </View>
      ) : null}
      <FinishSheet
        visible={finishing}
        lines={lines}
        onClose={() => setFinishing(false)}
        onDone={(count, before) => {
          setFinishing(false);
          setFinished({ count, before });
        }}
      />
    </View>
  );
}

function BigRow({ line, checked, onPress }: { line: MarketLine; checked: boolean; onPress: () => void }) {
  const p = usePalette();
  const { buy, recipe } = buyLine(line);
  const amount = buy || (recipe && `${line.recipeIds.length ? 'tarifte' : 'sofrada'} ${recipe}`);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      aria-checked={checked}
      accessibilityLabel={[capitalize(line.name), amount].filter(Boolean).join(', ')}
      style={({ pressed }) => [styles.row, { backgroundColor: checked ? p.surfaceAlt : p.surface, borderColor: p.line, opacity: pressed ? 0.7 : 1 }]}>
      <EmojiBadge emoji={ingredientEmoji(line.name)} size={checked ? 36 : 48} bg={p.surfaceAlt} />
      <View style={{ flex: 1 }}>
        <T style={{ fontFamily: font.bold, fontSize: checked ? 16 : 20, lineHeight: checked ? 22 : 26, color: checked ? p.inkMuted : p.ink, textDecorationLine: checked ? 'line-through' : 'none' }}>{capitalize(line.name)}</T>
        {amount && !checked ? <T color={p.inkMuted}>{amount}</T> : null}
      </View>
      {/* İşaret kutusu sağda: tek elle tutulan telefonda başparmağın altında. */}
      <View style={[styles.box, { borderColor: checked ? p.brand : p.inkMuted, backgroundColor: checked ? p.brand : 'transparent' }]}>{checked ? <Ionicons name="checkmark" size={26} color={p.brandInk} /> : null}</View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  head: { paddingHorizontal: 16, paddingBottom: 14 },
  column: { width: '100%', maxWidth: 520, alignSelf: 'center', gap: 0, rowGap: 10 },
  party: { marginTop: 20, padding: 20, gap: 8, alignItems: 'center', borderRadius: radius.xl, borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 76, paddingHorizontal: 16, paddingVertical: 10, borderRadius: radius.lg, borderWidth: 1, marginBottom: 8 },
  box: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  bar: { borderTopWidth: 1, paddingTop: 12, paddingHorizontal: 16, alignItems: 'center' },
});
