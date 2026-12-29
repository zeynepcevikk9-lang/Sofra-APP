// OTOMATİK KOPYA: engine/ingest.mjs. Elle düzenleme; `npm run sync-engine` ile yenile.
/**
 * "6 yumurta aldım, peynir azaldı" gibi bir notu dolap önizlemesine çevirir.
 * Kaydetmez: kullanıcı önizlemeyi onaylamadan dolap değişmez. Miktar uydurmaz.
 */
import { detectIngredient, findIngredient, foldText } from './ingredients.js';
import { formatQty } from './units.js';

const UNITS = { kg: 'kg', kilo: 'kg', g: 'g', gr: 'g', gram: 'g', adet: 'adet', tane: 'adet', litre: 'L', lt: 'L', l: 'L', ml: 'ml', paket: 'paket', kutu: 'kutu', demet: 'demet', bag: 'demet', sise: 'şişe', kavanoz: 'kavanoz', dilim: 'dilim', dis: 'diş' };
/** Mutfak ölçüsü "adet" sanılmasın. */
const MEASURES = { 'su bardagi': 'su bardağı', bardak: 'su bardağı', 'cay bardagi': 'çay bardağı', 'yemek kasigi': 'yemek kaşığı', 'tatli kasigi': 'tatlı kaşığı', 'cay kasigi': 'çay kaşığı' };
const WORD_NUMBERS = { yarim: 0.5, bir: 1, iki: 2, uc: 3, dort: 4, bes: 5, alti: 6, yedi: 7, sekiz: 8, dokuz: 9, on: 10 };

function statusFor(chunk) {
  const text = foldText(chunk);
  if (/(^| )(bitti|bitmis|tukendi|kalmadi|yok)( |$)/.test(text)) return 'finished';
  if (/(^| )(azaldi|azalmis|az|biraz)( |$)/.test(text)) return 'low';
  return 'available';
}

export function parseQuantityText(value) {
  const text = foldText(value)
    .replace(/(\d),(\d)/g, '$1.$2')
    .replace(/(^| )(\d+)\/(\d+)/g, (_, gap, top, bottom) => `${gap}${Number(top) / Number(bottom)}`);
  const match = text.match(/(?:^| )(\d+(?:\.\d+)?|yarim|bir|iki|uc|dort|bes|alti|yedi|sekiz|dokuz|on)( bucuk)?(?: ?((?:su|cay) bardagi|(?:yemek|tatli|cay) kasigi|[a-z]+))?/);
  if (!match) return { text: null, value: null, unit: null };
  const number = (WORD_NUMBERS[match[1]] ?? Number(match[1])) + (match[2] ? 0.5 : 0);
  const unit = MEASURES[match[3]] ?? UNITS[match[3]] ?? 'adet';
  return { text: formatQty(number, unit), value: number, unit };
}

export function canonicalizeIngredient(value) {
  return findIngredient(value)?.name ?? detectIngredient(value)?.name ?? foldText(value);
}

export function parsePantryNote(text) {
  const value = String(text || '').trim();
  if (!value) return { items: [], unparsed_text: '' };
  // Ondalık virgülü (1,5 kg) ayırıcı virgülden korur.
  const chunks = value.replace(/(\d),(?=\d)/g, '$1.').split(/[;\n,]|\s+ve\s+/i).map((chunk) => chunk.trim()).filter(Boolean);
  const items = [];
  const unparsed = [];
  for (const chunk of chunks) {
    const found = detectIngredient(chunk);
    if (!found) {
      unparsed.push(chunk);
      continue;
    }
    const quantity = parseQuantityText(chunk);
    const item = { canonical_name: found.name, display_name: found.name, emoji: found.emoji, quantity_text: quantity.text, quantity_value: quantity.value, quantity_unit: quantity.unit, stock_state: statusFor(chunk) };
    if (/(^| )(dondurucu|derin dondurucu|buzlu[kg])/.test(foldText(chunk))) item.shelf = 'dondurucu';
    const existing = items.find((entry) => entry.canonical_name === found.name);
    if (existing) Object.assign(existing, item);
    else items.push(item);
  }
  return { items, unparsed_text: unparsed.join(', ') };
}
