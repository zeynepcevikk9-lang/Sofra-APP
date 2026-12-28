import { Redirect, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import type { Metadata } from 'expo-router/server';

import { RecipeView } from '@/src/components/RecipeView';
import { Screen } from '@/src/components/Screen';
import { Button, Empty } from '@/src/components/ui';
import { isOwnId } from '@/src/engine';
import { recipeById, RECIPES } from '@/src/lib/recipes';
import { canonicalFor, isRecipeIndexable, robots, SITE_NAME } from '@/src/seo/config';

// Statik dışa aktarma: her tarif kendi adresinde gerçek bir HTML sayfası olur (/recipe/<id>).
export function generateStaticParams() {
  return RECIPES.map((r) => ({ id: r.id }));
}

// İlk HTML'deki meta etiketleri. Varsayılan noindex; yalnızca beyaz listedeki doğrulanmış tarif indekslenir.
export function generateMetadata(_request: unknown, params: Record<string, string | string[]>): Metadata {
  const id = String(params.id ?? '');
  const r = recipeById(id);
  if (!r) return { title: `Tarif bulunamadı · ${SITE_NAME}`, description: 'Bu tarif bulunamadı.', robots: robots(false) };
  const title = `${r.title} tarifi · ${SITE_NAME}`;
  const base = `${r.title}: ${r.mins} dakikalık tarif. Malzemeler: ${r.ingredients.slice(0, 5).map(([, name]) => name).join(', ')}.`;
  const description = r.draft ? `${base} Taslak tarif; henüz pişirilip doğrulanmadı.` : base;
  const canonical = canonicalFor(`/recipe/${id}`);
  return {
    title,
    description,
    robots: robots(isRecipeIndexable(id)),
    alternates: canonical ? { canonical } : undefined,
    openGraph: { title, description, siteName: SITE_NAME, locale: 'tr_TR', type: 'article', url: canonical },
  };
}

export default function RecipeDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  // Kullanıcının tarifinin statik sayfası yoktur; yenilemede de açılan /tarifim adresine geçilir.
  if (isOwnId(String(id))) return <Redirect href={{ pathname: '/tarifim', params: { id: String(id) } }} />;
  const recipe = recipeById(String(id));
  if (!recipe) {
    return (
      <Screen>
        <Stack.Screen options={{ headerShown: false }} />
        <Empty icon="alert-circle-outline" title="Tarif bulunamadı" text="Bu bağlantı artık geçerli olmayabilir.">
          <Button label="Tariflere dön" onPress={() => router.replace('/tarifler')} />
        </Empty>
      </Screen>
    );
  }
  return <RecipeView key={recipe.id} recipe={recipe} />;
}
