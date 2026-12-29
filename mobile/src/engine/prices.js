// OTOMATİK KOPYA: engine/prices.mjs. Elle düzenleme; `npm run sync-engine` ile yenile.
/**
 * Kullanıcının market market yazdığı fiyatlar. Buraya yalnız onun girdiği kayıtlar gelir; canlı ya da
 * örnek fiyat yoktur. `source` alanı, ileride izinli bir veri akışı bağlanırsa onun kayıtlarını ayırmak içindir.
 * Bir üründe her market için en son kayıt tutulur.
 */
import { findIngredient, foldText } from './ingredients.js';
import { parseAmount } from './amounts.js';
import { convertQty, parseQty, PER_KILO } from './units.js';

export const STORES = Object.freeze([
  { key: 'migros', label: 'Migros', at: 'Migros’ta' },
  { key: 'a101', label: 'A101', at: 'A101’de' },
  { key: 'sok', label: 'ŞOK', at: 'ŞOK’ta' },
  { key: 'bim', label: 'BİM', at: 'BİM’de' },
  { key: 'file', label: 'File', at: 'File’da' },
  { key: 'diger', label: 'Diğer', at: 'Diğer markette' },
]);
export const STALE_DAYS = 45;
const PRICE_MAX = 100_000;
const TEXT_MAX = 60;
const clip = (value) => (typeof value === 'string' ? value.trim().slice(0, TEXT_MAX) : '');
const canonical = (name) => findIngredient(name)?.name ?? String(name).trim().toLocaleLowerCase('tr-TR');

/** Elle yazılmış market adını listedeki markete bağlar; tanınmayan ad "diğer" altında aynen kalır. */
export function storeOf(text) {
  const name = clip(text);
  const folded = foldText(name).replace(/[^a-z0-9]/g, '');
  const known = STORES.find((store) => store.key !== 'diger' && foldText(store.label) === folded);
  return known ? { store: known.key, storeName: '' } : { store: 'diger', storeName: folded === 'diger' ? '' : name };
}

export const priceKey = (record) => (record.store === 'diger' ? `diger:${foldText(record.storeName ?? '')}` : record.store);

export function storeLabel(record) {
  if (record.store === 'diger') return record.storeName || 'Diğer';
  return STORES.find((store) => store.key === record.store)?.label ?? 'Diğer';
}

function readRecord(raw) {
  if (!raw || !Number.isFinite(raw.price) || raw.price <= 0 || raw.price > PRICE_MAX || !clip(raw.date)) return null;
  const listed = STORES.some((store) => store.key === raw.store);
  // Eski kayıtta `store` serbest yazıydı.
  // "Diğer" altına elle "Migros" yazılırsa aynı market ikinci kez sayılmasın.
  const where = !listed ? storeOf(raw.store) : raw.store === 'diger' ? storeOf(raw.storeName) : { store: raw.store, storeName: '' };
  return { price: raw.price, packText: clip(raw.packText), ...where, date: clip(raw.date), source: raw.source === 'feed' ? 'feed' : 'user' };
}

/** En yeni başta; aynı marketten yalnız en yenisi. */
function tidy(records) {
  const seen = new Set();
  return [...records]
    .sort((a, b) => b.date.localeCompare(a.date))
    .filter((record) => !seen.has(priceKey(record)) && seen.add(priceKey(record)));
}

/** Kayıttan okuma ve eski biçimden (ürün başına tek fiyat) taşıma. Bozuk satır atılır. */
export function readPrices(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  return Object.fromEntries(
    Object.entries(raw).flatMap(([name, value]) => {
      const records = tidy([value].flat().map(readRecord).filter(Boolean));
      return records.length ? [[name, records]] : [];
    }),
  );
}

export function pricesFor(prices, name) {
  const direct = prices?.[name];
  if (direct) return [direct].flat();
  const wanted = foldText(canonical(name));
  const found = Object.entries(prices ?? {}).find(([key]) => foldText(canonical(key)) === wanted);
  return found ? [found[1]].flat() : [];
}

