import { readdirSync, readFileSync } from 'node:fs';
import { buildRecipe } from '../index.mjs';

const content = new URL('../../content/', import.meta.url);
export const DRAFTS = readdirSync(content).filter((name) => /^recipes-draft-batch\d+\.json$/.test(name)).sort().flatMap((name) => JSON.parse(readFileSync(new URL(name, content), 'utf8')).recipes);
export const RECIPES = DRAFTS.map(buildRecipe);
const byId = new Map(RECIPES.map((recipe) => [recipe.id, recipe]));
export const recipe = (name) => {
  const found = byId.get(name.startsWith('recipe_') ? name : `recipe_${name}`);
  if (!found) throw new Error(`Tarif yok: ${name}`);
  return found;
};
export const PREFS = Object.freeze({ people: 4, kidAge: null, weekdayMinutes: 45, dislikes: [], allergies: [], fitOn: false, fitGoal: 'balanced' });
export const days = (start, count = 7) => Array.from({ length: count }, (_, i) => new Date(Date.parse(`${start}T00:00:00Z`) + i * 86400000).toISOString().slice(0, 10));
export const stock = (name, extra = {}) => ({ id: name, name, quantity: '', state: 'available', expiry: '', addedAt: '', ...extra });
export function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(deepFreeze);
  }
  return value;
}
