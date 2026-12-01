// SEO yapılandırması — VARSAYILAN: hiçbir sayfa indekslenmez (noindex).
//
// Bu dosya yalnızca derleme (export) sırasında Node'da çalışan kodlarca kullanılır:
// generateMetadata / generateStaticParams. Ortam değişkenleri tarayıcıya sızmaz.
//
//   SOFRA_INDEXING=on     indekslemeyi açar (yine de yalnızca verified-ids.json'daki tarifler indekslenir)
//   SOFRA_SITE_URL=https://…   canonical ve sitemap için kök adres (indeksleme açıkken zorunlu)
//
// Neden beyaz liste: indeksleme kararı insan imzası ister (bkz. SOFRA-RECIPE-VERIFICATION-PLAN.md).
// Bir tarif, pişirilip alerjen/besin doğrulaması yapılınca `src/seo/verified-ids.json` listesine eklenir.
import type { Metadata } from 'expo-router/server';

import verifiedIds from '@/src/seo/verified-ids.json';

export const SITE_NAME = 'Sofra';
export const INDEXING_ON = process.env.SOFRA_INDEXING === 'on';
export const SITE_URL = (process.env.SOFRA_SITE_URL ?? '').replace(/\/+$/, '');

const verified = new Set<string>(verifiedIds as string[]);

/** Bir tarif sayfası yalnızca indeksleme açıkken VE beyaz listedeyken indekslenir. */
export const isRecipeIndexable = (recipeId: string) => INDEXING_ON && verified.has(recipeId);

const NOINDEX: Metadata['robots'] = { index: false, follow: false, noarchive: true };
const INDEX: Metadata['robots'] = { index: true, follow: true };

export const robots = (indexable: boolean): Metadata['robots'] => (indexable ? INDEX : NOINDEX);

/** Uygulama içi (kişisel/dinamik) ekranlar her zaman noindex. */
export function appScreenMetadata(title: string, description: string): Metadata {
  return {
    title: `${title} · ${SITE_NAME}`,
    description,
    robots: NOINDEX,
    openGraph: { title: `${title} · ${SITE_NAME}`, description, siteName: SITE_NAME, locale: 'tr_TR', type: 'website' },
  };
}

export const canonicalFor = (path: string): string | undefined => (SITE_URL ? `${SITE_URL}${path}` : undefined);
