import { hasPhoto } from '@/src/components/DishArt';
import { suggestDinner } from '@/src/engine';
import type { MenuContext } from '@/src/engine';
import { usedFromPantry } from '@/src/lib/pantry';
import { recipeById } from '@/src/lib/recipes';

/**
 * Akşam önerisi fotoğraflı yemeği tercih eder. Tarihi yaklaşan/azalan ürünün yemeği değiştirilmez; dolaptakini kullanan
 * ana yemek ancak yine dolaptan ürün kullanan fotoğraflı bir yemekle değiştirilir.
 */
export function suggestPictured(ctx: MenuContext, day: string) {
  const first = suggestDinner(ctx, day);
  if (!first || hasPhoto(first.menu.dishes[0])) return first;
  if (first.reason.code === 'expiry' || first.reason.code === 'low_stock') return first;
  const used = (id: string) => {
    const main = recipeById(id);
    return main ? usedFromPantry([main], ctx.pantry).length : 0;
  };
  const need = Math.min(1, used(first.menu.dishes[0])); // dolabı kullanmayı sürdürsün
  for (let step = 1; step < 24; step++) {
    const next = suggestDinner({ ...ctx, seed: (ctx.seed ?? 0) + step * 101 }, day);
    if (next && hasPhoto(next.menu.dishes[0]) && used(next.menu.dishes[0]) >= need) return next;
  }
  return first;
}
