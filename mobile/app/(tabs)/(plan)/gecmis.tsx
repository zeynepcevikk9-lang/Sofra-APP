import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { DishRow, menuRecipes } from '@/src/components/MenuCard';
import { PlanHead } from '@/src/components/PlanHead';
import { Screen } from '@/src/components/Screen';
import { Empty, Skeleton, T } from '@/src/components/ui';
import { dayName, shortDate } from '@/src/lib/dates';
import { recipeById } from '@/src/lib/recipes';
import { useToday } from '@/src/lib/useToday';
import { appScreenMetadata } from '@/src/seo/config';
import { useStore } from '@/src/state/store';
import { usePalette } from '@/src/theme/tokens';

export function generateMetadata() {
  return appScreenMetadata('Geçmiş sofralar', 'Daha önce planladığın ve pişirdiğin yemekler.');
}

const RATING = { iyi: 'İyi', orta: 'Orta', kotu: 'Olmadı' } as const;

/** Yalnız cihazdaki kayıt: geçmiş günlerin planı ve mutfak defteri. Boş günler için bir şey uydurulmaz. */
export default function History() {
  const p = usePalette();
  const router = useRouter();
  const today = useToday();
  const s = useStore();
  const days = [...new Set([...Object.keys(s.plan).filter((day) => day < today), ...s.cookLog.map((log) => log.date)])].sort().reverse().slice(0, 30);
  return (
    <Screen>
      <PlanHead current="gecmis" />
      {!s.ready ? (
        <Skeleton heights={[72, 72, 72]} />
      ) : !days.length ? (
        <Empty icon="time-outline" title="Henüz geçmiş yok" text="Planladığın günler geride kaldıkça ve yemek pişirip kaydettikçe burada birikir." />
      ) : (
        <View style={{ gap: 14 }}>
          {days.map((day) => {
            const logs = s.cookLog.filter((log) => log.date === day);
            const planned = day < today && s.plan[day] ? menuRecipes(s.plan[day]) : [];
            const cooked = logs.flatMap((log) => recipeById(log.recipeId) ?? []);
            const dishes = [...new Map([...cooked, ...planned].map((recipe) => [recipe.id, recipe])).values()];
            if (!dishes.length) return null;
            return (
              <View key={day} style={{ backgroundColor: p.surface, borderColor: p.line, borderWidth: 1, borderRadius: 22, paddingHorizontal: 12, paddingTop: 12 }}>
                <T v="h3" accessibilityRole="header">{`${shortDate(day)}, ${dayName(day)}`}</T>
                {dishes.map((recipe) => {
                  const log = logs.find((entry) => entry.recipeId === recipe.id);
                  return <DishRow key={recipe.id} recipe={recipe} note={log ? `Pişirdin · ${RATING[log.rating]}` : 'Planlanmıştı'} onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: recipe.id } })} />;
                })}
              </View>
            );
          })}
        </View>
      )}
    </Screen>
  );
}
