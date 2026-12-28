// OTOMATİK KOPYA: engine/menu.mjs. Elle düzenleme; `npm run sync-engine` ile yenile.
/**
 * Akşam menüsü, haftalık plan, değiştirme önerisi, "elindekilerle" ve arama.
 *
 * Kurala dayalı ve deterministiktir; yapay zekâ değildir. Aynı girdi ve seed aynı sofrayı verir.
 * Sert kurallar (alerji kapısı, sevmediklerim, süre, uyumsuz eşleşme) puanla aşılamaz.
 */
import { dishTraits, ingredientNames, isDinnerMain, meatKind, sharesLead } from './dishes.js';
import { findIngredient, foldText, sameIngredient } from './ingredients.js';
import { assessRecipeSafety } from './safety.js';

const DAY = 86400000;
const dayNumber = (dateKey) => Math.round(Date.parse(`${dateKey}T00:00:00Z`) / DAY);
const isWeekend = (day) => [0, 6].includes(new Date(day * DAY).getUTCDay());
const today = (ctx) => {
  const now = ctx.now ?? new Date();
  return Math.round(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY);
};

/** Tarif sırasından bağımsız, tekrarlanabilir [0, 1) sayısı. */
export function chance(...parts) {
  let hash = 2166136261;
  for (const char of parts.join('|')) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  hash = Math.imul(hash ^ (hash >>> 15), 2246822507);
  hash = Math.imul(hash ^ (hash >>> 13), 3266489909);
  return ((hash ^ (hash >>> 16)) >>> 0) / 4294967296;
}

// ---------------------------------------------------------------- süzgeçler

const GROUPS = { 'grup:balik': ['balik'], 'grup:kirmizi-et': ['et', 'kiyma'], 'grup:tavuk': ['tavuk'] };
/** Elle yazılan genel adlar da grubun tamamını kapsar. */
const GROUP_WORDS = { balik: 'grup:balik', et: 'grup:kirmizi-et', 'kirmizi et': 'grup:kirmizi-et', 'deniz urunu': 'grup:balik' };

function hits(name, dislike) {
  const wanted = foldText(dislike);
  if (!wanted) return false;
  const group = GROUPS[wanted] ?? GROUPS[GROUP_WORDS[wanted]];
  if (group) return group.includes(meatKind(name));
  if (sameIngredient(name, dislike)) return true;
  // "mercimek" kırmızısını da yeşilini de anlatır; "mısır" ise mısır unu değildir. Bu yüzden yalnız son sözcüğe bakılır.
  return foldText(name).endsWith(` ${wanted}`) && findIngredient(name)?.aisle !== 'temel';
}

export function allowedRecipes(recipes, prefs) {
  const selected = prefs.allergies ?? [];
  const dislikes = prefs.dislikes ?? [];
  return recipes.filter((recipe) => !assessRecipeSafety(recipe, { selected }).blocked && !ingredientNames(recipe).some((name) => dislikes.some((dislike) => hits(name, dislike))));
}

// ---------------------------------------------------------------- sofra uyumu

/** Birlikte sofraya konmaması gereken iki yemek mi? */
export function clash(a, b) {
  const [x, y] = [dishTraits(a), dishTraits(b)];
  if (x.yogurt && y.yogurt) return true;
  if (x.legume && y.legume) return true;
  if (x.meats.size && y.meats.size) return true;
  if ((x.meats.has('balik') && y.yogurt) || (y.meats.has('balik') && x.yogurt)) return true;
  if (sharesLead(a, b)) return true;
  if (!x.carb || !y.carb) return false;
  if (x.carb === 'patates' && y.carb === 'patates') return true;
  const potato = [x, y].find((dish) => dish.carb === 'patates');
  if (!potato) return true;
  const other = potato === x ? y : x;
  return !(other.carb === 'pilav-az' || (potato.riceWithPotato && other.carb === 'pilav') || (other.style === 'durum' && potato.slot === 'patates'));
}

const fitsTogether = (dishes) => dishes.every((dish, i) => dishes.slice(i + 1).every((other) => !clash(dish, other)));

