import { useRouter } from 'expo-router';
import { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { DishArt } from '@/src/components/DishArt';
import { Notice } from '@/src/components/parts';
import { IconButton, T } from '@/src/components/ui';
import { allowedRecipes, menuNutrition, swapOptions } from '@/src/engine';
import type { Menu, Recipe } from '@/src/engine';
import { kcalText, RECIPES, recipeById, ROLE_LABEL } from '@/src/lib/recipes';
import { useStore } from '@/src/state/store';
import { radius, usePalette } from '@/src/theme/tokens';

export const menuRecipes = (menu: Menu): Recipe[] => menu.dishes.flatMap((id) => recipeById(id) ?? []);

/** "35 dk · ~320 kcal"; kalori yalnız Fit açıkken. */
function dishMeta(recipe: Recipe, fitOn: boolean, withRole = true) {
  return [withRole ? ROLE_LABEL[recipe.role] : null, `${recipe.mins} dk`, fitOn ? (recipe.nutrition ? kcalText(recipe.nutrition.kcal) : 'kalori hesaplanamadı') : null].flatMap((part) => part?.replace(/ /g, '\u00a0') ?? []).join(' · '); // parça ortasından satır kırılmasın
}

/** Menüdeki tek yemek satırı. `right` satırın sonundaki düğmelerdir. */
export function DishRow({ recipe, onPress, right, note, hint }: { recipe: Recipe; onPress?: () => void; right?: ReactNode; note?: string; hint?: string }) {
  const { prefs } = useStore();
  const body = (
    <>
      <DishArt recipe={recipe} size={42} style={styles.thumb} />
      <View style={{ flex: 1, gap: 2 }}>
        <T style={styles.name}>{recipe.title}</T>
        <T v="small" muted>
          {dishMeta(recipe, prefs.fitOn)}
        </T>
        {note ? (
          <T v="small" muted>
            {note}
          </T>
        ) : null}
      </View>
    </>
  );
  return (
    <View style={styles.row}>
      {onPress ? (
        <Pressable onPress={onPress} accessibilityRole="button" accessibilityHint={hint} style={({ pressed }) => [styles.rowMain, pressed && { opacity: 0.7 }]}>
          {body}
        </Pressable>
      ) : (
        <View style={styles.rowMain}>{body}</View>
      )}
      {right}
    </View>
  );
}

/** Alerji sonradan seçildiyse daha önce planlanan yemekler sessizce güvenli görünmesin. */
export function AllergyWarning({ recipes }: { recipes: Recipe[] }) {
  const { prefs } = useStore();
  if (!prefs.allergies.length) return null;
  const allowed = allowedRecipes(recipes, { ...prefs, dislikes: [] });
  const risky = [...new Set(recipes.filter((recipe) => !allowed.includes(recipe)))];
  if (!risky.length) return null;
  return (
    <Notice icon="warning-outline" tone="warm">
      {`Alerji seçimin var. ${risky.slice(0, 3).map((recipe) => recipe.title).join(', ')}${risky.length > 3 ? ` ve ${risky.length - 3} yemek daha` : ''} için alerjen bilgisi doğrulanmadı ya da seçtiğin alerjeni içeriyor; güvenli sayma.`}
    </Notice>
  );
}

/** Menünün kişi başı kalorisi; eksik varsa hangi yemeğin hesaplanamadığını söyler. Fit kapalıysa boş. */
export function MenuKcal({ menu }: { menu: Menu }) {
  const { prefs } = useStore();
  if (!prefs.fitOn) return null;
  const { total, complete, missing } = menuNutrition(RECIPES, menu);
  const names = missing.map((x) => recipeById(x)?.title ?? x).join(', ');
  const text = complete ? `Sofra toplamı kişi başı ${kcalText(total.kcal)}` : total.kcal > 0 ? `Hesaplanabilen kısım kişi başı ${kcalText(total.kcal)}. ${names} için kalori hesaplanamadı.` : 'Bu menünün kalorisi hesaplanamadı.';
  return (
    <T v="small" muted>
      {text}
    </T>
  );
}

/** Bugün ekranının odağı: ana yemek büyük, eşlikçiler altında. */
export function MenuCard({ menu, onSwap, children }: { menu: Menu; onSwap: (dishId: string) => void; children?: ReactNode }) {
  const p = usePalette();
  const router = useRouter();
  const { prefs } = useStore();
  const [main, ...sides] = menuRecipes(menu);
  if (!main) return null;
  const open = (id: string) => router.push({ pathname: '/recipe/[id]', params: { id } });
  return (
    <View style={[styles.card, { backgroundColor: p.surface, shadowColor: p.shadow }]}>
      <Pressable onPress={() => open(main.id)} accessibilityRole="button" accessibilityLabel={`${main.title}, ${dishMeta(main, prefs.fitOn, false)}`} accessibilityHint="Tarifi açar">
        <DishArt recipe={main} size={148} style={{ height: 196, borderTopLeftRadius: 28, borderTopRightRadius: 28 }} />
      </Pressable>
      <View style={styles.cardBody}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
          <View style={{ flex: 1, gap: 4 }}>
            <T v="h2" accessibilityRole="header" style={{ fontSize: 26, lineHeight: 32 }}>
              {main.title}
            </T>
            <T v="small" muted>
              {dishMeta(main, prefs.fitOn, false)}
            </T>
          </View>
          <IconButton icon="swap-horizontal" tone="soft" label={`${main.title} yerine başka yemek seç`} onPress={() => onSwap(main.id)} />
        </View>
        {sides.map((dish) => (
          <DishRow
            key={dish.id}
            recipe={dish}
            onPress={() => open(dish.id)}
            hint="Tarifi açar"
            right={<IconButton icon="swap-horizontal" label={`${dish.title} yerine başka yemek seç`} onPress={() => onSwap(dish.id)} />}
          />
        ))}
        <AllergyWarning recipes={[main, ...sides]} />
        {children}
      </View>
    </View>
  );
}

/** Değiştirme seçenekleri; Sheet içinde kullanılır. */
export function SwapList({ day, menu, dishId, seed, onPick }: { day: string; menu: Menu; dishId: string; seed?: number; onPick: (next: Menu) => void }) {
  const { menuContext } = useStore();
  const options = swapOptions({ ...menuContext, seed }, day, menu, dishId, 8);
  if (!options.length) return <T muted>Bunun yerine geçecek uygun başka bir yemek bulamadık. Profildeki tercihlerini gevşetirsen seçenekler artar.</T>;
  return (
    <View>
      {options.map((recipe) => (
        <DishRow key={recipe.id} recipe={recipe} hint="Menüye koyar" onPress={() => onPick({ dishes: menu.dishes.map((id) => (id === dishId ? recipe.id : id)) })} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 28, shadowOpacity: 0.1, shadowRadius: 24, shadowOffset: { width: 0, height: 10 }, elevation: 3 },
  cardBody: { padding: 20, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 72, paddingVertical: 6 },
  thumb: { width: 60, height: 60, borderRadius: radius.lg },
  name: { fontFamily: 'DMSans_600SemiBold', lineHeight: 21 },
});
