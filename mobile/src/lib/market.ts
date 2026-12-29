import { Linking } from 'react-native';

import { buyLine, STORES } from '@/src/engine';
import type { Cheaper, ShoppingItem } from '@/src/engine';
import { capitalize } from '@/src/lib/recipes';
import { todayKey, weekKeys } from '@/src/lib/dates';

/** Bu haftada bugünden sonrası, gelecek haftada bütün hafta. */
export const marketDays = (week: 0 | 1) => (week === 0 ? weekKeys(0).filter((key) => key >= todayKey()) : weekKeys(1));

const open = (url: string) => {
  Linking.openURL(url).catch(() => {});
};
// Doğrulanmış tek market arama adresi. Bağlantıdır; ortaklık ya da fiyat bilgisi değildir.
export const openMarketSearch = (name: string) => open(`https://www.a101.com.tr/arama?k=${encodeURIComponent(name)}`);
export const openPriceComparison = () => open('https://marketfiyati.org.tr');

/** "42,50" ya da "1.250" → sayı; anlamsız, eksi, sıfır ya da akıl dışı büyükse (parmak kayması) null. */
export function parsePrice(text: string): number | null {
  const clean = text.replace(/[^\d.,]/g, '');
  const normal = clean.includes(',') ? clean.replace(/\./g, '').replace(',', '.') : /^\d{1,3}(\.\d{3})+$/.test(clean) ? clean.replace(/\./g, '') : clean;
  const value = Number(normal);
  return normal && Number.isFinite(value) && value > 0 && value <= 100_000 && !text.includes('-') ? Math.round(value * 100) / 100 : null;
}

export function formatPrice(value: number): string {
  const [whole, cents] = value.toFixed(2).split('.');
  return `${whole.replace(/\B(?=(\d{3})+$)/g, '.')}${cents === '00' ? '' : `,${cents}`}`;
}

export const ageText = (days: number) => (days <= 0 ? 'bugün' : days === 1 ? 'dün' : `${days} gün önce`);

const UNIT_PRICE = { kg: 'kg’ı', L: 'litresi', adet: 'tanesi' };

/** "BİM’de daha ucuz: 42 TL (senin fiyatın, 3 gün önce)". */
export function cheaperText({ record, days, stale, oldOther, unit, sizeUnknown }: Cheaper): string {
  const price = unit ? `${UNIT_PRICE[unit.name]} ${formatPrice(unit.price)} TL` : `${formatPrice(record.price)} TL`;
  const where =
    record.store === 'diger' && record.storeName
      ? `Daha ucuz (${record.storeName})`
      : `${STORES.find((store) => store.key === record.store)?.at} daha ucuz`;
  const notes = ['senin fiyatın', ageText(days), stale ? 'eski olabilir' : oldOther ? 'diğer fiyat eski' : '', sizeUnknown ? 'paket boyu yazılmadı' : ''];
  return `${where}: ${price} (${notes.filter(Boolean).join(', ')})`;
}

/** Sayının son okunuşuna göre iyelik eki: 9’u, 3’ü, 6’sı, 10’u. */
export function possessive(n: number): string {
  if (n === 0) return '0’ı';
  const ones = ['', 'i', 'si', 'ü', 'ü', 'i', 'sı', 'si', 'i', 'u'][n % 10];
  const tens = ['', 'u', 'si', 'u', 'ı', 'si', 'ı', 'i', 'i', 'ı'][Math.floor(n / 10) % 10];
  return `${n}’${ones || tens || 'ü'}`;
}

/** "19 üründen 2’sinin fiyatı yazılı": sepet tahmininin neye dayandığı. */
export function pricedNote(known: number, count: number): string {
  if (known === count) return count === 1 ? 'Ürünün fiyatı yazılı' : `${count} ürünün hepsinin fiyatı yazılı`;
  const owner = possessive(known);
  return `${count} üründen ${owner}n${owner.slice(-1)}n fiyatı yazılı`;
}

/** Ortalama boyla bir kiloya giren adet; yalnız yaklaşık tartı ipucu içindir. */
const PER_KILO: Record<string, number> = { domates: 8, soğan: 8, patates: 6, havuç: 12, salatalık: 7, limon: 8 };

/** Tarif ölçüsünü tezgâhta alınacak şeye çevirmeye yardım eder; emin olunmayan yerde boş kalır. */
export function shopHint(name: string, amounts: string[]): string {
  if (name.startsWith('haşlanmış ')) return 'Konservesi olur; kurusu bu ölçünün yarısından azı yeter';
  if (name === 'limon suyu') return 'Limondan da sıkabilirsin';
  const pieces = Number(amounts.join(' ').match(/(\d+) adet/)?.[1] ?? 0);
  if (PER_KILO[name] && pieces >= 5) return `Tartıyla yaklaşık ${String(Math.round((pieces / PER_KILO[name]) * 2) / 2).replace('.', ',')} kg`;
  if (amounts.length && amounts.every((amount) => /(yemek|tatlı|çay) kaşığı$/.test(amount))) return 'Az miktar lazım; en küçük boy yeter';
  return '';
}

export function listAsText(title: string, sections: { label: string; items: (Pick<ShoppingItem, 'name' | 'amounts'> & { edited?: boolean })[] }[], checked: Set<string>): string {
  const line = (item: (typeof sections)[number]['items'][number]) => {
    const { buy, recipe } = buyLine({ amounts: item.amounts, edited: !!item.edited });
    const amount = buy || (recipe && `tarifte ${recipe}`);
    const hint = item.edited ? '' : shopHint(item.name, item.amounts);
    return `- ${capitalize(item.name)}${amount ? ` (${amount})` : ''}${hint ? `: ${hint}` : ''}`;
  };
  const blocks = sections
    .map((section) => ({ ...section, items: section.items.filter((item) => !checked.has(item.name)) }))
    .filter((section) => section.items.length)
    .map((section) => `${section.label}\n${section.items.map(line).join('\n')}`);
  return [title, ...blocks].join('\n\n');
}