/** Ana yemeğin biçimine göre kurulan sofralar ve ağırlıkları. */
const TABLES = {
  sulu: { 'pilav+salata': 6, 'pilav+yogurtlu': 6, 'corba+pilav': 3, pilav: 3, salata: 1, 'corba+salata': 1 },
  izgara: { 'pilav+salata': 6, 'meze+salata': 3, 'pilav+yogurtlu': 3, 'patates+salata': 4, 'patates+yogurtlu': 2, 'pilav+sebze': 2, 'corba+salata': 3, 'corba+pilav': 2, salata: 2, meze: 1, pilav: 2 },
  makarna: { salata: 7, 'corba+salata': 3, yogurtlu: 1 },
  pilav: { yogurtlu: 5, salata: 5, 'corba+salata': 2, 'corba+yogurtlu': 2 },
  dolma: { 'corba+yogurtlu': 5, yogurtlu: 5, 'corba+salata': 2 },
  zeytinyagli: { 'pilav+yogurtlu': 6, 'corba+pilav': 5, 'borek+yogurtlu': 2, 'corba+borek': 1, 'corba+yogurtlu': 2, pilav: 1 },
  balik: { salata: 7, 'patates+salata': 4, 'corba+salata': 3, 'salata+sebze': 2, 'pilav+salata': 1 },
  hamur: { 'ayran+salata': 6, 'corba+salata': 5, salata: 2, ayran: 2 },
  durum: { salata: 5, 'patates+salata': 2, 'ayran+salata': 3, 'corba+salata': 1 },
  hafif: { 'corba+salata': 5, 'corba+yogurtlu': 4, salata: 3, yogurtlu: 3 },
  salata: { corba: 5 },
};

/** Menünün eşlikçi düzeni ("corba+salata") ve o ana yemeğe yakışma ağırlığı. */
function tableWeight(main, sides) {
  const slots = sides.map((dish) => dishTraits(dish).slot).sort().join('+');
  return TABLES[dishTraits(main).style]?.[slots] ?? 0;
}

/** Bilinen sofra arkadaşlıkları. */
const PAIRS = [
  ['kuru_fasulye', 'sehriyeli_pilav', 14], ['etli_nohut', 'sehriyeli_pilav', 10], ['izgara_kofte', 'kuru_fasulye_piyazi', 16], ['izgara_kofte', 'patates_puresi', 6],
  ['domates_soslu_kofte', 'bulgur_pilavi', 6], ['lahmacun', 'ayran', 10], ['lahmacun', 'acili_ezme', 6], ['ev_yapimi_hamburger', 'firinda_patates_dilimleri', 10],
  ['firinda_kuzu_incik', 'ic_pilav', 14], ['tavuk_sis', 'bulgur_pilavi', 8], ['tavuk_kori', 'sehriyeli_pilav', 6], ['hamsi_tava', 'roka_peynir_salata', 6], ['hamsi_tava', 'kirmizi_lahana_salatasi', 6],
  ['patlican_musakka', 'cacik', 8], ['karniyarik', 'sehriyeli_pilav', 10], ['karniyarik', 'cacik', 8], ['zeytinyagli_taze_fasulye', 'sehriyeli_pilav', 6], ['mucver', 'cacik', 8], ['mucedderi', 'cacik', 6], ['tavuklu_pilav', 'coban_salata', 4],
].map(([a, b, bonus]) => [`recipe_${a}`, `recipe_${b}`, bonus]);

/** Yalnız belli sofralarda anlamlı olan eşlikçiler; öbürlerinde geri planda kalır. */
const RARE = {
  recipe_havuclu_elma_salatasi: -24, recipe_makarna_salatasi: -12, recipe_kisir: -6, recipe_ic_pilav: -5, recipe_kuskus_pilavi: -3, recipe_kabakli_pilav: -3,
  recipe_yogurtlu_patlican_kizartma: -6, recipe_yogurtlu_patates_salatasi: -4, recipe_havuc_tarator: -3, recipe_nohutlu_pilav: -2, recipe_patlican_salatasi: -2, recipe_coban_salata: 4, recipe_mevsim_salata: 4, recipe_cacik: 4, recipe_sehriyeli_pilav: 3, recipe_bulgur_pilavi: 3, recipe_kirmizi_mercimek_corbasi: 3,
};
const GRILL_ONLY = new Set(['recipe_acili_ezme', 'recipe_haydari', 'recipe_patlican_salatasi', 'recipe_yogurtlu_patlican_kizartma']);

