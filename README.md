# Sofra

Türk ev mutfağı uygulaması: **bu akşam ne pişirsek → haftalık plan → market listesi → dolap**, isteyene **kalori takibi**.

## Ne yapıyor

- Evdeki kişi sayısı, vakit, sevilmeyenler ve dolaba göre akşam menüsü ve hafta planı.
- Plandan reyonlara ayrılmış, miktarlı market listesi. Fiyatı sen girersin; uygulama sonraki sepeti tahmin eder.
- Adım adım pişirme ekranı, sayaçlar ve "nasıl oldu" defteri.
- Porsiyon başına yaklaşık kalori (USDA verisinden hesaplanır).
- Çocuk yaşına göre hazırlama notları.

## Bilinmesi gerekenler

- 200 tarifin **hepsi taslak**: henüz pişirilip doğrulanmadı.
- Alerji seçilirse, doğrulanmış tarif olmadığı için öneri çıkmaz. Çölyak desteği yok.
- Yemek fotoğrafı henüz yok; yerine çizim görünür.
- Hesap, sunucu, canlı market fiyatı ve ödeme yok; veriler cihazda kalır.

## Çalıştırma

```bash
npm test                 # motor ve tarif denetimi (kök dizinde)
cd mobile
npm install
npm run web              # tarayıcıda; telefon için: npm run start
```

Motoru ya da tarifleri değiştirince `npm run sync-engine` çalıştır. Kurallar: [CLAUDE.md](CLAUDE.md). Planlar: [docs/](docs/).
