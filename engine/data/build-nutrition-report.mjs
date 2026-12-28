/**
 * Taslak tariflerin besin kapsamını raporlar. Çalıştır: node engine/data/build-nutrition-report.mjs
 * Hesap yalnız engine/nutrition.mjs kapısından geçer; eksik malzeme/birim varsa tarif hesaplanmamış sayılır.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { nutritionInputs } from '../catalog.mjs';
import { buildNutritionFromIngredients } from '../nutrition.mjs';
import { nutrientTable } from './nutrients.mjs';

const MIN_KCAL = 20;
const MAX_KCAL = 1100;
// Kızartma tarifleri: hesap yağın tamamını yenmiş sayar.
const FRYING = /kızart|sıcak yağda/i;

const content = new URL('../../content/', import.meta.url);
const batches = readdirSync(content).filter((name) => /^recipes-draft-batch\d+\.json$/.test(name)).sort().map((name) => JSON.parse(readFileSync(new URL(name, content), 'utf8')));
const recipes = batches.flatMap((batch) => batch.recipes);

const build = (servings, ingredients) => buildNutritionFromIngredients({ servings, ingredients, nutrientTable });
const missing = new Map();
const complete = [];
const incomplete = [];

for (const recipe of recipes) {
  const ingredients = nutritionInputs(recipe.ingredients);
  const result = build(recipe.servings, ingredients);
  if (result.fit_verification === 'verified') {
    complete.push({ recipe, nutrition: result.nutrition });
    continue;
  }
  // Her satırı kapıya tek başına sor: eksik olan satırlar kendini gösterir.
  const gaps = ingredients.filter((item) => build(1, [item]).fit_verification !== 'verified').map((item) => `${item.canonical_name} | ${item.unit}`);
  incomplete.push({ recipe, gaps });
  for (const gap of gaps) missing.set(gap, [...(missing.get(gap) ?? []), recipe.title]);
}

console.log(`Besin değeri tam hesaplanan tarif: ${complete.length} / ${recipes.length}`);

console.log(`\nEksik (malzeme | birim) çiftleri: ${missing.size}`);
for (const [pair, titles] of [...missing].sort((a, b) => b[1].length - a[1].length)) {
  const solo = incomplete.filter((entry) => entry.gaps.length === 1 && entry.gaps[0] === pair).length;
  console.log(`- ${pair}: ${titles.length} tarif (yalnız bu yüzden eksik: ${solo}) — ${titles.join(', ')}`);
}

const odd = complete.filter(({ nutrition }) => nutrition.kcal < MIN_KCAL || nutrition.kcal > MAX_KCAL);
console.log(`\nPorsiyonu şüpheli tarif (<${MIN_KCAL} veya >${MAX_KCAL} kcal): ${odd.length}`);
for (const { recipe, nutrition } of odd) console.log(`- ${recipe.title}: ${Math.round(nutrition.kcal)} kcal / porsiyon (${recipe.servings} porsiyon)`);

const fried = complete.filter(({ recipe }) => recipe.ingredients.some(([q, name]) => name === 'sıvı yağ' && q.includes('su bardağı')) && FRYING.test(recipe.instructions.join(' ')));
console.log(`\nKızartma yağının tamamı sayılan (değeri yüksek çıkan) tarif: ${fried.length}`);
for (const { recipe, nutrition } of fried) console.log(`- ${recipe.title}: ${Math.round(nutrition.kcal)} kcal / porsiyon`);

if (process.argv.includes('--all')) {
  console.log('\nTüm hesaplananlar (kcal | protein | karbonhidrat | yağ | lif)');
  for (const { recipe, nutrition: n } of [...complete].sort((a, b) => a.nutrition.kcal - b.nutrition.kcal)) {
    console.log(`${Math.round(n.kcal)} | ${n.protein_g.toFixed(1)} | ${n.carbs_g.toFixed(1)} | ${n.fat_g.toFixed(1)} | ${n.fiber_g.toFixed(1)} — ${recipe.title}`);
  }
}