/** Aylara göre tezgâhta bol ürünler; kesin yasak değil, puan farkı. */
const SEASONS = {
  patlican: [6, 7, 8, 9, 10], kabak: [5, 6, 7, 8, 9, 10], 'taze fasulye': [6, 7, 8, 9], bamya: [6, 7, 8, 9], semizotu: [5, 6, 7, 8, 9], enginar: [3, 4, 5, 6], bezelye: [4, 5, 6, 7],
  pirasa: [10, 11, 12, 1, 2, 3], kereviz: [10, 11, 12, 1, 2, 3], lahana: [10, 11, 12, 1, 2, 3], 'kirmizi lahana': [10, 11, 12, 1, 2, 3], ispanak: [10, 11, 12, 1, 2, 3, 4], karnabahar: [10, 11, 12, 1, 2, 3],
  brokoli: [10, 11, 12, 1, 2, 3], 'bal kabagi': [10, 11, 12, 1, 2], hamsi: [11, 12, 1, 2], sardalya: [7, 8, 9, 10], 'dolmalik biber': [6, 7, 8, 9, 10],
};

export function seasonScore(recipe, day) {
  const month = new Date(day * DAY).getUTCMonth() + 1;
  let score = 0;
  for (const name of ingredientNames(recipe).map(foldText)) {
    const months = SEASONS[name];
    if (months) score += months.includes(month) ? 5 : -12;
  }
  return Math.max(-14, Math.min(6, score));
}

// ---------------------------------------------------------------- dolap

const MINOR = new Set(['sogan', 'sarimsak', 'limon', 'biber', 'maydanoz', 'nane', 'dereotu', 'tereyagi']);

/** O akşam kullanılabilecek dolap ürünleri. Tarihi geçmiş ürün öneriyi çekmez. */
function usablePantry(ctx, day) {
  return (ctx.pantry ?? []).filter((item) => item.state !== 'finished').flatMap((item) => {
    const expiry = item.expiry ? dayNumber(item.expiry) : NaN;
    if (Number.isFinite(expiry) && expiry < day) return [];
    const found = findIngredient(item.name);
    if (found?.hidden || found?.staple) return [];
    const left = Number.isFinite(expiry) ? expiry - today(ctx) : Infinity;
    return [{ name: found?.name ?? item.name, minor: MINOR.has(foldText(found?.group ?? item.name)), expiry, urgency: left <= 3 ? 2 : left <= 7 ? 1 : 0, low: item.state === 'low' }];
  });
}

const uses = (recipe, item) => ingredientNames(recipe).some((name) => sameIngredient(name, item.name));

function pantryScore(recipe, pantry) {
  const stars = dishTraits(recipe).stars;
  let match = 0;
  let urgent = 0;
  for (const item of pantry) {
    if (!uses(recipe, item)) continue;
    const star = stars.has(foldText(findIngredient(item.name)?.group ?? item.name));
    match += item.minor ? 1 : star ? 9 : 4;
    urgent += [0, 14, 30][item.urgency] * (star ? 1.3 : 1) + (item.low && !item.minor ? 5 : 0);
  }
  return Math.min(24, match) + Math.min(70, urgent);
}

// ---------------------------------------------------------------- puanlama

function tasteScore(ctx, recipe) {
  const { prefs } = ctx;
  const traits = dishTraits(recipe);
  let score = (ctx.liked ?? []).includes(recipe.id) ? 10 : 0;
  if (prefs.fitOn) {
    score += recipe.fitGoals.includes(prefs.fitGoal) ? 22 : recipe.fit ? 2 : -14;
    if (traits.fried) score -= 45;
    if (prefs.fitGoal === 'lose' && recipe.role === 'ana' && recipe.nutrition?.kcal > 450) score -= 15;
  }
  if (prefs.kidAge) {
    const small = prefs.kidAge !== '4+';
    if (traits.spicy) score -= small ? 30 : 10;
    if (traits.fried) score -= small ? 12 : 2;
    if (small && ingredientNames(recipe).some((name) => /ceviz|fistigi|findik|badem|kus uzumu/.test(foldText(name)))) score -= 20;
    if (prefs.kidAge === '12-23ay' && /hamsi|sardalya|cipura|levrek|alabalik|kanat/.test(foldText(recipe.title))) score -= 18;
  }
  return score;
}

const WORLD = (recipe) => recipe.tags.includes('dunya') && !/makarna/.test(foldText(recipe.title));

function mainScore(ctx, recipe, day, pantry) {
  const weekend = isWeekend(day);
  const style = dishTraits(recipe).style;
  let score = chance(ctx.seed ?? 0, day, recipe.id) * 34 + tasteScore(ctx, recipe) + pantryScore(recipe, pantry) + seasonScore(recipe, day);
  if (style === 'salata') score -= ctx.prefs.fitOn ? 4 : 16;
  if (style === 'hafif' || recipe.role === 'kahvalti') score -= 8;
  if (style === 'durum' || WORLD(recipe)) score -= 4;
  if (recipe.mins >= 60) score += weekend ? 7 : -3;
  if (recipe.mins >= 90 && !weekend) score -= 5;
  return score;
}

