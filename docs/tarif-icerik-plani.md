# Sofra — Tarif İçeriği Planı

Tarih: 1 Aralık 2026 · Durum: taslak, karar bekliyor
Bağlı belgeler: `tarif-kaynak-kurallari.md`, `besin-kurallari.md`, `../engine/safety.mjs`

## 1. Sorun

(Aralık 2026 başındaki durum; o günkü 8 örnek tarif kaldırıldı.) Uygulamadaki 8 tarif örnek veriydi. Kaynak, lisans, doğrulanmış besin ve alerjen bilgisi yok; fotoğraflar tarife özgü değil. Motor ve arayüz hazır, ama içerik olmadan ürün "güvenilir" olamaz. Bu yüzden:

- Kısıtlı profilde (alerji/çölyak) hiçbir tarif çıkmıyor: `verified: false` olanlar kapıdan geçmiyor. Bu doğru davranış, içerik gelince çözülür.
- Fit ekranı kcal gösteremiyor (`nutrition: null`).

## 2. Değiştirilemez kurallar (depodaki kapılar)

1. **Kaynaksız içerik yayınlanmaz.** `validateRecipeSourceRecord()` HTTPS kaynak, atıf, lisans, revizyon kimliği ve son doğrulama tarihini zorunlu tutar. Kabul edilen kaynak tipleri: `licensed_partner`, `public_domain`, `cc_by`, `editorial_owned`. Kabul edilen lisanslar: `public_domain`, `cc_by`, `odc_by`, `licensed_partner`.
2. **Besin değeri hesaplanmadan gösterilmez.** Her malzeme gram karşılığı ve kaynak kaydıyla bağlanır; `adet/dilim/paket` için `grams_per_unit` yoksa sonuç `null` kalır.
3. **Alerjen ve çölyak doğrulanmadan "güvenli" denmez.** Çapraz bulaş belirsizse çölyak için tarif elenir.
4. **Fotoğraf ve video da kaynaklıdır:** her varlık için URL, lisans, atıf.

Bu planın tamamı bu kapıları geçecek içerik üretmek içindir; kapıları gevşetmek planın parçası değil.

## 3. İçerik kaynağı seçenekleri

| Seçenek | Kaynak tipi | Artı | Eksi |
|---|---|---|---|
| **A. Kendi editoryal içeriğimiz** (tarifleri biz yazar, test eder) | `editorial_owned` | Tam hak bizde, istediğimiz biçim, kapıdan doğrudan geçer | Emek ister; kalite için gerçekten pişirilip doğrulanmalı |
| **B. İçerik ortaklığı** (şef, yemek blogu, yayıncı; yazılı lisans) | `licensed_partner` | Hızlı hacim, hazır fotoğraf | Sözleşme, maliyet, ortağın verisi her zaman bizim biçimimize uymaz |
| **C. Açık lisanslı tarif verisi** | `public_domain` / `cc_by` | Ücretsiz | Türkçe ve kaliteli kaynak az; CC BY-SA (ör. Wikibooks Yemek Kitabı) paylaşımı-aynı-lisansla şartı koyar ve **şu an kapının izin verdiği lisanslarda yok** |
| **D. Taslağı yapay zekâyla üret, insan doğrulasın** | `editorial_owned` (editör onayıyla) | A'dan çok hızlı | Doğrulamadan yayınlanırsa güvenlik riski; her tarif insan tarafından pişirilip/kontrol edilmeli |
| **E. Kullanıcı tarifleri** | ayrı model | Büyüme | Moderasyon, hak devri; ilk sürümde yok |

**Kesin dışı:** Yemek.com, Nefis Yemek Tarifleri vb. sitelerden tarif, metin veya fotoğraf çekmek (telif). Mealbird/yemek.com yalnızca ürün ilhamıdır.

**Önerim: A + D birlikte, B'yi ikinci dalga olarak aç.** Taslağı hızlı üretiriz, bir editör (idealen pişiren biri) her tarifi doğrular ve `editorial_owned` olarak kaydeder. Beslenme ve alerjen alanlarını bir diyetisyenin gözden geçirmesi, Fit ve çölyak iddiaları için şart sayılmalı.

## 4. Besin verisi

