# Sofra

Türk ev mutfağı uygulaması. Dört parça tek akışta: **tarif → haftalık plan → market listesi → dolap**, üstünde **Fit (kalori)**.
Kullanıcıya görünen her şey Türkçe. Dosya düzeni:

- `engine/`: saf JavaScript motor (React yok, ağ yok). Sözleşme `engine/index.d.mts`. Testler `engine/test/*.test.mjs`, `npm test`.
- `content/`: tarifler (tek kaynak), doğrulama tablosu, pilot paketi.
- `mobile/`: Expo SDK 58 uygulaması. `src/engine` ve `src/content/recipes.json` otomatik kopyadır: `npm run sync-engine`.
- `docs/`: tarif, besin ve kaynak kuralları; `docs/referans/eski-prototip-v43.html` görünüm referansı.

## Değişmez kurallar

- Tarifler pişirilip doğrulanana kadar "Taslak" görünür. `engine/safety.mjs`, `nutrition.mjs`, `recipe-source.mjs` kapıları gevşetilmez.
- Alerji seçiliyse yalnızca doğrulanmış tarif önerilir (bugün: hiçbiri). "Sevmediklerim" alerji filtresi yerine geçmez; arayüz bunu açıkça söyler. Çölyak desteği yok.
- Kalori yalnız `engine/data/nutrients.mjs` içindeki kaynaklı değerlerden hesaplanır, hep "~" ile yaklaşık gösterilir; eksikse "hesaplanamadı" denir, tahmin uydurulmaz.
- Market fiyatı yalnız kullanıcının girdiği fiyattır. Canlı fiyat, "en ucuz market" iddiası ve site kazıma yok.
- Dolapta olmayan ürün "yok" sayılmaz; miktar uydurulmaz.
- Telifli siteden tarif/fotoğraf alınmaz. Fotoğraf yoksa `DishArt` çizimi kullanılır.
- Web varsayılanı noindex; yalnız `mobile/src/seo/verified-ids.json` indekslenebilir.
- Renkler: adaçayı, krem, kil. Fraunces başlık, DM Sans metin. Yazı 12'den küçük olmaz, dokunma alanı en az 44.
