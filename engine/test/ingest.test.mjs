import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canonicalizeIngredient, parsePantryNote, parseQuantityText } from '../ingest.mjs';
import { sameIngredient } from '../ingredients.mjs';

test('Dolap notu sözleşmesi', () => {
  const parsed = parsePantryNote('2 kg patlıcan, 6 adet yumurtalar, 1 paket spagetti, 1,5 kg domates');
  assert.deepEqual(parsed.items.map((item) => item.canonical_name), ['patlıcan', 'yumurta', 'spagetti', 'domates']);
  assert.deepEqual(parsed.items.map((item) => [item.quantity_value, item.quantity_unit]), [[2, 'kg'], [6, 'adet'], [1, 'paket'], [1.5, 'kg']]);
  assert.equal(canonicalizeIngredient('spaghetti'), 'spagetti');
  assert.equal(sameIngredient('spaghetti', 'makarna'), true, 'spagetti makarnanın yerine geçer');
  assert.deepEqual(parseQuantityText('3 kilo'), { text: '3 kg', value: 3, unit: 'kg' });
  assert.equal(parsePantryNote('6 yumurta').items[0].quantity_unit, 'adet');
  assert.equal(parsePantryNote('bilinmeyen ürün').unparsed_text, 'bilinmeyen ürün');
});

test('konuşma dilindeki ekler, ondalık virgül ve azalan ürün', () => {
  const note = parsePantryNote('biraz yoğurdum kaldı, 1,5 kg domates ve ekmeği aldım; ıspanak bitti');
  assert.deepEqual(note.items.map((item) => [item.canonical_name, item.stock_state]), [['yoğurt', 'low'], ['domates', 'available'], ['ekmek', 'available'], ['ıspanak', 'finished']]);
  assert.equal(note.items[1].quantity_text, '1,5 kg');
  assert.equal(parsePantryNote('mısır unu').items[0].canonical_name, 'mısır unu');
  assert.equal(parsePantryNote('pul biber').items[0].canonical_name, 'pul biber');
});

test('dondurucu denirse raf korunur', () => {
  const { items } = parsePantryNote('dondurucuya 500 g kıyma koydum, 6 yumurta aldım');
  assert.equal(items[0].shelf, 'dondurucu');
  assert.equal(items[1].shelf, undefined);
});
