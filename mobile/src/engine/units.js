// OTOMATİK KOPYA: engine/units.mjs. Elle düzenleme; `npm run sync-engine` ile yenile.
/**
 * Kullanıcının girdiği miktarlar: "2 kg", "500 ml", "3 adet" ya da serbest yazı ("yarım paket").
 * Kayıtta yazı olarak durur. Çeviri yalnız g↔kg ve ml↔L (tarifteki bardak/kaşık da hacimdir) arasında yapılır;
 * başka birimler birbirine çevrilmez, tahmin edilmez.
 */
import { parseAmount } from './amounts.js';
import { findIngredient, foldText } from './ingredients.js';

export const UNITS = Object.freeze(['adet', 'g', 'kg', 'ml', 'L', 'paket', 'demet', 'kavanoz', 'kutu']);
const ALIASES = { adet: 'adet', tane: 'adet', g: 'g', gr: 'g', gram: 'g', kg: 'kg', kilo: 'kg', ml: 'ml', l: 'L', lt: 'L', litre: 'L', paket: 'paket', demet: 'demet', bag: 'demet', kavanoz: 'kavanoz', kutu: 'kutu' };
/** Boyut ve taban birime çarpan. Kaşık ve bardak yalnız tarif ölçüsü olarak gelir. */
const DIMENSION = { g: ['agirlik', 1], kg: ['agirlik', 1000], ml: ['hacim', 1], L: ['hacim', 1000], litre: ['hacim', 1000], 'çay kaşığı': ['hacim', 5], 'tatlı kaşığı': ['hacim', 10], 'yemek kaşığı': ['hacim', 15], 'su bardağı': ['hacim', 200] };
const dimension = (unit) => DIMENSION[unit] ?? [unit, 1];

export const unitStep = (unit) => ({ g: 100, ml: 100, kg: 0.5, L: 0.5 })[unit] ?? 1;
const firstValue = (unit) => (unit === 'g' || unit === 'ml' ? 500 : 1);

/** "1,5 L", "2kg", "yarım kilo" → { value, unit }; sayı ya da birim anlaşılmıyorsa null. */
export function parseQty(text) {
  const clean = String(text ?? '')
    .trim()
    .toLocaleLowerCase('tr-TR')
    .replace(/^yar[ıi]m(?=\s)/, '0,5')
    // "1.000 g" bin gramdır; gram ve mililitrede nokta binlik ayırıcıdır.
    .replace(/^([1-9]\d{0,2})\.(\d{3})(?=\s*(?:g|gr|gram|ml)\.?$)/, '$1$2');
  const match = clean.match(/^(?:(\d+)\/(\d+)|(\d+(?:[.,]\d+)?))\s*([a-zçğıöşü]+)\.?$/);
  if (!match) return null;
  const value = match[1] ? Number(match[1]) / Number(match[2]) : Number(match[3].replace(',', '.'));
  const unit = ALIASES[match[4]] ?? ALIASES[foldText(match[4])];
  return unit && Number.isFinite(value) && value > 0 ? { value, unit } : null;
}

export const formatNumber = (value) => String(Math.round(value * 100) / 100).replace('.', ',');
export const formatQty = (value, unit) => `${formatNumber(value)} ${unit}`;

/** Elle yazılan sayı: "1,5" ya da "1.5". Sıfır, eksi ve yazı null. */
export function parseNumber(text) {
  const clean = String(text ?? '').trim();
  const value = /^(\d+([.,]\d*)?|[.,]\d+)$/.test(clean) ? Number(clean.replace(',', '.')) : NaN;
  return value > 0 && value <= 100000 ? value : null;
}

/** Eski kayıtlardaki "1 litre", "500 gr", "2 tane" tek biçime gelir; başka her yazı olduğu gibi kalır. */
export function normalizeQuantity(text) {
  const value = String(text ?? '');
  const parsed = /^\s*\d/.test(value) ? parseQty(value) : null;
  return parsed ? formatQty(parsed.value, parsed.unit) : value;
}

/** Aynı türden birime çevirir (g↔kg, ml↔L); uymayan birimlerde null. */
export function convertQty(value, from, to) {
  const [a, x] = dimension(from);
  const [b, y] = dimension(to);
  return a === b ? (value * x) / y : null;
}

/** Artı/eksi. Boşken artı ilk makul miktarı koyar; sıfıra inen miktar silinir. */
export function stepQty(text, direction, unit) {
  const parsed = parseQty(text);
  if (!parsed) return direction > 0 ? formatQty(firstValue(unit), unit) : '';
  const next = Math.round((parsed.value + direction * unitStep(parsed.unit)) * 100) / 100;
  return next > 0 ? formatQty(next, parsed.unit) : '';
}

/**
 * Eldeki miktar tarifin istediğinden kesin olarak az mı? Yalnız aynı türden ölçüler toplanıp karşılaştırılır;
 * birimler uymuyorsa ya da miktar yazılmamışsa "az" denmez.
 */
