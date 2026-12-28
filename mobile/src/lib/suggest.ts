import { hasPhoto } from '@/src/components/DishArt';
import { suggestDinner } from '@/src/engine';
import type { MenuContext } from '@/src/engine';
import { usedFromPantry } from '@/src/lib/pantry';
import { recipeById } from '@/src/lib/recipes';

/** Akşam önerisi fotoğraflı yemeği tercih eder; ama dolaptakini kullanan ana yemek fotoğraf için değiştirilmez. */
export function suggestPictured(ctx: MenuContext, day: string) {
  const first = suggestDinner(ctx, day);
  if (!first || hasPhoto(first.menu.dishes[0])) return first;
  const main = recipeById(first.menu.dishes[0]);
  if (first.reason.code === 'expiry' || first.reason.code === 'low_stock' || (main && usedFromPantry([main], ctx.pantry).length)) return first;
  for (let step = 1; step < 24; step++) {
    const next = suggestDinner({ ...ctx, seed: (ctx.seed ?? 0) + step * 101 }, day);
    if (next && hasPhoto(next.menu.dishes[0])) return next;
  }
  return first;
}