function sideScore(ctx, main, side, day, pantry) {
  const traits = dishTraits(side);
  const style = dishTraits(main).style;
  let score = chance(ctx.seed ?? 0, day, main.id, side.id) * 14 + tasteScore(ctx, side) * (ctx.prefs.kidAge ? 0.9 : 0.5) + pantryScore(side, pantry) * 0.6 + seasonScore(side, day) * 1.6 + (RARE[side.id] ?? 0);
  if (GRILL_ONLY.has(side.id) && !['izgara', 'hamur', 'durum'].includes(style)) score -= 30;
  if (traits.slot === 'yogurtlu' && style === 'dolma') score += 4;
  if (dishTraits(main).carb === 'patates' && traits.carb === 'pilav') score -= 10;
  // Süre sınırı yalnız ana yemeğindir; yine de yoğun günde uzun eşlikçi önerilmez.
  if (side.mins > 60) score -= 20;
  if (!isWeekend(day) && ctx.prefs.weekdayMinutes > 0 && side.mins > ctx.prefs.weekdayMinutes) score -= 10;
  return score;
}

const planned = (ctx) => Object.entries(ctx.plan ?? {}).filter(([, menu]) => menu?.dishes?.length).map(([dateKey, menu]) => ({ day: dayNumber(dateKey), dishes: menu.dishes }));

/** Plandaki diğer günlerin özeti: tekrar ve çeşit kuralları buna bakar. */
function neighbours(ctx, day) {
  const byId = new Map(ctx.recipes.map((recipe) => [recipe.id, recipe]));
  return planned(ctx).filter((entry) => entry.day !== day && Math.abs(entry.day - day) < 7).map((entry) => {
    const recipes = entry.dishes.map((id) => byId.get(id)).filter(Boolean);
    return { day: entry.day, ids: entry.dishes, main: recipes.find((recipe) => recipe.id === entry.dishes[0]) ?? null, sides: recipes.filter((recipe) => recipe.id !== entry.dishes[0]) };
  });
}

/** `day` dahil edildiğinde herhangi bir 7 günlük pencerede kaç ana yemek koşula uyuyor? */
function busiestWeek(near, day, test) {
  let most = 0;
  for (let start = day - 6; start <= day; start += 1) {
    most = Math.max(most, near.filter((entry) => entry.day >= start && entry.day < start + 7 && entry.main && test(entry.main)).length);
  }
  return most + 1;
}

const isRed = (recipe) => recipe.base === 'et' || recipe.base === 'kiyma';
const isFish = (recipe) => recipe.base === 'balik';

/** Haftalık çeşit kuralları; seçenek kalmazsa en hafifinden başlayarak gevşetilir. */
const VARIETY = [
  { name: 'tekrar', broken: (recipe, near) => near.some((entry) => entry.ids.includes(recipe.id)) },
  { name: 'ust-uste', broken: (recipe, near, day) => near.some((entry) => Math.abs(entry.day - day) === 1 && entry.main?.base === recipe.base) },
  { name: 'haftalik-sinir', broken: (recipe, near, day) => (isFish(recipe) && busiestWeek(near, day, isFish) > 2) || (isRed(recipe) && busiestWeek(near, day, isRed) > 3) },
];

const sharesStar = (a, b) => [...a.stars].some((star) => b.stars.has(star) && !['pirinc', 'domates'].includes(star));

function varietyScore(recipe, near, day) {
  const traits = dishTraits(recipe);
  let score = 0;
  for (const entry of near) {
    if (!entry.main) continue;
    const other = dishTraits(entry.main);
    const gap = Math.abs(entry.day - day);
    if ([...traits.stars].some((star) => other.stars.has(star) && star !== 'kiyma' && star !== 'tavuk' && star !== 'kirmizi et')) score -= 22;
    if (entry.main.base === recipe.base) score -= 9;
    if (traits.style === other.style) score -= gap === 1 ? 10 : 4;
    if (isRed(recipe) && isRed(entry.main) && gap === 1) score -= 10;
    if (/kofte/.test(foldText(recipe.title)) && /kofte/.test(foldText(entry.main.title))) score -= 14;
    if (gap <= 2 && entry.sides.some((side) => sharesStar(traits, dishTraits(side)))) score -= 14;
    if (WORLD(recipe) && WORLD(entry.main)) score -= 20;
  }
  return score;
}

