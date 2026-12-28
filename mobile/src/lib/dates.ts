export const dateKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const fromKey = (key: string) => new Date(`${key}T12:00:00`);
export const todayKey = () => dateKey(new Date());

/** Pazartesiden başlayan hafta; offset 0 = bu hafta. */
export function weekKeys(offset = 0, from = new Date()): string[] {
  return Array.from({ length: 7 }, (_, i) => dateKey(new Date(from.getFullYear(), from.getMonth(), from.getDate() - ((from.getDay() + 6) % 7) + offset * 7 + i, 12)));
}

const DAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
export const dayName = (key: string) => DAYS[fromKey(key).getDay()];
const DAYS_SHORT = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
export const dayShort = (key: string) => DAYS_SHORT[fromKey(key).getDay()];
export const shortDate = (key: string) => `${fromKey(key).getDate()} ${MONTHS[fromKey(key).getMonth()]}`;
