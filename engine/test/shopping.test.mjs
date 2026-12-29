import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AISLES, buildShoppingList, compareStores, estimateBasket, makeTrip, marketList, parseAmount, readAmounts, readBudget, readTrips, spentOn, suggestBuys, suggestWeek } from '../index.mjs';
import { days, PREFS, RECIPES, stock } from './helpers.mjs';

const now = new Date(2026, 11, 28, 12);
const make = (id, servings, ingredients) => ({ id, title: id, servings, ingredients });
const A = make('a', 4, [['500 g', 'patates'], ['3 adet', 'domates'], ['1 adet', 'soğan'], ['1 su bardağı', 'süt'], ['2 yemek kaşığı', 'zeytinyağı'], ['1 çay kaşığı', 'tuz'], ['5 su bardağı', 'sıcak su'], ['1/2 demet', 'maydanoz']]);
const B = make('b', 2, [['1 kg', 'patates'], ['2 adet', 'patates'], ['1/2 adet', 'kırmızı soğan'], ['1 litre', 'süt'], ['4 yemek kaşığı', 'yoğurt'], ['1 su bardağı', 'yoğurt'], ['1 adet', 'ejder meyvesi']]);
const list = (plan, extra = {}) => buildShoppingList({ recipes: [A, B], plan, dateKeys: Object.keys(plan), pantry: [], people: 4, now, ...extra });
const all = (result) => [...result.sections.flatMap((section) => section.items), ...result.maybeHave, ...result.staples];
const find = (result, name) => all(result).find((item) => item.name === name);

test('kişi sayısına göre ölçekler, çevrilebilen birimleri toplar', () => {
  const result = list({ d1: { dishes: ['a', 'b'] } });
  assert.deepEqual(find(result, 'patates').amounts, ['4 adet', '2,5 kg']);
  assert.deepEqual(find(result, 'patates').recipeIds, ['a', 'b']);
  assert.deepEqual(find(result, 'süt').amounts, ['2,2 litre']);
  assert.deepEqual(find(result, 'yoğurt').amounts, ['2 3/4 su bardağı']);
  assert.deepEqual(find(result, 'maydanoz').amounts, ['1 demet'], 'yarım demet alınamaz');
  assert.deepEqual(find(result, 'soğan').amounts, ['1 adet']);
  assert.deepEqual(find(result, 'kırmızı soğan').amounts, ['1 adet']);
  assert.equal(find(result, 'tuz'), undefined);
  assert.equal(find(result, 'sıcak su'), undefined);
  assert.equal(find(result, 'zeytinyağı').status, 'staple');
  assert.equal(find(result, 'ejder meyvesi').aisle, 'diger');
});

test('aynı tarif iki günde iki kez sayılır; aynı gün iki kez verilse de bir kez', () => {
  const plan = { d1: { dishes: ['a'] }, d2: { dishes: ['a', 'yok'] } };
  assert.deepEqual(find(list(plan), 'domates').amounts, ['6 adet']);
  assert.deepEqual(find(list(plan, { dateKeys: ['d1', 'd1'] }), 'domates').amounts, ['3 adet']);
  assert.deepEqual(find(list(plan, { people: 6 }), 'domates').amounts, ['9 adet']);
  assert.deepEqual(find(list(plan, { dateKeys: ['d1'], people: 3 }), 'domates').amounts, ['3 adet'], '2,25 domates 3 alınır');
  assert.deepEqual(list({}), { sections: [], maybeHave: [], staples: [] });
});

