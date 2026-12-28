import assert from 'node:assert/strict';
import test from 'node:test';

import { scaleQuantity, searchRecipes } from '../index.mjs';

const recipes = [{ id: 'a', title: 'Menemen', ingredients: [['2 adet', 'domates']], tags: [], role: 'kahvalti', base: 'yumurta' }];

test('arama: yalnız simge yazılınca bütün tarifler dönmez', () => {
  assert.equal(searchRecipes(recipes, '🍕').length, 0);
  assert.equal(searchRecipes(recipes, '?!').length, 0);
  assert.equal(searchRecipes(recipes, '   ').length, 1);
});

test('ölçekleme: küçük bardak ölçüsü ikiye katlanmaz, kaşığa döner', () => {
  assert.equal(scaleQuantity('1/2 su bardağı', 0.25), '1 2/3 yemek kaşığı');
  assert.equal(scaleQuantity('1 su bardağı', 0.25), '1/4 su bardağı');
});
