# Sofra mobil (Expo)

Sofra'nın yeni mobil uygulaması. Expo Router + React Native; web'de de çalışır.

- Öneri, güvenlik ve Fit hesabı kökteki motordan gelir (`../SOFRA-*.mjs`). Motoru değiştirince `npm run sync-engine` ile `src/engine/` yenilenir; `src/engine/*.d.ts` elle tutulur.
- Tasarım belirteçleri: `src/theme/tokens.ts` (krem + adaçayı + kil, açık/koyu). Bileşenler: `src/components/ui.tsx`.
- Durum cihazda saklanır (AsyncStorage); backend/hesap yok. Yeni kullanıcıda dolap boştur.
- Tarif fotoğrafları Unsplash önizlemesidir; yayın için lisanslı görsel gerekir (bkz. `../SOFRA-HANDOFF.md` P0).

```powershell
npm install
npm run web        # tarayıcıda
npm run start      # Expo Go / emülatör
npx tsc --noEmit   # tip kontrolü
```
