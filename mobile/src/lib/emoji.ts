// Arayüzdeki bütün yemek emojileri buradan gelir. Süs amaçlıdır: <Emoji> ile basılır, ekran okuyucu atlar.
import { findIngredient } from '@/src/engine';
import type { CuisineKey } from '@/src/lib/cuisine';

export const NEUTRAL = '🧺';

/** Sözlükteki emoji zayıf kaldığında (renk noktası, kalp, benzer ürün) kullanılan karşılıklar. */
const BETTER: Record<string, string> = {
  yoğurt: '🥣',
  'süzme yoğurt': '🥣',
  krema: '🍶',
  tarçın: '🫙',
  kimyon: '🫙',
  karabiber: '🧂',
  köri: '🍛',
  karanfil: '🫙',
  vanilya: '🫙',
  'kabartma tozu': '🫙',
  maya: '🫙',
  şeker: '🍬',
  'toz şeker': '🍬',
  'pudra şekeri': '🍬',
};

export function ingredientEmoji(name: string): string {
  // "Dondurulmuş bezelye" gibi sözlükte olmayan yazılışlar asıl ürünün emojisini alır.
  const found = findIngredient(name) ?? findIngredient(name.replace(/^(dondurulmuş|donuk|taze|kuru|haşlanmış|konserve)\s+/i, ''));
  return found ? (BETTER[found.name] ?? found.emoji) : NEUTRAL;
}

export const AISLE_EMOJI: Record<string, string> = { sebze: '🥬', et: '🥩', sut: '🧀', bakliyat: '🌾', firin: '🥖', temel: '🫒', diger: NEUTRAL, sepette: '🛒', alinan: '✅' };
export const SHELF_EMOJI: Record<string, string> = { buzdolabi: '🧊', sebzelik: '🥬', kiler: '🫙', dondurucu: '❄️' };
export const CUISINE_EMOJI: Record<CuisineKey, string> = { italyan: '🍝', asya: '🍜', meksika: '🌮', ortadogu: '🧆', turk: '🥘' };
export const ROLE_EMOJI: Record<string, string> = { hepsi: '🍽️', ana: '🍲', corba: '🥣', yan: '🍚', salata: '🥗', kahvalti: '🍳', tatli: '🍮', icecek: '🥤' };