/** Aynı marketin eski kaydının yerine geçer. */
export function recordPrice(prices, name, record) {
  const clean = readRecord(record);
  if (!clean) return prices;
  const others = [prices[name] ?? []].flat().filter((old) => priceKey(old) !== priceKey(clean));
  return { ...prices, [name]: tidy([clean, ...others]) };
}

export function removePrice(prices, name, key) {
  const { [name]: records = [], ...rest } = prices;
  const left = [records].flat().filter((record) => priceKey(record) !== key);
  return left.length ? { ...rest, [name]: left } : rest;
}

/** Kaydın tarihinden bugüne takvim günü. */
export function priceAge(date, now = new Date()) {
  const then = new Date(`${date}T12:00:00`);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  return Math.round((today - then) / 86400000);
}
export const isStale = (date, now) => !(priceAge(date, now) <= STALE_DAYS);

/** Yazılan paketten ölçü: ağırlık (kg), hacim (L) ya da adet. "paket", "kavanoz" gibi boyu belli olmayanlar null. */
export function packSize(text) {
  const parsed = parseQty(text);
  if (!parsed) return null;
  const { value, unit } = parsed;
  if (unit === 'kg' || unit === 'g') return { unit: 'kg', size: unit === 'kg' ? value : value / 1000 };
  if (unit === 'L' || unit === 'ml') return { unit: 'L', size: unit === 'L' ? value : value / 1000 };
  return unit === 'adet' ? { unit, size: value } : null;
}

/**
 * `record` fiyatıyla `base` kaydındaki miktar kaça gelir? Ölçüler aynı türdense oranlanır. İkisinde de boy
 * yazılmamışsa ve paket yazısı aynıysa fiyatlar olduğu gibi karşılaştırılır. Başka durumda null: tahmin yok.
 */
export function costFor(record, base) {
  const a = packSize(record.packText);
  const b = packSize(base.packText);
  if (a && b) return a.unit === b.unit ? (record.price / a.size) * b.size : null;
  if (a || b) return null;
  return foldText(record.packText ?? '') === foldText(base.packText ?? '') ? record.price : null;
}

/** Listedeki miktar için kaç paket gerekir; ölçüler karşılaştırılamıyorsa null. */
export function packsFor(packText, amounts, name) {
  const pack = packSize(packText);
  if (!pack || !amounts.length) return null;
  let need = 0;
  for (const text of amounts) {
    const amount = parseAmount(text);
    let value = amount && convertQty(amount.value, amount.unit, pack.unit);
    // Adet yazan sebze kiloyla satılıyorsa ortalama boydan yaklaşık çevrilir ("Tartıyla yaklaşık 2 kg").
    if ((value === null || value === undefined) && amount?.unit === 'adet' && pack.unit === 'kg' && PER_KILO[name]) value = amount.value / PER_KILO[name];
    if (value === null || value === undefined) return null;
    need += value;
  }
  return Math.max(1, Math.ceil(need / pack.size - 1e-9));
}

const kurus = (value) => Math.round(value * 100);

/** Karşılaştırılabilen marketler arasında biri gerçekten daha ucuzsa o kayıt; yoksa null. Ölçüt en yeni kayıttır. */
export function cheaperAt(records, now = new Date()) {
  const list = tidy([records ?? []].flat());
  if (list.length < 2) return null;
  const [base] = list;
  const costs = list.flatMap((record) => {
    const cost = costFor(record, base);
    return cost === null ? [] : [{ record, cost: kurus(cost) }];
  });
  if (costs.length < 2) return null;
  const low = costs.reduce((best, entry) => (entry.cost < best.cost ? entry : best));
  // Eşit fiyatlı iki markette biri öne çıkarılmaz.
  if (costs.filter((entry) => entry.cost === low.cost).length > 1) return null;
  const measured = packSize(low.record.packText);
  return {
    record: low.record,
    days: priceAge(low.record.date, now),
    stale: isStale(low.record.date, now),
    // Kıyaslandığı fiyat eskiyse bu da söylenmeli; yoksa fark güncel sanılır.
    oldOther: costs.some((entry) => entry !== low && isStale(entry.record.date, now)),
    // Paket boyları farklıysa birim fiyat söylenir.
    unit: measured && costs.some((entry) => packSize(entry.record.packText)?.size !== measured.size) ? { name: measured.unit, price: kurus(low.record.price / measured.size) / 100 } : null,
    sizeUnknown: !measured,
  };
}