test('dolap durumu', () => {
  const plan = { d1: { dishes: ['a', 'b'] } };
  const withPantry = (...pantry) => list(plan, { pantry });
  assert.equal(find(withPantry(stock('domates', { quantity: '2 adet' })), 'domates').status, 'need', 'yetmeyen miktar listeye girer');
  const have = withPantry(stock('domatesler', { quantity: '5 adet' }));
  assert.equal(find(have, 'domates').status, 'maybe_have');
  assert.equal(find(have, 'domates').pantryNote, 'Dolabında: 5 adet');
  assert.ok(have.maybeHave.some((item) => item.name === 'domates'));
  for (const state of ['low', 'finished']) assert.equal(find(withPantry(stock('domates', { state })), 'domates').status, 'need');
  assert.equal(find(withPantry(stock('zeytinyağı', { state: 'finished' })), 'zeytinyağı').status, 'need', 'biten temel ürün listeye girer');
  assert.equal(find(withPantry(stock('domates', { expiry: '2026-12-01' })), 'domates').status, 'need');
  const onion = withPantry(stock('soğan'));
  assert.equal(find(onion, 'soğan').status, 'maybe_have');
  assert.equal(find(onion, 'kırmızı soğan').status, 'need');
  assert.match(find(onion, 'kırmızı soğan').pantryNote, /soğan/);
});

test('gerçek haftalarda hiçbir malzeme kaybolmaz ve parça ürünler bütün çıkar', () => {
  const order = AISLES.map((aisle) => aisle.key);
  for (let seed = 0; seed < 40; seed += 1) {
    const keys = days('2026-12-28');
    const people = 1 + (seed % 8);
    const plan = suggestWeek({ recipes: RECIPES, prefs: { ...PREFS, people }, pantry: [], seed, now }, keys);
    const result = buildShoppingList({ recipes: RECIPES, plan, dateKeys: keys, pantry: [], people, now });
    const wanted = new Set(keys.flatMap((key) => plan[key].dishes).flatMap((id) => RECIPES.find((r) => r.id === id).ingredients.map(([, name]) => name)).filter((name) => !['su', 'sıcak su', 'tuz'].includes(name)));
    assert.deepEqual(all(result).map((item) => item.name).sort(), [...wanted].sort());
    assert.deepEqual(result.sections.map((s) => s.key), order.filter((key) => result.sections.some((s) => s.key === key)));
    for (const item of all(result)) {
      assert.ok(item.amounts.length > 0 && item.recipeIds.length > 0);
      for (const text of item.amounts) if (/ adet$/.test(text)) assert.ok(Number.isInteger(parseAmount(text).value), `${item.name}: ${text}`);
    }
  }
});

test('sepet: bilinmeyen fiyat 0 sayılmaz, eski fiyat işaretlenir', () => {
  const price = (value, date) => ({ price: value, packText: '1 kg', store: 'Mahalle', date });
  const prices = { domates: price(40.1, '2026-12-20'), soğan: price(20.2, '2026-10-01'), süt: price(0, '2026-12-20'), un: price(NaN, '2026-12-20') };
  assert.deepEqual(estimateBasket(['domates', 'soğan', 'süt', 'un', 'roka'], prices, now), { total: 60.3, known: 2, count: 5, single: 2, stale: ['soğan'] });
  assert.deepEqual(estimateBasket([], prices, now), { total: 0, known: 0, count: 0, single: 0, stale: [] });
  assert.deepEqual(estimateBasket(['domates'], { domates: price(10, 'bozuk') }, now).stale, ['domates']);
});

const planList = () => list({ d1: { dishes: ['a', 'b'] } });

test('market listesi: elle eklenen reyonuna girer, miktar yalnız kullanıcıdan değişir', () => {
  const { sections, have } = marketList({ list: planList(), extras: [{ id: 'x', name: 'ekmek' }, { id: 'y', name: 'zeytinyağı' }], checked: ['pil'], amounts: { patates: '3 kg' } });
  const lines = sections.flatMap((section) => section.items);
  const patates = lines.find((line) => line.name === 'patates');
  assert.deepEqual(patates.amounts, ['3 kg']);
  assert.deepEqual(patates.planAmounts, ['4 adet', '2,5 kg']);
  assert.equal(patates.extraId, undefined);
  assert.equal(lines.find((line) => line.name === 'ekmek').extraId, 'x');
  assert.deepEqual(lines.find((line) => line.name === 'ekmek').amounts, []);
  assert.equal(sections.find((section) => section.items.some((line) => line.name === 'ekmek')).key, lines.find((line) => line.name === 'ekmek').aisle);
  assert.ok(!have.some((item) => item.name === 'zeytinyağı'));
  assert.deepEqual(sections.at(-1).items.map((line) => line.name), ['pil']);
});

