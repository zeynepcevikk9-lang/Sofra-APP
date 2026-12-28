// OTOMATİK KOPYA: engine/own.mjs. Elle düzenleme; `npm run sync-engine` ile yenile.
/**
 * Kullanıcının kendi tarifleri: kayıt temizleme, uygulama biçimine çevirme ve yapıştırılan metni ayırma.
 * Kendi tarifleri doğrulanmamıştır: alerji kapısından geçmez, kalorisi hesaplanmaz.
 */
import { baseOf } from './dishes.js';
import { findIngredient, foldText } from './ingredients.js';

export const OWN_ROLES = Object.freeze(['ana', 'corba', 'yan', 'salata', 'kahvalti', 'tatli', 'icecek']);
const LIMIT = { recipes: 200, title: 80, quantity: 40, name: 60, lines: 60, step: 600 };
const EMOJI = { ana: '🍲', corba: '🥣', yan: '🍚', salata: '🥗', kahvalti: '🍳', tatli: '🍮', icecek: '🥤' };

export const isOwnId = (id) => typeof id === 'string' && /^own_[a-z0-9]+$/.test(id);

const line = (value, max) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max).trim() : '');
const whole = (value, min, max, fallback) => (Number.isInteger(value) && value >= min && value <= max ? value : fallback);
/** Birimsiz sayı ("2") ölçeklenip toplanabilsin diye "2 adet" olur. */
const withUnit = (quantity) => (/^(\d+([.,]\d+)?|\d+\/\d+|\d+ \d+\/\d+)$/.test(quantity) ? `${quantity} adet` : quantity);

/** Bozuk ya da yarım kayıt null döner; adı, en az bir malzemesi ve bir adımı olan kalır. */
export function readOwnRecipe(raw) {
  if (!raw || typeof raw !== 'object' || !isOwnId(raw.id)) return null;
  const title = line(raw.title, LIMIT.title);
  const ingredients = (Array.isArray(raw.ingredients) ? raw.ingredients : [])
    .flatMap((item) => {
      const name = Array.isArray(item) ? line(item[1], LIMIT.name) : '';
      return name ? [[withUnit(line(item[0], LIMIT.quantity)), name]] : [];
    })
    .slice(0, LIMIT.lines);
  const instructions = (Array.isArray(raw.instructions) ? raw.instructions : []).map((step) => line(step, LIMIT.step)).filter(Boolean).slice(0, LIMIT.lines);
  if (!title || !ingredients.length || !instructions.length) return null;
  return {
    id: raw.id,
    title,
    role: OWN_ROLES.includes(raw.role) ? raw.role : 'ana',
    servings: whole(raw.servings, 1, 30, 4),
    mins: whole(raw.mins, 1, 1440, 30),
    ingredients,
    instructions,
  };
}

export function readOwnRecipes(raw) {
  const byId = new Map();
  for (const item of Array.isArray(raw) ? raw : []) {
    const recipe = readOwnRecipe(item);
    if (recipe && !byId.has(recipe.id)) byId.set(recipe.id, recipe);
  }
  return [...byId.values()].slice(0, LIMIT.recipes);
}

export function ownToRecipe(own) {
  return {
    ...own,
    emoji: EMOJI[own.role],
    base: baseOf(own),
    tags: [],
    fit: false,
    fitGoals: [],
    tip: null,
    safety: { allergens: [], verified: false, crossContamination: 'unknown' },
    nutrition: null,
    draft: false,
    own: true,
  };
}

// ---------------------------------------------------------------- yapıştırılan metin

const NUMBER = String.raw`(?:\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:[.,]\d+)?(?:\s*[½¼¾⅓⅔])?|[½¼¾⅓⅔])`;
const WORDS = { yarım: '1/2', çeyrek: '1/4', bir: '1', iki: '2', üç: '3', dört: '4', beş: '5', altı: '6', yedi: '7', sekiz: '8', dokuz: '9', on: '10' };
const UNITS = 'su bardağı|çay bardağı|kahve fincanı|yemek kaşığı|tatlı kaşığı|çay kaşığı|kilogram|kilo|kg|gram|gr|g|mililitre|ml|litre|lt|adet|tane|diş|demet|paket|tutam|dilim|avuç|bağ|kutu|kavanoz|şişe|baş|dal|yaprak|kase|cm';
const UNIT_ALIAS = { kilogram: 'kg', kilo: 'kg', gram: 'g', gr: 'g', mililitre: 'ml', lt: 'litre', tane: 'adet' };
const END = String.raw`(?=$|\s|[.,;:])`;
const QUANTITY = new RegExp(`^(${NUMBER}|(?:${Object.keys(WORDS).join('|')})${END})(\\s+buçuk${END})?(?:\\s*[-–]\\s*(${NUMBER}))?(?:\\s*(${UNITS})${END})?\\.?\\s*`, 'i');
const UNIT_ONLY = new RegExp(`^(${UNITS})${END}\\s*`, 'i');

const lower = (text) => text.toLocaleLowerCase('tr-TR');

