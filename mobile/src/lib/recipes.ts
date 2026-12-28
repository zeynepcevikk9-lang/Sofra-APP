import raw from '@/src/content/recipes.json';
import type { Recipe } from '@/src/engine';

export const RECIPES = raw as unknown as Recipe[];
const byId = new Map(RECIPES.map((recipe) => [recipe.id, recipe]));
let ownById = new Map<string, Recipe>();
/** Kullanıcının tarifleri mağazadan buraya yazılır; `recipeById` ikisini de bulur. */
export function setOwnRecipes(list: Recipe[]) {
  ownById = new Map(list.map((recipe) => [recipe.id, recipe]));
}
export const recipeById = (id: string) => byId.get(id) ?? ownById.get(id);

export const ROLE_LABEL: Record<Recipe['role'], string> = {
  ana: 'Ana yemek', corba: 'Çorba', yan: 'Yanına', salata: 'Salata ve meze', kahvalti: 'Kahvaltı', tatli: 'Tatlı', icecek: 'İçecek',
};
export const ALLERGEN_LABEL: Record<string, string> = {
  milk: 'Süt', egg: 'Yumurta', peanut: 'Yer fıstığı', nuts: 'Kuruyemiş', fish: 'Balık', shellfish: 'Kabuklu deniz ürünü', soy: 'Soya', gluten: 'Gluten', sesame: 'Susam',
};
export const capitalize = (text: string) => text.charAt(0).toLocaleUpperCase('tr-TR') + text.slice(1);
/** Her kalori gösteriminde aynı biçim: "~320 kcal". */
export const kcalText = (value: number) => `~${Math.round(value / 5) * 5} kcal`;
