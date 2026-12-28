import assert from 'node:assert/strict';
import { test } from 'node:test';
import { allowedRecipes, cookFromPantry, foldText, menuNutrition, searchRecipes, suggestDinner, suggestWeek, swapOptions } from '../index.mjs';
import { days, deepFreeze, PREFS, RECIPES, recipe, stock } from './helpers.mjs';

const WINTER = days('2026-12-28');
const SUMMER = days('2026-07-06');
const now = new Date(2026, 11, 28, 12);
const context = (prefs = {}, extra = {}) => ({ recipes: RECIPES, prefs: { ...PREFS, ...prefs }, pantry: [], now, ...extra });
const dishesOf = (menu) => menu.dishes.map(recipe);
const names = (r) => r.ingredients.map(([, name]) => foldText(name));
const has = (r, pattern) => names(r).some((name) => pattern.test(name));
const cups = (r, pattern) => r.ingredients.filter(([q, name]) => /su bardağı/.test(q) && pattern.test(foldText(name))).reduce((sum, [q]) => sum + (q.startsWith('1/4') ? 0.25 : q.startsWith('1/2') ? 0.5 : q.startsWith('3/4') ? 0.75 : parseFloat(q.replace(',', '.'))), 0);

// Testin kendi, motordan bağımsız ölçütleri.
const PASTA = /^(makarna|spagetti|penne|eriste|noodle|lazanya yapragi|kuskus)$/;
const isPasta = (r) => has(r, PASTA);
const isRice = (r) => r.role !== 'corba' && (cups(r, /pirinc$/) >= 0.75 || cups(r, /bulgur$/) >= 0.75);
const isPastry = (r) => has(r, /^(yufka|lavas|tortilla|ekmek|hamburger ekmegi)$/) || cups(r, /^un$/) >= 1.5;
const yogurtOnTable = (r) => has(r, /yogurt/) && !['recipe_tavuk_sis', 'recipe_tavada_tavuk_doner', 'recipe_izgara_tavuk_pirzola'].includes(r.id);
const isLegume = (r) => has(r, /mercimek|nohut|kuru fasulye|barbunya|borulce/);
const FISH = /somon|levrek|cipura|hamsi|alabalik|sardalya|ton baligi|karides/;
const RED = /kiyma|^dana|^kuzu/;
const POULTRY = /^tavuk|^hindi/;
const COMMON = /^(sogan|kirmizi sogan|sarimsak|limon|limon suyu|sivri biber|domates|havuc|maydanoz|dereotu|nane|feslegen|salca|su|sicak su|tuz|seker|un|yumurta|sut|yogurt|tereyagi|zeytinyagi|sivi yag|kekik|pul biber|karabiber|kimyon|tarcin|patates|misir|salatalik|pirinc|sehriye)$/;

function checkTable(menu, label) {
  const dishes = dishesOf(menu);
  const text = `${label}: ${dishes.map((d) => d.title).join(' + ')}`;
  const [main, ...sides] = dishes;
  assert.ok(main.role === 'ana' || ['recipe_menemen', 'recipe_cilbir', 'recipe_patatesli_yumurta'].includes(main.id), `${text}: ana yemek değil`);
  assert.ok(sides.length >= 1 && sides.length <= 2, `${text}: eşlikçi sayısı`);
  assert.equal(new Set(menu.dishes).size, menu.dishes.length, text);
  for (const side of sides) assert.ok(['corba', 'yan', 'salata'].includes(side.role) || ['recipe_ayran', 'recipe_limonata', 'recipe_visne_kompostosu'].includes(side.id), `${text}: eşlikçi görevi`);
  assert.ok(dishes.filter((d) => isPasta(d) || isRice(d) || isPastry(d)).length <= 1, `${text}: iki hamur/pilav`);
  assert.ok(dishes.filter(yogurtOnTable).length <= 1, `${text}: iki yoğurtlu`);
  assert.ok(dishes.filter(isLegume).length <= 1, `${text}: iki bakliyat`);
  assert.ok(dishes.filter((d) => has(d, FISH) || has(d, RED) || has(d, POULTRY)).length <= 1, `${text}: iki etli`);
  if (dishes.some((d) => has(d, FISH))) assert.ok(!dishes.some((d) => has(d, /yogurt/)), `${text}: balık ve yoğurt`);
  if (menu.dishes.includes('recipe_kisir')) assert.ok(!dishes.some((d) => d.id !== 'recipe_kisir' && isRice(d)), `${text}: kısır ve pilav`);
  const leads = dishes.map((d) => names(d).find((name) => !COMMON.test(name))).filter(Boolean);
  assert.equal(new Set(leads).size, leads.length, `${text}: aynı malzeme iki yemekte`);
}

