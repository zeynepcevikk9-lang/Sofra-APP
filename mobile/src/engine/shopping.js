// OTOMATİK KOPYA: engine/shopping.mjs. Elle düzenleme; `npm run sync-engine` ile yenile.
/** Plandan market listesi ve yalnız kullanıcının girdiği fiyatlarla sepet tahmini. */
import { formatAmount, parseAmount } from './amounts.js';
import { AISLES, findIngredient, sameIngredient } from './ingredients.js';
import { isStale, pricesFor, STORES, packSize } from './prices.js';
import { isShort, convertQty, PER_KILO } from './units.js';

const VOLUME_ML = { L: 1000,  'çay kaşığı': 5, 'tatlı kaşığı': 10, 'yemek kaşığı': 15, 'su bardağı': 200, ml: 1, litre: 1000 };
const WEIGHT_G = { g: 1, kg: 1000 };
/** Markette yarısı alınamayan birimler: liste yukarı yuvarlanır. */
const PIECES = new Set(['adet', 'kutu', 'paket', 'demet', 'kase', 'kavanoz', 'şişe', 'diş', 'dilim', 'yaprak', 'dal', 'avuç', 'tutam']);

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
  if (fresh) return { have: true, quantity: fresh.quantity?.trim(), note: fresh.quantity?.trim() ? `Dolabında: ${fresh.quantity.trim()}` : 'Dolabında kayıtlı' };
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
    const amounts = sumAmounts(need.entries);
    // Dolaptaki miktar aynı ölçüde ve kesin olarak azsa ürün listeye girer.
    const short = stock.have && isShort(stock.quantity, amounts);
    const status = short ? 'need' : stock.have ? 'maybe_have' : known?.staple && !runningOut ? 'staple' : 'need';
    const pantryNote = short ? `Dolabında ${stock.quantity} var, yetmeyebilir` : stock.note;
    return { name, emoji: known?.emoji ?? '🧺', aisle: known?.aisle ?? 'diger', amounts, recipeIds: need.recipeIds, status, pantryNote, ...(short ? { short } : null) };
  });
  items.sort((a, b) => a.name.localeCompare(b.name, 'tr'));

  return {
    sections: AISLES.map(({ key, label, emoji }) => ({ key, label, emoji, items: items.filter((item) => item.status === 'need' && item.aisle === key) })).filter((section) => section.items.length),
    maybeHave: items.filter((item) => item.status === 'maybe_have'),
    staples: items.filter((item) => item.status === 'staple'),
  };
}

/**
 * En yeni fiyat bir paketin fiyatıdır. Paket boyu yazılmış ve listedeki miktar aynı ölçüdeyse gereken paket sayısıyla
 * çarpılır ("1 kg" paket, 2 kg lazım → 2 paket); değilse bir paket sayılır. `items`: ad ya da { name, amounts }.
 */
export function estimateBasket(items, prices, now = new Date()) {
  const unique = new Map(items.map((item) => (typeof item === 'string' ? [item, []] : [item.name, item.amounts ?? []])));
  let kurus = 0;
  let known = 0;
  let single = 0; // bir paket sayılanlar
  const stale = [];
  for (const [name, amounts] of unique) {
    const entry = pricesFor(prices, name)[0];
    if (!entry || !Number.isFinite(entry.price) || entry.price <= 0) continue;
    known += 1;
    const packs = packsFor(entry.packText, amounts, name);
    if (packs === null) single += 1;
    kurus += Math.round(entry.price * 100) * (packs ?? 1);
    if (isStale(entry.date, now)) stale.push(name);
  }
  return { total: kurus / 100, known, count: unique.size, single, stale };
}

function packsFor(packText, amounts, name) {
  const pack = packSize(packText);
  if (!pack || !amounts.length) return null;
  let need = 0;
  for (const text of amounts) {
    const amount = parseAmount(text);
    let value = amount && convertQty(amount.value, amount.unit, pack.unit);
    // Adet yazan sebze kiloyla satılıyorsa ortalama boydan yaklaşık çevrilir ("Tartıyla yaklaşık 2 kg").
    if ((value === null || value === undefined) && amount?.unit === 'adet' && pack.unit === 'kg' && PER_KILO[name]) value = amount.value / PER_KILO[name];
    if (value === null || value === undefined) return null;
    need += value;
  }
  return Math.max(1, Math.ceil(need / pack.size - 1e-9));
}

/*
 * Market ekranının listesi, hızlı ekleme önerileri ve alışveriş geçmişi.
 * Miktar yalnız tariften ya da kullanıcıdan gelir; tutar yalnız kullanıcının yazdığı fiyatlardan.
 */
const TRIPS_MAX = 30;
const ITEM_MAX = 60;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const isText = (value) => typeof value === 'string' && value.trim() !== '';
const clip = (value) => value.trim().slice(0, ITEM_MAX);
const aisleOf = (name) => findIngredient(name)?.aisle ?? 'diger';

/**
 * Plan listesi + elle eklenenler, reyon reyon. `amounts` kullanıcının değiştirdiği miktardır.
 * `have`: dolapta görünen ya da evde olabilecek temel ürünler; listeye kendiliğinden girmez.
 * `other`: öteki haftanın listesi; orada görünen işaretli ürün "daha önce alınan" sayılmaz.
 */
