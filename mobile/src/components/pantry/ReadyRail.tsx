import { useMemo } from 'react';

import { photoFirst } from '@/src/components/DishArt';
import { PhotoCard, Rail } from '@/src/components/Rail';
import { cookIdeas } from '@/src/engine';
import type { CookIdea, MenuContext } from '@/src/engine';

/**
 * Dolapla şimdi yapılabilenler, fotoğraflılar önde. Dörtten azsa 1–2 eksikliler eklenir.
 * "Yok" denmez: ürün dolaba yazılmamış olabilir.
 */
export function useReady(context: MenuContext) {
  return useMemo(() => {
    const ideas = cookIdeas(context);
    const byPhoto = (list: CookIdea[]) => photoFirst(list, (idea) => idea.recipe.id);
    const ready = byPhoto(ideas.ready.filter((idea) => idea.recipe.role !== 'tatli'));
    const list = ready.length >= 4 ? ready : [...ready, ...byPhoto(ideas.almost)];
    return { count: ideas.ready.length, list: list.slice(0, 10) };
  }, [context]);
}

export function ReadyRail({ list, width = 150 }: { list: CookIdea[]; width?: number }) {
  return (
    <Rail>
      {list.map(({ recipe, missing }) => (
        <PhotoCard key={recipe.id} recipe={recipe} width={width} height={Math.round(width * 1.05)} meta={`${recipe.mins} dk`} note={missing.length ? `${missing.length} malzeme daha` : 'Hepsi dolabında'} />
      ))}
    </Rail>
  );
}