| Kaynak | Lisans | Not |
|---|---|---|
| **USDA FoodData Central** | CC0 / kamu malı; atıf rica ediliyor | API ücretsiz, varsayılan 1.000 istek/saat/IP. Mealbird de bunu kullanıyor. Türk mutfağına özgü ürünlerde (yoğurt çeşitleri, bulgur, pekmez…) eşleşme zayıf olabilir |
| **TürKomp** (Tarım ve Orman Bakanlığı / TAGEM) | **Belirsiz.** Kaynaklar hem "ücretsiz" hem "ticarileştirme/üyelik" diyor | Türk gıdaları için en doğru kaynak. Ticari kullanım koşulu için TAGEM ile **doğrudan iletişim** gerekir |
| **Open Food Facts** | ODbL (paylaşımı-aynı-lisansla) | Paketli ürün barkodu için faydalı; ODbL, kapının kabul ettiği `odc_by` ile aynı şey değil, kullanmadan önce hukuki görüş gerekir |

Plan: önce USDA ile başla; Türk mutfağında boşluk çıkan malzemeler için TürKomp erişimi talep et. Ölçü dönüşümü (`grams_per_unit`: 1 adet domates, 1 yemek kaşığı zeytinyağı…) elle hazırlanan, kaynaklı bir tablo olarak tutulur; bilinmeyen malzemede dönüşüm yapılmaz.

## 5. Görseller

Şu an kullanılan Unsplash fotoğrafları prototip içindir. Unsplash lisansı ticari kullanıma izin verir ve atıf istemez; "Unsplash'ı taklit eden rakip hizmet" kurmak yasak. Ama:

- Kapının lisans listesinde `unsplash` yok; kayıt tek tek `licensed_partner` gibi yanıltıcı yazılmamalı. Ya listeye bilinçli eklenir ya da kullanılmaz.
- Fotoğraflar tarife özgü değil (ör. patlıcan tarifinde makarna görseli). Bu kalite sorunu, lisanstan bağımsız.

Öneri: pilot için telefonla kendi çekimimiz (`editorial_owned`); ışık ve zemin için küçük bir stil rehberi. Ortak içerik gelirse fotoğraflar ortakla birlikte lisanslanır. Adım fotoğrafları ilk dalgada isteğe bağlı (yalnızca bitmiş yemek zorunlu).

## 6. Üretim hattı (tarif başına)

1. **Taslak** (A/D): ad, süre, porsiyon, malzeme (ölçülü), adımlar, püf noktası.
2. **Pişirme testi**: editör pişirir; süre ve ölçü düzeltilir.
3. **Malzeme eşleme**: her malzeme `canonical_name` + gram karşılığı + besin kaynağı kaydı.
4. **Besin hesabı**: `buildNutritionFromIngredients()`; kapsam eksikse tarif "besin yok" olarak yayınlanır.
5. **Alerjen/çapraz bulaş**: malzeme bazında işaretle; çölyak için `crossContamination` değerini yalnızca kaynağıyla `controlled` yap.
6. **Görsel**: çek, lisans kaydı gir.
7. **Kaynak kaydı**: `validateRecipeSourceRecord()` geçmeli; `recipe_revision_id`, `last_verified_at` dolu.
8. **Yayın**: tüm kapılar yeşilse `verified: true`.

Örnek kayıt biçimi (ayrı dosya, kodda `content/recipes/<id>.json`):

```json
{
  "id": "recipe_mercimek_corbasi",
  "title": "Kırmızı mercimek çorbası",
  "source": { "source_id": "sofra-editorial", "source_type": "editorial_owned", "source_url": "https://…", "attribution": "Sofra Editoryal", "license": "public_domain", "recipe_revision_id": "r1", "last_verified_at": "2026-12-…" },
  "servings": 4, "mins": 35,
  "ingredients": [{ "canonical_name": "kırmızı mercimek", "display_name": "Kırmızı mercimek", "quantity_value": 200, "unit": "g" }],
  "safety": { "allergens": [], "verified": true, "crossContamination": "controlled" },
  "media": [{ "asset_id": "…", "type": "image", "source_url": "https://…", "license": "…", "attribution": "…" }]
}
```

> Not: `editorial_owned` kaynak tipinde `license` alanına hangi değerin yazılacağı kapıda henüz net değil; aşağıdaki açık karar 3.

## 7. Aşamalar