export function isShort(have, needs) {
  const stock = parseQty(have);
  if (!stock) return false;
  const [kind, factor] = dimension(stock.unit);
  let total = 0;
  for (const need of needs) {
    const amount = parseAmount(need);
    if (amount && dimension(amount.unit)[0] === kind) total += amount.value * dimension(amount.unit)[1];
  }
  return total > stock.value * factor + 1e-6;
}

/** Tezgâhta istenebilecek bir ölçü mü? "1/2 su bardağı", "3 diş" alışveriş miktarı değildir. */
export function isBuyAmount(text) {
  const amount = parseAmount(text);
  return Boolean(amount && ALIASES[amount.unit.toLocaleLowerCase('tr-TR')]);
}

/** Liste satırı: alınacak miktar ya da (mutfak ölçüsüyse) yalnız "tarifte …" notu. */
export function buyLine(line) {
  const all = line.amounts.join(' + ');
  if (line.edited || !all) return { buy: all, recipe: '' };
  return line.amounts.every(isBuyAmount) ? { buy: all, recipe: '' } : { buy: '', recipe: all };
}

/** Ortalama boyla bir kiloya giren adet; yalnız yaklaşık tartı ipucu ve tahmini tutar içindir. */
export const PER_KILO = { domates: 8, soğan: 8, patates: 6, havuç: 12, salatalık: 7, limon: 8 };

const DEFAULTS = {
  adet: ['yumurta', 'yumurta sarısı', 'limon', 'avokado', 'muz', 'elma', 'portakal', 'ayva', 'marul', 'lahana', 'kırmızı lahana', 'karnabahar', 'brokoli', 'bal kabağı', 'enginar', 'kereviz', 'ekmek', 'hamburger ekmeği', 'yufka', 'levrek', 'çipura', 'alabalık'],
  demet: ['maydanoz', 'dereotu', 'nane', 'fesleğen', 'roka', 'semizotu', 'pazı'],
  L: ['süt', 'zeytinyağı', 'sıvı yağ'],
  ml: ['krema', 'limon suyu', 'nar ekşisi', 'soya sosu'],
  g: ['kıyma', 'beyaz peynir', 'kaşar peyniri', 'tereyağı', 'zeytin', 'süzme yoğurt', 'mantar', 'zencefil', 'ceviz', 'çam fıstığı', 'kuş üzümü', 'kuru incir', 'hurma', 'karides'],
  kg: ['yoğurt', 'pirinç', 'bulgur', 'pilavlık bulgur', 'ince bulgur', 'un', 'şeker', 'kırmızı mercimek', 'yeşil mercimek', 'kuru nohut', 'kuru fasulye', 'tavuk göğsü', 'tavuk but', 'tavuk kanat', 'tavuk pirzola', 'hindi göğsü'],
  paket: ['makarna', 'spagetti', 'penne', 'lazanya yaprağı', 'erişte', 'noodle', 'lavaş', 'tortilla', 'asma yaprağı'],
  kavanoz: ['salça', 'bal', 'tahin', 'haşlanmış nohut', 'haşlanmış kuru fasulye', 'haşlanmış barbunya', 'haşlanmış börülce'],
  kutu: ['ton balığı', 'mısır'],
};
const BY_NAME = new Map(Object.entries(DEFAULTS).flatMap(([unit, names]) => names.map((name) => [name, unit])));
const BY_AISLE = { sebze: 'kg', et: 'g', sut: 'g', bakliyat: 'paket', firin: 'adet', temel: 'paket' };

/** Seçicide hazır gelen birim; kullanıcı değiştirebilir. */
export function defaultUnit(name) {
  const found = findIngredient(name);
  return found ? (BY_NAME.get(found.name) ?? BY_AISLE[found.aisle] ?? 'adet') : 'adet';
}

const CHOICES = {
  adet: ['adet', 'kg', 'paket'],
  g: ['g', 'kg', 'paket', 'adet'],
  kg: ['kg', 'g', 'paket', 'adet'],
  L: ['L', 'ml', 'paket', 'kutu'],
  ml: ['ml', 'L', 'kutu', 'kavanoz'],
  demet: ['demet', 'adet', 'g'],
  paket: ['paket', 'g', 'kg', 'adet'],
  kavanoz: ['kavanoz', 'g', 'kg'],
  kutu: ['kutu', 'g', 'adet'],
};

/** Ürüne uyan birimler, en olası önce. Seçili birim listede yoksa sona eklenir; başkası "diğer" ile yazılır. */
export function unitChoices(name, current) {
  if (!findIngredient(name)) return [...UNITS];
  const list = CHOICES[defaultUnit(name)];
  return current && UNITS.includes(current) && !list.includes(current) ? [...list, current] : [...list];
}
