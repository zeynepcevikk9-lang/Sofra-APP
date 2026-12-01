# Sofra mobil (Expo)

Sofra'nın yeni mobil uygulaması. Expo Router + React Native; web'de de çalışır.

- Öneri, güvenlik ve Fit hesabı kökteki motordan gelir (`../SOFRA-*.mjs`). Motoru değiştirince `npm run sync-engine` ile `src/engine/` yenilenir; `src/engine/*.d.ts` elle tutulur.
- Tasarım: eski prototipin (`outputs/sofra-motoru-home-v43.html`) görünümü ve ekran yapısı temel alındı (Fraunces + DM Sans, adaçayı/krem/kil). Belirteçler: `src/theme/tokens.ts`; tema tercihi (Sistem/Açık/Koyu) Profil › Tercihlerim. Bileşenler: `src/components/ui.tsx`.
- Durum cihazda saklanır (AsyncStorage); backend/hesap yok. Yeni kullanıcıda dolap boştur.
- Tarif fotoğrafları Unsplash önizlemesidir; yayın için lisanslı görsel gerekir (bkz. `../SOFRA-HANDOFF.md` P0).

```powershell
npm install
npm run web        # tarayıcıda
npm run start      # Expo Go / emülatör
npx tsc --noEmit   # tip kontrolü
```

## SEO (varsayılan: hiçbir sayfa indekslenmez)

Web çıktısı statiktir (`app.json` → `web.output: "static"`): her tarif kendi adresinde gerçek HTML olur (`/recipe/<id>`).

```powershell
npm run export:web      # eşitle → robots/sitemap üret → dışa aktar → özel sayfaları düzelt → SEO denetimi (dist/)
```

- **Kapalı (varsayılan):** tüm sayfalar `noindex, nofollow, noarchive`; `robots.txt` her şeyi engeller; sitemap yok.
- **Açmak için:** `$env:SOFRA_INDEXING='on'; $env:SOFRA_SITE_URL='https://…'; npm run export:web`. Açık olsa bile **yalnızca** `src/seo/verified-ids.json` beyaz listesindeki tarifler `index` + `canonical` alır ve sitemap'e girer. Diğer her sayfa (ana sayfa, liste, dolap, plan, Fit) her zaman noindex'tir.
- Beyaz listeye tarif eklemek **insan kararıdır**: tarif pişirilmiş, alerjen/besin doğrulanmış olmalı (bkz. `../SOFRA-RECIPE-VERIFICATION-PLAN.md`).
- `scripts/seo-check.mjs` her dışa aktarımdan sonra çalışır; indekslenmemesi gereken bir sayfa indekslenebilir görünüyorsa derleme başarısız olur.
- Henüz yok: `og:image`, tarif için JSON-LD (Recipe şeması) ve gerçek alan adı. İlk doğrulanmış tarif gelince eklenecek.
- Not: `robots.txt` Disallow iken tarayıcılar sayfadaki `noindex`'i göremez; yayın öncesi amaç zaten "hiç taranmasın". Yayına çıkarken `SOFRA_INDEXING=on` ile yeniden derleyin.
