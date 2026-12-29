import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cheaperAt, compareStores, estimateBasket, makeTrip, readPrices, readTrips, recordPrice, removePrice } from '../index.mjs';

const now = new Date(2026, 11, 28, 12);
const rec = (store, price, packText = '', date = '2026-12-25', storeName = '') => ({ store, storeName, price, packText, date, source: 'user' });

test('eski tek fiyat market kaydına taşınır, bozuk kayıt atılır', () => {
  const prices = readPrices({ süt: { price: 42, packText: '1 L', store: 'Bim ', date: '2026-12-01' }, un: { price: 30, store: 'Mahalle', date: '2026-12-01' }, tuz: { price: -1, date: '2026-12-01' }, yağ: [null] });
  assert.deepEqual(prices.süt, [rec('bim', 42, '1 L', '2026-12-01')]);
  assert.deepEqual(prices.un, [rec('diger', 30, '', '2026-12-01', 'Mahalle')]);
  assert.deepEqual(Object.keys(prices), ['süt', 'un']);
  assert.deepEqual(readPrices(JSON.parse(JSON.stringify(prices))), prices);
  assert.equal(readPrices({ a: { price: 1, store: 'şok', date: '2026-12-01' } }).a[0].store, 'sok');
});

test('market başına tek kayıt; silme', () => {
  let prices = recordPrice({}, 'süt', rec('bim', 40, '', '2026-12-01'));
  prices = recordPrice(prices, 'süt', rec('migros', 50, '', '2026-12-20'));
  prices = recordPrice(prices, 'süt', rec('bim', 42));
  assert.deepEqual(prices.süt.map((r) => [r.store, r.price]), [['bim', 42], ['migros', 50]]);
  prices = removePrice(prices, 'süt', 'bim');
  assert.equal(prices.süt.length, 1);
  assert.deepEqual(removePrice(prices, 'süt', 'migros'), {});
  assert.equal(estimateBasket(['süt'], prices, now).total, 50);
});

test('daha ucuz: yalnız karşılaştırılabilen ölçüler, birim fiyatla', () => {
  const found = cheaperAt([rec('migros', 60, '1 kg'), rec('bim', 35, '500 g')], now);
  assert.equal(found.record.store, 'migros');
  assert.deepEqual(found.unit, { name: 'kg', price: 60 });
  assert.equal(cheaperAt([rec('migros', 60, '1 kg'), rec('bim', 35)], now), null);
  assert.equal(cheaperAt([rec('migros', 60, '1 kg'), rec('bim', 35, '1 L')], now), null);
  assert.equal(cheaperAt([rec('migros', 60, '1 paket'), rec('bim', 35, '2 paket')], now), null);
  assert.equal(cheaperAt([rec('migros', 60), rec('bim', 60)], now), null);
  assert.equal(cheaperAt([rec('bim', 35)], now), null);
  const old = cheaperAt([rec('migros', 60), rec('bim', 42, '', '2026-10-01')], now);
  assert.deepEqual([old.record.store, old.stale, old.sizeUnknown, old.days], ['bim', true, true, 88]);
});

test('marketlere göre: kısmi toplam ayrı, karşılaştırma yalnız ortak üründe ve aynı miktarda', () => {
  const prices = readPrices({
    süt: [rec('bim', 40, '1 L'), rec('migros', 30, '500 ml', '2026-12-20')],
    un: [rec('bim', 30)],
    muz: [rec('migros', 90, '1 kg')],
  });
  const result = compareStores(['süt', 'un', 'muz', 'tuz'], prices, now);
  assert.equal(result.count, 4);
  assert.deepEqual(result.stores.map((s) => [s.label, s.total, s.known]), [['Migros', 120, 2], ['BİM', 70, 2]]);
  assert.deepEqual(result.common.names, ['süt']);
  assert.deepEqual(result.common.totals.map((t) => t.total), [60, 40]);
  assert.equal(compareStores(['un', 'muz'], prices, now).common, null);
});

test('alışveriş kaydı: yazılan tutar, o marketin fiyatı, sonra son fiyat', () => {
  const prices = readPrices({ süt: [rec('bim', 40), rec('migros', 50, '', '2026-12-01')], un: [rec('bim', 30)] });
  const trip = makeTrip({ id: 't', date: '2026-12-28', store: 'migros', prices, items: [{ name: 'süt' }, { name: 'un' }, { name: 'muz', price: 20 }] });
  assert.deepEqual([trip.total, trip.known, trip.store], [100, 3, 'migros']);
  assert.equal(readTrips([trip])[0].store, 'migros');
});

test('kıyaslanan fiyat eskiyse, boy yazılmamışsa ve binlik noktada yanıltmaz', () => {
  assert.equal(cheaperAt([rec('bim', 50), rec('migros', 80, '', '2026-05-01')], now).oldOther, true);
  assert.equal(cheaperAt([rec('bim', 50), rec('migros', 80)], now).oldOther, false);
  assert.equal(compareStores(['un'], readPrices({ un: [rec('bim', 50), rec('a101', 60)] }), now).common.unsized, 1);
  assert.deepEqual(cheaperAt([rec('bim', 50, '1.000 g'), rec('migros', 30, '500 g')], now).unit, { name: 'kg', price: 50 });
  assert.equal(readPrices({ un: [{ price: 5, store: 'diger', storeName: 'Migros', date: '2026-12-01' }] }).un[0].store, 'migros');
});
