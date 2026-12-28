import { AISLES, daysLeft, findIngredient, foldText, INGREDIENTS, parsePantryNote, sameIngredient } from '@/src/engine';
import type { Ingredient, PantryItem, Recipe } from '@/src/engine';
import { dateKey, dayName, fromKey, shortDate, todayKey } from '@/src/lib/dates';

/** Hızlı ekleme düğmeleri: evlerde en sık bulunanlar. */
export const COMMON = ['yumurta', 'süt', 'domates', 'soğan', 'patates', 'yoğurt', 'beyaz peynir', 'ekmek', 'sivri biber', 'salatalık', 'limon', 'sarımsak', 'havuç', 'maydanoz', 'tereyağı', 'kıyma', 'tavuk göğsü', 'makarna', 'pirinç', 'bulgur', 'kırmızı mercimek'];

/** Yazarken önerilen malzemeler: önce adın başı, sonra içindeki kelime başı tutanlar. */
export function suggestIngredients(text: string, limit = 5): Ingredient[] {
  const query = foldText(text);
  if (!query) return [];
  const score = (item: Ingredient) => {
    const name = foldText(item.name);
    return name.startsWith(query) ? 2 : name.includes(` ${query}`) ? 1 : 0;
  };
  return INGREDIENTS.filter((item) => !item.hidden && score(item) > 0)
    .sort((a, b) => score(b) - score(a) || a.name.length - b.name.length)
    .slice(0, limit);
}

/** Yazı tek ürün adı değil de bir not mu? ("6 yumurta", "süt bitti", "domates, peynir") */
export function readNote(text: string) {
  if (!text.trim() || findIngredient(text)) return null;
  const looksLikeNote = /[\d,;\n]|(^|\s)(ve|aldım|azaldı|bitti|bitmiş|tükendi|kalmadı|yok|az|biraz|yarım|bir|iki|üç|dört|beş)(\s|$)/i.test(text.trim());
  const parsed = looksLikeNote ? parsePantryNote(text) : null;
  return parsed?.items.length ? parsed : null;
}

const daysUntil = (key: string) => Math.round((fromKey(key).getTime() - fromKey(todayKey()).getTime()) / 86_400_000);
export const inDays = (days: number) => {
  const now = new Date();
  return dateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, 12));
};

export function expiryText(key: string): string {
  const days = daysUntil(key);
  if (days < 0) return `Tarihi ${shortDate(key)} günü geçti`;
  if (days === 0) return 'Son günü bugün';
  if (days === 1) return 'Son günü yarın';
  return days < 7 ? `Son günü ${dayName(key)}` : `Son günü ${shortDate(key)}`;
}

/** Üç gün içinde bitecek ya da tarihi geçmiş ürünler, en acili önce. */
export const expiringSoon = (pantry: PantryItem[]) =>
  pantry.filter((item) => item.state !== 'finished' && item.expiry && daysUntil(item.expiry) <= 3).sort((a, b) => a.expiry.localeCompare(b.expiry));

/** Bu yemeklerde işe yarayacak dolap ürünleri, tarihi en yakın olan önce. Temel malzeme ve tarihi geçen sayılmaz. */
export function usedFromPantry(recipes: Recipe[], pantry: PantryItem[]) {
  return pantry
    .filter((item) => {
      const known = findIngredient(item.name);
      return item.state !== 'finished' && !known?.staple && !known?.hidden && !(item.expiry && daysUntil(item.expiry) < 0) && recipes.some((recipe) => recipe.ingredients.some(([, name]) => sameIngredient(name, item.name)));
    })
    .map((item) => ({ item, days: daysLeft(item) }))
    .sort((a, b) => (a.days ?? Infinity) - (b.days ?? Infinity));
}

/** "15.1" ya da "15.01.2027" → '2027-01-15'. Yıl yoksa önümüzdeki ilk o gün; geçersizse null. */
export function parseDate(text: string): string | null {
  const match = text.trim().match(/^(\d{1,2})[./\-\s](\d{1,2})(?:[./\-\s](\d{2}|\d{4}))?$/);
  if (!match) return null;
  const [day, month] = [Number(match[1]), Number(match[2])];
  const build = (year: number) => {
    const date = new Date(year, month - 1, day, 12);
    return date.getMonth() === month - 1 && date.getDate() === day ? dateKey(date) : null;
  };
  if (match[3]) return build(Number(match[3].length === 2 ? `20${match[3]}` : match[3]));
  const year = new Date().getFullYear();
  const key = build(year);
  return key && key < todayKey() ? build(year + 1) : key;
}

export function groupByAisle(pantry: PantryItem[]) {
  const aisleOf = (item: PantryItem) => findIngredient(item.name)?.aisle ?? 'diger';
  return AISLES.map((aisle) => ({ key: aisle.key, label: aisle.label, items: pantry.filter((item) => aisleOf(item) === aisle.key).sort((a, b) => a.name.localeCompare(b.name, 'tr')) })).filter((group) => group.items.length);
}