const FAMILIES = [
  {},
  { weekdayMinutes: 0 },
  { weekdayMinutes: 30, people: 2 },
  { kidAge: '12-23ay', people: 3 },
  { kidAge: '4+', people: 5, weekdayMinutes: 60 },
  { fitOn: true, fitGoal: 'lose' },
  { fitOn: true, fitGoal: 'gain', people: 1 },
  { dislikes: ['grup:balik', 'patlıcan'] },
  { dislikes: ['grup:kirmizi-et', 'grup:tavuk'], weekdayMinutes: 60 },
  { dislikes: ['yoğurt', 'mantar', 'grup:tavuk'] },
];

test('200 seed × 10 aile: her sofra ve her hafta kurallara uyar', () => {
  for (const [f, prefs] of FAMILIES.entries()) {
    const allowed = new Set(allowedRecipes(RECIPES, { ...PREFS, ...prefs }).map((r) => r.id));
    const limit = prefs.weekdayMinutes ?? PREFS.weekdayMinutes;
    for (let seed = 0; seed < 200; seed += 1) {
      const keys = seed % 2 ? SUMMER : WINTER;
      const label = `aile ${f} seed ${seed}`;
      const plan = suggestWeek(context(prefs, { seed }), keys);
      assert.deepEqual(Object.keys(plan).sort(), keys, label);
      keys.forEach((key, i) => {
        checkTable(plan[key], `${label} ${key}`);
        for (const id of plan[key].dishes) assert.ok(allowed.has(id), `${label}: izin verilmeyen ${id}`);
        if (i < 5 && limit > 0) assert.ok(recipe(plan[key].dishes[0]).mins <= limit, `${label}: süre sınırı ${key}`);
      });
      const mains = keys.map((key) => recipe(plan[key].dishes[0]));
      const count = (...bases) => mains.filter((r) => bases.includes(r.base)).length;
      assert.equal(new Set(mains).size, 7, `${label}: ana yemek tekrarı`);
      mains.forEach((r, i) => assert.ok(!i || r.base !== mains[i - 1].base, `${label}: üst üste ${r.base}`));
      assert.ok(count('balik') <= 2, `${label}: balık`);
      if (!prefs.dislikes?.includes('grup:balik')) assert.ok(count('balik') >= 1, `${label}: balık yok`);
      assert.ok(count('bakliyat') >= 1, `${label}: bakliyat yok`);
      assert.ok(count('et', 'kiyma') <= 3, `${label}: kırmızı et`);
      assert.ok(new Set(keys.flatMap((key) => plan[key].dishes.slice(1))).size >= 6, `${label}: eşlikçiler tekdüze`);
    }
  }
});

test('tek akşam önerisi: 200 seed kurallı ve tekrarlanabilir, seed değişince sofra değişir', () => {
  const seen = new Set();
  for (let seed = 0; seed < 200; seed += 1) {
    const first = suggestDinner(context({}, { seed }), '2026-12-29');
    checkTable(first.menu, `seed ${seed}`);
    assert.ok(first.reason.text.endsWith('.'));
    assert.deepEqual(suggestDinner(context({}, { seed, recipes: [...RECIPES].reverse() }), '2026-12-29'), first, 'tarif sırası sonucu değiştirmemeli');
    seen.add(first.menu.dishes[0]);
  }
  assert.ok(seen.size >= 25, `yalnız ${seen.size} farklı ana yemek`);
});

test('dolu günler korunur, girdi değişmez, mevcut plandaki yemek yinelenmez', () => {
  const plan = { [WINTER[1]]: { dishes: ['recipe_kiymali_makarna', 'recipe_coban_salata'] }, '2026-12-27': { dishes: ['recipe_tavuk_sote'] }, [WINTER[4]]: { dishes: ['recipe_hamsi_tava'] } };
  for (let seed = 0; seed < 60; seed += 1) {
    const ctx = deepFreeze(context({}, { seed, plan, pantry: [stock('ıspanak', { expiry: '2026-12-29' })] }));
    const week = suggestWeek(ctx, WINTER);
    for (const key of Object.keys(plan)) assert.deepEqual(week[key], plan[key]);
    const mains = [...WINTER, '2026-12-27'].map((key) => week[key].dishes[0]).filter((id) => ['recipe_kiymali_makarna', 'recipe_tavuk_sote', 'recipe_hamsi_tava'].includes(id));
    assert.equal(mains.length, 3);
    assert.notEqual(recipe(week[WINTER[0]].dishes[0]).base, 'tavuk');
    assert.notEqual(recipe(week[WINTER[0]].dishes[0]).base, 'kiyma');
    assert.deepEqual(suggestWeek(ctx, WINTER), week);
  }
});

