// OTOMATİK KOPYA: engine/guests.mjs. Elle düzenleme; `npm run sync-engine` ile yenile.
/**
 * Misafir sofrası: kişi sayısına ve tarza göre tam Türk sofrası, yemek değiştirme ve servis saatinden geriye hazırlık planı.
 * Kurala dayalıdır. Alerji ve "sevmediklerim" kapısı allowedRecipes ile aynen uygulanır. Süreler yaklaşıktır.
 */
import { dishTraits, isDinnerMain } from './dishes.js';
import { sameIngredient } from './ingredients.js';
import { allowedRecipes, chance, clash, seasonScore } from './menu.js';
import { prepActions } from './prep.js';
import { cookSchedule, formatClock, parseClock } from './schedule.js';

export const COURSES = Object.freeze([
  { key: 'corba', label: 'Çorba' },
  { key: 'ana', label: 'Ana yemek' },
  { key: 'pilav', label: 'Pilav ya da garnitür' },
  { key: 'zeytinyagli', label: 'Zeytinyağlı ya da meze' },
  { key: 'salata', label: 'Salata ya da yoğurtlu' },
  { key: 'tatli', label: 'Tatlı' },
]);
export const GUEST_STYLES = Object.freeze([
  { key: 'klasik', label: 'Klasik', hint: 'Alışılmış ev sofrası' },
  { key: 'ozenli', label: 'Özenli', hint: 'Emek isteyen yemekler' },
  { key: 'hafif', label: 'Hafif', hint: 'Sebze, tavuk, balık' },
  { key: 'pratik', label: 'Pratik', hint: 'Kısa süren yemekler' },
]);

const ids = (text) => new Set(text.split(' ').map((name) => `recipe_${name}`));
/** Misafire tatlı diye çıkarılmayan kahvaltılık ve atıştırmalıklar. */
const NOT_GUEST_DESSERT = ids('tatli_krep suzme_yogurtlu_meyve enerji_topu muzlu_yulaf_kurabiye yogurt_dondurmasi');
const FRESH_DESSERT = ids('irmik_helvasi meyve_salatasi firinda_elma');
/** Misafire sık çıkarılan ana yemekler, tarza göre. */
const GUEST_MAINS = {
  klasik: ids('karniyarik izgara_kofte izmir_kofte tas_kebabi orman_kebabi etli_guvec firinda_kuzu_incik firinda_baharatli_tavuk patlican_musakka kadinbudu_kofte etli_nohut kuru_fasulye dana_sote tavuk_sis'),
  ozenli: ids('firinda_kuzu_incik orman_kebabi tas_kebabi karniyarik ev_manti etli_guvec izmir_kofte lahana_sarmasi kadinbudu_kofte lazanya firinda_levrek karides_guvec kabakli_kofte'),
  hafif: ids('firinda_somon firinda_levrek firinda_cipura firinda_alabalik firinda_sebzeli_tavuk_gogsu izgara_tavuk_pirzola tavuk_sis tavuklu_bezelye tavuklu_ispanak zeytinyagli_enginar'),
  pratik: ids('tavuk_sote mantarli_tavuk_sote dana_sote izgara_kofte firinda_somon tavada_tavuk_doner firinda_tavuk_kofte mantarli_kremali_tavuk tavuk_kori hindi_sote'),
};
const KEEPING_MEZE = ids('patlican_salatasi acili_ezme haydari zeytinyagli_yaprak_sarma');

function courseOf(recipe) {
  const { style, slot } = dishTraits(recipe);
  if (recipe.role === 'corba') return 'corba';
  if (recipe.role === 'tatli') return NOT_GUEST_DESSERT.has(recipe.id) ? null : 'tatli';
  if (slot === 'sarma' || slot === 'meze' || style === 'zeytinyagli') return 'zeytinyagli';
  if (recipe.role === 'yan') return slot === 'pilav' || slot === 'patates' ? 'pilav' : null;
  if (recipe.role === 'salata') return 'salata';
  return recipe.role === 'ana' && isDinnerMain(recipe) && !['durum', 'salata', 'hafif'].includes(style) ? 'ana' : null;
}

function score(ctx, style, recipe, course) {
  const traits = dishTraits(recipe);
  const day = Math.floor((ctx.now ?? new Date()).getTime() / 86400000);
  let value = chance(ctx.seed ?? 0, course, recipe.id) * 40 + seasonScore(recipe, day) * 1.5;
  if ((ctx.liked ?? []).includes(recipe.id)) value += 12;
  if ((ctx.pantry ?? []).some((item) => item.state !== 'finished' && recipe.ingredients.some(([, name]) => sameIngredient(name, item.name)))) value += 3;
  if (recipe.tags.includes('dunya')) value -= 25;
  if (course === 'ana' && GUEST_MAINS[style].has(recipe.id)) value += 55;
  if (course === 'pilav') value += traits.slot === 'pilav' ? 35 : 0;
  if (style === 'klasik') value += (recipe.tags.includes('sofra') ? 12 : 0) - (recipe.mins > 100 ? 8 : 0);
  if (style === 'ozenli') value += Math.min(recipe.mins, 120) * 0.25 + (course === 'ana' && (recipe.base === 'et' || recipe.base === 'kiyma') ? 18 : 0);
  if (style === 'hafif') value += (recipe.fit ? 20 : 0) + (course === 'ana' && ['tavuk', 'balik', 'sebze'].includes(recipe.base) ? 20 : 0) - (traits.fried ? 40 : 0);
  if (style === 'pratik') value -= recipe.mins * 0.9;
  return value;
}

