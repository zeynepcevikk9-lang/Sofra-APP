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
- Market fiyatı yalnız kullanıcının girdiği fiyattır: ürün başına, market market (Migros, A101, ŞOK, BİM, File, diğer), tarihli (`engine/prices.mjs`). "X'te daha ucuz" yalnız bu kayıtlar karşılaştırılabildiğinde ve "senin fiyatın" diye söylenir. Canlı ya da örnek fiyat, "en ucuz market" iddiası ve site kazıma yok; dış siteye yalnız bağlantı verilir.
- Dolapta olmayan ürün "yok" sayılmaz; miktar uydurulmaz.
- Telifli siteden tarif/fotoğraf alınmaz. Fotoğraf yoksa `DishArt` yer tutucusu (açık ton + yemek emojisi) kullanılır; ana ekranlar fotoğraflı tarifi öne alır.
- Web varsayılanı noindex; yalnız `mobile/src/seo/verified-ids.json` indekslenebilir.
- Renkler (`mobile/src/theme/tokens.ts`): beyaza yakın zemin, yaprak yeşili (ana), domates kırmızısı (vurgu) ve bölümleri ayıran uyumlu açık tonlar (`tint`); koyu temada nötr koyu zemin. Proje sahibinin isteği: çok sade olmasın, dikkat çeksin. Dolap, market, mutfak ve kategori öğelerinde yemek emojisi kullanılır (tek kaynak `mobile/src/lib/emoji.ts`, `<Emoji>` ile, ekran okuyucudan gizli). Sade editoryal düzen korunur: her yere geçiş (gradient), gökkuşağı karmaşası, sevimli slogan ve metin yığını yok; hareket az ve "hareketi azalt" ayarına uyar. Yazı kontrastı iki temada en az 4.5:1. Fraunces başlık, DM Sans metin. Yazı 12'den küçük olmaz, dokunma alanı en az 44.