export function marketList({ list, other, extras = [], checked = [], amounts = {} }) {
  const optional = [...list.maybeHave, ...list.staples];
  const needed = list.sections.flatMap((section) => section.items);
  const names = new Set(needed.map((item) => item.name));
  const line = (name, base, recipeIds, extra) => ({
    name,
    aisle: aisleOf(name),
    amounts: amounts[name] ? [amounts[name]] : base,
    planAmounts: base,
    edited: Boolean(amounts[name]),
    recipeIds,
    ...(extra ? { extraId: extra.id } : null),
  });
  // Plandan gelen satır silinemez; `extraId` yalnız elle eklenende vardır.
  const lines = needed.map((item) => ({ ...line(item.name, item.amounts, item.recipeIds), ...(item.short ? { pantryNote: item.pantryNote } : null) }));
  for (const extra of extras) {
    const name = canonical(extra.name);
    if (names.has(name)) continue;
    names.add(name);
    const item = optional.find((entry) => entry.name === name);
    lines.push(line(extra.name, extra.note ? [extra.note] : item?.amounts ?? [], item?.recipeIds ?? [], extra));
  }
  lines.sort((a, b) => a.name.localeCompare(b.name, 'tr'));
  const sections = AISLES.map(({ key, label }) => ({ key, label, items: lines.filter((entry) => entry.aisle === key) })).filter((section) => section.items.length);
  // Alınan ürün, plan değişse de listeden kaybolmaz.
  const elsewhere = new Set([...names, ...(other?.sections ?? []).flatMap((section) => section.items.map((item) => item.name))]);
  const orphans = checked.filter((name) => !elsewhere.has(name));
  if (orphans.length) sections.push({ key: 'alinan', label: 'Daha önce aldıkların', items: orphans.map((name) => line(name, [], [])) });
  const added = new Set(extras.map((extra) => canonical(extra.name)));
  return { sections, have: optional.filter((item) => !added.has(item.name) && !names.has(item.name)) };
}

/** Hızlı ekleme: dolapta azalan/biten, geçmişte sık alınan ve son alışverişte alınan ürünler. Listede olan önerilmez. */
export function suggestBuys({ pantry = [], trips = [], exclude = [], limit = 8 }) {
  const taken = new Set(exclude.map(canonical));
  const pick = (names) => {
    const out = [];
    for (const raw of names) {
      const name = canonical(raw);
      if (out.length >= limit) break;
      if (!name || taken.has(name)) continue;
      taken.add(name);
      out.push(name);
    }
    return out;
  };
  const low = pick(pantry.filter((item) => item.state === 'low' || item.state === 'finished').map((item) => item.name));
  const count = new Map();
  for (const trip of trips) for (const item of trip.items) count.set(item.name, (count.get(item.name) ?? 0) + 1);
  const frequent = pick([...count].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'tr')).map(([name]) => name));
  const recent = pick([...trips].sort((a, b) => b.date.localeCompare(a.date)).flatMap((trip) => trip.items.map((item) => item.name)));
  return { low, frequent, recent };
}

/**
 * Biten alışverişin kaydı. Tutar sırasıyla: kullanıcının bitirirken yazdığı, o marketteki son fiyatı,
 * başka yerdeki son fiyatı. Hiçbiri yoksa ürün tutarsız kalır; hiçbirinde yoksa toplam 0 ve `known` 0.
 */
export function makeTrip({ id, date, items, prices = {}, store }) {
  const entries = items.map(({ name, amount, price: paid }) => {
    const records = pricesFor(prices, name);
    const price = paid ?? (records.find((record) => record.store === store) ?? records[0])?.price;
    return { name, amount: amount ?? '', ...(Number.isFinite(price) && price > 0 ? { price } : null) };
  });
  const priced = entries.filter((item) => item.price);
  const total = priced.reduce((sum, item) => sum + Math.round(item.price * 100), 0) / 100;
  return { id, date, items: entries, total, known: priced.length, ...(STORES.some((entry) => entry.key === store) ? { store } : null) };
}

/** Bozuk ya da yabancı kayıt ekranları çökertmesin. En yeni başta, en çok 30 alışveriş. */
export function readTrips(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .flatMap((trip) => {
      if (!trip || !isText(trip.id) || !DAY.test(trip.date) || !Array.isArray(trip.items)) return [];
      const items = trip.items.slice(0, 200).flatMap((item) =>
        item && isText(item.name) ? [{ name: clip(item.name), amount: isText(item.amount) ? clip(item.amount) : '', ...(Number.isFinite(item.price) && item.price > 0 ? { price: item.price } : null) }] : [],
      );
      if (!items.length) return [];
      const total = Number.isFinite(trip.total) && trip.total > 0 ? trip.total : 0;
      const known = Number.isInteger(trip.known) && trip.known > 0 ? Math.min(trip.known, items.length) : 0;
      return [{ id: trip.id, date: trip.date, items, total, known, ...(STORES.some((entry) => entry.key === trip.store) ? { store: trip.store } : null) }];
    })
    .slice(0, TRIPS_MAX);
}

/** Elle yazılmış miktarlar: ürün adı → yazı. */
export function readAmounts(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  return Object.fromEntries(Object.entries(raw).filter(([name, value]) => isText(name) && isText(value)).map(([name, value]) => [name, clip(value)]));
}

export const readBudget = (raw) => (Number.isFinite(raw) && raw > 0 && raw <= 1_000_000 ? raw : 0);

/** Verilen günlerdeki alışverişlerin kayıtlı toplamı. */
export const spentOn = (trips, dateKeys) => trips.filter((trip) => dateKeys.includes(trip.date)).reduce((sum, trip) => sum + Math.round(trip.total * 100), 0) / 100;
