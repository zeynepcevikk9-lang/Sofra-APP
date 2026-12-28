import { hasPhoto } from '@/src/components/DishArt';
import { suggestDinner } from '@/src/engine';
import type { MenuContext } from '@/src/engine';

/** Akşam önerisi fotoğraflı yemeği tercih eder; bozulacak ya da azalan ürün gerekçesi varsa o gerekçe korunur. */
export function suggestPictured(ctx: MenuContext, day: string) {
  const first = suggestDinner(ctx, day);
  if (!first || hasPhoto(first.menu.dishes[0])) return first;
  const urgent = first.reason.code === 'expiry' || first.reason.code === 'low_stock';
  for (let step = 1; step < 24; step++) {
    const next = suggestDinner({ ...ctx, seed: (ctx.seed ?? 0) + step * 101 }, day);
    if (next && hasPhoto(next.menu.dishes[0]) && (!urgent || next.reason.code === first.reason.code)) return next;
  }
  return first;
}
