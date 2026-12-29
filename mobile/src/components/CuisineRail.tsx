import { Pressable, View } from 'react-native';

import { DishArt, hasPhoto } from '@/src/components/DishArt';
import { Rail } from '@/src/components/Rail';
import { EmojiBadge } from '@/src/components/Emoji';
import { selectedProps, T } from '@/src/components/ui';
import type { Recipe } from '@/src/engine';
import { CuisineKey, inCuisine, shownCuisines } from '@/src/lib/cuisine';
import { CUISINE_EMOJI } from '@/src/lib/emoji';
import { font, usePalette } from '@/src/theme/tokens';
import type { TintKey } from '@/src/theme/tokens';

const COVER: Partial<Record<CuisineKey, string>> = { italyan: 'recipe_spagetti_bolonez', asya: 'recipe_kizarmis_pilav', turk: 'recipe_karniyarik' };

const CUISINE_TINT: Record<CuisineKey, TintKey> = { italyan: 'tomato', asya: 'cupboard', meksika: 'leaf', ortadogu: 'freezer', turk: 'fridge' };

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
            <View style={{ width: 72, height: 72, borderRadius: 36, borderWidth: 2, borderColor: on ? p.brand : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
              {cover ? (
                <DishArt recipe={cover} style={{ width: 64, height: 64, borderRadius: 32 }} />
              ) : (
                <EmojiBadge emoji={CUISINE_EMOJI[cuisine.key]} size={64} bg={p.tint[CUISINE_TINT[cuisine.key]].bg} />
              )}
              {cover ? (
                <View style={{ position: 'absolute', right: -2, bottom: -2 }}>
                  <EmojiBadge emoji={CUISINE_EMOJI[cuisine.key]} size={28} bg={p.tint[CUISINE_TINT[cuisine.key]].bg} />
                </View>
              ) : null}
            </View>
            <T v="tiny" color={on ? p.brand : p.ink} style={{ fontFamily: on ? font.bold : font.medium }}>
              {cuisine.label}
            </T>
          </Pressable>
        );
      })}
    </Rail>
  );
}
