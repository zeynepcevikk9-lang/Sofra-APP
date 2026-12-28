import type { Recipe } from '@/src/engine';

// Tatlı türleri tarifin kendi malzemelerinden çıkarılır; elle liste tutulmaz.
export type DessertKind = 'sutlu' | 'serbetli' | 'meyveli' | 'hamur';
export const DESSERT_KINDS: { key: DessertKind; label: string }[] = [
  { key: 'sutlu', label: 'Sütlü' },
  { key: 'serbetli', label: 'Şerbetli' },
  { key: 'meyveli', label: 'Meyveli' },
  { key: 'hamur', label: 'Hamur işi' },
];
/** "Daha hafif": porsiyonu kaynaklı hesapla en çok bu kadar olanlar. */
export const LIGHT_KCAL = 200;

const FRUIT = /^(elma|muz|portakal|çilek|ayva|hurma|kuru incir|bal kabağı)$/;

export function isKind(recipe: Recipe, kind: DessertKind): boolean {
  const names = recipe.ingredients.map(([, name]) => name);
  const has = (test: (name: string) => boolean) => names.some(test);
  const dough = has((n) => n === 'un' || n === 'kabartma tozu');
  if (kind === 'hamur') return dough;
  if (kind === 'meyveli') return has((n) => FRUIT.test(n));
  if (kind === 'sutlu') return !dough && has((n) => n === 'süt' || n.endsWith('yoğurt'));
  return has((n) => n === 'şeker') && has((n) => n === 'su' || n === 'bal kabağı') && !has((n) => n === 'süt' || n === 'nişasta');
}

export const isLight = (recipe: Recipe) => !!recipe.nutrition && recipe.nutrition.kcal <= LIGHT_KCAL;