function sideVariety(recipe, near, day) {
  let score = 0;
  const slot = dishTraits(recipe).slot;
  for (const entry of near) {
    if (entry.main && Math.abs(entry.day - day) <= 2 && sharesStar(dishTraits(recipe), dishTraits(entry.main))) score -= 14;
    if (entry.ids.includes(recipe.id)) score -= Math.abs(entry.day - day) <= 2 ? 32 : 20;
    else if (entry.sides.some((side) => dishTraits(side).slot === slot)) score -= slot === 'pilav' || slot === 'corba' ? 4 : 1;
  }
  return score;
}

const withinTime = (ctx, recipe, day) => isWeekend(day) || !(ctx.prefs.weekdayMinutes > 0) || recipe.mins <= ctx.prefs.weekdayMinutes;

function pool(ctx) {
  const disliked = new Set(ctx.disliked ?? []);
  return allowedRecipes(ctx.recipes, ctx.prefs).filter((recipe) => !disliked.has(recipe.id));
}

/** Kurallara uyan ana yemekler; çeşit kuralları ancak başka seçenek yoksa gevşer. */
function mainCandidates(ctx, recipes, day, near, only = () => true) {
  const open = recipes.filter((recipe) => isDinnerMain(recipe) && withinTime(ctx, recipe, day) && only(recipe));
  for (let kept = VARIETY.length; kept >= 0; kept -= 1) {
    const left = open.filter((recipe) => !VARIETY.slice(0, kept).some((rule) => rule.broken(recipe, near, day)));
    if (left.length) return { mains: left, strict: kept === VARIETY.length };
  }
  return { mains: [], strict: false };
}

function peopleWeight(ctx, day, slots) {
  const two = slots.includes('+');
  let weight = 1;
  if (ctx.prefs.people <= 1) weight *= two ? 0.5 : 2;
  else if (ctx.prefs.people === 2) weight *= two ? 0.85 : 1.3;
  else if (ctx.prefs.people >= 5) weight *= two ? 1.2 : 0.6;
  if (slots.includes('corba')) weight *= isWeekend(day) ? 1.3 : ctx.prefs.weekdayMinutes > 0 && ctx.prefs.weekdayMinutes <= 30 ? 0.6 : 1;
  return weight;
}

/** Ayranın yerine sofraya konabilecek soğuk içecekler. */
const COLD_DRINKS = new Set(['recipe_limonata', 'recipe_visne_kompostosu']);
const NO_SOUP = new Set(['recipe_et_haslama', 'recipe_mercimek_dal']);

const CUISINE_TAGS = ['italyan', 'asya', 'meksika', 'ortadogu'];
const sameCuisine = (a, b) => CUISINE_TAGS.some((tag) => a.tags.includes(tag) && b.tags.includes(tag));

function bestSides(ctx, recipes, main, day, near, pantry) {
  const bySlot = {};
  for (const recipe of recipes) {
    const slot = dishTraits(recipe).slot;
    if (!slot || clash(main, recipe) || (slot === 'corba' && NO_SOUP.has(main.id))) continue;
    // Dünya mutfağının eşlikçisi kendiliğinden yalnız aynı mutfaktan bir ana yemeğin yanına gelir.
    if (recipe.tags.includes('dunya') && !sameCuisine(main, recipe)) continue;
    const pair = PAIRS.find(([a, b]) => a === main.id && b === recipe.id)?.[2] ?? 0;
    (bySlot[slot] ??= []).push({ recipe, score: sideScore(ctx, main, recipe, day, pantry) + sideVariety(recipe, near, day) + pair });
  }
  for (const list of Object.values(bySlot)) list.sort((a, b) => b.score - a.score || (a.recipe.id < b.recipe.id ? -1 : 1));
  let best = null;
  for (const [slots, weight] of Object.entries(TABLES[dishTraits(main).style])) {
    const [first, second] = slots.split('+').map((slot) => bySlot[slot] ?? []);
    const shape = Math.log2(weight * peopleWeight(ctx, day, slots)) * 9 + chance(ctx.seed ?? 0, day, slots) * 16;
    for (const a of first) {
      if (!second) {
        const score = shape + a.score;
        if (!best || score > best.score) best = { sides: [a.recipe], score };
        break;
      }
      const b = second.find((item) => !clash(a.recipe, item.recipe) && !(a.recipe.tags.includes('dunya') && item.recipe.tags.includes('dunya')));
      const score = b ? shape + (a.score + b.score) / 2 : -Infinity;
      if (b && (!best || score > best.score)) best = { sides: [a.recipe, b.recipe], score };
    }
  }
  return best;
}

