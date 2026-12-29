import { useMemo, useState } from 'react';

import { buildShoppingList, compareStores, estimateBasket, marketList } from '@/src/engine';
import { marketDays } from '@/src/lib/market';
import { useStore } from '@/src/state/store';

export type Week = 0 | 1;

/** Bu hafta boş, gelecek hafta planlıysa gelecek haftayla açılır. */
export function useDefaultWeek(): Week {
  const { plan } = useStore();
  const planned = (week: Week) => marketDays(week).some((day) => plan[day]?.dishes.length);
  return !planned(0) && planned(1) ? 1 : 0;
}

/** Ana sayfa, Market sekmesi ve alışveriş modu aynı listeyi buradan okur. */
export function useMarket(week: Week) {
  const s = useStore();
  const [lists, otherList] = useMemo(() => {
    const build = (offset: Week) => buildShoppingList({ recipes: s.recipes, plan: s.plan, dateKeys: marketDays(offset), pantry: s.pantry, people: s.prefs.people, peopleByDay: s.mealPeople });
    return [build(week), build(week ? 0 : 1)];
  }, [week, s.recipes, s.plan, s.pantry, s.prefs.people, s.mealPeople]);
  const { sections, have } = useMemo(() => marketList({ list: lists, other: otherList, extras: s.extras, checked: s.checked, amounts: s.listAmounts }), [lists, otherList, s.extras, s.checked, s.listAmounts]);
  const lines = sections.flatMap((section) => section.items);
  const left = lines.filter((line) => !s.checked.includes(line.name));
  return {
    sections,
    have,
    lines,
    left,
    done: lines.length - left.length,
    basket: estimateBasket(lines.map((line) => line.name), s.prices),
    stores: compareStores(lines.map((line) => line.name), s.prices),
    days: marketDays(week).filter((day) => s.plan[day]?.dishes.length),
  };
}

/** Sayfa adresindeki `hafta` değeri. */
export function useWeekState(param?: string) {
  const fallback = useDefaultWeek();
  const [chosen, setWeek] = useState<Week | null>(param === '1' ? 1 : param === '0' ? 0 : null);
  return [chosen ?? fallback, setWeek] as const;
}
