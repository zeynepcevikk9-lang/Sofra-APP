// OTOMATİK KOPYA: engine/pantry.mjs. Elle düzenleme; `npm run sync-engine` ile yenile.
/** Dolap rafları, "önce bunu kullan" listesi ve "bununla ne pişer?" sonuçları. Tarih ve miktar uydurmaz. */
import { findIngredient, foldText, sameIngredient } from './ingredients.js';
import { cookFromPantry } from './menu.js';

export const SHELVES = Object.freeze([
  { key: 'buzdolabi', label: 'Buzdolabı', emoji: '🧊' },
  { key: 'sebzelik', label: 'Sebzelik', emoji: '🥬' },
  { key: 'kiler', label: 'Kiler', emoji: '🫙' },
  { key: 'dondurucu', label: 'Dondurucu', emoji: '❄️' },
]);

const ROOM = new Set(['sogan', 'kirmizi sogan', 'sarimsak', 'patates', 'bal kabagi', 'muz', 'ayva', 'bal', 'ekmek', 'hamburger ekmegi', 'tortilla']);
const COLD = new Set(['yufka', 'lavas', 'asma yapragi', 'limon suyu']);

/** Ürünün rafı: kullanıcı seçtiyse o, yoksa adından ve reyonundan tahmin. */
export function shelfOf(item) {
  if (SHELVES.some((shelf) => shelf.key === item.shelf)) return item.shelf;
  const found = findIngredient(item.name);
  const name = foldText(found?.name ?? item.name);
  if (/(^| )(donuk|dondurulmus|dondurma)( |$)/.test(name)) return 'dondurucu';
  if (ROOM.has(name)) return 'kiler';
  if (COLD.has(name) || name.startsWith('haslanmis ')) return 'buzdolabi';
  if (found?.aisle === 'sebze') return 'sebzelik';
  return found?.aisle === 'sut' || found?.aisle === 'et' ? 'buzdolabi' : 'kiler';
}

const dayOf = (now) => Math.round(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);

/** Kullanıcının girdiği son güne kalan gün; tarih yoksa null. */
export function daysLeft(item, now = new Date()) {
  const at = item.expiry ? Math.round(Date.parse(`${item.expiry}T00:00:00Z`) / 86400000) : NaN;
  return Number.isFinite(at) ? at - dayOf(now) : null;
}

const uses = (recipe, name) => recipe.ingredients.some(([, other]) => sameIngredient(other, name));

/**
 * Eldekilerle tarifler: hemen yapılır (tuz, yağ, baharat gibi temel şeyler evde sayılır), 1-2 eksik, daha çok eksik.
 * `selected` verilirse yalnız o ürünlerden en az birini kullanan tarifler, çok kullanan önde.
 */
export function cookIdeas(ctx, selected = []) {
  let list = cookFromPantry(ctx, Infinity)
    .filter((item) => item.recipe.role !== 'icecek')
    .map((item) => ({
      ...item,
      missing: item.missing.filter((name) => !findIngredient(name)?.staple),
      used: selected.filter((name) => uses(item.recipe, name)),
    }));
  if (selected.length) list = list.filter((item) => item.used.length).sort((a, b) => b.used.length - a.used.length);
  return {
    ready: list.filter((item) => item.missing.length === 0),
    almost: list.filter((item) => item.missing.length >= 1 && item.missing.length <= 2).sort((a, b) => b.used.length - a.used.length || a.missing.length - b.missing.length),
    more: list.filter((item) => item.missing.length > 2).sort((a, b) => b.used.length - a.used.length || a.missing.length - b.missing.length),
  };
}

/** Tarihi yaklaşan (3 gün), geçen ya da azalan ürünler; tarihi geçene tarif önerilmez. */
export function rescueIdeas(ctx, limit = 8) {
  const now = ctx.now ?? new Date();
  const urgent = (ctx.pantry ?? [])
    .filter((item) => item.state !== 'finished')
    .map((item) => {
      const days = daysLeft(item, now);
      const kind = days !== null && days < 0 ? 'expired' : days !== null && days <= 3 ? 'expiring' : item.state === 'low' ? 'low' : null;
      return kind && { item, kind, days };
    })
    .filter(Boolean);
  const order = { expiring: 0, expired: 1, low: 2 };
  urgent.sort((a, b) => order[a.kind] - order[b.kind] || (a.days ?? 99) - (b.days ?? 99) || a.item.name.localeCompare(b.item.name, 'tr'));
  if (!urgent.length) return [];
  const all = cookIdeas(ctx);
  const ranked = [...all.ready, ...all.almost, ...all.more];
  return urgent.slice(0, limit).map((entry) => ({
    ...entry,
    recipes: entry.kind === 'expired' ? [] : ranked.filter((idea) => uses(idea.recipe, entry.item.name)).sort((a, b) => a.missing.length - b.missing.length).slice(0, 2),
  }));
}
