// OTOMATİK KOPYA: engine/dishes.mjs. Elle düzenleme; `npm run sync-engine` ile yenile.
/**
 * Yemeklerin sofradaki yeri: görev (ana, çorba, salata…), ana malzeme türü ve eşleştirme özellikleri.
 * Önce malzemeye ve etikete bakan kurallar çalışır; kuralın yanıldığı tarifler aşağıda adıyla düzeltilir.
 */
import { parseAmount } from './amounts.js';
import { findIngredient, foldText } from './ingredients.js';

const ids = (text) => text.trim().split(/\s+/).map((name) => `recipe_${name}`);
const table = (rows) => new Map(Object.entries(rows).flatMap(([value, names]) => ids(names).map((id) => [id, value])));

const ROLE_FIXES = table({
  ana: 'tavuklu_salata tonbalikli_salata yumurtali_marul_salata tavuklu_makarna_salatasi peynirli_borek ispanakli_gozleme avokadolu_ton_sandvic mucedderi mercimek_kofte',
  yan: 'karisik_sebze_sote pazi_sote zeytinyagli_yaprak_sarma sigara_boregi misir_ekmegi',
  salata: 'nohutlu_salata kisir yogurtlu_patlican_kizartma acili_ezme cacik haydari havuc_tarator kuru_fasulye_piyazi',
  kahvalti: 'elmali_yulaf pankek',
  tatli: 'tatli_krep suzme_yogurtlu_meyve',
  icecek: 'meyveli_smoothie limonata ayran visne_kompostosu zencefilli_limonlu_cay salep nane_limon',
});

const has = (tags, name) => tags.includes(name);

export function roleOf(recipe) {
  const fixed = ROLE_FIXES.get(recipe.id);
  if (fixed) return fixed;
  const tags = recipe.tags ?? [];
  const title = foldText(recipe.title);
  if (/limonata|ayran|smoothie|salep|komposto|serbet|( |^)cayi?$/.test(title)) return 'icecek';
  if (has(tags, 'corba')) return 'corba';
  if (has(tags, 'tatli')) return 'tatli';
  if (has(tags, 'kahvalti')) return 'kahvalti';
  if (/salata|cacik|haydari|ezme|piyaz|tarator/.test(title)) return 'salata';
  if (has(tags, 'yan')) return 'yan';
  return 'ana';
}

const RED_MEAT = /(^| )(dana|kuzu|et|bonfile|kusbasi|sucuk|pastirma|sosis|salam|jambon|kavurma|ciger)( |$)/;
const FISH = /(^| )(balik|baligi|somon|levrek|cipura|hamsi|alabalik|sardalya|ton|palamut|istavrit|uskumru|lufer|mezgit|karides|midye|kalamar|ahtapot)( |$)/;
const POULTRY = /(^| )(tavuk|hindi|pilic)( |$)/;
const LEGUME = /mercimek|nohut|kuru fasulye|barbunya|borulce/;
const DOUGH = /^(yufka|lavas|tortilla|ekmek|hamburger ekmegi)$/;
const PASTA = /makarna|spagetti|penne|eriste|noodle|lazanya|sehriye|kuskus/;

/** Tek malzemenin hayvansal türü: 'et' | 'kiyma' | 'tavuk' | 'balik' | null. */
export function meatKind(ingredient) {
  const name = foldText(ingredient);
  if (FISH.test(name)) return 'balik';
  if (POULTRY.test(name)) return 'tavuk';
  if (/kiyma/.test(name)) return 'kiyma';
  return RED_MEAT.test(name) ? 'et' : null;
}

export const ingredientNames = (recipe) => recipe.ingredients.map(([, name]) => name);

function measure(recipe, pattern, unit) {
  let total = 0;
  for (const [quantity, name] of recipe.ingredients) {
    const amount = parseAmount(quantity);
    if (amount?.unit === unit && pattern.test(foldText(name))) total += amount.value;
  }
  return total;
}

const isDough = (recipe) => ingredientNames(recipe).some((name) => DOUGH.test(foldText(name))) || measure(recipe, /^un$/, 'su bardağı') >= 1;