/** Sofra düzeni: çorba önce, sonra pilav/patates, en sonda salata ve içecek. */
const SERVING = ['corba', 'pilav', 'patates', 'borek', 'sebze', 'meze', 'yogurtlu', 'salata', 'ayran'];
const serve = (sides) => [...sides].sort((a, b) => SERVING.indexOf(dishTraits(a).slot) - SERVING.indexOf(dishTraits(b).slot));

/** Tek akşam önerisinde dolap önde gelir: önce tarihi yaklaşanı, sonra evde olanı kullanan ana yemekler. */
function pantryFirst(recipe, pantry) {
  const used = pantry.filter((item) => !item.minor && uses(recipe, item));
  return (used.some((item) => item.urgency > 0) ? 100 : 0) + Math.min(3, used.length) * 10;
}

function dinner(ctx, dateKey, only, focus = false) {
  const day = dayNumber(dateKey);
  if (!Number.isFinite(day)) return null;
  const recipes = ctx.pool ?? pool(ctx);
  const near = neighbours(ctx, day);
  const { mains, strict } = mainCandidates(ctx, recipes, day, near, only);
  if (!mains.length) return null;
  // Başka akşam için zaten planlanan ürün yeniden öne çekilmez.
  const pantry = usablePantry(ctx, day).filter((item) => !near.some((entry) => entry.day >= today(ctx) && !(entry.day > item.expiry) && [entry.main, ...entry.sides].some((recipe) => recipe && uses(recipe, item))));
  const ranked = mains
    .map((recipe) => ({ recipe, score: mainScore(ctx, recipe, day, pantry) + varietyScore(recipe, near, day) + (focus ? pantryFirst(recipe, pantry) : 0) }))
    .sort((a, b) => b.score - a.score || (a.recipe.id < b.recipe.id ? -1 : 1));
  for (const { recipe } of ranked) {
    const found = bestSides(ctx, recipes, recipe, day, near, pantry);
    if (found) return { main: recipe, sides: serve(found.sides), pantry, near, day, strict };
  }
  // Eşlikçilerin hepsi sevilmeyen listesindeyse tek başına ana yemek, boş sofradan iyidir.
  return { main: ranked[0].recipe, sides: [], pantry, near, day, strict };
}

