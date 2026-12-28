# Sofra — Tarif Doğrulama Planı

Tarih: 1 Aralık 2026 · Durum: taslak, karar bekliyor
Bağlı belgeler: `tarif-kaynak-kurallari.md`, `besin-kurallari.md`, `../engine/safety.mjs`
Takip tablosu: `content/dogrulama-takip.csv` (200 satır; `node content/make-tracking-sheet.mjs` ile yeniden üretilir)

## 1. Nerede duruyoruz

200 taslak tarif yazıldı (`content/recipes-draft-batch1..9.json`). Hepsi yazarın ağzından: pişirilmedi, besin değeri hesaplanmadı, alerjen bilgisi beyan düzeyinde, fotoğrafı yok. Uygulamada "Taslak" etiketiyle görünüyorlar ve alerji/çölyak profilinde motor tarafından zaten elenirler. Bu plan, taslakların **tek tek ve kanıtlı biçimde** "doğrulandı" durumuna nasıl geçeceğini anlatır.

Sayılar (takip tablosundan):

| | Adet |
|---|---:|
| Toplam taslak | 200 |
| Risk: yüksek (tavuk/hindi, kıyma, balık, deniz ürünü) | 59 |
| Risk: orta (dana/kuzu, hamur, kızartma, yumurta) | 48 |
| Risk: düşük (sebze, çorba, salata, içecek, çoğu tatlı) | 93 |
| Paketli ürün içeren (etiket kontrolü gerekir) | 78 |
| Alerjen beyanı olmayan | 74 |
| Benzersiz malzeme | 136 |
| Gram karşılığı gereken malzeme satırı | 960 / 1.074 |
| Bunların benzersiz (malzeme, birim) çifti | 139 |

Risk sınıfı yalnızca öncelik içindir; "güvenli" kanıtı değildir.

## 2. "Doğrulandı" ne demek: üç ayrı basamak

Tek bir `verified` bayrağı yerine üç basamak öneriyorum. Çünkü her biri farklı emek ister ve değeri farklı:

| Basamak | Koşul | Kullanıcıya yansıması |
|---|---|---|
| **A. Pişirildi** | Bir kişi tarifi baştan sona pişirdi; süre ve ölçüler düzeltildi; en az bir fotoğraf çekildi | "Taslak" etiketi kalkar, tarif normal listelenir |
| **B. Alerjen doğrulandı** | Her malzeme için kaynaklı kayıt; paketli ürünlerde etiket kontrolü; (gluten için) çapraz bulaş kuralı | Alerji profilinde (süt, yumurta, fındık vb.) gösterilir |
| **C. Besin hesaplandı** | Tüm malzemeler gram karşılığı ve besin kaynağıyla bağlı; kapsam tam | Fit ekranında kcal/protein gösterilir |

Böylece iş hemen değer üretir: A tamamlanınca tarif "gerçek" olur, B ve C sonradan eklenir. Şu an kodda tek `verified` alanı var (`safety.verified`); bu üç basamak küçük bir kod değişikliği ister (bölüm 9).

## 3. Sıra: dalgalar

Önce pilot, sonra riskin artış sırasıyla:

1. **Pilot (10 tarif, karışık):** üretim hattının gerçek süresini ve takılma noktalarını ölçmek için. Düşük, orta ve yüksek riskten birkaç tarif; bir tanesi paketli ürünlü, bir tanesi fırında, bir tanesi tavuklu. **Burada ölçülen tarif başına süre**, aşağıdaki dalgaların takvimini belirler. Süreyi şimdiden tahmin etmiyorum. Pilot paketi hazır: [`content/pilot/PILOT-1.md`](content/pilot/PILOT-1.md) (toplu alışveriş listesi, iki pişirme seansı, kayıt kartları, etiket kontrol listesi). Pilot tarifleri `content/pilot/pilot-1.json` içinde, takip tablosunda `pilot = P1` ile işaretli.
2. **Dalga 1 — düşük risk (93):** sebze, çorba, salata, içecek. Hızlı biter, malzemeleri ortak (zeytinyağı, soğan, domates, havuç…), çoğunda paketli ürün yok. En çok "doğrulanmış tarif" sayısı buradan çıkar.
3. **Dalga 2 — orta risk (48):** dana/kuzu, hamur işleri, kızartmalar, yumurtalı tarifler.
4. **Dalga 3 — yüksek risk (59):** tavuk/hindi, kıyma, balık, deniz ürünü. Termometre ve katı pişirme güvenliği gerekir.

Her dalganın sonunda hedef: o dalgadaki tarifler A basamağında; B ve C paralel ilerler.

## 4. Pişirme seansları

