# Besin tablosu: kaynaklar ve sınırlar

## Kaynak

- **Besin değerleri:** USDA FoodData Central, **SR Legacy** (Nisan 2018, son sürüm). Kamu malı, CC0 1.0. Her kaydın kimliği `source_record_id` (`fdc:<id>`) alanındadır.
- **İndirildiği yer:** USDA'nın `FoodData_Central_sr_legacy_food_csv_2018-04.zip` dosyasını aynı adla barındıran `github.com/illeatmyhat/pantry`, commit `eb7116a3895c3935cce6d8fa7b48e6c30ff58c02`. Zip SHA-256: `b80817294b8850530aaedf2e515c02593b1824f763a0ff356e5c2081643e6fd0`. USDA sunucusuna doğrudan erişim olmadığından zip resmî kopyayla bayt bayt karşılaştırılamadı.
- **Karşılaştırma:** Kullanılan 116 kaydın 580 değeri (kcal, protein, karbonhidrat, yağ, lif), USDA'nın ASCII SR Legacy dosyalarını barındıran `github.com/cokegoddo/caloriebase` (commit `03f88b4`) ile birebir aynı. Ayrıca 7 kayıt (maydanoz, yumurta, yoğurt, kıyma, pirinç, feta, kırmızı mercimek) `fdc.nal.usda.gov` sayfalarından okundu; değerler ve gram ağırlıkları tuttu.

USDA dışından gelen birim ağırlıkları:

| Birim | Gram | Kaynak |
| --- | --- | --- |
| kabartma tozu, paket | 10 | migros.com.tr, Dr. Oetker 10'lu 100 g |
| vanilya, paket | 5 | migros.com.tr, Dr. Oetker şekerli vanilin 10'lu 50 g |
| maya, paket | 10 | pakmaya.com, instant maya 10 g |
| yufka, adet | 100 | migros.com.tr, Bereket 5 yaprak 500 g |
| lavaş, adet | 65 | migros.com.tr, Uno 6'lı 390 g |
| ton balığı, kutu (süzülmüş) | 112 | Kutu 160 g net (Dardanel); süzme en az 112 g (Kızılhaç ürün kataloğu, FCANFISH) |
| maydanoz ve dereotu, demet | 56,7 | 177milkstreet.com, 1 demet = 2 oz |
| şehriye, su bardağı | 63,1 | myfooddiary.com, American Beauty kesik fideo etiketi: 3/4 cup = 56 g |
| tutam | 1/16 tsp | en.wikipedia.org, Pinch (unit) |

## Yöntem

- Su bardağı 200 ml, yemek kaşığı 15 ml, tatlı kaşığı 10 ml, çay kaşığı 5 ml. USDA cup (236,6 ml), tbsp (14,8 ml) ve tsp (4,9 ml) ağırlıkları hacimle ölçeklendi.
- "adet" için USDA orta boy kullanıldı; farklı seçimler `grams_basis` içinde yazılı.
- `match: 'near'` olan kayıtlar birebir karşılık değildir; nedeni `source_description` sonundadır.
- Rapor: `node engine/data/build-nutrition-report.mjs` (tüm sonuçlar için `--all`).

## Bilerek boş bırakılanlar

- **tarhana, salep, nar ekşisi, sardalya (çiğ), levrek, çipura:** yeterince yakın SR kaydı yok.
- **semizotu:** USDA kaydında lif değeri yok.
- **hamsi, tavuk kanat:** tarifteki gram kılçıklı/kemikli brüt ağırlık olabilir. USDA değerleri net et içindir; kanatta kemik ve bağ dokusu payı %38.
- **patlıcan, adet:** USDA'nın 548 g'lık bostan tipi patlıcanı Türkiye'deki uzun patlıcana uymuyor.
- **tavuk but, adet:** USDA baget + üst but toplamı 296 g net et veriyor. "But"un hangi parça olduğu tarifte belli değil ve bu değer porsiyonu yaklaşık 850 kcal'ye çıkarıyordu.
- **Kaynaklı ağırlığı bulunamayanlar:** kuzu incik (adet), kereviz (adet), pazı (demet), taze nane (demet), roka (avuç), yoğurt (kase), arpa şehriye (su bardağı), karanfil (adet), zencefil (cm).

## Bilinen sınırlar

- Hesap tarifteki malzemenin tamamı yenmiş sayar. Kızartma yağı, haşlama suyu ve marine payı düşülmez; kızartma tarifleri yüksek çıkar.
- Gramla yazılan sebzelerde kabuk ve sap payı düşülmez (ör. ıspanak %28, bal kabağı %30).
- Somon fileto 198 g (USDA yarım fileto), brokoli 608 g (bunch) ve ABD boyu diğer adetler Türkiye'deki üründen farklı olabilir.
- Kıyma %20 yağlı, krema %19 yağlı, somon çiftlik somonu varsayıldı.
- Tarif taslakları pişirilip tartılmadı. Değerler tahmindir; tıbbi veya kesin beyan olarak kullanılmamalıdır.