const list = (names) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} ve ${names[names.length - 1]}` : names[0]);

function reasonFor(ctx, { main, sides, pantry, near }) {
  const dishes = [main, ...sides];
  const inDish = (test) => pantry.filter((item) => test(item) && dishes.some((dish) => uses(dish, item))).map((item) => item.name);
  const expiring = [...new Set(inDish((item) => item.urgency > 0))];
  if (expiring.length) return { code: 'expiry', text: `Tarihi yaklaşan malzemeler değerlensin: ${list(expiring.slice(0, 3))}.` };
  const low = [...new Set(inDish((item) => item.low && !item.minor))];
  if (low.length) return { code: 'low_stock', text: `Dolabında azalanlar bitmeden kullanılsın: ${list(low.slice(0, 3))}.` };
  const have = [...new Set(inDish((item) => !item.minor))];
  if (have.length >= 2) return { code: 'pantry', text: `Dolabında olanlarla kuruldu: ${list(have.slice(0, 3))}.` };
  if ((ctx.liked ?? []).includes(main.id)) return { code: 'liked', text: 'Sevdiğin bir yemek; yine sofrada olsun.' };
  if (ctx.prefs.fitOn && main.fitGoals.includes(ctx.prefs.fitGoal)) return { code: 'fit', text: 'Fit hedefin düşünülerek seçildi.' };
  if (have.length) return { code: 'pantry', text: `Dolabında zaten var: ${have[0]}.` };
  if (main.mins <= 30) return { code: 'quick', text: `Ana yemek yaklaşık ${main.mins} dakikada hazır.` };
  const others = near.map((entry) => entry.main).filter(Boolean);
  if (others.length >= 2 && !others.some((other) => other.base === main.base)) {
    const text = { balik: 'Haftanın balık sofrası.', bakliyat: 'Haftanın bakliyat sofrası.', tavuk: 'Haftaya tavukla çeşit katar.' }[main.base];
    return { code: 'variety', text: text ?? 'Öteki akşamlardan farklı bir tat.' };
  }
  return { code: 'general', text: 'Ev usulü, sade bir akşam sofrası.' };
}

export function suggestDinner(ctx, dateKey) {
  const found = dinner(ctx, dateKey, undefined, true);
  if (!found) return null;
  return { menu: { dishes: [found.main, ...found.sides].map((recipe) => recipe.id) }, reason: reasonFor(ctx, found) };
}

/** Seçilmiş bir ana yemeğin yanına 1-2 uyumlu eşlikçi ("Tek yemek"ten menüye geçiş). */
export function suggestSides(ctx, dateKey, mainId) {
  const day = dayNumber(dateKey);
  const main = ctx.recipes.find((recipe) => recipe.id === mainId);
  if (!main || !Number.isFinite(day) || !TABLES[dishTraits(main).style]) return [];
  const found = bestSides(ctx, pool(ctx), main, day, neighbours(ctx, day), usablePantry(ctx, day));
  return found ? serve(found.sides).map((recipe) => recipe.id) : [];
}

export function suggestWeek(ctx, dateKeys) {
  const plan = { ...(ctx.plan ?? {}) };
  const open = [...new Set(dateKeys)].filter((dateKey) => Number.isFinite(dayNumber(dateKey)) && !plan[dateKey]?.dishes?.length).sort();
  const byId = new Map(ctx.recipes.map((recipe) => [recipe.id, recipe]));
  const recipes = pool(ctx);
  const fill = (dateKey, only) => {
    const found = dinner({ ...ctx, plan, pool: recipes }, dateKey, only);
    if (!found || (only && !found.strict)) return false;
    plan[dateKey] = { dishes: [found.main, ...found.sides].map((recipe) => recipe.id) };
    return true;
  };
  // Haftanın balığı ve bakliyatı önce yerleşir ki kalan günler onlara yer bıraksın.
  if (new Set(dateKeys).size >= 5) {
    // Tarihi yaklaşan ürünün günleri mümkünse o ürüne kalır.
    const busy = (dateKey) => usablePantry(ctx, dayNumber(dateKey)).some((item) => item.urgency > 0);
    for (const wanted of [isFish, (recipe) => recipe.base === 'bakliyat']) {
      const have = dateKeys.some((dateKey) => plan[dateKey]?.dishes?.length && byId.has(plan[dateKey].dishes[0]) && wanted(byId.get(plan[dateKey].dishes[0])));
      if (have) continue;
      const order = open.filter((dateKey) => !plan[dateKey]?.dishes?.length).sort((a, b) => Number(busy(a)) - Number(busy(b)) || chance(ctx.seed ?? 0, a, wanted === isFish) - chance(ctx.seed ?? 0, b, wanted === isFish));
      order.some((dateKey) => fill(dateKey, wanted));
    }
  }
  for (const dateKey of open) if (!plan[dateKey]?.dishes?.length) fill(dateKey);
  return plan;
}

export function swapOptions(ctx, dateKey, menu, dishId, limit = 6) {
  const byId = new Map(ctx.recipes.map((recipe) => [recipe.id, recipe]));
  const at = menu.dishes.indexOf(dishId);
  const day = dayNumber(dateKey);
  if (at < 0 || !Number.isFinite(day)) return [];
  const dishes = menu.dishes.map((id) => byId.get(id)).filter(Boolean);
  const current = byId.get(dishId);
  const rest = dishes.filter((recipe) => recipe.id !== dishId);
  const near = neighbours(ctx, day);
  const pantry = usablePantry(ctx, day);
  const recipes = pool(ctx).filter((recipe) => !menu.dishes.includes(recipe.id) && fitsTogether([recipe, ...rest]));
  let scored;
  if (at === 0) {
    const open = recipes.filter((recipe) => isDinnerMain(recipe) && withinTime(ctx, recipe, day) && !VARIETY[0].broken(recipe, near, day));
    scored = open.map((recipe) => ({ recipe, score: mainScore(ctx, recipe, day, pantry) + varietyScore(recipe, near, day) - (VARIETY.slice(1).some((rule) => rule.broken(recipe, near, day)) ? 25 : 0) + (rest.length && !tableWeight(recipe, rest) ? -40 : 0) }));
  } else {
    const main = byId.get(menu.dishes[0]);
    // Tatlı ve içeceğin sofrada yuvası yoktur; elle eklenmişse aynı görevdekilerle değişir.
    const extra = !!current && (current.role === 'tatli' || current.role === 'icecek') && !dishTraits(current).slot && !COLD_DRINKS.has(current.id);
    const open = recipes.filter((recipe) => recipe.role === (current?.role ?? recipe.role) && (extra || dishTraits(recipe).slot || COLD_DRINKS.has(recipe.id)) && !(dishTraits(recipe).slot === 'corba' && NO_SOUP.has(main?.id)));
    scored = open.map((recipe) => {
      const sides = [recipe, ...rest.filter((dish) => dish !== main)];
      const known = main && TABLES[dishTraits(main).style];
      return { recipe, score: (main ? sideScore(ctx, main, recipe, day, pantry) : 0) + sideVariety(recipe, near, day) + (known && !tableWeight(main, sides) ? -25 : 0) };
    });
  }
  return scored.sort((a, b) => b.score - a.score || (a.recipe.id < b.recipe.id ? -1 : 1)).slice(0, limit).map((item) => item.recipe);
}

export function cookFromPantry(ctx, limit = 12) {
  const pantry = usablePantry(ctx, today(ctx));
  const stocked = (ctx.pantry ?? []).filter((item) => item.state !== 'finished' && !(item.expiry && dayNumber(item.expiry) < today(ctx)));
  return pool(ctx)
    .map((recipe) => {
      const names = [...new Set(ingredientNames(recipe).filter((name) => !findIngredient(name)?.hidden))];
      const have = names.filter((name) => stocked.some((item) => sameIngredient(item.name, name)));
      const missing = names.filter((name) => !have.includes(name));
      const real = have.filter((name) => !findIngredient(name)?.staple);
      const toBuy = missing.filter((name) => !findIngredient(name)?.staple).length;
      const score = pantryScore(recipe, pantry) + (real.length / (real.length + toBuy || 1)) * 40 - toBuy * 6 + tasteScore(ctx, recipe) * 0.3;
      return { recipe, have, missing, real: real.length, score };
    })
    .filter((item) => item.real > 0)
    .sort((a, b) => b.score - a.score || a.recipe.mins - b.recipe.mins || (a.recipe.id < b.recipe.id ? -1 : 1))
    .slice(0, limit)
    .map(({ recipe, have, missing }) => ({ recipe, have, missing }));
}

// ---------------------------------------------------------------- arama ve besin

const ROLE_WORDS = { ana: 'ana yemek', corba: 'corba', yan: 'yan yanina', salata: 'salata meze', kahvalti: 'kahvalti', tatli: 'tatli', icecek: 'icecek' };
const BASE_WORDS = { et: 'et kirmizi et', kiyma: 'et kiyma', tavuk: 'tavuk', balik: 'balik deniz urunu', bakliyat: 'bakliyat baklagil', sebze: 'sebze', hamur: 'hamur isi', yumurta: 'yumurta', diger: '' };
const words = (text) => foldText(text).split(/[^a-z0-9]+/).filter(Boolean);
/** kabak → kabağı, dolap → dolabı: sondaki sert ünsüz yumuşayabilir. */
const softened = (token) => (/k$/.test(token) && token.length > 3 ? `${token.slice(0, -1)}g` : /p$/.test(token) && token.length > 3 ? `${token.slice(0, -1)}b` : token);

export function searchRecipes(recipes, query) {
  const tokens = words(query);
  // Yalnız simge ya da noktalama yazıldıysa (🍕, ?) hiçbir şey eşleşmez; boş aramada hepsi döner.
  if (!tokens.length) return String(query ?? '').trim() ? [] : [...recipes];
  const starts = (list, token) => list.some((word) => word.startsWith(token) || word.startsWith(softened(token)));
  return recipes
    .map((recipe, index) => {
      const title = words(recipe.title);
      const rest = [...ingredientNames(recipe).flatMap(words), ...words(`${ROLE_WORDS[recipe.role]} ${BASE_WORDS[recipe.base]}`), ...recipe.tags.map(foldText)];
      let score = 0;
      for (const token of tokens) {
        const known = findIngredient(token);
        if (starts(title, token)) score += title[0].startsWith(token) ? 12 : 10;
        else if (starts(rest, token)) score += 4;
        else if (known && ingredientNames(recipe).some((name) => sameIngredient(name, known.name))) score += 3;
        else return null;
      }
      return { recipe, index, score };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((item) => item.recipe);
}

export function menuNutrition(recipes, menu) {
  const byId = new Map(recipes.map((recipe) => [recipe.id, recipe]));
  const total = { kcal: 0, protein_g: 0, carbs_g: 0, fat_g: 0, fiber_g: 0 };
  const missing = [];
  for (const id of menu.dishes) {
    const nutrition = byId.get(id)?.nutrition;
    if (!nutrition) missing.push(id);
    else for (const key of Object.keys(total)) total[key] = Number((total[key] + nutrition[key]).toFixed(2));
  }
  return { total, complete: menu.dishes.length > 0 && missing.length === 0, missing };
}
