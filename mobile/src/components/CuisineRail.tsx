import { Pressable, View } from 'react-native';

import { DishArt, hasPhoto } from '@/src/components/DishArt';
import { Rail } from '@/src/components/Rail';
import { selectedProps, T } from '@/src/components/ui';
import type { Recipe } from '@/src/engine';
import { CuisineKey, inCuisine, shownCuisines } from '@/src/lib/cuisine';
import { font, usePalette } from '@/src/theme/tokens';

/** Fotoğrafı olmayan mutfakta simge gösterilir. */
const EMOJI: Record<CuisineKey, string> = { italyan: '🍝', asya: '🍜', meksika: '🌮', ortadogu: '🧆', turk: '🥘' };
const COVER: Partial<Record<CuisineKey, string>> = { italyan: 'recipe_spagetti_bolonez', asya: 'recipe_kizarmis_pilav', turk: 'recipe_karniyarik' };

/** Resimli mutfak düğmeleri. */
export function CuisineRail({ recipes, selected, onSelect }: { recipes: Recipe[]; selected?: CuisineKey | null; onSelect: (key: CuisineKey) => void }) {
  const p = usePalette();
  return (
    <Rail>
      {shownCuisines(recipes).map((cuisine) => {
        const on = selected === cuisine.key;
        const list = recipes.filter((recipe) => inCuisine(recipe, cuisine.key));
        const cover = list.find((recipe) => recipe.id === COVER[cuisine.key]) ?? list.find((recipe) => hasPhoto(recipe.id));
        return (
          <Pressable
            key={cuisine.key}
            onPress={() => onSelect(cuisine.key)}
            accessibilityRole="button"
            accessibilityLabel={`${cuisine.label} mutfağı, ${list.length} tarif`}
            {...(selected === undefined ? null : selectedProps(on))}
            style={({ pressed }) => ({ width: 76, alignItems: 'center', gap: 4, opacity: pressed ? 0.75 : 1 })}>
            <View style={{ width: 72, height: 72, borderRadius: 36, borderWidth: 3, borderColor: on ? p.brand : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
              {cover ? (
                <DishArt recipe={cover} style={{ width: 62, height: 62, borderRadius: 31 }} />
              ) : (
                <View style={{ width: 62, height: 62, borderRadius: 31, backgroundColor: p.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
                  <T accessible={false} style={{ fontSize: 30, lineHeight: 38 }}>
                    {EMOJI[cuisine.key]}
                  </T>
                </View>
              )}
            </View>
            <T v="tiny" color={on ? p.brand : p.ink} style={{ fontFamily: on ? font.heavy : font.semi }}>
              {cuisine.label}
            </T>
          </Pressable>
        );
      })}
    </Rail>
  );
}
