// Motor verisi + görsel/okunabilirlik yardımcıları. Motor tek kaynaktır (src/engine).
import draftRecipes from '@/src/content/recipes-draft.json';
import { catalog, matchesRecipeSearch, normalize, recipeDetails, recipeStepMedia } from '@/src/engine/algorithm';

export { catalog, matchesRecipeSearch, normalize, recipeDetails, recipeStepMedia };

export type Mode = 'sofra' | 'fit' | 'tatli';
export type StockState = 'available' | 'low' | 'finished';
export type PantryItem = {
  id: string;
  display_name: string;
  canonical_name: string;
  quantity: string;
  stock_state: StockState;
  expiry_date: string;
  added_at: string;
};

// Not: Unsplash görselleri prototip içindir; üretim için lisanslı görsel gerekir (handoff P0).
export const photoUrl = (assetId: string, w = 900) =>
  `https://images.unsplash.com/${assetId}?auto=format&fit=crop&w=${w}&q=70`;

export function heroPhoto(recipeId: string, w = 900): string | null {
  const media = (recipeStepMedia as Record<string, { asset_id: string }[]>)[recipeId];
  const last = media?.[media.length - 1];
  return last ? photoUrl(last.asset_id, w) : null;
}

export function stepPhoto(recipeId: string, step: number, w = 700): string | null {
  const media = (recipeStepMedia as Record<string, { step: number; asset_id: string }[]>)[recipeId];
  const item = media?.find((m) => m.step === step);
  return item ? photoUrl(item.asset_id, w) : null;
}

type Detail = { servings: number; ingredients: [string, string][]; instructions: string[]; tip?: string };
const draftDetails: Record<string, Detail> = {};
const draftIds = new Set<string>();

// Taslak tarifler (content/recipes-draft-batch*.json) motorun kataloguna kaydedilir.
// Motor dosyası değişmez; katalog dizisine yalnızca bir kez eklenir. Hepsi `verified: false`:
// alerjen/çölyak profilinde motor bunları göstermez, arayüz "Taslak" olarak işaretler.
const STAPLES = new Set(['su', 'sıcak su', 'tuz']); // eşleştirme/alışveriş gürültüsü yapmasın

type DraftRecipe = {
  id: string;
  title: string;
  mins: number;
  servings: number;
  emoji?: string;
  tags: string[];
  fit: boolean;
  fitGoals?: string[];
  ingredients: [string, string][];
  instructions: string[];
  tip?: string;
  safety: { allergens: string[] };
};

function registerDrafts() {
  const have = new Set((catalog as { id: string }[]).map((r) => r.id));
  (draftRecipes.recipes as unknown as DraftRecipe[]).forEach((d) => {
    draftIds.add(d.id);
    draftDetails[d.id] = { servings: d.servings, ingredients: d.ingredients, instructions: d.instructions, tip: d.tip };
    if (have.has(d.id)) return;
    catalog.push({
      id: d.id,
      title: d.title,
      mins: d.mins,
      emoji: d.emoji ?? '🍽️',
      ingredients: d.ingredients.map(([, name]) => name).filter((n) => !STAPLES.has(n)),
      tags: d.fit && !d.tags.includes('fit') ? [...d.tags, 'fit'] : d.tags,
      fit: d.fit,
      fitGoals: d.fitGoals,
      safety: { allergens: d.safety.allergens, verified: false },
    });
  });
}
registerDrafts();

export const isDraft = (recipeId: string) => draftIds.has(recipeId);

export function detailFor(recipeId: string): Detail | undefined {
  return draftDetails[recipeId] ?? (recipeDetails as unknown as Record<string, Detail>)[recipeId];
}

const FRACTIONS: Record<number, string> = { 0.25: '1/4', 0.5: '1/2', 0.75: '3/4' };

function formatAmount(value: number): string {
  const whole = Math.floor(value);
  const frac = Math.round((value - whole) * 4) / 4;
  if (frac === 0) return String(whole);
  if (frac === 1) return String(whole + 1);
  const f = FRACTIONS[frac];
  return whole ? `${whole} ${f}` : f;
}

/** "200 g" → porsiyon çarpanıyla ölçeklenmiş metin. Sayı çözülemezse metni olduğu gibi bırakır. */
export function scaleQuantity(text: string, factor: number): string {
  if (factor === 1) return text;
  const m = text.match(/^(\d+\/\d+|\d+(?:[.,]\d+)?)\s*(.*)$/);
  if (!m) return text;
  const raw = m[1];
  const base = raw.includes('/') ? Number(raw.split('/')[0]) / Number(raw.split('/')[1]) : Number(raw.replace(',', '.'));
  if (!Number.isFinite(base)) return text;
  const scaled = base * factor;
  const isGram = /^(g|kg|ml|l)\b/i.test(m[2]);
  const out = isGram ? String(Math.round(scaled)) : formatAmount(scaled);
  return `${out} ${m[2]}`.trim();
}

export function newItem(name: string, quantity = '', expiry = ''): PantryItem {
  const clean = name.trim();
  return {
    id: `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    display_name: clean.charAt(0).toLocaleUpperCase('tr-TR') + clean.slice(1),
    canonical_name: clean.toLocaleLowerCase('tr-TR'),
    quantity: quantity.trim(),
    stock_state: 'available',
    expiry_date: /^\d{4}-\d{2}-\d{2}$/.test(expiry.trim()) ? expiry.trim() : '',
    added_at: new Date().toISOString(),
  };
}

export const REASONS: Record<string, string> = {
  fit_goal: 'Fit hedefine uyuyor',
  recent_inventory_add: 'Yeni eklediğin malzemeyle uyumlu',
  expiry_priority: 'Tarihi yaklaşan malzemeni değerlendirir',
  inventory_match: 'Dolabındaki malzemelerle uyumlu',
  general: 'Dolap boşken genel öneri',
};

export const MODE_LABEL: Record<Mode, string> = { sofra: 'Sofra', fit: 'Fit', tatli: 'Tatlı' };

export const DEMO_PANTRY: [string, string][] = [
  ['Yumurta', '6 adet'],
  ['Domates', '4 adet'],
  ['Peynir', '200 g'],
  ['Patlıcan', '2 adet'],
  ['Soğan', '3 adet'],
];

/** Kart altındaki kısa tür etiketi (eski prototipteki "20 dk · Hafif" biçimi). */
export function kindLabel(tags: string[]): string {
  const t = new Set(tags);
  if (t.has('tatli')) return 'Tatlı';
  if (t.has('corba')) return 'Çorba';
  if (t.has('kahvalti')) return 'Kahvaltı';
  if (t.has('fit')) return 'Hafif';
  if (t.has('pratik')) return 'Pratik';
  if (t.has('mevsim')) return 'Mevsimlik';
  return 'Ana yemek';
}