export function baseOf(recipe) {
  const role = recipe.role ?? roleOf(recipe);
  if (role === 'tatli' || role === 'icecek') return 'diger';
  const names = ingredientNames(recipe);
  const meats = names.map(meatKind);
  for (const kind of ['kiyma', 'et', 'balik', 'tavuk']) if (meats.includes(kind)) return kind;
  const folded = names.map(foldText);
  if (folded.some((name) => LEGUME.test(name))) return 'bakliyat';
  if (isDough(recipe) || PASTA.test(folded[0])) return 'hamur';
  if (/pirinc|bulgur|muz/.test(folded[0])) return 'diger';
  if (folded[0] === 'yumurta' || (folded.includes('yumurta') && foldText(recipe.title).includes('yumurta'))) return 'yumurta';
  return findIngredient(names[0])?.aisle === 'sebze' ? 'sebze' : 'diger';
}

/** Ana yemeğin sofradaki biçimi; hangi eşlikçilerin yakışacağını belirler. */
const STYLE_FIXES = table({
  sulu: 'kuru_fasulye karniyarik kiymali_karnabahar patlican_musakka nohutlu_ispanak mercimek_dal nohutlu_tavuk tavuklu_bezelye tavuklu_ispanak et_haslama domates_soslu_kofte karides_guvec',
  izgara: 'firinda_baharatli_tavuk kofteli_patates_tepsi tavuk_but_sebze_tencere firinda_kuzu_incik izmir_kofte etli_guvec',
  dolma: 'kiymali_ispanak lahana_sarmasi kiymali_kabak_dolmasi etsiz_biber_dolmasi',
  zeytinyagli: 'zeytinyagli_ispanak zeytinyagli_barbunya zeytinyagli_nohut',
  durum: 'ev_yapimi_hamburger tavuklu_lavas_wrap kiymali_taco tavuklu_quesadilla avokadolu_ton_sandvic ekmek_pizzasi',
  salata: 'tavuklu_salata tonbalikli_salata yumurtali_marul_salata tavuklu_makarna_salatasi',
  hafif: 'mucver misir_koftesi yumurtali_ispanak menemen cilbir patatesli_yumurta mercimek_kofte',
  pilav: 'mucedderi tavuklu_pilav tonbalikli_pilav kizarmis_pilav',
  makarna: 'ev_manti',
});

/** Akşam sofrasına ana yemek olarak konabilecek kahvaltılıklar. */
const EVENING_EGGS = new Set(ids('menemen cilbir patatesli_yumurta'));
/** Öğle atıştırması sayılır; kendiliğinden akşam menüsüne konmaz, kullanıcı elle seçebilir. */
const SNACKS = new Set(ids('avokadolu_ton_sandvic ekmek_pizzasi'));
export const isDinnerMain = (recipe) => (recipe.role === 'ana' && !SNACKS.has(recipe.id)) || EVENING_EGGS.has(recipe.id);

/** Yoğurt yalnız marinede: yanında cacık olabilir. */
const YOGURT_MARINADE = new Set(ids('tavuk_sis tavada_tavuk_doner izgara_tavuk_pirzola'));
/** Patatesli ama yanında pilav da yenen tencere yemekleri. */
const RICE_WITH_POTATO = new Set(ids('tas_kebabi orman_kebabi izmir_kofte etli_bezelye etli_turlu kiymali_patates'));

const FILLER = new Set(['sogan', 'sarimsak', 'limon', 'biber', 'maydanoz', 'dereotu', 'nane', 'feslegen', 'su', 'un', 'yumurta', 'galeta unu', 'nisasta', 'yogurt', 'tereyagi']);
const stem = (word) => word.slice(0, Math.max(3, Math.min(word.length - 1, 6)));

function starsOf(recipe) {
  const title = foldText(recipe.title);
  const stars = new Set();
  recipe.ingredients.forEach(([, name], index) => {
    const item = findIngredient(name);
    const group = foldText(item?.group ?? name);
    if (FILLER.has(group) || item?.aisle === 'temel') return;
    const key = foldText(name).replace(/^(haslanmis|kuru|taze|beyaz|sivri|dana|kuzu|suzme) /, '');
    const titled = group !== 'salatalik' && title.split(/[^a-z0-9]+/).some((word) => word.startsWith(stem(key.split(' ')[0])));
    // Domates her yemekte var; yalnız çorbada ya da ilk sıradaysa yemeğin yıldızı sayılır.
    if (index === 0 || (titled && (group !== 'domates' || recipe.role === 'corba'))) stars.add(LEGUME.test(group) ? group.replace(/^(haslanmis|kirmizi|yesil|kuru) /, '') : group);
  });
  return stars;
}