- Aynı malzemeyi paylaşan 4-6 tarifi tek seansta pişir; alışveriş ve fotoğraf çekimi tek seferde olur. (`content/dogrulama-takip.csv` içinde `paketli_urunler` ve `risk` sütunları gruplamaya yarar.)
- Her tarifte kaydedilecekler: gerçek süre, gerçekte kullanılan ölçüler, düzeltmeler, tadı/dokusu, kaç kişilik çıktığı. Bunlar tablodaki `sure_gercek_dk`, `olcu_duzeltme`, `notlar` sütunlarına işlenir ve JSON'a yansır.
- Tarifin adımları gerçekte nasıl yapıldıysa yazılır; taslak adımlar eksikse düzeltilir.
- Bir tarif beğenilmediyse ya da başarısızsa silinebilir; amaç 200'ü zorla doğrulamak değil.

## 5. Pişirme güvenliği kuralları

Referans olarak ABD USDA önerilerini kullanıyorum (resmi Türk mevzuatı değildir; yayından önce kontrol edilmeli):

- Tavuk, hindi ve kıymada iç sıcaklık **74 °C**. Termometre kullanılır; "rengine bakmak" yeterli sayılmaz.
- Balıkta iç sıcaklık **63 °C**; et opak olmalı ve çatalla kolay ayrılmalı.
- Karides ve deniz ürünleri opak/pembeleşene kadar pişirilir.
- Yumurtalı yemekler tam piştiğinde servis edilir (çiğ/yarı çiğ yumurtalı sunum tarif kartına açıkça yazılmaz).
- Pişen yemek yaklaşık 2 saat içinde buzdolabına alınır; tarifte "ne kadar saklanır" notu, saklama süresi denenerek yazılır.

Bu kurallar tarif kartındaki "pişirme güvenliği" notuna dönüşür; mevcut notlar (ör. "tavuğun ortasında pembelik kalmamalı") bu kuralların kısa halidir.

## 6. Alerjen doğrulama (basamak B)

**Asıl risk paketli ürünlerde.** 200 tarifin 78'inde paketli ürün var (tarhana, salça, konserve ton, soya sosu, yufka, lavaş, tortilla, köri, krema, kaşar, nişasta, galeta unu, makarna, şehriye, kakao, vanilya, nar ekşisi…). Bu ürünler marka değişince farklı alerjen içerebilir.

Her paketli ürün için:
1. Ürünün etiketini fotoğrafla; "içerir" ve "eser miktarda içerebilir" bölümlerini kaydet.
2. Tarifte marka belirtilmez; kartta "paketli ürünlerin etiketini kontrol edin" notu bulunur. Doğrulama, kullanılan ürün için geçerlidir.
3. Etiket tarihi ve ürün adı `safety` kaydına yazılır (kaynak tipi `editorial_owned`).

Taze ve tek bileşenli malzemeler (sebze, meyve, yumurta, süt, taze et/balık) için beyan yeterli; ama beyanın tüm malzemelerle eşleştiği `content/check-drafts.mjs` ile her değişiklikte otomatik kontrol edilir.

**Çölyak ve gluten:** ev mutfağında "çapraz bulaş kontrollü" demek için ayrı ekipman, ayrı çalışma alanı ve doğrulanmış glutensiz ürünler gerekir. Böyle bir süreç olmadan `crossContamination: controlled` yazılmaz. Sonuç: **çölyak profili ilk dalgalarda boş kalacak.** 200 tarifin 124'ünde gluten beyanı yok, ama bu tarifler çölyak için "uygun" sayılmaz; bu bilinçli bir sınır.

**Eksik anahtarlar:** güvenlik modülünde susam, kereviz, hardal, sülfit gibi alerjenler yok. `zeytinyagli_kereviz` ve `et_haslama` kereviz içeriyor, köri karışımları da hardal ya da kereviz içerebilir. Anahtar listesi genişlemeden bu tarifler alerji profilinde "güvenli" sayılmamalı.

Alerji profillerine göre bugünkü beyanlara dayalı aday sayıları (doğrulama sonrası azalabilir): süt içermeyen 123, yumurta içermeyen 164, kuruyemiş içermeyen 194, balık içermeyen 189.

## 7. Besin hesabı (basamak C)

Darboğaz tarifler değil, **gram dönüşümü**. 1.074 malzeme satırının 960'ı "adet", "su bardağı", "yemek kaşığı" gibi birimlerle yazılı; ama bunlar yalnızca **139 farklı (malzeme, birim) çiftine** iniyor. Yani:

1. 136 benzersiz malzemeyi USDA FoodData Central'daki (ve gerekirse TürKomp'taki) karşılıklarına eşle; kayıt kimliklerini sakla.
2. 139 çift için `grams_per_unit` tablosunu hazırla (ör. 1 su bardağı pirinç = ? g; 1 adet orta boy domates = ? g). Değerler tartıyla ya da kaynaklı tablolarla bulunur; bilinmeyen için dönüşüm yapılmaz.
3. `buildNutritionFromIngredients()` (kaynak kapısı) tarif başına çalıştırılır; kapsam eksikse tarif C basamağına geçmez.