test('hızlı ekleme: azalan, sık ve son alınan; listedekiler ve tekrarlar yok', () => {
  const trip = (id, date, ...names) => ({ id, date, items: names.map((name) => ({ name, amount: '' })), total: 0, known: 0 });
  const result = suggestBuys({
    pantry: [stock('süt', { state: 'finished' }), stock('yumurta', { state: 'available' })],
    trips: [trip('1', '2026-12-01', 'ekmek', 'süt', 'limon'), trip('2', '2026-12-20', 'ekmek', 'domates', 'soğan')],
    exclude: ['soğan'],
  });
  assert.deepEqual(result, { low: ['süt'], frequent: ['ekmek'], recent: ['domates', 'limon'] });
});

test('alışveriş kaydı: tutar yalnız yazılan fiyattan, bozuk kayıt atılır', () => {
  const trip = makeTrip({ id: 't', date: '2026-12-28', items: [{ name: 'süt', amount: '1 litre' }, { name: 'ekmek' }], prices: { süt: { price: 42.5, date: '2026-12-28' } }, now });
  assert.equal(trip.total, 42.5);
  assert.equal(trip.known, 1);
  assert.equal(trip.items[1].price, undefined);
  assert.deepEqual(readTrips([trip, null, { id: 'z', date: 'dün', items: [] }, { id: 'q', date: '2026-01-01', items: [null] }]), [trip]);
  assert.equal(readTrips(Array.from({ length: 40 }, () => trip)).length, 30);
  assert.equal(spentOn([trip, { ...trip, date: '2026-01-01' }], ['2026-12-28']), 42.5);
  assert.deepEqual(readAmounts({ süt: ' 2 litre ', un: 5 }), { süt: '2 litre' });
  assert.deepEqual([readBudget(1500), readBudget(-1), readBudget('5')], [1500, 0, 0]);
});

test('birim seçenekleri ürüne göre gelir, seçili birim kaybolmaz', async () => {
  const { unitChoices } = await import('../units.mjs');
  assert.deepEqual(unitChoices('kıyma').slice(0, 2), ['g', 'kg']);
  assert.ok(!unitChoices('kıyma').includes('L'));
  assert.ok(unitChoices('kıyma', 'kutu').includes('kutu'));
});

test('tahmini tutar paket boyu ve miktarla hesaplanır, ölçü uymazsa bir paket', () => {
  const price = (value, packText) => [{ store: 'bim', storeName: '', price: value, packText, date: '2026-12-25', source: 'user' }];
  const prices = { domates: price(50, '1 kg'), süt: price(40, '1 L'), un: price(30, '') };
  const items = [{ name: 'domates', amounts: ['1500 g', '500 g'] }, { name: 'süt', amounts: ['2 adet'] }, { name: 'un', amounts: ['3 kg'] }];
  const basket = estimateBasket(items, prices, now);
  assert.equal(basket.total, 170);
  assert.equal(basket.single, 2);
});

test('tahmini tutar: adetle yazılan domates kilo fiyatına yaklaşık çevrilir', () => {
  const book = { domates: { price: 50, packText: '1 kg', store: 'Mahalle', date: '2026-12-20' } };
  const basket = estimateBasket([{ name: 'domates', amounts: ['16 adet'] }], book, now);
  assert.equal(basket.total, 100);
  assert.equal(basket.single, 0);
});

test('market karşılaştırması tahminle aynı miktarı kullanır', () => {
  const price = (store, value) => ({ price: value, packText: '1 kg', store, date: '2026-12-25' });
  const { stores, common } = compareStores([{ name: 'domates', amounts: ['16 adet'] }], { domates: [price('migros', 60), price('a101', 50)] }, now);
  assert.deepEqual(stores.map((row) => row.total), [120, 100]);
  assert.deepEqual(common.totals.map((row) => row.total), [120, 100]);
});