/**
 * Listenin marketlere göre dökümü. `stores`: her markette yalnız orada fiyatı yazılı ürünlerin toplamı
 * (kapsamları farklı olduğundan birbiriyle karşılaştırılmaz). `common`: seçilen marketlerin hepsinde
 * karşılaştırılabilir fiyatı olan ürünler, aynı miktar için. Hepsinde ortak ürün yoksa en çok ortağı olan iki market.
 * `lines`: ad ya da { name, amounts }; miktar paket boyuyla karşılaştırılabiliyorsa gereken paket sayısıyla çarpılır.
 */
export function compareStores(lines, prices, now = new Date()) {
  const amounts = new Map(lines.map((line) => (typeof line === 'string' ? [line, []] : [line.name, line.amounts ?? []])));
  const unique = [...amounts.keys()];
  const items = unique.map((name) => ({ name, records: tidy(pricesFor(prices, name)) })).filter((item) => item.records.length);
  const found = new Map();
  for (const { name, records } of items) {
    for (const record of records) {
      const key = priceKey(record);
      const packs = packsFor(record.packText, amounts.get(name), name) ?? 1;
      const row = found.get(key) ?? { key, store: record.store, label: storeLabel(record), sum: 0, known: 0, stale: 0 };
      row.sum += kurus(record.price) * packs;
      row.known += 1;
      row.stale += isStale(record.date, now) ? 1 : 0;
      found.set(key, row);
    }
  }
  const order = (row) => STORES.findIndex((store) => store.key === row.store);
  const stores = [...found.values()].sort((a, b) => order(a) - order(b) || a.label.localeCompare(b.label, 'tr')).map(({ sum, ...row }) => ({ ...row, total: sum / 100 }));

  const shared = (keys) =>
    items.flatMap(({ name, records }) => {
      const picked = keys.map((key) => records.find((record) => priceKey(record) === key));
      if (picked.some((record) => !record)) return [];
      const base = records.find((record) => picked.includes(record));
      const packs = packsFor(base.packText, amounts.get(name), name) ?? 1;
      const costs = picked.map((record) => {
        const cost = costFor(record, base);
        return cost === null ? null : cost * packs;
      });
      return costs.includes(null) ? [] : [{ name, costs, unsized: !packSize(base.packText), stale: picked.map((record) => isStale(record.date, now)) }];
    });
  let keys = stores.map((row) => row.key);
  let rows = keys.length > 1 ? shared(keys) : [];
  if (!rows.length && keys.length > 2) {
    for (let i = 0; i < stores.length; i++) {
      for (let j = i + 1; j < stores.length; j++) {
        const pair = [stores[i].key, stores[j].key];
        const next = shared(pair);
        if (next.length > rows.length) [keys, rows] = [pair, next];
      }
    }
  }
  const common = rows.length
    ? {
        names: rows.map((row) => row.name),
        unsized: rows.filter((row) => row.unsized).length,
        totals: keys.map((key, i) => ({
          key,
          label: found.get(key).label,
          total: rows.reduce((sum, row) => sum + kurus(row.costs[i]), 0) / 100,
          stale: rows.filter((row) => row.stale[i]).length,
        })),
      }
    : null;
  return { count: unique.length, stores, common };
}
