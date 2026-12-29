import { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { DishArt, photoFirst } from '@/src/components/DishArt';
import { Notice } from '@/src/components/parts';
import { T } from '@/src/components/ui';
import { allowedRecipes, menuNutrition, swapOptions } from '@/src/engine';
import type { Menu, Recipe } from '@/src/engine';
import { kcalText, recipeById, ROLE_LABEL } from '@/src/lib/recipes';
import { useStore } from '@/src/state/store';
import { radius } from '@/src/theme/tokens';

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
  const { prefs, recipes } = useStore();
  if (!prefs.fitOn) return null;
  const { total, complete, missing } = menuNutrition(recipes, menu);
  const names = missing.map((x) => recipeById(x)?.title ?? x).join(', ');
  const text = complete ? `Sofra toplamı kişi başı ${kcalText(total.kcal)}` : total.kcal > 0 ? `Hesaplanabilen kısım kişi başı ${kcalText(total.kcal)}. ${names} için kalori hesaplanamadı.` : 'Bu menünün kalorisi hesaplanamadı.';
  return (
    <T v="small" muted>
      {text}
    </T>
  );
}

/** Değiştirme seçenekleri; Sheet içinde kullanılır. */
export function SwapList({ day, menu, dishId, seed, onPick }: { day: string; menu: Menu; dishId: string; seed?: number; onPick: (next: Menu) => void }) {
  const { menuContext } = useStore();
  const options = photoFirst(swapOptions({ ...menuContext, seed }, day, menu, dishId, 8), (recipe) => recipe.id);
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
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 72, paddingVertical: 6 },
  thumb: { width: 56, height: 56, borderRadius: radius.md },
  name: { fontFamily: 'DMSans_600SemiBold', lineHeight: 21 },
});
