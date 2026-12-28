/** Taslak JSON kaydını uygulamanın Recipe biçimine çevirir. Yalnız Node'da çalışır; besin tablosu uygulamaya gitmez. */
import { parseAmount } from './amounts.mjs';
import { nutrientTable } from './data/nutrients.mjs';
import { baseOf, roleOf } from './dishes.mjs';
import { buildNutritionFromIngredients } from './nutrition.mjs';
import { recipeContentProvenance } from './recipe-source.mjs';
import { recipeSafetyProvenance, SAFETY_KEYS } from './safety.mjs';

/** Miktarı çözülemeyen satır null değerle kapıya gider; kapı da tarifi hesaplanmamış sayar. */
export function nutritionInputs(ingredients) {
  return ingredients.map(([quantity, name]) => {
    const amount = parseAmount(quantity);
    return { canonical_name: name, quantity_value: amount && amount.max === null ? amount.value : null, unit: amount?.unit ?? null };
  });
}

export function buildRecipe(draft) {
  const { id, title, mins, servings, emoji, tags, ingredients, instructions } = draft;
  const role = roleOf(draft);
  // "Doğrulandı" beyanı tek başına yetmez: kaynak kapılarından geçen kayıt gerekir.
  const provenance = recipeSafetyProvenance(draft);
  const verified = draft.safety?.verified === true && provenance !== null;
  const sourced = (provenance?.ingredients ?? []).flatMap((item) => item.allergens);
  const declared = draft.safety?.allergens ?? [];
  return {
    id, title, mins, servings, emoji, role,
    base: baseOf({ ...draft, role }),
    tags: [...tags],
    fit: draft.fit === true,
    fitGoals: draft.fit ? [...(draft.fitGoals ?? [])] : [],
    ingredients: ingredients.map(([quantity, name]) => [quantity, name]),
    instructions: [...instructions],
    tip: draft.tip || null,
    safety: {
      allergens: SAFETY_KEYS.filter((key) => declared.includes(key) || sourced.includes(key)),
      verified,
      crossContamination: verified ? provenance.cross_contamination : 'unknown',
    },
    nutrition: buildNutritionFromIngredients({ servings, ingredients: nutritionInputs(ingredients), nutrientTable }).nutrition,
    draft: !(verified && recipeContentProvenance(draft) !== null),
  };
}