test('sevmediklerim: grup, küçük payda kullanılan malzeme ve yakın adlar', () => {
  const left = (...dislikes) => allowedRecipes(RECIPES, { ...PREFS, dislikes });
  const gone = (id, ...dislikes) => assert.ok(!left(...dislikes).includes(recipe(id)), `${id} kalmamalı: ${dislikes}`);
  const stays = (id, ...dislikes) => assert.ok(left(...dislikes).includes(recipe(id)), `${id} kalmalı: ${dislikes}`);
  assert.ok(left('grup:balik').every((r) => !has(r, FISH)));
  assert.ok(left('grup:kirmizi-et').every((r) => !has(r, RED)));
  assert.ok(left('grup:tavuk').every((r) => !has(r, POULTRY)));
  gone('avokadolu_ton_sandvic', 'grup:balik');
  gone('tavuklu_sehriye_corbasi', 'grup:tavuk');
  gone('kirmizi_mercimek_corbasi', 'mercimek');
  gone('yesil_mercimek_corbasi', 'mercimek');
  stays('kirmizi_mercimek_corbasi', 'yeşil mercimek');
  gone('peynirli_makarna', 'peynir');
  gone('nohutlu_salata', 'soğan');
  stays('hamsi_tava', 'mısır');
  stays('penne_arrabbiata', 'biber');
  gone('kadinbudu_kofte', 'Yumurta');
  assert.equal(left('', '  ').length, RECIPES.length);
});

test('beğenilmeyen tarif eşlikçi olarak da gelmez, beğenilen öne çıkar', () => {
  const sides = ['recipe_coban_salata', 'recipe_mevsim_salata', 'recipe_cacik'];
  let liked = 0;
  let plain = 0;
  for (let seed = 0; seed < 100; seed += 1) {
    const { menu } = suggestDinner(context({}, { seed, disliked: sides }), WINTER[0]);
    assert.ok(!menu.dishes.some((id) => sides.includes(id)));
    const favourite = 'recipe_tavuk_sote';
    plain += Number(suggestDinner(context({}, { seed }), WINTER[0]).menu.dishes[0] === favourite);
    liked += Number(suggestDinner(context({}, { seed, liked: [favourite] }), WINTER[0]).menu.dishes[0] === favourite);
  }
  assert.ok(liked > plain && liked < 60, `beğeni hafif etki etmeli: ${plain} → ${liked}`);
});

test('dolap: tarihi yaklaşan öne gelir; biten ve tarihi geçen gelmez', () => {
  const used = (item) => {
    let count = 0;
    for (let seed = 0; seed < 50; seed += 1) count += Number(dishesOf(suggestDinner(context({}, { seed, pantry: [item] }), WINTER[0]).menu).some((r) => r.ingredients.some(([, name]) => name === 'karnabahar')));
    return count;
  };
  const none = used(stock('havuç'));
  assert.ok(used(stock('karnabahar', { expiry: '2026-12-30' })) >= 40);
  assert.ok(used(stock('karnabahar')) > none);
  assert.equal(used(stock('karnabahar', { expiry: '2026-12-30', state: 'finished' })), used(stock('tuz')));
  assert.equal(used(stock('karnabahar', { expiry: '2026-12-26' })), used(stock('tuz')));
  const { menu, reason } = suggestDinner(context({}, { pantry: [stock('ıspanak', { expiry: '2026-12-29' })] }), WINTER[0]);
  assert.equal(reason.code, 'expiry');
  assert.match(reason.text, /ıspanak/);
  assert.ok(dishesOf(menu).some((r) => r.ingredients.some(([, name]) => name === 'ıspanak')));
});

test('Fit hedefi ve küçük çocuk seçimi yönlendirir', () => {
  const share = (prefs, test) => {
    let count = 0;
    for (let seed = 0; seed < 60; seed += 1) count += dishesOf(suggestDinner(context(prefs, { seed }), WINTER[6]).menu).filter(test).length;
    return count;
  };
  const frying = (r) => /sıcak yağ|çıtır olana/i.test(r.instructions.join(' '));
  assert.equal(share({ fitOn: true, fitGoal: 'lose' }, frying), 0);
  const isLose = (r) => r.role === 'ana' && r.fitGoals.includes('lose');
  assert.ok(share({ fitOn: true, fitGoal: 'lose' }, isLose) > share({}, isLose) * 1.4);
  const spicy = (r) => has(r, /pul biber|aci biber/);
  assert.ok(share({ kidAge: '12-23ay' }, spicy) <= share({}, spicy) / 3);
});

