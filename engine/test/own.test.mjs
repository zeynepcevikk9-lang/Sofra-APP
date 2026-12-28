import assert from 'node:assert/strict';
import { test } from 'node:test';

import { allowedRecipes, buildShoppingList, cookSchedule, guestMenu, hasUserData, ownToRecipe, readOwnRecipe, readOwnRecipes, scaleQuantity, searchRecipes, splitIngredient, splitRecipeText, suggestDinner } from '../index.mjs';

const raw = { id: 'own_abc1', title: ' Anneannemin köftesi ', role: 'ana', servings: 4, mins: 40, ingredients: [['500 g', 'kıyma'], ['2', 'soğan'], ['', 'tuz'], ['', 'sumak'], ['1', '']], instructions: ['Hepsini yoğur.', '', 'Tavada 10 dakika pişir.'] };
const own = () => ownToRecipe(readOwnRecipe(raw));
const prefs = { people: 4, kidAge: null, weekdayMinutes: 0, dislikes: [], allergies: [], fitOn: false, fitGoal: 'balanced' };

test('kayıt temizlenir, bozuk olan atılır', () => {
  const clean = readOwnRecipe(raw);
  assert.equal(clean.title, 'Anneannemin köftesi');
  assert.deepEqual(clean.ingredients[1], ['2 adet', 'soğan']);
  assert.equal(clean.ingredients.length, 4);
  assert.equal(clean.instructions.length, 2);
  for (const bad of [null, {}, { ...raw, id: 'recipe_menemen' }, { ...raw, title: ' ' }, { ...raw, instructions: [] }, { ...raw, ingredients: 'x' }]) assert.equal(readOwnRecipe(bad), null);
  assert.equal(readOwnRecipes([raw, raw, null]).length, 1);
  assert.equal(hasUserData({ ownRecipes: [clean] }), true);
});

test('kendi tarifi: doğrulanmamış, kalorisiz, alerjide önerilmez', () => {
  const recipe = own();
  assert.equal(recipe.nutrition, null);
  assert.equal(recipe.safety.verified, false);
  assert.equal(recipe.base, 'kiyma');
  assert.equal(allowedRecipes([recipe], prefs).length, 1);
  assert.equal(allowedRecipes([recipe], { ...prefs, allergies: ['milk'] }).length, 0);
});

test('kendi tarifi aramada, planda, market listesinde ve Sofra Saati’nde çalışır', () => {
  const recipe = own();
  const ctx = { recipes: [recipe], prefs, pantry: [] };
  assert.equal(searchRecipes([recipe], 'köfte')[0].id, recipe.id);
  assert.equal(suggestDinner(ctx, '2026-03-02').menu.dishes[0], recipe.id);
  assert.equal(guestMenu(ctx).dishes.ana, recipe.id);
  assert.ok(cookSchedule([{ recipe }], '19:00').steps.length === 2);
  const list = buildShoppingList({ recipes: [recipe], plan: { '2026-03-02': { dishes: [recipe.id] } }, dateKeys: ['2026-03-02'], pantry: [], people: 8 });
  const items = list.sections.flatMap((section) => section.items);
  assert.deepEqual(items.find((item) => item.name === 'soğan').amounts, ['4 adet']);
  assert.deepEqual(items.find((item) => item.name === 'sumak').amounts, []);
});

test('malzeme satırı miktar ve ada ayrılır', () => {
  assert.deepEqual(splitIngredient('2 adet soğan'), ['2 adet', 'soğan']);
  assert.deepEqual(splitIngredient('1,5 su bardağı un'), ['1,5 su bardağı', 'un']);
  assert.deepEqual(splitIngredient('Yarım çay kaşığı karabiber'), ['1/2 çay kaşığı', 'karabiber']);
  assert.deepEqual(splitIngredient('1 buçuk kilo patates'), ['1,5 kg', 'patates']);
  assert.deepEqual(splitIngredient('3 yumurta'), ['3 adet', 'yumurta']);
  assert.deepEqual(splitIngredient('500gr kıyma'), ['500 g', 'kıyma']);
  assert.deepEqual(splitIngredient('2-3 diş sarımsak'), ['2-3 diş', 'sarımsak']);
  assert.deepEqual(splitIngredient('Bir tutam tuz'), ['1 tutam', 'tuz']);
  assert.deepEqual(splitIngredient('Soğan: 2 adet'), ['2 adet', 'soğan']);
  assert.deepEqual(splitIngredient('Tuz'), ['', 'tuz']);
  assert.deepEqual(splitIngredient('onluk kalıp için yağ'), ['', 'onluk kalıp için yağ']);
  assert.equal(scaleQuantity(splitIngredient('1 ½ su bardağı süt')[0], 2), '3 su bardağı');
});

test('başlıklı tarif metni bölünür', () => {
  const found = splitRecipeText(`Mercimek Çorbası Tarifi
6 kişilik
Hazırlık süresi: 10 dk, pişirme 30 dakika

Malzemeler:
- 1 su bardağı kırmızı mercimek
- 1 adet soğan
Üzeri için:
- 1 yemek kaşığı tereyağı
- Tuz

Yapılışı
1. Mercimeği yıka.
2) Soğanı kavur ve mercimeği ekle
• 1.5 litre sıcak su ekleyip pişir.`);
  assert.equal(found.title, 'Mercimek Çorbası');
  assert.equal(found.servings, 6);
  assert.equal(found.mins, 40);
  assert.deepEqual(found.ingredients, [['1 su bardağı', 'kırmızı mercimek'], ['1 adet', 'soğan'], ['1 yemek kaşığı', 'tereyağı'], ['', 'tuz']]);
  assert.equal(found.instructions.length, 3);
  assert.match(found.instructions[2], /^1\.5 litre/);
  assert.deepEqual(found.skipped, ['Üzeri için:']);
});

test('başlıksız metin de ayrılır; boş metin boş döner', () => {
  const found = splitRecipeText('Menemen\n3 yumurta\n2 domates\ntuz, karabiber\nDomatesleri doğrayıp pişirin.\nYumurtaları kırın.');
  assert.equal(found.title, 'Menemen');
  assert.deepEqual(found.ingredients.map((item) => item[1]), ['yumurta', 'domates', 'tuz', 'karabiber']);
  assert.equal(found.instructions.length, 2);
  assert.deepEqual(splitRecipeText(''), { title: '', servings: null, mins: null, ingredients: [], instructions: [], skipped: [] });
});
