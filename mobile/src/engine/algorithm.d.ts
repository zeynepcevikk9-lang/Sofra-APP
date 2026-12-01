// Elle yazılmış tip tanımı: algorithm.js otomatik kopyadır (sync-engine), bu dosya korunur.
export type StockStateKey = 'available' | 'low' | 'finished' | 'var' | 'az' | 'yok';
export type EngineItem = {
  display_name: string;
  canonical_name?: string;
  stock_state?: StockStateKey;
  expiry_date?: string;
  added_at?: string;
};
export type RecipeSafety = { allergens: string[]; verified?: boolean; crossContamination?: string };
export type CatalogRecipe = {
  id: string;
  title: string;
  mins: number;
  emoji: string;
  ingredients: string[];
  tags: string[];
  fit: boolean;
  fitGoals?: string[];
  safety?: RecipeSafety;
};
export type Ranked = CatalogRecipe & {
  score: number;
  matchedIngredients: string[];
  missing: string[];
  matchedCount: number;
  reasonCode: string;
};
export type RecommendOptions = {
  mode?: 'sofra' | 'fit' | 'tatli';
  maxMinutes?: number;
  inventory?: EngineItem[];
  feedback?: { recipe_id: string; value: string }[];
  recentRecipeIds?: string[];
  safetyProfile?: { selected?: string[] };
  fitGoal?: string | null;
  now?: Date;
};
export const catalog: CatalogRecipe[];
export const recipeDetails: Readonly<Record<string, { servings: number; ingredients: string[][]; instructions: string[]; tip?: string }>>;
export const recipeStepMedia: Readonly<Record<string, { step: number; type: string; provider: string; asset_id: string; alt: string }[]>>;
export function matchesRecipeSearch(recipe: Pick<CatalogRecipe, 'title' | 'ingredients' | 'tags'>, query: string): boolean;
export function normalize(value: unknown): string;
export function recommend(options?: RecommendOptions): Ranked[];
export function top(options?: RecommendOptions): Ranked | null;