test('uygun tarif kalmayınca null; eşlikçi kalmayınca ana yemek yine gelir', () => {
  assert.equal(suggestDinner(context({}, { recipes: [] }), WINTER[0]), null);
  assert.equal(suggestDinner(context({ weekdayMinutes: 1 }), WINTER[0]), null);
  assert.deepEqual(suggestDinner(context({}, { recipes: [recipe('tavuk_sote')] }), WINTER[0]).menu, { dishes: ['recipe_tavuk_sote'] });
  assert.equal(suggestDinner(context(), 'yarın'), null);
});

test('değiştirme seçenekleri aynı görevde, sofraya uyumlu ve menüde olmayanlardan', () => {
  for (let seed = 0; seed < 60; seed += 1) {
    const ctx = context({}, { seed });
    const plan = suggestWeek(ctx, WINTER);
    const key = WINTER[seed % 7];
    const menu = plan[key];
    for (const [at, id] of menu.dishes.entries()) {
      const options = swapOptions({ ...ctx, plan }, key, menu, id, 5);
      assert.ok(options.length >= 1 && options.length <= 5, `${id} için seçenek yok`);
      for (const option of options) {
        assert.ok(!menu.dishes.includes(option.id));
        if (at > 0) assert.equal(option.role, recipe(id).role);
        else if (seed % 7 < 5) assert.ok(option.mins <= 45);
        checkTable({ dishes: menu.dishes.map((dish) => (dish === id ? option.id : dish)) }, `değişim seed ${seed}`);
      }
    }
  }
  assert.deepEqual(swapOptions(context(), WINTER[0], { dishes: ['recipe_tavuk_sote'] }, 'recipe_yok'), []);
});

test('elindekilerle: eldekiler ve eksikler ayrışır, tuz ve su sayılmaz', () => {
  const list = cookFromPantry(context({}, { pantry: ['yumurta', 'domates', 'yeşil biber', 'tereyağı'].map((name) => stock(name)) }), 5);
  const menemen = list.find((item) => item.recipe.id === 'recipe_menemen');
  assert.ok(menemen, 'menemen önerilmeli');
  assert.ok(menemen.have.includes('sivri biber'));
  for (const { recipe: r, have, missing } of list) {
    assert.ok(have.length > 0);
    assert.ok(![...have, ...missing].some((name) => ['tuz', 'su', 'sıcak su'].includes(name)));
    assert.deepEqual([...have, ...missing].sort(), [...new Set(r.ingredients.map(([, name]) => name))].filter((name) => !['tuz', 'su', 'sıcak su'].includes(name)).sort());
  }
  assert.deepEqual(cookFromPantry(context()), []);
  assert.deepEqual(cookFromPantry(context({}, { pantry: [stock('yumurta', { state: 'finished' })] })), []);
});

test('arama Türkçe harf, eş anlam ve ünsüz yumuşamasını bilir', () => {
  const titles = (query) => searchRecipes(RECIPES, query).map((r) => r.title);
  assert.equal(searchRecipes(RECIPES, '  ').length, RECIPES.length);
  assert.deepEqual(titles('ISPANAK'), titles('ispanak'));
  assert.ok(titles('kabak').includes('Bal kabağı çorbası'));
  assert.ok(titles('balık').some((title) => title.includes('somon')));
  assert.ok(searchRecipes(RECIPES, 'mantar tavuk').length > 0 && searchRecipes(RECIPES, 'mantar tavuk').every((r) => has(r, /mantar/) && has(r, POULTRY)));
  assert.ok(titles('tomato potato').length > 0);
  assert.ok(titles('mercimek çorbası').length >= 2 && titles('mercimek çorbası').every((title) => /mercimek|Ezogelin/i.test(title)));
  assert.deepEqual(titles('zzz'), []);
});

test('menü besini: bilinmeyen değer uydurulmaz', () => {
  const known = recipe('izgara_kofte');
  const unknown = { ...recipe('coban_salata'), id: 'bilinmeyen', nutrition: null };
  const full = menuNutrition([known, unknown], { dishes: [known.id] });
  assert.equal(full.complete, true);
  assert.equal(full.total.kcal, known.nutrition.kcal);
  const partial = menuNutrition([known, unknown], { dishes: [known.id, 'bilinmeyen'] });
  assert.equal(partial.complete, false);
  assert.deepEqual(partial.missing, ['bilinmeyen']);
  assert.equal(partial.total.kcal, known.nutrition.kcal);
});