| Faz | Kapsam | Çıkış ölçütü |
|---|---|---|
| **0 — Karar** | Kaynak seçimi (A+D?), editör kim, TAGEM/TürKomp başvurusu, görsel yöntemi | Aşağıdaki 5 karar kapandı |
| **1 — Pilot (~25 tarif)** | Dağılım: günlük yemek, Fit (3 hedef), tatlı, çocuk, çölyak uyumlu, 15 dk altı. Üretim hattı baştan sona çalıştırılır | Tarif başına gerçek emek süresi ölçüldü; 25 tarif tüm kapılardan geçti; uygulamada "doğrulandı" rozeti görünüyor |
| **2 — Çekirdek (~100 tarif)** | Pilot öğrenmesiyle hızlandırılmış üretim; B seçeneği için ortak görüşmeleri | Dolap eşleşmesi gerçek malzeme çeşitliliğiyle anlamlı sonuç veriyor |
| **3 — Ölçek (300+)** | Ortaklık içeriği, mevsimsel koleksiyonlar, adım fotoğrafları/video | Kullanıcı verisiyle hangi tariflerin tutulduğu görülüyor |

Hacim hedefleri tahmindir; Faz 1'de tarif başına gerçek süreyi ölçüp Faz 2 takvimini o zaman kesinleştiririz. Önceden süre/maliyet uydurmuyorum.

## 8. Uygulamaya yansıması

- Motor `catalog` ve `recipeDetails` yerine `content/recipes/*.json` dosyalarından beslenecek (derleme adımında birleştirilir; `sync-engine` betiğine eklenebilir).
- Kapıdan geçmeyen tarif katalogda **görünmez** (taslak klasöründe kalır).
- Tarif detayında kaynak/atıf satırı, besin değeri varsa gösterilir, yoksa şimdiki "doğrulanınca gösterilir" metni kalır.
- Çölyak/alerji profili, doğrulanmış tarif sayısı arttıkça gerçek sonuç vermeye başlar; pilotta her kısıt için en az 3 tarif hedeflenir, yoksa filtre boş kalır.

## 9. Riskler

- **Kalite/güvenlik:** Doğrulanmamış (özellikle yapay zekâ taslağı) tarifin alerjen veya pişirme hatası zarar verebilir. Kural: insan pişirmeden yayın yok.
- **Telif:** Başka sitenin metnini "yeniden yazmak" yeterli değildir; taslak sıfırdan, kendi ölçülerimizle yazılır.
- **Besin doğruluğu:** USDA ile Türk ürünleri arasında fark olabilir; kapsamı eksik tarifte kcal gösterilmez.
- **Görsel maliyeti:** Kendi çekim zaman alır; Faz 1'de standart bir çekim yöntemi belirlenmezse darboğaz olur.
- **Kapsam şişmesi:** Video, kullanıcı tarifi, sosyal akış bu planda yok.

## 10. Karar bekleyen sorular

1. İçeriği kim üretip doğrulayacak (siz, bir editör, bir diyetisyen/şef ortağı)?
2. Faz 1'de yalnızca A+D mi, yoksa paralel olarak bir içerik ortağıyla da görüşülsün mü?
3. `editorial_owned` içerik için `license` alanına ne yazılacak (ör. yeni bir `sofra_owned` değeri kapıya eklensin mi)? Bu, `engine/recipe-source.mjs` ve testinde küçük bir değişiklik demek.
4. Unsplash fotoğrafları kapıya bilinçli olarak eklensin mi, yoksa tamamen kendi çekimimize mi geçilsin? (Öneri: kendi çekim.)
5. TürKomp için TAGEM'e kimin adına, hangi amaçla başvurulacak? (Ticari kullanım koşulunu netleştirmek gerekir.)

## Kaynaklar

- USDA FoodData Central lisansı ve API: <https://fdc.nal.usda.gov/api-guide.html>, <https://fdc.nal.usda.gov/index.html>
- TürKomp: <https://turkomp.tarimorman.gov.tr/about>, <https://mam.tubitak.gov.tr/en/turkeys-national-food-composition-database/>
- Unsplash lisansı: <https://unsplash.com/license>
- Open Recipes (CC-BY 3.0, talimat içermez): <https://github.com/fictive-kin/openrecipes>
- Doğrulanmayanlar: TürKomp güncel ticari koşulları, Open Food Facts'in ODbL'sinin Sofra için sonuçları, Wikibooks CC BY-SA kullanımı. Hukuki görüş değildir.
