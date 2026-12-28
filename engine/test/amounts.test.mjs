import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseAmount, scaleQuantity, stepTimers } from '../amounts.mjs';
import { RECIPES } from './helpers.mjs';

test('miktar ölçekleme okunur Türkçe verir', () => {
  const cases = [
    ['1/2 su bardağı', 3, '1 1/2 su bardağı'], ['1,5 su bardağı', 0.5, '3/4 su bardağı'], ['1 yemek kaşığı', 4 / 3, '1 1/3 yemek kaşığı'], ['250 g', 2, '500 g'], ['600 g', 2, '1,2 kg'], ['1 kg', 0.5, '500 g'],
    ['1 litre', 0.5, '500 ml'], ['3 adet', 0.5, '1 1/2 adet'], ['4 diş', 0.6, '2 diş'], ['1 tutam', 0.25, '1 tutam'], ['8-10 adet', 2, '16-20 adet'], ['½ demet', 2, '1 demet'], ['yarım demet', 2, '1 demet'], ['1 1/2 su bardağı', 2, '3 su bardağı'],
  ];
  for (const [text, factor, expected] of cases) assert.equal(scaleQuantity(text, factor), expected, `${text} × ${factor}`);
  for (const text of ['biraz', 'damak tadına göre', '']) assert.equal(scaleQuantity(text, 2), text);
  for (const factor of [0, -1, NaN, Infinity, 1]) assert.equal(scaleQuantity('1,5 su bardağı', factor), '1,5 su bardağı');
});

test('bütün tarif miktarları çözülür ve her kişi sayısında geçerli kalır', () => {
  for (const { title, servings, ingredients } of RECIPES) for (const [text] of ingredients) {
    assert.ok(parseAmount(text), `${title}: ${text}`);
    for (let people = 1; people <= 10; people += 1) {
      const scaled = scaleQuantity(text, people / servings);
      const [before, after] = [parseAmount(text), parseAmount(scaled)];
      assert.ok(after && after.value > 0, `${title}: ${text} → ${scaled}`);
      if (before.unit === after.unit && before.value * (people / servings) >= 2) assert.ok(Math.abs(after.value / (before.value * people / servings) - 1) <= 0.26, `${text} × ${people}/${servings} → ${scaled}`);
    }
  }
});

test('adımlardaki süreler', () => {
  const minutes = (text) => stepTimers(text).map((timer) => timer.minutes);
  assert.deepEqual(stepTimers('yaklaşık 25 dakika pişir'), [{ minutes: 25, label: '25 dk' }]);
  assert.deepEqual(stepTimers('yaklaşık 2,5 saat pişir; dinlendir'), [{ minutes: 150, label: '2 sa 30 dk' }]);
  assert.deepEqual(minutes('8-10 dakika çevir'), [8]);
  assert.deepEqual(minutes("Her yüzünü 4'er dakika pişir"), [4]);
  assert.deepEqual(minutes('Yarım saat beklet, bir saat pişir.'), [30, 60]);
  assert.deepEqual(minutes('bir buçuk saat pişir'), [90]);
  assert.deepEqual(minutes('1 saat 20 dakika pişir'), [80]);
  assert.deepEqual(minutes('kırk beş dakika'), [45]);
  for (const text of ['birkaç dakika çevir', '25. dakikada kontrol et', 'son yarım saatte folyoyu aç', '180 derece fırında', 'bir gece beklet', '']) assert.deepEqual(minutes(text), [], text);
  for (const r of RECIPES) for (const step of r.instructions) for (const timer of stepTimers(step)) assert.ok(timer.minutes <= 12 * 60 && timer.label, `${r.title}: ${step}`);
});