/** "2 adet soğan" → ['2 adet', 'soğan']; "Tuz" → ['', 'tuz']. Ad kalmazsa null. */
export function splitIngredient(value) {
  let text = String(value ?? '').replace(/\s+/g, ' ').trim();
  if (!text) return null;
  let quantity = '';
  // "Soğan: 2 adet" yazımı
  const reversed = text.match(/^([^:\d]+):\s*(.+)$/);
  if (reversed && QUANTITY.test(reversed[2])) text = `${reversed[2]} ${reversed[1].trim()}`;
  const match = text.match(QUANTITY);
  if (match && match[0].length < text.length) {
    const [all, first, half, last, unit] = match;
    let number = WORDS[lower(first)] ?? first.trim();
    if (half) number = /^\d+$/.test(number) ? `${number},5` : number;
    if (last) number = `${number}-${last}`;
    const known = unit ? UNIT_ALIAS[lower(unit)] ?? lower(unit) : 'adet';
    quantity = `${number} ${known}`;
    text = text.slice(all.length);
  } else {
    const unit = text.match(UNIT_ONLY);
    if (unit && unit[0].length < text.length) {
      quantity = lower(unit[1]);
      text = text.slice(unit[0].length);
    }
  }
  const name = text.replace(/^[-–:.,\s]+|[.,;:\s]+$/g, '');
  return name ? [quantity, lower(name)] : null;
}

const INGREDIENT_HEAD = /^(malzemeler|malzeme listesi|malzeme|gerekli malzemeler|icindekiler)$/;
const STEP_HEAD = /^(hazirlanisi|hazirlanis|yapilisi|yapilis|yapimi|nasil yapilir|tarif|tarifi|adimlar)$/;
const BULLET = /^\s*(?:[-–—*•▢□◦·]+|✓)\s*/;
const STEP_NUMBER = /^\s*(?:adım\s*)?\d{1,2}\s*(?:[.)]|[-–:](?=\s))\s+/i;
const SENTENCE = /[.!?…]$/;

const heading = (text) => foldText(text).replace(/\([^)]*\)/g, '').replace(/[:\-–\s]+$/g, '').trim();

/** "4 kişilik", "Pişirme süresi: 30 dk" gibi bilgi satırları; malzeme ya da adım sayılmaz. */
function readMeta(text, meta) {
  const folded = foldText(text);
  if (text.length > 70) return false;
  let found = false;
  const people = folded.match(/(\d{1,2})(?:\s*[-–]\s*\d{1,2})?\s*kisilik|(?:porsiyon|kisi sayisi)\s*:?\s*(\d{1,2})/);
  if (people) {
    meta.servings = Number(people[1] ?? people[2]);
    found = true;
  }
  if (/(sure|hazirlik|hazirlama|pisirme|pisme|toplam)[^:\d]*:?\s*\d/.test(folded)) {
    for (const [, value, unit] of folded.matchAll(/(\d+)\s*(dakika|dk|saat)/g)) {
      meta.mins += Number(value) * (unit === 'saat' ? 60 : 1);
      found = true;
    }
  }
  return found;
}

const looksLikeIngredient = (text) => {
  if (text.length > 60 || SENTENCE.test(text) || text.split(' ').length > 8) return false;
  if (QUANTITY.test(text) || UNIT_ONLY.test(text)) return true;
  return text.split(' ').length <= 4 && text.replace(/\([^)]*\)/g, '').split(/,\s*/).every((part) => findIngredient(part.trim()));
};

/**
 * Bütün bir tarif metnini başlık, malzeme ve adımlara ayırır. Kaydetmez: kullanıcı kontrol eder.
 * Yerleştiremediği satırlar `skipped` içinde döner; hiçbir şey uydurulmaz.
 */
export function splitRecipeText(value) {
  const rows = String(value ?? '').slice(0, 20000).split(/\r?\n/).map((row) => row.trim()).filter(Boolean);
  const meta = { servings: 0, mins: 0 };
  const hasHead = rows.some((row) => INGREDIENT_HEAD.test(heading(row)) || STEP_HEAD.test(heading(row)));
  const ingredients = [];
  const instructions = [];
  const skipped = [];
  let title = '';
  let section = null;
  for (const row of rows) {
    const head = heading(row);
    if (INGREDIENT_HEAD.test(head)) {
      section = 'ingredients';
      continue;
    }
    if (STEP_HEAD.test(head)) {
      section = 'steps';
      continue;
    }
    const numbered = STEP_NUMBER.test(row);
    const text = row.replace(BULLET, '').replace(STEP_NUMBER, '').replace(/\s+/g, ' ').trim();
    if (!text || readMeta(text, meta)) continue;
    if (!section && !title && !numbered && !BULLET.test(row) && text.length <= 80 && !SENTENCE.test(text) && !looksLikeIngredient(text)) {
      title = text.replace(/\s+(tarifi|nasıl yapılır\??)\s*:?$/i, '').replace(/:$/, '');
      continue;
    }
    // "Sosu için:" gibi ara başlıklar
    if (/:$/.test(text) && text.length <= 40) {
      skipped.push(text);
      continue;
    }
    const kind = section ?? (looksLikeIngredient(text) ? 'ingredients' : numbered || SENTENCE.test(text) || text.length > 40 ? 'steps' : null);
    if (kind === 'steps') instructions.push(text.slice(0, LIMIT.step));
    else if (kind === 'ingredients') {
      // Başlıksız metinde "tuz, karabiber" tek satırda gelebilir.
      const parts = !hasHead || !QUANTITY.test(text) ? text.split(/,\s+/) : [text];
      for (const part of parts.every((part) => findIngredient(part)) ? parts : [text]) {
        const item = splitIngredient(part);
        if (item) ingredients.push(item);
      }
    } else skipped.push(text);
  }
  return {
    title: title.slice(0, LIMIT.title),
    servings: meta.servings >= 1 && meta.servings <= 30 ? meta.servings : null,
    mins: meta.mins >= 1 && meta.mins <= 1440 ? meta.mins : null,
    ingredients: ingredients.slice(0, LIMIT.lines),
    instructions: instructions.slice(0, LIMIT.lines),
    skipped,
  };
}