function carbOf(recipe) {
  if (measure(recipe, /pirinc$/, 'su bardağı') >= 0.75 && recipe.role !== 'corba') return 'pilav';
  const names = ingredientNames(recipe).map(foldText);
  if (names.some((name) => PASTA.test(name)) && !(recipe.role === 'yan' && names.includes('pirinc'))) return 'makarna';
  if (measure(recipe, /bulgur$/, 'su bardağı') >= 0.75) return 'pilav';
  if (names.some((name) => /pirinc$/.test(name))) return 'pilav-az';
  if (isDough(recipe)) return 'hamur';
  return measure(recipe, /^patates$/, 'adet') >= 2 || measure(recipe, /^patates$/, 'g') >= 400 ? 'patates' : null;
}

function styleOf(recipe, carb) {
  const fixed = STYLE_FIXES.get(recipe.id);
  if (fixed) return fixed;
  const title = foldText(recipe.title);
  if (carb === 'makarna') return 'makarna';
  if (recipe.base === 'balik') return 'balik';
  if (carb === 'hamur') return 'hamur';
  if (/salata/.test(title)) return 'salata';
  if (/dolma|sarma/.test(title)) return 'dolma';
  if (/pilav/.test(title)) return 'pilav';
  if (/kofte|izgara|sis|firinda|doner|pirzola|citir|kanat/.test(title)) return 'izgara';
  return recipe.base === 'sebze' ? 'zeytinyagli' : 'sulu';
}

function slotOf(recipe, carb, yogurt) {
  if (recipe.role === 'corba') return 'corba';
  if (recipe.role === 'icecek') return recipe.id === 'recipe_ayran' ? 'ayran' : null;
  if (recipe.role === 'yan') {
    if (recipe.id === 'recipe_misir_ekmegi') return null;
    if (recipe.id === 'recipe_zeytinyagli_yaprak_sarma') return 'sarma';
    return { pilav: 'pilav', makarna: 'pilav', patates: 'patates', hamur: 'borek' }[carb] ?? 'sebze';
  }
  if (recipe.role !== 'salata') return null;
  if (carb && carb !== 'patates') return 'meze';
  if (yogurt) return carb === 'patates' ? 'meze' : 'yogurtlu';
  return recipe.base === 'bakliyat' ? 'meze' : 'salata';
}

/** Çoğu yemeğe az miktarda giren, iki tabakta birden bulunması göze batmayan malzemeler. */
const EVERYDAY = new Set(['domates', 'havuc', 'patates', 'salatalik', 'marul', 'peynir', 'pirinc', 'sehriye', 'misir', 'sut']);
const cache = new WeakMap();

/** Birinin yıldızı öbüründe de var mı? (kabak dolması + kabaklı sebze çorbası) */
export function sharesLead(a, b) {
  const [x, y] = [dishTraits(a), dishTraits(b)];
  const seen = (star, other) => other.stars.has(star) || (!EVERYDAY.has(star) && other.groups.has(star));
  return [...x.stars].some((star) => seen(star, y)) || [...y.stars].some((star) => seen(star, x));
}

/** Tarif başına bir kez hesaplanan eşleştirme özellikleri. */
export function dishTraits(recipe) {
  const known = cache.get(recipe);
  if (known) return known;
  const names = ingredientNames(recipe).map(foldText);
  const steps = foldText(recipe.instructions.join(' '));
  const carb = carbOf(recipe);
  const yogurt = names.some((name) => /yogurt|tarhana/.test(name)) && !YOGURT_MARINADE.has(recipe.id);
  const traits = {
    carb,
    yogurt,
    style: styleOf(recipe, carb),
    slot: slotOf(recipe, carb, yogurt),
    stars: starsOf(recipe),
    groups: new Set(ingredientNames(recipe).map((name) => foldText(findIngredient(name)?.group ?? name))),
fried: /sicak yag|citir olana|yagda kizart/.test(steps) || /kizartma/.test(foldText(recipe.title)),
    spicy: names.some((name) => /pul biber|aci biber|kori/.test(name)),
    meats: new Set(ingredientNames(recipe).map(meatKind).filter(Boolean)),
    legume: names.some((name) => LEGUME.test(name)),
    riceWithPotato: RICE_WITH_POTATO.has(recipe.id),
  };
  cache.set(recipe, traits);
  return traits;
}
