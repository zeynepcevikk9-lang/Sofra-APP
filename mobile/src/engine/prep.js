// OTOMATİK KOPYA: engine/prep.mjs. Elle düzenleme; `npm run sync-engine` ile yenile.
/**
 * Akşamdan hazırlık: planlı yemeklerin bir gün önceden isteyen işleri.
 * Yalnız tarifin kendi cümlelerinden ve kullanıcının dolabından çıkar; bildirim ya da hatırlatma yoktur.
 */
import { scaleQuantity } from './amounts.js';
import { meatKind } from './dishes.js';
import { foldText, sameIngredient } from './ingredients.js';
import { shelfOf } from './pantry.js';
import { isOvernight } from './schedule.js';

const sentences = (recipe) => [...recipe.instructions, recipe.tip ?? ''].flatMap((text) => text.match(/[^.!?]+(?:[.!?]+(?=\s|$)|$)/g) ?? []).map((text) => text.trim()).filter(Boolean);
const optional = (text) => /istersen|bekletirsen|edersen|dondurursan/.test(foldText(text));
const SOAKED = /^(kuru (fasulye|nohut|barbunya|borulce|incir)|nohut|barbunya)$/;
/** Taze yapılan, bir gün önceye bırakılmayan tatlılar. */
const FRESH = /irmik_helvasi|meyve_salatasi|firinda_elma|krep/;

/** `title` kısa iş, `note` tarifteki dayanağı. `optional`: yapmasan da yemek olur. */
export function prepActions(recipe, pantry = [], people = recipe.servings) {
  const actions = [];
  const all = sentences(recipe);
  const add = (kind, title, note, extra) => actions.push({ kind, recipeId: recipe.id, dish: recipe.title, title, note, optional: false, ...extra });

  const overnight = all.find((text) => isOvernight(text) && /islat|beklet/.test(foldText(text)));
  if (overnight) {
    const item = recipe.ingredients.find(([, name]) => SOAKED.test(foldText(name)));
    add('islat', item ? `Suya koy: ${scaleQuantity(item[0], people / recipe.servings)} ${item[1]}` : 'Bu geceden suya koy', overnight);
  }

  const frozen = pantry.filter((item) => item.state !== 'finished' && shelfOf(item) === 'dondurucu' && meatKind(item.name));
  const thaw = recipe.ingredients.filter(([, name]) => meatKind(name) && frozen.some((item) => sameIngredient(item.name, name)));
  if (thaw.length) add('coz', `Dondurucudan buzdolabına al: ${thaw.map(([, name]) => name).join(', ')}`, 'Dolabında dondurucu rafında görünüyor. Tezgâhta değil, buzdolabında çözdür.');

  const marinade = all.find((text) => /marine|buzdolabinda en az|(yogurt|sosla).*beklet/.test(foldText(text)) && /tavuk|kanat|pirzola|(^| )et( |$)|marine/.test(foldText(`${recipe.title} ${text}`)));
  if (marinade) add('marine', 'Akşamdan marine edebilirsin', marinade, { optional: true });

  const ahead = all.find((text) => /onceden pisir/.test(foldText(text)) && !optional(text));
  if (ahead) add('onceden', 'Önceden pişirip buzdolabına koy', ahead);

  if (recipe.role === 'tatli' && !FRESH.test(recipe.id)) {
    const chill = all.find((text) => /saat (sogut|dondur)|soguk servis|sogudukca|ve sogut/.test(foldText(text)) && !/istersen/.test(foldText(text)));
    if (chill) add('sogut', 'Tatlıyı yapıp soğumaya bırak', chill, { optional: true });
  }
  return actions;
}

const DAY = 86400000;
const shift = (dateKey, days) => new Date(Date.parse(`${dateKey}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);

/**
 * Bugünden sonraki `days` günün planlı yemekleri için yapılacaklar. `due` işin yapılacağı akşam (yemekten bir gün önce).
 * `id` işaretleme anahtarıdır.
 */
export function upcomingPrep({ recipes, plan, pantry = [], today, days = 6, people, peopleByDay = {} }) {
  const list = [];
  for (let ahead = 1; ahead <= days; ahead += 1) {
    const mealDate = shift(today, ahead);
    for (const id of plan[mealDate]?.dishes ?? []) {
      const recipe = recipes.find((item) => item.id === id);
      if (!recipe) continue;
      // Et yalnız yarınki yemek için çözdürülür; dolaptaki paket daha uzaktaki güne ayrılmaz.
      for (const action of prepActions(recipe, pantry, peopleByDay[mealDate] ?? people)) list.push({ ...action, id: `${mealDate}|${id}|${action.kind}`, mealDate, due: shift(mealDate, -1) });
    }
  }
  return list;
}
