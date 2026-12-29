import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { DishRow } from '@/src/components/MenuCard';
import { Rail } from '@/src/components/Rail';
import { Segmented } from '@/src/components/parts';
import { Chip, SearchRow, Stepper, T } from '@/src/components/ui';
import { allowedRecipes, searchRecipes, suggestSides } from '@/src/engine';
import type { Menu, MenuContext, Recipe } from '@/src/engine';
import { usedFromPantry } from '@/src/lib/pantry';
import { capitalize, recipeById } from '@/src/lib/recipes';
import { MealMode, useStore } from '@/src/state/store';

const MODES = [
  { value: 'tek', label: 'Tek yemek' },
  { value: 'menu', label: 'Menü' },
] as const;

/** Birden çok yemek varsa menüdür; tek yemekte kullanıcının seçimi geçerlidir. */
export const mealModeOf = (dishes: number, chosen: MealMode | undefined, fallback: MealMode): MealMode => (dishes > 1 ? 'menu' : (chosen ?? fallback));

/** Tek yemekten menüye: ana yemeğin yanına uyumlu eşlikçiler. */
export const withSides = (context: MenuContext, day: string, menu: Menu): Menu =>
  menu.dishes.length === 1 ? { dishes: [menu.dishes[0], ...suggestSides(context, day, menu.dishes[0])] } : menu;

/** Menüye dönüş: ana yemek aynıysa eski eşlikçiler geri gelir, değilse yenisi önerilir. */
export function backToMenu(context: MenuContext, day: string, menu: Menu, stash: string[] | undefined): Menu {
  const kept = stash?.filter((id) => recipeById(id)) ?? [];
  return menu.dishes.length === 1 && kept.length > 1 && kept[0] === menu.dishes[0] ? { dishes: kept } : withSides(context, day, menu);
}

/** Ana yemek sonradan eklenirse başa geçer; menünün ilki ana yemektir. */
export function appendDish(menu: Menu, id: string): Menu {
  const lead = recipeById(id)?.role === 'ana' && recipeById(menu.dishes[0] ?? '')?.role !== 'ana';
  return { dishes: lead ? [id, ...menu.dishes] : [...menu.dishes, id] };
}

/** O akşam kaç kişi ve tek yemek mi, menü mü. */
export function MealControls({ day, mode, onMode }: { day: string; mode: MealMode; onMode: (mode: MealMode) => void }) {
  const s = useStore();
  const people = s.mealPeople[day] ?? s.prefs.people;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
      <Stepper label="Kişi sayısı" value={people} unit="kişi" onChange={(n) => s.setMealPeople(day, n)} />
      <View style={{ flex: 1, minWidth: 160 }}>
        <Segmented label="Tek yemek ya da menü" options={MODES} value={mode} onChange={onMode} />
      </View>
    </View>
  );
}

/** Öneri ya da menü dolabındaki hangi ürünleri kullanıyor? */
export function UsedFromPantry({ recipes }: { recipes: Recipe[] }) {
  const { pantry } = useStore();
  const used = usedFromPantry(recipes, pantry);
  if (!used.length) return null;
  const parts = used.map(({ item, days }) => {
    const soon = days !== null && days <= 7;
    const note = soon ? (days === 0 ? 'son gün bugün' : days === 1 ? 'son gün yarın' : `${days} gün kaldı`) : item.state === 'low' ? 'azaldı' : '';
    return `${capitalize(item.name)}${note ? ` (${note})` : ''}`;
  });
  return (
    <T v="small" muted accessibilityLiveRegion="polite">
      {`Dolabından: ${parts.join(', ')}`}
    </T>
  );
}

const PAGE = 30;
const COURSES: { key: Recipe['role'] | 'hepsi'; label: string }[] = [
  { key: 'hepsi', label: 'Hepsi' },
  { key: 'corba', label: 'Çorba' },
  { key: 'yan', label: 'Yanına' },
  { key: 'salata', label: 'Salata ve meze' },
  { key: 'tatli', label: 'Tatlı' },
  { key: 'icecek', label: 'İçecek' },
  { key: 'ana', label: 'Ana yemek' },
];
/** "Hepsi"nde eşlikçiler önde durur. */
const rank = (recipe: Recipe) => COURSES.findIndex((course) => course.key === recipe.role) || COURSES.length;

/** Menüye yemek ekleme listesi; Sheet içinde kullanılır. */
export function AddDish({ taken, onPick }: { taken: string[]; onPick: (id: string) => void }) {
  const { prefs, recipes } = useStore();
  const [query, setQuery] = useState('');
  const [course, setCourse] = useState<(typeof COURSES)[number]['key']>('hepsi');
  const allowed = useMemo(() => allowedRecipes(recipes, prefs).filter((recipe) => !taken.includes(recipe.id)).sort((a, b) => rank(a) - rank(b)), [recipes, prefs, taken]);
  const inCourse = course === 'hepsi' ? allowed : allowed.filter((recipe) => recipe.role === course);
  const found = query.trim() ? searchRecipes(inCourse, query) : inCourse;
  if (!allowed.length) {
    return (
      <T muted>
        {prefs.allergies.length ? 'Alerji seçtiğin için yalnız denenip doğrulanmış tarifler eklenebilir; henüz böyle bir tarifimiz yok.' : 'Tercihlerine uyan tarif kalmadı. Profilden sevmediklerini gözden geçirebilirsin.'}
      </T>
    );
  }
  return (
    <>
      <View style={{ marginHorizontal: -4, marginBottom: 12 }}>
        <Rail>
          {COURSES.map((item) => (
            <Chip key={item.key} label={item.label} selected={course === item.key} onPress={() => setCourse(item.key)} />
          ))}
        </Rail>
      </View>
      <SearchRow value={query} onChange={setQuery} placeholder="Yemek ya da malzeme ara" />
      {found.length ? null : <T muted>Bu aramaya uyan tarif yok.</T>}
      {found.slice(0, PAGE).map((recipe) => (
        <DishRow key={recipe.id} recipe={recipe} hint="Menüye ekler" onPress={() => onPick(recipe.id)} />
      ))}
      {found.length > PAGE ? <T v="small" muted style={{ marginTop: 8 }}>{`${found.length - PAGE} tarif daha var, aramayı daraltabilirsin.`}</T> : null}
    </>
  );
}