Bu tablo bir kez hazırlanınca 200 tarifin tamamı için yeniden kullanılır; bu yüzden C basamağı A ve B'den bağımsız, paralel ilerleyebilir. Yeni tarif yazarken malzemelerin bu 136 listeden seçilmesi işi büyütmez.

## 8. Fotoğraf

- Pişirme anında çekilir: aynı pencere ışığı, düz ve sade zemin, tek tabak, 45° açı.
- Çekilen her fotoğraf `editorial_owned` olarak kaydedilir (kaynak, lisans, atıf alanları dolu).
- İlk dalgada yalnızca "bitmiş yemek" fotoğrafı zorunlu; adım fotoğrafları sonraya kalır.
- Dosya adı tarif kimliğiyle eşleşir (`recipe_menemen.jpg`).
- Mevcut Unsplash fotoğrafları (8 eski tarif) kapıya uymadığı için yeni fotoğrafla değiştirilir.

## 9. Kodda yapılacaklar (küçük)

1. Tarif başına üç bayrak: `cooked`, `allergen_verified`, `nutrition_verified`; arayüzde "Taslak" etiketi `cooked` olunca kalkar, alerji filtresi `allergen_verified` ister, kcal `nutrition_verified` ister.
2. Doğrulanan tarifler taslak klasöründen `content/verified/*.json` altına taşınır (terfi betiği: `check-drafts` benzeri bir kapı geçmeden taşınmaz).
3. `check-drafts.mjs`, verified kayıtlar için ek zorunlu alanlar ister: pişiren, tarih, gerçek süre, etiket tarihi, fotoğraf kaydı.
4. Arayüzde "Doğrulanmış tarifler" filtresi ve doğrulama oranı (kaç tarif hangi basamakta).

## 9a. Takip ve ölçüm

`content/dogrulama-takip.csv` tek doğruluk kaynağı: `durum` sütunu `taslak → pişirildi → etiket-kontrol → alerjen-doğrulandı → besin-hesaplandı → fotoğraflı → yayında` akışını izler. Haftalık özet: her basamakta kaç tarif var, hangi dalga ilerliyor, pilottan ölçülen tarif başına süre.

## 10. Roller

- **Pişiren/editör:** tarifleri pişirir, ölçü ve süreyi düzeltir, fotoğraf çeker, etiketleri kaydeder.
- **Diyetisyen incelemesi:** Fit hedefi ve çölyak/alerji iddiaları için (en azından bu iddiaların ilk dalgası). Henüz kimin olacağı belli değil.
- **Siz (ürün sahibi):** dalga sırası, "kabul edilmeyen tarif" kararı, yayın onayı.
- **Ben (Claude):** taslak yazımı, JSON düzeltmeleri, besin eşleme tablosunun ilk taslağı, kontrol betikleri, takip tablosunun güncellenmesi. Pişiremem ve etiket okuyamam; bu adımlar insan ister.

## 11. Açık kararlar

1. Pişirme ve etiket kontrolünü kim yapacak, haftada ne kadar zaman ayrılabilir? (Pilot bunu ölçecek.)
2. Diyetisyen/şef danışmanı olacak mı? Fit ve alerji iddiaları olmadan yayına çıkılacaksa bu iddialar uygulamada gizlenmeli.
3. Üç basamaklı modele geçelim mi (bölüm 2 ve 9)?
4. Ev mutfağında çapraz bulaşsız süreç kurulacak mı, yoksa çölyak desteği ilk sürümde hiç sunulmayacak mı? (Öneri: ilk sürümde sunulmasın.)
5. Pilot 10 tarif hangileri olsun? (Önerim: menemen, mercimek çorbası, kısır, tavuk sote, mantı, kuru fasulye, çoban salata, somon, sütlaç, havuçlu kek.)

## 12. Riskler

- **Emek:** 200 tarifi tek kişinin pişirmesi uzun sürer. Hepsini doğrulamak şart değil; kullanıcı davranışı gösterene kadar en çok kullanılabilecek 60-80 tarif yeterli olabilir.
- **Etiket değişir:** üreticiler formülü değiştirir; doğrulama tarihli kayıt gerektirir ve eski kayıtlar zamanla geçersizleşir.
- **Yanlış güven:** "doğrulandı" rozeti, doğrulama gerçekten yapılmadan verilirse alerjik kullanıcı için zarar doğurur. Bu yüzden kontrol betiği tek başına terfi için yeterli sayılmaz; insan imzası şart.
- **Sağlık iddiası:** kcal ve protein yalnızca C basamağında; "Fit uyumlu" etiketi şu an yazarın yargısıdır ve doğrulanana kadar sayıya dayandırılmamalı.
