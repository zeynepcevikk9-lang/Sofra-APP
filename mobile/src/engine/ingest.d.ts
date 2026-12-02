export type ParsedItem = {
  canonical_name: string;
  display_name: string;
  emoji: string;
  quantity_text: string | null;
  quantity_value: number | null;
  quantity_unit: string | null;
  stock_state: 'available' | 'low' | 'finished';
  confidence: number;
};
export function parsePantryNote(text: string): { items: ParsedItem[]; unparsed_text: string };
export function canonicalizeIngredient(value: string): string;
export function parseQuantityText(value: string): unknown;
