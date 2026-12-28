import type { Recipe } from '@/src/engine';

export const CUISINES = [
  { key: 'italyan', label: 'İtalyan' },
  { key: 'asya', label: 'Asya' },
  { key: 'meksika', label: 'Meksika' },
  { key: 'ortadogu', label: 'Ortadoğu' },
  { key: 'turk', label: 'Türk' },
] as const;
export type CuisineKey = (typeof CUISINES)[number]['key'];

export const inCuisine = (recipe: Recipe, key: CuisineKey) => recipe.tags.includes(key);
/** Yalnız içinde yeterince tarif olan mutfaklar gösterilir. */
export const shownCuisines = (recipes: Recipe[]) => CUISINES.filter((cuisine) => recipes.filter((recipe) => inCuisine(recipe, cuisine.key)).length >= 6);
