import { Stack, useLocalSearchParams, useRouter } from 'expo-router';

import { RecipeView } from '@/src/components/RecipeView';
import { Screen } from '@/src/components/Screen';
import { Button, Empty, Skeleton } from '@/src/components/ui';
import { appScreenMetadata } from '@/src/seo/config';
import { useStore } from '@/src/state/store';

export function generateMetadata() {
  return appScreenMetadata('Tarifim', 'Kendi yazdığın tarif; yalnız senin cihazında görünür.');
}

/** Kullanıcının kendi tarifi: tek statik sayfa, içerik cihazdan okunur. */
export default function MyRecipe() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { ready, recipes } = useStore();
  const recipe = recipes.find((item) => item.own && item.id === id);
  if (recipe) return <RecipeView key={recipe.id} recipe={recipe} />;
  return (
    <Screen>
      <Stack.Screen options={{ headerShown: false }} />
      {ready ? (
        <Empty icon="alert-circle-outline" title="Tarif bulunamadı" text="Silinmiş ya da başka bir cihazda yazılmış olabilir.">
          <Button label="Tariflere dön" onPress={() => router.replace('/tarifler')} />
        </Empty>
      ) : (
        <Skeleton heights={[300, 30, 60, 60]} />
      )}
    </Screen>
  );
}
