// OTOMATİK KOPYA: engine/shopping.mjs. Elle düzenleme; `npm run sync-engine` ile yenile.
/** Plandan market listesi ve yalnız kullanıcının girdiği fiyatlarla sepet tahmini. */
import { formatAmount, parseAmount } from './amounts.js';
import { AISLES, findIngredient, foldText, sameIngredient } from './ingredients.js';

const VOLUME_ML = { 'çay kaşığı': 5, 'tatlı kaşığı': 10, 'yemek kaşığı': 15, 'su bardağı': 200, ml: 1, litre: 1000 };
const WEIGHT_G = { g: 1, kg: 1000 };
/** Markette yarısı alınamayan birimler: liste yukarı yuvarlanır. */
const PIECES = new Set(['adet', 'kutu', 'paket', 'demet', 'kase', 'kavanoz', 'şişe', 'diş', 'dilim', 'yaprak', 'dal', 'avuç', 'tutam']);
const STALE_DAYS = 45;

const canonical = (name) => findIngredient(name)?.name ?? String(name).trim().toLocaleLowerCase('tr-TR');
const ceil = (value, step) => Math.ceil(value / step - 1e-9) * step;

/** Aynı türden miktarları toplar; çevrilemeyen birimler ayrı satırda kalır. */
function sumAmounts(entries) {
  let grams = 0;
  let ml = 0;
  const volumeUnits = new Set();
  const others = new Map();
  const texts = [];
  for (const { text, factor } of entries) {
    const amount = parseAmount(text);
    if (!amount) {
      if (text && !texts.includes(text)) texts.push(text);
      continue;
    }
    // Aralıkta üst sınır alınır; eksik kalmasın.
    const value = (amount.max ?? amount.value) * factor;
    if (WEIGHT_G[amount.unit]) grams += value * WEIGHT_G[amount.unit];
    else if (VOLUME_ML[amount.unit]) {
      ml += value * VOLUME_ML[amount.unit];
      volumeUnits.add(amount.unit);
    } else others.set(amount.unit, (others.get(amount.unit) ?? 0) + value);
  }
  const amounts = [];
  for (const [unit, value] of others) amounts.push(PIECES.has(unit) ? `${ceil(value, 1)} ${unit}` : formatAmount(value, unit));
  if (grams) amounts.push(formatAmount(ceil(grams, grams >= 100 ? 10 : 5), 'g'));
  if (ml) amounts.push(volumeText(ml, volumeUnits));
  return [...amounts, ...texts];
}

function volumeText(ml, units) {
  if (units.has('litre') || units.has('ml')) return formatAmount(ceil(ml, 50), 'ml');
  if (units.has('su bardağı') || ml >= 150) return formatAmount(ceil(ml / 200, 0.25), 'su bardağı');
  const unit = ['yemek kaşığı', 'tatlı kaşığı', 'çay kaşığı'].find((name) => units.has(name) && ml >= VOLUME_ML[name]) ?? 'çay kaşığı';
  return formatAmount(ceil(ml / VOLUME_ML[unit], 0.5), unit);
}

/** Dolap kaydının listeye etkisi. Kayıt yoksa "yok" denmez, yalnız not düşülmez. */
function pantryStatus(name, pantry, today) {
  const exact = pantry.filter((item) => canonical(item.name) === name);
  const expired = (item) => Boolean(item.expiry) && item.expiry < today;
  const fresh = exact.find((item) => item.state === 'available' && !expired(item));
  if (fresh) return { have: true, note: fresh.quantity?.trim() ? `Dolabında: ${fresh.quantity.trim()}` : 'Dolabında kayıtlı' };
  if (exact.some((item) => item.state === 'low')) return { have: false, note: 'Dolabında azalmış' };
  if (exact.some((item) => item.state === 'finished')) return { have: false, note: 'Dolabında bitmiş' };
  if (exact.length) return { have: false, note: 'Dolabındakinin tarihi geçmiş' };
  const near = pantry.find((item) => item.state === 'available' && !expired(item) && sameIngredient(item.name, name));
  return near ? { have: false, note: `Dolabında ${canonical(near.name)} var, işini görebilir` } : { have: false, note: null };
}

export function buildShoppingList({ recipes, plan, dateKeys, pantry = [], people, peopleByDay = {}, now = new Date() }) {
  const byId = new Map(recipes.map((recipe) => [recipe.id, recipe]));
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const needs = new Map();
  for (const dateKey of new Set(dateKeys)) {
    for (const id of plan[dateKey]?.dishes ?? []) {
      const recipe = byId.get(id);
      if (!recipe) continue;
      const eaters = peopleByDay[dateKey] ?? people;
      const factor = eaters > 0 ? eaters / recipe.servings : 1;
      for (const [text, raw] of recipe.ingredients) {
        const name = canonical(raw);
        if (findIngredient(name)?.hidden) continue;
        const need = needs.get(name) ?? { entries: [], recipeIds: [] };
        need.entries.push({ text, factor });
        if (!need.recipeIds.includes(id)) need.recipeIds.push(id);
        needs.set(name, need);
      }
    }
  }

  const items = [...needs].map(([name, need]) => {
    const known = findIngredient(name);
    const stock = pantryStatus(name, pantry, today);
    const runningOut = pantry.some((item) => canonical(item.name) === name) && !stock.have;
    const status = stock.have ? 'maybe_have' : known?.staple && !runningOut ? 'staple' : 'need';
    return { name, emoji: known?.emoji ?? '🧺', aisle: known?.aisle ?? 'diger', amounts: sumAmounts(need.entries), recipeIds: need.recipeIds, status, pantryNote: stock.note };
  });
  items.sort((a, b) => a.name.localeCompare(b.name, 'tr'));

  return {
    sections: AISLES.map(({ key, label, emoji }) => ({ key, label, emoji, items: items.filter((item) => item.status === 'need' && item.aisle === key) })).filter((section) => section.items.length),
    maybeHave: items.filter((item) => item.status === 'maybe_have'),
    staples: items.filter((item) => item.status === 'staple'),
  };
}

export function estimateBasket(names, prices, now = new Date()) {
  const byName = new Map(Object.entries(prices ?? {}).map(([name, price]) => [foldText(canonical(name)), price]));
  const unique = [...new Set(names)];
  let kurus = 0;
  let known = 0;
  const stale = [];
  for (const name of unique) {
    const entry = prices?.[name] ?? byName.get(foldText(canonical(name)));
    if (!entry || !Number.isFinite(entry.price) || entry.price <= 0) continue;
    known += 1;
    kurus += Math.round(entry.price * 100);
    const age = (now - new Date(entry.date)) / 86400000;
    if (!(age <= STALE_DAYS)) stale.push(name);
  }
  return { total: kurus / 100, known, count: unique.length, stale };
}