function candidates(input, course) {
  const style = input.style ?? 'klasik';
  const disliked = new Set(input.disliked ?? []);
  return allowedRecipes(input.recipes, input.prefs)
    .filter((recipe) => !disliked.has(recipe.id) && (courseOf(recipe) === course || (course === 'ana' && style === 'hafif' && recipe.role === 'ana' && dishTraits(recipe).style === 'zeytinyagli')))
    .map((recipe) => ({ recipe, value: score(input, style, recipe, course) }))
    .sort((a, b) => b.value - a.value || (a.recipe.id < b.recipe.id ? -1 : 1))
    .map((item) => item.recipe);
}

/** Tatlı sofranın sonunda gelir; tuzlu yemeklerle çakışma kuralı ona uygulanmaz. */
const fits = (course, recipe, others) => course === 'tatli' || others.every((other) => other.id !== recipe.id && (other.role === 'tatli' || !clash(recipe, other)));

/** Uygun yemeği bulunmayan sıra `missing` içinde döner; boş tabak uydurma yemekle doldurulmaz. */
export function guestMenu(input) {
  const dishes = {};
  const chosen = [];
  const missing = [];
  for (const course of ['ana', 'pilav', 'corba', 'zeytinyagli', 'salata', 'tatli']) {
    let open = candidates(input, course);
    // Misafir sofrasında pilava yer bırakan ana yemek öne alınır (mantı gibi hamurlular ancak başka seçenek yoksa).
    if (course === 'ana') {
      const sides = candidates(input, 'pilav');
      const roomy = open.filter((recipe) => sides.some((side) => dishTraits(side).slot === 'pilav' && !clash(recipe, side)));
      if (roomy.length) open = roomy;
    }
    // Pilav varken patates yerine pilav; hiçbiri uymuyorsa garnitür de olur.
    const found = (course === 'pilav' && open.find((recipe) => dishTraits(recipe).slot === 'pilav' && fits(course, recipe, chosen))) || open.find((recipe) => fits(course, recipe, chosen));
    if (found) {
      dishes[course] = found.id;
      chosen.push(found);
    } else missing.push(course);
  }
  return { dishes, missing };
}

export function guestOptions(input, dishes, course, limit = 6) {
  const others = Object.entries(dishes).filter(([key]) => key !== course).map(([, id]) => input.recipes.find((recipe) => recipe.id === id)).filter(Boolean);
  const open = candidates(input, course).filter((recipe) => recipe.id !== dishes[course] && !others.some((other) => other.id === recipe.id));
  const good = open.filter((recipe) => fits(course, recipe, others));
  return (good.length ? good : open).slice(0, limit);
}

/** Servisten kaç dakika önce hazır olmalı. */
const READY_BEFORE = { corba: 10, ana: 10, pilav: 10, salata: 15, zeytinyagli: 30, tatli: 45 };

function dayBefore(course, recipe) {
  if (course === 'tatli') return !FRESH_DESSERT.has(recipe.id);
  return KEEPING_MEZE.has(recipe.id) || (course === 'zeytinyagli' && dishTraits(recipe).style === 'zeytinyagli');
}

/**
 * "19:30" servis saatine göre hazırlık sırası; saat hesabı cookSchedule ile (tek kişi, elle işler çakışmaz).
 * Saat okunamazsa boş döner.
 */
export function guestTimeline(recipes, dishes, serveAt, guests = 0) {
  const serve = parseClock(serveAt);
  if (serve === null) return [];
  const before = [];
  const soaks = [];
  const cooking = [];
  const notes = new Map();
  let chilled = false;
  for (const { key } of COURSES) {
    const recipe = recipes.find((item) => item.id === dishes[key]);
    if (!recipe) continue;
    const big = guests > recipe.servings * 2 ? ' Miktar büyük; süre uzayabilir, iki kap gerekebilir.' : '';
    if (dayBefore(key, recipe)) {
      chilled = true;
      before.push({ recipeId: recipe.id, title: recipe.title, day: -1, start: '', ready: '', note: `Bir gün önce yap (yaklaşık ${recipe.mins} dk), soğuyunca buzdolabında sakla.${big}` });
      continue;
    }
    for (const action of prepActions(recipe, [], guests || recipe.servings)) {
      if (!action.optional) soaks.push({ recipeId: recipe.id, title: recipe.title, day: -1, start: '', ready: '', note: `${action.title}.` });
    }
    cooking.push({ recipe, readyBefore: READY_BEFORE[key] });
    notes.set(recipe.id, `Yaklaşık ${recipe.mins} dk.${big}`);
  }
  const schedule = cookSchedule(cooking, serveAt);
  if (!before.length && !schedule) return [];
  const step = (at, recipeId, title, ready, note) => ({ at, recipeId, title, day: at < 0 ? -1 : 0, start: formatClock(at), ready, note });
  const today = (schedule?.dishes ?? []).map((dish) => step(dish.start, dish.recipeId, dish.title, formatClock(dish.ready), notes.get(dish.recipeId)));
  today.push(step(serve - 30, null, 'Sofrayı kur', '', chilled ? 'Buzdolabındakileri servis tabaklarına al.' : 'Tabak, bardak, ekmek ve su.'));
  today.push(step(serve, null, 'Servis', '', ['Afiyet olsun.', ...(schedule?.warnings ?? [])].join(' ')));
  today.sort((a, b) => a.at - b.at);
  return [...before, ...soaks, ...today.map(({ at, ...rest }) => rest)];
}

/** Misafir sofrasının adım adım akışı (bir gün önce yapılanlar hariç). */
export function guestSchedule(recipes, dishes, serveAt) {
  const cooking = COURSES.flatMap(({ key }) => {
    const recipe = recipes.find((item) => item.id === dishes[key]);
    return recipe && !dayBefore(key, recipe) ? [{ recipe, readyBefore: READY_BEFORE[key] }] : [];
  });
  return cookSchedule(cooking, serveAt);
}
