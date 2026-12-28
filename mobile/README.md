# Sofra uygulaması (Expo)

`app/` ekranlar, `src/components` ortak parçalar, `src/state/store.tsx` cihazdaki veri.
`src/engine` ve `src/content/recipes.json` otomatik kopyadır (`npm run sync-engine`).

```bash
npm run web
npx tsc --noEmit && npx expo lint
npm run export:web       # statik web çıktısı + SEO denetimi
```

SEO varsayılanı kapalıdır (her sayfa noindex). Açmak için `SOFRA_INDEXING=on` ve `SOFRA_SITE_URL=https://…`;
açıkken bile yalnız `src/seo/verified-ids.json` listesindeki tarifler indekslenir. Listeye ekleme insan kararıdır.
