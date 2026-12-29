import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildShoppingList, buyLine, convertQty, defaultUnit, isShort, normalizeQuantity, parseNumber, parsePantryNote, parseQty, stepQty } from '../index.mjs';
import { stock } from './helpers.mjs';

test('miktar çözme ve virgüllü yazım', () => {
  assert.deepEqual(parseQty('1,5 L'), { value: 1.5, unit: 'L' });
  assert.deepEqual(parseQty('yarım kilo'), { value: 0.5, unit: 'kg' });
  assert.deepEqual(parseQty('500gr'), { value: 500, unit: 'g' });
  for (const text of ['', 'yarım paketten az', '3', '2 su bardağı']) assert.equal(parseQty(text), null, text);
  assert.equal(parseNumber('0,75'), 0.75);
  for (const text of ['0', '-1', 'abc', '']) assert.equal(parseNumber(text), null, text);
  assert.equal(normalizeQuantity('1 litre'), '1 L');
  assert.equal(normalizeQuantity('yarım paket'), 'yarım paket');
});

test('çeviri yalnız g↔kg ve ml↔L', () => {
  assert.equal(convertQty(1.5, 'kg', 'g'), 1500);
  assert.equal(convertQty(250, 'ml', 'L'), 0.25);
  assert.equal(convertQty(1, 'kg', 'L'), null);
  assert.equal(convertQty(1, 'paket', 'g'), null);
});

test('artı eksi birime göre adımlar; boştan miktar yalnız artıyla gelir', () => {
  assert.equal(stepQty('', 1, 'g'), '500 g');
  assert.equal(stepQty('500 g', 1, 'g'), '600 g');
  assert.equal(stepQty('1 L', 1, 'L'), '1,5 L');
  assert.equal(stepQty('1 adet', -1, 'adet'), '');
  assert.equal(stepQty('', -1, 'adet'), '');
});

test('az mı? uymayan birimde tahmin yok', () => {
  assert.equal(isShort('200 g', ['0,5 kg']), true);
  assert.equal(isShort('1 kg', ['500 g']), false);
  assert.equal(isShort('0,1 L', ['1 su bardağı']), true);
  assert.equal(isShort('1 paket', ['2 kg']), false);
  assert.equal(isShort('', ['2 kg']), false);
  const recipes = [{ id: 'a', title: 'a', servings: 4, ingredients: [['500 g', 'kıyma']] }];
  const list = (quantity) => buildShoppingList({ recipes, plan: { d: { dishes: ['a'] } }, dateKeys: ['d'], pantry: [stock('kıyma', { quantity })], people: 4 });
  assert.equal(list('200 g').sections[0].items[0].pantryNote, 'Dolabında 200 g var, yetmeyebilir');
  assert.equal(list('1 kg').maybeHave.length, 1);
  assert.equal(list('2 adet').maybeHave.length, 1);
});

test('mutfak ölçüsü alışveriş miktarı olmaz', () => {
  assert.deepEqual(buyLine({ amounts: ['1/2 su bardağı'], edited: false }), { buy: '', recipe: '1/2 su bardağı' });
  assert.deepEqual(buyLine({ amounts: ['2 adet', '1 kg'], edited: false }), { buy: '2 adet + 1 kg', recipe: '' });
  assert.deepEqual(buyLine({ amounts: ['1 şişe'], edited: true }), { buy: '1 şişe', recipe: '' });
});

test('cümleden miktar ve hazır birim', () => {
  const read = (text) => parsePantryNote(text).items[0].quantity_text;
  assert.equal(read('2 kg domates'), '2 kg');
  assert.equal(read('500 ml süt'), '500 ml');
  assert.equal(read('yarım kilo kıyma'), '0,5 kg');
  assert.equal(read('bir buçuk litre süt'), '1,5 L');
  assert.equal(read('2 su bardağı un'), '2 su bardağı');
  assert.deepEqual(['yumurta', 'süt', 'kıyma', 'maydanoz', 'bilinmeyen şey'].map(defaultUnit), ['adet', 'L', 'g', 'demet', 'adet']);
});
