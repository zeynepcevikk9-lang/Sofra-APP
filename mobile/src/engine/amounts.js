// OTOMATİK KOPYA: engine/amounts.mjs. Elle düzenleme; `npm run sync-engine` ile yenile.
/** Miktar metinleri: "1 1/2 su bardağı" çözme, ölçekleme, yazma ve adımlardaki süreler. */
import { foldText } from './ingredients.js';

const GLYPHS = { '½': '1/2', '¼': '1/4', '¾': '3/4', '⅓': '1/3', '⅔': '2/3' };
const FRACTIONS = [[0, ''], [1 / 4, '1/4'], [1 / 3, '1/3'], [1 / 2, '1/2'], [2 / 3, '2/3'], [3 / 4, '3/4'], [1, '']];
/** Yarısı alınıp kullanılamayan birimler. */
const WHOLE_UNITS = new Set(['diş', 'dilim', 'yaprak', 'dal', 'tutam', 'avuç']);
const HALF_UNITS = new Set(['adet', 'kutu', 'paket', 'demet', 'kase', 'cm', 'kavanoz', 'şişe']);

const NUMBER = '\\d+\\s+\\d+/\\d+|\\d+/\\d+|\\d+(?:[.,]\\d+)?';

function toNumber(text) {
  const [first, second] = text.trim().split(/\s+/);
  const one = (part) => {
    const [top, bottom] = part.split('/');
    return bottom === undefined ? Number(top.replace(',', '.')) : Number(top) / Number(bottom);
  };
  return second === undefined ? one(first) : one(first) + one(second);
}

/** "1,5 su bardağı" → { value: 1.5, max: null, unit: 'su bardağı' }; çözülemezse null. */
export function parseAmount(text) {
  const clean = String(text ?? '').replace(/(\d)?([½¼¾⅓⅔])/g, (_, whole, glyph) => `${whole ? `${whole} ` : ''}${GLYPHS[glyph]}`).replace(/^\s*yarım(?=\s)/i, '1/2').trim();
  const match = clean.match(new RegExp(`^(${NUMBER})(?:\\s*[-–]\\s*(${NUMBER}))?\\s*(\\S.*)$`));
  if (!match) return null;
  const value = toNumber(match[1]);
  const max = match[2] ? toNumber(match[2]) : null;
  if (!Number.isFinite(value) || value <= 0 || (max !== null && !Number.isFinite(max))) return null;
  return { value, max, unit: match[3].trim() };
}

const decimal = (value, digits) => String(Number(value.toFixed(digits))).replace('.', ',');

function withFraction(value) {
  let whole = Math.floor(value);
  const rest = value - whole;
  const [near, label] = FRACTIONS.reduce((best, item) => (Math.abs(item[0] - rest) < Math.abs(best[0] - rest) ? item : best));
  if (near === 1) whole += 1;
  if (!whole && !label) return '1/4';
  return [whole || '', label].filter(Boolean).join(' ');
}

/** Sayıyı birimine göre mutfakta ölçülebilir hale getirip yazar. */
export function formatAmount(value, unit) {
  if (unit === 'kg' && value < 1) return formatAmount(value * 1000, 'g');
  if (unit === 'litre' && value < 1) return formatAmount(value * 1000, 'ml');
  if ((unit === 'g' || unit === 'ml') && value >= 1000) return `${decimal(value / 1000, 2)} ${unit === 'g' ? 'kg' : 'litre'}`;
  if (unit === 'g' || unit === 'ml') return `${value >= 50 ? Math.round(value / 5) * 5 : Math.max(1, Math.round(value))} ${unit}`;
  if (unit === 'kg' || unit === 'litre') return `${decimal(value, 2)} ${unit}`;
  // Çeyrek bardağın altı "1/4"e yuvarlanırsa sıvı ikiye katlanabilir; kaşığa çevrilir.
  if (unit === 'su bardağı' && value < 0.2) return formatAmount((value * 200) / 15, 'yemek kaşığı');
  if (WHOLE_UNITS.has(unit)) return `${Math.max(1, Math.round(value))} ${unit}`;
  if (HALF_UNITS.has(unit)) {
    if (value >= 5) return `${Math.round(value)} ${unit}`;
    return `${withFraction(value < 0.4 ? value : Math.round(value * 2) / 2)} ${unit}`;
  }
  return `${value >= 10 ? Math.round(value) : withFraction(value)} ${unit}`;
}

export function scaleQuantity(text, factor) {
  const amount = parseAmount(text);
  if (!amount || !Number.isFinite(factor) || factor <= 0 || factor === 1) return text;
  const low = formatAmount(amount.value * factor, amount.unit);
  if (amount.max === null) return low;
  const high = formatAmount(amount.max * factor, amount.unit);
  if (low === high) return low;
  const lowUnit = low.replace(/^[\d\s/,]+/, '');
  return high.endsWith(` ${lowUnit}`) ? `${low.slice(0, -lowUnit.length).trim()}-${high}` : `${low} - ${high}`;
}

const WORDS = { yarim: 0.5, bucuk: 0.5, bir: 1, iki: 2, uc: 3, dort: 4, bes: 5, alti: 6, yedi: 7, sekiz: 8, dokuz: 9, on: 10, yirmi: 20, otuz: 30, kirk: 40, elli: 50 };
const WORD = Object.keys(WORDS).join('|');
const COUNT = `\\d+(?:[.,]\\d+)?(?: bucuk)?|(?:${WORD})(?: (?:${WORD}))?`;
// Birimden sonra harf gelirse (dakikada, saatte, dakikalık) süre değil, anlatımdır.
const TIME = new RegExp(`(^|[^a-z0-9.,])(${COUNT})(?:\\s*[-–]\\s*\\d+(?:[.,]\\d+)?)?(?:['’](?:er|ar|ser|sar))?\\s*(dakika|dk|saat)(?:\\s+(${COUNT})\\s*(?:dakika|dk))?(?![a-z0-9])`, 'g');
const count = (text) => text.split(' ').reduce((sum, part) => sum + (WORDS[part] ?? Number(part.replace(',', '.'))), 0);

export function stepTimers(text) {
  const timers = [];
  for (const match of foldText(text).matchAll(TIME)) {
    const minutes = Math.round(count(match[2]) * (match[3] === 'saat' ? 60 : 1) + (match[4] ? count(match[4]) : 0));
    if (!(minutes >= 1) || timers.some((timer) => timer.minutes === minutes)) continue;
    const hours = Math.floor(minutes / 60);
    const label = [hours ? `${hours} sa` : '', minutes % 60 ? `${minutes % 60} dk` : ''].filter(Boolean).join(' ');
    timers.push({ minutes, label });
  }
  return timers;
}
