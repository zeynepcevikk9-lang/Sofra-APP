/**
 * Kaynaklı besin tablosu (100 g başına) ve birim -> gram dönüşümleri.
 * Besin değerleri: USDA FoodData Central, SR Legacy (Nisan 2018), kamu malı (CC0). Ayrıntı ve sınırlar: KAYNAKLAR.md
 * Anahtarlar engine/nutrition.mjs içindeki normalizeName ile aynı biçimde sadeleştirilmiştir ('ı' korunur).
 * match: 'near' = birebir karşılık yok, en yakın kayıt kullanıldı; neden source_description sonunda yazar.
 */
export const nutrientTable = Object.freeze({
  "sogan": {
    "source_record_id": "fdc:170000",
    "source_description": "Onions, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/170000/nutrients",
    "per_100g": {
      "kcal": 40.0,
      "protein_g": 1.1,
      "carbs_g": 9.34,
      "fat_g": 0.1,
      "fiber_g": 1.7
    },
    "grams_per_unit": {
      "adet": 110.0
    },
    "grams_basis": {
      "adet": "USDA fdc:170000 porsiyonu: 1 medium (2-1/2\" dia) = 110 g"
    }
  },
  "kırmızı sogan": {
    "source_record_id": "fdc:170000",
    "source_description": "Onions, raw [yakın eşleşme: kırmızı soğan için ayrı SR kaydı yok; genel çiğ soğan kaydı]",
    "source_url": "https://fdc.nal.usda.gov/food-details/170000/nutrients",
    "match": "near",
    "per_100g": {
      "kcal": 40.0,
      "protein_g": 1.1,
      "carbs_g": 9.34,
      "fat_g": 0.1,
      "fiber_g": 1.7
    },
    "grams_per_unit": {
      "adet": 110.0
    },
    "grams_basis": {
      "adet": "USDA fdc:170000 porsiyonu: 1 medium (2-1/2\" dia) = 110 g"
    }
  },
  "domates": {
    "source_record_id": "fdc:170457",
    "source_description": "Tomatoes, red, ripe, raw, year round average",
    "source_url": "https://fdc.nal.usda.gov/food-details/170457/nutrients",
    "per_100g": {
      "kcal": 18.0,
      "protein_g": 0.88,
      "carbs_g": 3.89,
      "fat_g": 0.2,
      "fiber_g": 1.2
    },
    "grams_per_unit": {
      "adet": 123.0
    },
    "grams_basis": {
      "adet": "USDA fdc:170457 porsiyonu: 1 medium whole (2-3/5\" dia) = 123 g"
    }
  },
  "patates": {
    "source_record_id": "fdc:170026",
    "source_description": "Potatoes, flesh and skin, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/170026/nutrients",
    "per_100g": {
      "kcal": 77.0,
      "protein_g": 2.05,
      "carbs_g": 17.49,
      "fat_g": 0.09,
      "fiber_g": 2.1
    },
    "grams_per_unit": {
      "adet": 213.0
    },
    "grams_basis": {
      "adet": "USDA fdc:170026 porsiyonu: 1 Potato medium (2-1/4\" to 3-1/4\" dia) = 213 g"
    }
  },
  "havuc": {
    "source_record_id": "fdc:170393",
    "source_description": "Carrots, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/170393/nutrients",
    "per_100g": {
      "kcal": 41.0,
      "protein_g": 0.93,
      "carbs_g": 9.58,
      "fat_g": 0.24,
      "fiber_g": 2.8
    },
    "grams_per_unit": {
      "adet": 61.0
    },
    "grams_basis": {
      "adet": "USDA fdc:170393 porsiyonu: 1 medium = 61 g"
    }
  },
  "limon": {
    "source_record_id": "fdc:167746",
    "source_description": "Lemons, raw, without peel",
    "source_url": "https://fdc.nal.usda.gov/food-details/167746/nutrients",
    "per_100g": {
      "kcal": 29.0,
      "protein_g": 1.1,
      "carbs_g": 9.32,
      "fat_g": 0.3,
      "fiber_g": 2.8
    },
    "grams_per_unit": {
      "adet": 58.0
    },
    "grams_basis": {
      "adet": "USDA fdc:167746 porsiyonu: 1 fruit (2-1/8\" dia) = 58 g; yalnız suyu kullanılan tarifte değer üst sınırdır"
    }
  },
  "limon suyu": {
    "source_record_id": "fdc:167747",
    "source_description": "Lemon juice, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/167747/nutrients",
    "per_100g": {
      "kcal": 22.0,
      "protein_g": 0.35,
      "carbs_g": 6.9,
      "fat_g": 0.24,
      "fiber_g": 0.3
    },
    "grams_per_unit": {
      "su bardağı": 206.3,
      "yemek kaşığı": 15.47,
      "tatlı kaşığı": 10.31
    },
    "grams_basis": {
      "su bardağı": "USDA fdc:167747 porsiyonu: 1 cup = 244 g (236.6 ml); hacimle 200 ml'ye ölçeklendi",
      "yemek kaşığı": "USDA fdc:167747 porsiyonu: 1 cup = 244 g (236.6 ml); hacimle 15 ml'ye ölçeklendi",
      "tatlı kaşığı": "USDA fdc:167747 porsiyonu: 1 cup = 244 g (236.6 ml); hacimle 10 ml'ye ölçeklendi"
    }
  },
  "sarımsak": {
    "source_record_id": "fdc:169230",
    "source_description": "Garlic, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/169230/nutrients",
    "per_100g": {
      "kcal": 149.0,
      "protein_g": 6.36,
      "carbs_g": 33.06,
      "fat_g": 0.5,
      "fiber_g": 2.1
    },
    "grams_per_unit": {
      "diş": 3.0
    },
    "grams_basis": {
      "diş": "USDA fdc:169230 porsiyonu: 1 clove = 3 g"
    }
  },
  "sivri biber": {
    "source_record_id": "fdc:168578",
    "source_description": "Peppers, hungarian, raw [yakın eşleşme: Macar biberi (hungarian pepper); sivri biber için SR kaydı yok]",
    "source_url": "https://fdc.nal.usda.gov/food-details/168578/nutrients",
    "match": "near",
    "per_100g": {
      "kcal": 29.0,
      "protein_g": 0.8,
      "carbs_g": 6.7,
      "fat_g": 0.41,
      "fiber_g": 1.0
    },
    "grams_per_unit": {
      "adet": 27.0
    },
    "grams_basis": {
      "adet": "USDA fdc:168578 porsiyonu: 1 pepper = 27 g"
    }
  },
  "dolmalık biber": {
    "source_record_id": "fdc:170427",
    "source_description": "Peppers, sweet, green, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/170427/nutrients",
    "per_100g": {
      "kcal": 20.0,
      "protein_g": 0.86,
      "carbs_g": 4.64,
      "fat_g": 0.17,
      "fiber_g": 1.7
    },
    "grams_per_unit": {
      "adet": 74.0
    },
    "grams_basis": {
      "adet": "USDA fdc:170427 porsiyonu: 1 small = 74 g; dolmalık boy için küçük boy seçildi"
    }
  },
  "acı biber": {
    "source_record_id": "fdc:170497",
    "source_description": "Peppers, hot chili, green, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/170497/nutrients",
    "per_100g": {
      "kcal": 40.0,
      "protein_g": 2.0,
      "carbs_g": 9.46,
      "fat_g": 0.2,
      "fiber_g": 1.5
    },
    "grams_per_unit": {
      "adet": 45.0
    },
    "grams_basis": {
      "adet": "USDA fdc:170497 porsiyonu: 1 pepper = 45 g"
    }
  },
  "maydanoz": {
    "source_record_id": "fdc:170416",
    "source_description": "Parsley, fresh",
    "source_url": "https://fdc.nal.usda.gov/food-details/170416/nutrients",
    "per_100g": {
      "kcal": 36.0,
      "protein_g": 2.97,
      "carbs_g": 6.33,
      "fat_g": 0.79,
      "fiber_g": 3.3
    },
    "grams_per_unit": {
      "yemek kaşığı": 3.855,
      "demet": 56.7,
      "tutam": 0.07917
    },
    "grams_basis": {
      "yemek kaşığı": "USDA fdc:170416 porsiyonu: 1 tbsp = 3.8 g (14.8 ml); hacimle 15 ml'ye ölçeklendi",
      "demet": "177milkstreet.com/2020/04/the-weight-of-going-green: 1 demet (bunch) = 2 oz = 56.7 g; ABD demeti, Türkiye demeti farklı olabilir",
      "tutam": "USDA fdc:170416 porsiyonu: 1 tbsp = 3.8 g; tutam = 1/16 tsp kabulü (en.wikipedia.org/wiki/Pinch_(unit)), kalori etkisi ihmal edilebilir"
    }
  },
  "dereotu": {
    "source_record_id": "fdc:172233",
    "source_description": "Dill weed, fresh",
    "source_url": "https://fdc.nal.usda.gov/food-details/172233/nutrients",
    "per_100g": {
      "kcal": 43.0,
      "protein_g": 3.46,
      "carbs_g": 7.02,
      "fat_g": 1.12,
      "fiber_g": 2.1
    },
    "grams_per_unit": {
      "demet": 56.7,
      "tutam": 0.01159
    },
    "grams_basis": {
      "demet": "177milkstreet.com/2020/04/the-weight-of-going-green: 1 demet (bunch) = 2 oz = 56.7 g; ABD demeti, Türkiye demeti farklı olabilir",
      "tutam": "USDA fdc:172233 porsiyonu: 1 cup sprigs = 8.9 g; tutam = 1/16 tsp kabulü (en.wikipedia.org/wiki/Pinch_(unit)), kalori etkisi ihmal edilebilir"
    }
  },
  "nane": {
    "source_record_id": "fdc:172239",
    "source_description": "Spearmint, dried [yakın eşleşme: kuru nane (spearmint, dried); taze nane için kullanılmaz, bu yüzden demet yok]",
    "source_url": "https://fdc.nal.usda.gov/food-details/172239/nutrients",
    "match": "near",
    "per_100g": {
      "kcal": 285.0,
      "protein_g": 19.93,
      "carbs_g": 52.04,
      "fat_g": 6.03,
      "fiber_g": 29.8
    },
    "grams_per_unit": {
      "yemek kaşığı": 1.522,
      "tatlı kaşığı": 1.014,
      "çay kaşığı": 0.5072
    },
    "grams_basis": {
      "yemek kaşığı": "USDA fdc:172239 porsiyonu: 1 tsp = 0.5 g (4.9 ml); hacimle 15 ml'ye ölçeklendi",
      "tatlı kaşığı": "USDA fdc:172239 porsiyonu: 1 tsp = 0.5 g (4.9 ml); hacimle 10 ml'ye ölçeklendi",
      "çay kaşığı": "USDA fdc:172239 porsiyonu: 1 tsp = 0.5 g (4.9 ml); hacimle 5 ml'ye ölçeklendi"
    }
  },
  "feslegen": {
    "source_record_id": "fdc:172232",
    "source_description": "Basil, fresh",
    "source_url": "https://fdc.nal.usda.gov/food-details/172232/nutrients",
    "per_100g": {
      "kcal": 23.0,
      "protein_g": 3.15,
      "carbs_g": 2.65,
      "fat_g": 0.64,
      "fiber_g": 1.6
    },
    "grams_per_unit": {
      "tutam": 0.05521
    },
    "grams_basis": {
      "tutam": "USDA fdc:172232 porsiyonu: 2 tbsp, chopped = 5.3 g; tutam = 1/16 tsp kabulü (en.wikipedia.org/wiki/Pinch_(unit)), kalori etkisi ihmal edilebilir"
    }
  },
  "kabak": {
    "source_record_id": "fdc:169291",
    "source_description": "Squash, summer, zucchini, includes skin, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/169291/nutrients",
    "per_100g": {
      "kcal": 17.0,
      "protein_g": 1.21,
      "carbs_g": 3.11,
      "fat_g": 0.32,
      "fiber_g": 1.0
    },
    "grams_per_unit": {
      "adet": 196.0
    },
    "grams_basis": {
      "adet": "USDA fdc:169291 porsiyonu: 1 medium = 196 g"
    }
  },
  "bal kabagı": {
    "source_record_id": "fdc:168448",
    "source_description": "Pumpkin, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/168448/nutrients",
    "per_100g": {
      "kcal": 26.0,
      "protein_g": 1.0,
      "carbs_g": 6.5,
      "fat_g": 0.1,
      "fiber_g": 0.5
    },
    "grams_per_unit": {},
    "grams_basis": {}
  },
  "salatalık": {
    "source_record_id": "fdc:168409",
    "source_description": "Cucumber, with peel, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/168409/nutrients",
    "per_100g": {
      "kcal": 15.0,
      "protein_g": 0.65,
      "carbs_g": 3.63,
      "fat_g": 0.11,
      "fiber_g": 0.5
    },
    "grams_per_unit": {
      "adet": 158.0
    },
    "grams_basis": {
      "adet": "USDA fdc:169225 porsiyonu: 1 small (6-3/8\" long) = 158 g; kabuklu kayıtta yalnız büyük boy (301 g) var; küçük boy ağırlığı soyulmuş kayıttan alındı"
    }
  },
  "marul": {
    "source_record_id": "fdc:169247",
    "source_description": "Lettuce, cos or romaine, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/169247/nutrients",
    "per_100g": {
      "kcal": 17.0,
      "protein_g": 1.23,
      "carbs_g": 3.29,
      "fat_g": 0.3,
      "fiber_g": 2.1
    },
    "grams_per_unit": {
      "adet": 626.0,
      "yaprak": 28.0
    },
    "grams_basis": {
      "adet": "USDA fdc:169247 porsiyonu: 1 head = 626 g",
      "yaprak": "USDA fdc:169247 porsiyonu: 1 leaf outer = 28 g"
    }
  },
  "roka": {
    "source_record_id": "fdc:169387",
    "source_description": "Arugula, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/169387/nutrients",
    "per_100g": {
      "kcal": 25.0,
      "protein_g": 2.58,
      "carbs_g": 3.65,
      "fat_g": 0.66,
      "fiber_g": 1.6
    },
    "grams_per_unit": {},
    "grams_basis": {}
  },
  "ıspanak": {
    "source_record_id": "fdc:168462",
    "source_description": "Spinach, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/168462/nutrients",
    "per_100g": {
      "kcal": 23.0,
      "protein_g": 2.86,
      "carbs_g": 3.63,
      "fat_g": 0.39,
      "fiber_g": 2.2
    },
    "grams_per_unit": {},
    "grams_basis": {}
  },
  "pazı": {
    "source_record_id": "fdc:169991",
    "source_description": "Chard, swiss, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/169991/nutrients",
    "per_100g": {
      "kcal": 19.0,
      "protein_g": 1.8,
      "carbs_g": 3.74,
      "fat_g": 0.2,
      "fiber_g": 1.6
    },
    "grams_per_unit": {},
    "grams_basis": {}
  },
  "lahana": {
    "source_record_id": "fdc:169975",
    "source_description": "Cabbage, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/169975/nutrients",
    "per_100g": {
      "kcal": 25.0,
      "protein_g": 1.28,
      "carbs_g": 5.8,
      "fat_g": 0.1,
      "fiber_g": 2.5
    },
    "grams_per_unit": {
      "adet": 908.0
    },
    "grams_basis": {
      "adet": "USDA fdc:169975 porsiyonu: 1 head, medium (about 5-3/4\" dia) = 908 g"
    }
  },
  "kırmızı lahana": {
    "source_record_id": "fdc:169977",
    "source_description": "Cabbage, red, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/169977/nutrients",
    "per_100g": {
      "kcal": 31.0,
      "protein_g": 1.43,
      "carbs_g": 7.37,
      "fat_g": 0.16,
      "fiber_g": 2.1
    },
    "grams_per_unit": {
      "adet": 839.0
    },
    "grams_basis": {
      "adet": "USDA fdc:169977 porsiyonu: 1 head, medium (about 5\" dia) = 839 g"
    }
  },
  "patlıcan": {
    "source_record_id": "fdc:169228",
    "source_description": "Eggplant, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/169228/nutrients",
    "per_100g": {
      "kcal": 25.0,
      "protein_g": 0.98,
      "carbs_g": 5.88,
      "fat_g": 0.18,
      "fiber_g": 3.0
    },
    "grams_per_unit": {},
    "grams_basis": {}
  },
  "mantar": {
    "source_record_id": "fdc:169251",
    "source_description": "Mushrooms, white, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/169251/nutrients",
    "per_100g": {
      "kcal": 22.0,
      "protein_g": 3.09,
      "carbs_g": 3.26,
      "fat_g": 0.34,
      "fiber_g": 1.0
    },
    "grams_per_unit": {},
    "grams_basis": {}
  },
  "brokoli": {
    "source_record_id": "fdc:170379",
    "source_description": "Broccoli, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/170379/nutrients",
    "per_100g": {
      "kcal": 34.0,
      "protein_g": 2.82,
      "carbs_g": 6.64,
      "fat_g": 0.37,
      "fiber_g": 2.6
    },
    "grams_per_unit": {
      "adet": 608.0
    },
    "grams_basis": {
      "adet": "USDA fdc:170379 porsiyonu: 1 bunch = 608 g; 1 adet = 1 bunch kabulü"
    }
  },
  "karnabahar": {
    "source_record_id": "fdc:169986",
    "source_description": "Cauliflower, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/169986/nutrients",
    "per_100g": {
      "kcal": 25.0,
      "protein_g": 1.92,
      "carbs_g": 4.97,
      "fat_g": 0.28,
      "fiber_g": 2.0
    },
    "grams_per_unit": {
      "adet": 588.0
    },
    "grams_basis": {
      "adet": "USDA fdc:169986 porsiyonu: 1 head medium (5-6\" dia.) = 588 g"
    }
  },
  "pırasa": {
    "source_record_id": "fdc:169246",
    "source_description": "Leeks, (bulb and lower leaf-portion), raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/169246/nutrients",
    "per_100g": {
      "kcal": 61.0,
      "protein_g": 1.5,
      "carbs_g": 14.15,
      "fat_g": 0.3,
      "fiber_g": 1.8
    },
    "grams_per_unit": {
      "adet": 89.0
    },
    "grams_basis": {
      "adet": "USDA fdc:169246 porsiyonu: 1 leek = 89 g"
    }
  },
  "kereviz": {
    "source_record_id": "fdc:170400",
    "source_description": "Celeriac, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/170400/nutrients",
    "per_100g": {
      "kcal": 42.0,
      "protein_g": 1.5,
      "carbs_g": 9.2,
      "fat_g": 0.3,
      "fiber_g": 1.8
    },
    "grams_per_unit": {},
    "grams_basis": {}
  },
  "kereviz sapı": {
    "source_record_id": "fdc:169988",
    "source_description": "Celery, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/169988/nutrients",
    "per_100g": {
      "kcal": 14.0,
      "protein_g": 0.69,
      "carbs_g": 2.97,
      "fat_g": 0.17,
      "fiber_g": 1.6
    },
    "grams_per_unit": {
      "dal": 40.0
    },
    "grams_basis": {
      "dal": "USDA fdc:169988 porsiyonu: 1 stalk, medium (7-1/2\" - 8\" long) = 40 g"
    }
  },
  "bamya": {
    "source_record_id": "fdc:169260",
    "source_description": "Okra, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/169260/nutrients",
    "per_100g": {
      "kcal": 33.0,
      "protein_g": 1.93,
      "carbs_g": 7.45,
      "fat_g": 0.19,
      "fiber_g": 3.2
    },
    "grams_per_unit": {},
    "grams_basis": {}
  },
  "enginar": {
    "source_record_id": "fdc:169205",
    "source_description": "Artichokes, (globe or french), raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/169205/nutrients",
    "per_100g": {
      "kcal": 47.0,
      "protein_g": 3.27,
      "carbs_g": 10.51,
      "fat_g": 0.15,
      "fiber_g": 5.4
    },
    "grams_per_unit": {
      "adet": 128.0
    },
    "grams_basis": {
      "adet": "USDA fdc:169205 porsiyonu: 1 artichoke, medium = 128 g"
    }
  },
  "taze fasulye": {
    "source_record_id": "fdc:169961",
    "source_description": "Beans, snap, green, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/169961/nutrients",
    "per_100g": {
      "kcal": 31.0,
      "protein_g": 1.83,
      "carbs_g": 6.97,
      "fat_g": 0.22,
      "fiber_g": 2.7
    },
    "grams_per_unit": {},
    "grams_basis": {}
  },
  "bezelye": {
    "source_record_id": "fdc:170419",
    "source_description": "Peas, green, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/170419/nutrients",
    "per_100g": {
      "kcal": 81.0,
      "protein_g": 5.42,
      "carbs_g": 14.45,
      "fat_g": 0.4,
      "fiber_g": 5.7
    },
    "grams_per_unit": {
      "su bardağı": 122.6
    },
    "grams_basis": {
      "su bardağı": "USDA fdc:170419 porsiyonu: 1 cup = 145 g (236.6 ml); hacimle 200 ml'ye ölçeklendi"
    }
  },
  "mısır": {
    "source_record_id": "fdc:169214",
    "source_description": "Corn, sweet, yellow, canned, whole kernel, drained solids",
    "source_url": "https://fdc.nal.usda.gov/food-details/169214/nutrients",
    "per_100g": {
      "kcal": 67.0,
      "protein_g": 2.29,
      "carbs_g": 14.34,
      "fat_g": 1.22,
      "fiber_g": 2.0
    },
    "grams_per_unit": {
      "su bardağı": 138.6
    },
    "grams_basis": {
      "su bardağı": "USDA fdc:169214 porsiyonu: 1 cup = 164 g (236.6 ml); hacimle 200 ml'ye ölçeklendi"
    }
  },
  "avokado": {
    "source_record_id": "fdc:171706",
    "source_description": "Avocados, raw, California",
    "source_url": "https://fdc.nal.usda.gov/food-details/171706/nutrients",
    "per_100g": {
      "kcal": 167.0,
      "protein_g": 1.96,
      "carbs_g": 8.64,
      "fat_g": 15.41,
      "fiber_g": 6.8
    },
    "grams_per_unit": {
      "adet": 136.0
    },
    "grams_basis": {
      "adet": "USDA fdc:171706 porsiyonu: 1 fruit, without skin and seed = 136 g"
    }
  },
  "muz": {
    "source_record_id": "fdc:173944",
    "source_description": "Bananas, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/173944/nutrients",
    "per_100g": {
      "kcal": 89.0,
      "protein_g": 1.09,
      "carbs_g": 22.84,
      "fat_g": 0.33,
      "fiber_g": 2.6
    },
    "grams_per_unit": {
      "adet": 118.0
    },
    "grams_basis": {
      "adet": "USDA fdc:173944 porsiyonu: 1 medium (7\" to 7-7/8\" long) = 118 g"
    }
  },
  "elma": {
    "source_record_id": "fdc:171688",
    "source_description": "Apples, raw, with skin (Includes foods for USDA's Food Distribution Program)",
    "source_url": "https://fdc.nal.usda.gov/food-details/171688/nutrients",
    "per_100g": {
      "kcal": 52.0,
      "protein_g": 0.26,
      "carbs_g": 13.81,
      "fat_g": 0.17,
      "fiber_g": 2.4
    },
    "grams_per_unit": {
      "adet": 182.0
    },
    "grams_basis": {
      "adet": "USDA fdc:171688 porsiyonu: 1 medium (3\" dia) = 182 g"
    }
  },
  "cilek": {
    "source_record_id": "fdc:167762",
    "source_description": "Strawberries, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/167762/nutrients",
    "per_100g": {
      "kcal": 32.0,
      "protein_g": 0.67,
      "carbs_g": 7.68,
      "fat_g": 0.3,
      "fiber_g": 2.0
    },
    "grams_per_unit": {
      "su bardağı": 121.7
    },
    "grams_basis": {
      "su bardağı": "USDA fdc:167762 porsiyonu: 1 cup, whole = 144 g (236.6 ml); hacimle 200 ml'ye ölçeklendi"
    }
  },
  "portakal": {
    "source_record_id": "fdc:169097",
    "source_description": "Oranges, raw, all commercial varieties",
    "source_url": "https://fdc.nal.usda.gov/food-details/169097/nutrients",
    "per_100g": {
      "kcal": 47.0,
      "protein_g": 0.94,
      "carbs_g": 11.75,
      "fat_g": 0.12,
      "fiber_g": 2.4
    },
    "grams_per_unit": {
      "adet": 131.0
    },
    "grams_basis": {
      "adet": "USDA fdc:169097 porsiyonu: 1 fruit (2-5/8\" dia) = 131 g"
    }
  },
  "ayva": {
    "source_record_id": "fdc:168163",
    "source_description": "Quinces, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/168163/nutrients",
    "per_100g": {
      "kcal": 57.0,
      "protein_g": 0.4,
      "carbs_g": 15.3,
      "fat_g": 0.1,
      "fiber_g": 1.9
    },
    "grams_per_unit": {
      "adet": 92.0
    },
    "grams_basis": {
      "adet": "USDA fdc:168163 porsiyonu: 1 fruit without refuse = 92 g"
    }
  },
  "visne": {
    "source_record_id": "fdc:173954",
    "source_description": "Cherries, sour, red, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/173954/nutrients",
    "per_100g": {
      "kcal": 50.0,
      "protein_g": 1.0,
      "carbs_g": 12.18,
      "fat_g": 0.3,
      "fiber_g": 1.6
    },
    "grams_per_unit": {},
    "grams_basis": {}
  },
  "zencefil": {
    "source_record_id": "fdc:169231",
    "source_description": "Ginger root, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/169231/nutrients",
    "per_100g": {
      "kcal": 80.0,
      "protein_g": 1.82,
      "carbs_g": 17.77,
      "fat_g": 0.75,
      "fiber_g": 2.0
    },
    "grams_per_unit": {},
    "grams_basis": {}
  },
  "kıyma": {
    "source_record_id": "fdc:174036",
    "source_description": "Beef, ground, 80% lean meat / 20% fat, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/174036/nutrients",
    "per_100g": {
      "kcal": 254.0,
      "protein_g": 17.17,
      "carbs_g": 0.0,
      "fat_g": 20.0,
      "fiber_g": 0.0
    },
    "grams_per_unit": {},
    "grams_basis": {}
  },
  "dana kusbası": {
    "source_record_id": "fdc:171206",
    "source_description": "Beef, chuck for stew, separable lean and fat, all grades, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/171206/nutrients",
    "per_100g": {
      "kcal": 128.0,
      "protein_g": 21.75,
      "carbs_g": 0.16,
      "fat_g": 4.48,
      "fiber_g": 0.0
    },
    "grams_per_unit": {},
    "grams_basis": {}
  },
  "dana bonfile": {
    "source_record_id": "fdc:171812",
    "source_description": "Beef, tenderloin, steak, separable lean only, trimmed to 1/8\" fat, all grades, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/171812/nutrients",
    "per_100g": {
      "kcal": 153.0,
      "protein_g": 22.12,
      "carbs_g": 0.0,
      "fat_g": 6.52,
      "fiber_g": 0.0
    },
    "grams_per_unit": {},
    "grams_basis": {}
  },
  "kuzu incik": {
    "source_record_id": "fdc:172481",
    "source_description": "Lamb, foreshank, separable lean and fat, trimmed to 1/4\" fat, choice, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/172481/nutrients",
    "per_100g": {
      "kcal": 201.0,
      "protein_g": 18.91,
      "carbs_g": 0.0,
      "fat_g": 13.38,
      "fiber_g": 0.0
    },
    "grams_per_unit": {},
    "grams_basis": {}
  },
  "tavuk gogsu": {
    "source_record_id": "fdc:171077",
    "source_description": "Chicken, broiler or fryers, breast, skinless, boneless, meat only, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/171077/nutrients",
    "per_100g": {
      "kcal": 120.0,
      "protein_g": 22.5,
      "carbs_g": 0.0,
      "fat_g": 2.62,
      "fiber_g": 0.0
    },
    "grams_per_unit": {},
    "grams_basis": {}
  },
  "tavuk but": {
    "source_record_id": "fdc:172378",
    "source_description": "Chicken, broilers or fryers, leg, meat and skin, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/172378/nutrients",
    "per_100g": {
      "kcal": 214.0,
      "protein_g": 16.37,
      "carbs_g": 0.17,
      "fat_g": 15.95,
      "fiber_g": 0.0
    },
    "grams_per_unit": {},
    "grams_basis": {}
  },
  "tavuk pirzola": {
    "source_record_id": "fdc:172385",
    "source_description": "Chicken, broilers or fryers, thigh, meat and skin, raw [yakın eşleşme: derili üst but; Türkiye'deki \"pirzola\" kesiminin tam karşılığı yok]",
    "source_url": "https://fdc.nal.usda.gov/food-details/172385/nutrients",
    "match": "near",
    "per_100g": {
      "kcal": 221.0,
      "protein_g": 16.52,
      "carbs_g": 0.25,
      "fat_g": 16.61,
      "fiber_g": 0.0
    },
    "grams_per_unit": {},
    "grams_basis": {}
  },
  "hindi gogsu": {
    "source_record_id": "fdc:171098",
    "source_description": "Turkey, whole, breast, meat only, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/171098/nutrients",
    "per_100g": {
      "kcal": 114.0,
      "protein_g": 23.66,
      "carbs_g": 0.14,
      "fat_g": 1.48,
      "fiber_g": 0.0
    },
    "grams_per_unit": {},
    "grams_basis": {}
  },
  "somon fileto": {
    "source_record_id": "fdc:175167",
    "source_description": "Fish, salmon, Atlantic, farmed, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/175167/nutrients",
    "per_100g": {
      "kcal": 208.0,
      "protein_g": 20.42,
      "carbs_g": 0.0,
      "fat_g": 13.42,
      "fiber_g": 0.0
    },
    "grams_per_unit": {
      "adet": 198.0
    },
    "grams_basis": {
      "adet": "USDA fdc:175167 porsiyonu: 0.5 fillet = 198 g; x0.5; 1 adet = USDA yarım fileto kabulü"
    }
  },
  "alabalık": {
    "source_record_id": "fdc:173717",
    "source_description": "Fish, trout, rainbow, farmed, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/173717/nutrients",
    "per_100g": {
      "kcal": 141.0,
      "protein_g": 19.94,
      "carbs_g": 0.0,
      "fat_g": 6.18,
      "fiber_g": 0.0
    },
    "grams_per_unit": {
      "adet": 158.0
    },
    "grams_basis": {
      "adet": "USDA fdc:173717 porsiyonu: 1 fillet = 79 g; x2; bir bütün balık = iki fileto (yenen kısım)"
    }
  },
  "karides": {
    "source_record_id": "fdc:174210",
    "source_description": "Crustaceans, shrimp, mixed species, raw (may contain additives to retain moisture)",
    "source_url": "https://fdc.nal.usda.gov/food-details/174210/nutrients",
    "per_100g": {
      "kcal": 71.0,
      "protein_g": 13.61,
      "carbs_g": 0.91,
      "fat_g": 1.01,
      "fiber_g": 0.0
    },
    "grams_per_unit": {},
    "grams_basis": {}
  },
  "ton balıgı": {
    "source_record_id": "fdc:173708",
    "source_description": "Fish, tuna, light, canned in oil, drained solids",
    "source_url": "https://fdc.nal.usda.gov/food-details/173708/nutrients",
    "per_100g": {
      "kcal": 198.0,
      "protein_g": 29.13,
      "carbs_g": 0.0,
      "fat_g": 8.21,
      "fiber_g": 0.0
    },
    "grams_per_unit": {
      "kutu": 112.0
    },
    "grams_basis": {
      "kutu": "160 g net kutu (migros.com.tr dardanel-ton-160-g) için süzme 112 g: itemscatalogue.redcross.int FCANFISH kaydı (160 g net / en az 112 g süzme)"
    }
  },
  "yumurta": {
    "source_record_id": "fdc:171287",
    "source_description": "Egg, whole, raw, fresh",
    "source_url": "https://fdc.nal.usda.gov/food-details/171287/nutrients",
    "per_100g": {
      "kcal": 143.0,
      "protein_g": 12.56,
      "carbs_g": 0.72,
      "fat_g": 9.51,
      "fiber_g": 0.0
    },
    "grams_per_unit": {
      "adet": 50.0
    },
    "grams_basis": {
      "adet": "USDA fdc:171287 porsiyonu: 1 large = 50 g"
    }
  },
  "yumurta sarısı": {
    "source_record_id": "fdc:172184",
    "source_description": "Egg, yolk, raw, fresh",
    "source_url": "https://fdc.nal.usda.gov/food-details/172184/nutrients",
    "per_100g": {
      "kcal": 322.0,
      "protein_g": 15.86,
      "carbs_g": 3.59,
      "fat_g": 26.54,
      "fiber_g": 0.0
    },
    "grams_per_unit": {
      "adet": 17.0
    },
    "grams_basis": {
      "adet": "USDA fdc:172184 porsiyonu: 1 large = 17 g"
    }
  },
  "sut": {
    "source_record_id": "fdc:172217",
    "source_description": "Milk, whole, 3.25% milkfat, without added vitamin A and vitamin D",
    "source_url": "https://fdc.nal.usda.gov/food-details/172217/nutrients",
    "per_100g": {
      "kcal": 61.0,
      "protein_g": 3.15,
      "carbs_g": 4.78,
      "fat_g": 3.27,
      "fiber_g": 0.0
    },
    "grams_per_unit": {
      "su bardağı": 206.3,
      "yemek kaşığı": 15.47,
      "litre": 1031.0
    },
    "grams_basis": {
      "su bardağı": "USDA fdc:172217 porsiyonu: 1 cup = 244 g (236.6 ml); hacimle 200 ml'ye ölçeklendi",
      "yemek kaşığı": "USDA fdc:172217 porsiyonu: 1 cup = 244 g (236.6 ml); hacimle 15 ml'ye ölçeklendi",
      "litre": "USDA fdc:172217 porsiyonu: 1 cup = 244 g (236.6 ml); hacimle 1000 ml'ye ölçeklendi"
    }
  },
  "yogurt": {
    "source_record_id": "fdc:171284",
    "source_description": "Yogurt, plain, whole milk",
    "source_url": "https://fdc.nal.usda.gov/food-details/171284/nutrients",
    "per_100g": {
      "kcal": 61.0,
      "protein_g": 3.47,
      "carbs_g": 4.66,
      "fat_g": 3.25,
      "fiber_g": 0.0
    },
    "grams_per_unit": {
      "su bardağı": 207.1,
      "yemek kaşığı": 15.53,
      "tatlı kaşığı": 10.36
    },
    "grams_basis": {
      "su bardağı": "USDA fdc:171284 porsiyonu: 1 cup (8 fl oz) = 245 g (236.6 ml); hacimle 200 ml'ye ölçeklendi",
      "yemek kaşığı": "USDA fdc:171284 porsiyonu: 1 cup (8 fl oz) = 245 g (236.6 ml); hacimle 15 ml'ye ölçeklendi",
      "tatlı kaşığı": "USDA fdc:171284 porsiyonu: 1 cup (8 fl oz) = 245 g (236.6 ml); hacimle 10 ml'ye ölçeklendi"
    }
  },
  "suzme yogurt": {
    "source_record_id": "fdc:171304",
    "source_description": "Yogurt, Greek, plain, whole milk [yakın eşleşme: tam yağlı Yunan yoğurdu]",
    "source_url": "https://fdc.nal.usda.gov/food-details/171304/nutrients",
    "match": "near",
    "per_100g": {
      "kcal": 97.0,
      "protein_g": 9.0,
      "carbs_g": 3.98,
      "fat_g": 5.0,
      "fiber_g": 0.0
    },
    "grams_per_unit": {
      "su bardağı": 207.1,
      "yemek kaşığı": 15.53
    },
    "grams_basis": {
      "su bardağı": "USDA fdc:171284 porsiyonu: 1 cup (8 fl oz) = 245 g (236.6 ml); hacimle 200 ml'ye ölçeklendi; 171304 kaydında cup ağırlığı yok, sade yoğurt yoğunluğu kullanıldı",
      "yemek kaşığı": "USDA fdc:171284 porsiyonu: 1 cup (8 fl oz) = 245 g (236.6 ml); hacimle 15 ml'ye ölçeklendi; 171304 kaydında cup ağırlığı yok, sade yoğurt yoğunluğu kullanıldı"
    }
  },
  "beyaz peynir": {
    "source_record_id": "fdc:173420",
    "source_description": "Cheese, feta [yakın eşleşme: feta; Türk beyaz peyniri için SR kaydı yok]",
    "source_url": "https://fdc.nal.usda.gov/food-details/173420/nutrients",
    "match": "near",
    "per_100g": {
      "kcal": 265.0,
      "protein_g": 14.21,
      "carbs_g": 3.88,
      "fat_g": 21.49,
      "fiber_g": 0.0
    },
    "grams_per_unit": {},
    "grams_basis": {}
  },
  "kasar peyniri": {
    "source_record_id": "fdc:170850",
    "source_description": "Cheese, provolone [yakın eşleşme: provolone (pasta filata peyniri); kaşar için SR kaydı yok]",
    "source_url": "https://fdc.nal.usda.gov/food-details/170850/nutrients",
    "match": "near",
    "per_100g": {
      "kcal": 351.0,
      "protein_g": 25.58,
      "carbs_g": 2.14,
      "fat_g": 26.62,
      "fiber_g": 0.0
    },
    "grams_per_unit": {},
    "grams_basis": {}
  },
  "tereyagı": {
    "source_record_id": "fdc:173430",
    "source_description": "Butter, without salt",
    "source_url": "https://fdc.nal.usda.gov/food-details/173430/nutrients",
    "per_100g": {
      "kcal": 717.0,
      "protein_g": 0.85,
      "carbs_g": 0.06,
      "fat_g": 81.11,
      "fiber_g": 0.0
    },
    "grams_per_unit": {
      "yemek kaşığı": 14.4,
      "tatlı kaşığı": 9.603,
      "çay kaşığı": 4.802
    },
    "grams_basis": {
      "yemek kaşığı": "USDA fdc:173430 porsiyonu: 1 tbsp = 14.2 g (14.8 ml); hacimle 15 ml'ye ölçeklendi",
      "tatlı kaşığı": "USDA fdc:173430 porsiyonu: 1 tbsp = 14.2 g (14.8 ml); hacimle 10 ml'ye ölçeklendi",
      "çay kaşığı": "USDA fdc:173430 porsiyonu: 1 tbsp = 14.2 g (14.8 ml); hacimle 5 ml'ye ölçeklendi"
    }
  },
  "krema": {
    "source_record_id": "fdc:170857",
    "source_description": "Cream, fluid, light (coffee cream or table cream) [yakın eşleşme: %19 yağlı krema (light/table cream); ürün yağ oranına göre değişir]",
    "source_url": "https://fdc.nal.usda.gov/food-details/170857/nutrients",
    "match": "near",
    "per_100g": {
      "kcal": 195.0,
      "protein_g": 2.96,
      "carbs_g": 3.66,
      "fat_g": 19.1,
      "fiber_g": 0.0
    },
    "grams_per_unit": {
      "su bardağı": 202.9,
      "yemek kaşığı": 15.22
    },
    "grams_basis": {
      "su bardağı": "USDA fdc:170857 porsiyonu: 1 cup = 240 g (236.6 ml); hacimle 200 ml'ye ölçeklendi",
      "yemek kaşığı": "USDA fdc:170857 porsiyonu: 1 cup = 240 g (236.6 ml); hacimle 15 ml'ye ölçeklendi"
    }
  },
  "zeytin": {
    "source_record_id": "fdc:169094",
    "source_description": "Olives, ripe, canned (small-extra large)",
    "source_url": "https://fdc.nal.usda.gov/food-details/169094/nutrients",
    "per_100g": {
      "kcal": 116.0,
      "protein_g": 0.84,
      "carbs_g": 6.04,
      "fat_g": 10.9,
      "fiber_g": 1.6
    },
    "grams_per_unit": {
      "adet": 4.4
    },
    "grams_basis": {
      "adet": "USDA fdc:169094 porsiyonu: 1 large = 4.4 g"
    }
  },
  "bal": {
    "source_record_id": "fdc:169640",
    "source_description": "Honey",
    "source_url": "https://fdc.nal.usda.gov/food-details/169640/nutrients",
    "per_100g": {
      "kcal": 304.0,
      "protein_g": 0.3,
      "carbs_g": 82.4,
      "fat_g": 0.0,
      "fiber_g": 0.2
    },
    "grams_per_unit": {
      "yemek kaşığı": 21.3,
      "tatlı kaşığı": 14.2,
      "çay kaşığı": 7.101
    },
    "grams_basis": {
      "yemek kaşığı": "USDA fdc:169640 porsiyonu: 1 tbsp = 21 g (14.8 ml); hacimle 15 ml'ye ölçeklendi",
      "tatlı kaşığı": "USDA fdc:169640 porsiyonu: 1 tbsp = 21 g (14.8 ml); hacimle 10 ml'ye ölçeklendi",
      "çay kaşığı": "USDA fdc:169640 porsiyonu: 1 tbsp = 21 g (14.8 ml); hacimle 5 ml'ye ölçeklendi"
    }
  },
  "kırmızı mercimek": {
    "source_record_id": "fdc:174284",
    "source_description": "Lentils, pink or red, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/174284/nutrients",
    "per_100g": {
      "kcal": 358.0,
      "protein_g": 23.91,
      "carbs_g": 63.1,
      "fat_g": 2.17,
      "fiber_g": 10.8
    },
    "grams_per_unit": {
      "su bardağı": 162.3
    },
    "grams_basis": {
      "su bardağı": "USDA fdc:174284 porsiyonu: 1 cup = 192 g (236.6 ml); hacimle 200 ml'ye ölçeklendi"
    }
  },
  "yesil mercimek": {
    "source_record_id": "fdc:172420",
    "source_description": "Lentils, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/172420/nutrients",
    "per_100g": {
      "kcal": 352.0,
      "protein_g": 24.63,
      "carbs_g": 63.35,
      "fat_g": 1.06,
      "fiber_g": 10.7
    },
    "grams_per_unit": {
      "su bardağı": 162.3
    },
    "grams_basis": {
      "su bardağı": "USDA fdc:172420 porsiyonu: 1 cup = 192 g (236.6 ml); hacimle 200 ml'ye ölçeklendi"
    }
  },
  "kuru nohut": {
    "source_record_id": "fdc:173756",
    "source_description": "Chickpeas (garbanzo beans, bengal gram), mature seeds, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/173756/nutrients",
    "per_100g": {
      "kcal": 378.0,
      "protein_g": 20.47,
      "carbs_g": 62.95,
      "fat_g": 6.04,
      "fiber_g": 12.2
    },
    "grams_per_unit": {
      "su bardağı": 169.1
    },
    "grams_basis": {
      "su bardağı": "USDA fdc:173756 porsiyonu: 1 cup = 200 g (236.6 ml); hacimle 200 ml'ye ölçeklendi"
    }
  },
  "haslanmıs nohut": {
    "source_record_id": "fdc:173757",
    "source_description": "Chickpeas (garbanzo beans, bengal gram), mature seeds, cooked, boiled, without salt",
    "source_url": "https://fdc.nal.usda.gov/food-details/173757/nutrients",
    "per_100g": {
      "kcal": 164.0,
      "protein_g": 8.86,
      "carbs_g": 27.42,
      "fat_g": 2.59,
      "fiber_g": 7.6
    },
    "grams_per_unit": {
      "su bardağı": 138.6
    },
    "grams_basis": {
      "su bardağı": "USDA fdc:173757 porsiyonu: 1 cup = 164 g (236.6 ml); hacimle 200 ml'ye ölçeklendi"
    }
  },
  "kuru fasulye": {
    "source_record_id": "fdc:175202",
    "source_description": "Beans, white, mature seeds, raw",
    "source_url": "https://fdc.nal.usda.gov/food-details/175202/nutrients",
    "per_100g": {
      "kcal": 333.0,
      "protein_g": 23.36,
      "carbs_g": 60.27,
      "fat_g": 0.85,
      "fiber_g": 15.2
    },
    "grams_per_unit": {
      "su bardağı": 170.8
    },
    "grams_basis": {
      "su bardağı": "USDA fdc:175202 porsiyonu: 1 cup = 202 g (236.6 ml); hacimle 200 ml'ye ölçeklendi"
    }
  },
  "haslanmıs kuru fasulye": {
    "source_record_id": "fdc:175203",
    "source_description": "Beans, white, mature seeds, cooked, boiled, without salt",
    "source_url": "https://fdc.nal.usda.gov/food-details/175203/nutrients",
    "per_100g": {
      "kcal": 139.0,
      "protein_g": 9.73,
      "carbs_g": 25.09,
      "fat_g": 0.35,
      "fiber_g": 6.3
    },
    "grams_per_unit": {
      "su bardağı": 151.3
    },
    "grams_basis": {
      "su bardağı": "USDA fdc:175203 porsiyonu: 1 cup = 179 g (236.6 ml); hacimle 200 ml'ye ölçeklendi"
    }
  },
  "haslanmıs barbunya": {
    "source_record_id": "fdc:173736",
    "source_description": "Beans, cranberry (roman), mature seeds, cooked, boiled, without salt",
    "source_url": "https://fdc.nal.usda.gov/food-details/173736/nutrients",
    "per_100g": {
      "kcal": 136.0,
      "protein_g": 9.34,
      "carbs_g": 24.46,
      "fat_g": 0.46,
      "fiber_g": 8.6
    },
    "grams_per_unit": {
      "su bardağı": 149.6
    },
    "grams_basis": {
      "su bardağı": "USDA fdc:173736 porsiyonu: 1 cup = 177 g (236.6 ml); hacimle 200 ml'ye ölçeklendi"
    }
  },
  "haslanmıs borulce": {
    "source_record_id": "fdc:173759",
    "source_description": "Cowpeas, common (blackeyes, crowder, southern), mature seeds, cooked, boiled, without salt",
    "source_url": "https://fdc.nal.usda.gov/food-details/173759/nutrients",
    "per_100g": {
      "kcal": 116.0,
      "protein_g": 7.73,
      "carbs_g": 20.76,
      "fat_g": 0.53,
      "fiber_g": 6.5
    },
    "grams_per_unit": {
      "su bardağı": 144.6
    },
    "grams_basis": {
      "su bardağı": "USDA fdc:173759 porsiyonu: 1 cup = 171 g (236.6 ml); hacimle 200 ml'ye ölçeklendi"
    }
  },
  "pirinc": {
    "source_record_id": "fdc:168879",
    "source_description": "Rice, white, medium-grain, raw, enriched",
    "source_url": "https://fdc.nal.usda.gov/food-details/168879/nutrients",
    "per_100g": {
      "kcal": 360.0,
      "protein_g": 6.61,
      "carbs_g": 79.34,
      "fat_g": 0.58,
      "fiber_g": 1.4
    },
    "grams_per_unit": {
      "su bardağı": 164.8,
      "yemek kaşığı": 12.36
    },
    "grams_basis": {
      "su bardağı": "USDA fdc:168879 porsiyonu: 1 cup = 195 g (236.6 ml); hacimle 200 ml'ye ölçeklendi",
      "yemek kaşığı": "USDA fdc:168879 porsiyonu: 1 cup = 195 g (236.6 ml); hacimle 15 ml'ye ölçeklendi"
    }
  },
  "haslanmıs pirinc": {
    "source_record_id": "fdc:168878",
    "source_description": "Rice, white, long-grain, regular, enriched, cooked",
    "source_url": "https://fdc.nal.usda.gov/food-details/168878/nutrients",
    "per_100g": {
      "kcal": 130.0,
      "protein_g": 2.69,
      "carbs_g": 28.17,
      "fat_g": 0.28,
      "fiber_g": 0.4
    },
    "grams_per_unit": {
      "su bardağı": 133.6
    },
    "grams_basis": {
      "su bardağı": "USDA fdc:168878 porsiyonu: 1 cup = 158 g (236.6 ml); hacimle 200 ml'ye ölçeklendi"
    }
  },
  "bulgur": {
    "source_record_id": "fdc:170688",
    "source_description": "Bulgur, dry",
    "source_url": "https://fdc.nal.usda.gov/food-details/170688/nutrients",
    "per_100g": {
      "kcal": 342.0,
      "protein_g": 12.29,
      "carbs_g": 75.87,
      "fat_g": 1.33,
      "fiber_g": 12.5
    },
    "grams_per_unit": {
      "su bardağı": 118.3,
      "yemek kaşığı": 8.876
    },
    "grams_basis": {
      "su bardağı": "USDA fdc:170688 porsiyonu: 1 cup = 140 g (236.6 ml); hacimle 200 ml'ye ölçeklendi",
      "yemek kaşığı": "USDA fdc:170688 porsiyonu: 1 cup = 140 g (236.6 ml); hacimle 15 ml'ye ölçeklendi"
    }
  },
  "pilavlık bulgur": {
    "source_record_id": "fdc:170688",
    "source_description": "Bulgur, dry",
    "source_url": "https://fdc.nal.usda.gov/food-details/170688/nutrients",
    "per_100g": {
      "kcal": 342.0,
      "protein_g": 12.29,
      "carbs_g": 75.87,
      "fat_g": 1.33,
      "fiber_g": 12.5
    },
    "grams_per_unit": {
      "su bardağı": 118.3,
      "yemek kaşığı": 8.876
    },
    "grams_basis": {
      "su bardağı": "USDA fdc:170688 porsiyonu: 1 cup = 140 g (236.6 ml); hacimle 200 ml'ye ölçeklendi",
      "yemek kaşığı": "USDA fdc:170688 porsiyonu: 1 cup = 140 g (236.6 ml); hacimle 15 ml'ye ölçeklendi"
    }
  },
  "ince bulgur": {
    "source_record_id": "fdc:170688",
    "source_description": "Bulgur, dry",
    "source_url": "https://fdc.nal.usda.gov/food-details/170688/nutrients",
    "per_100g": {
      "kcal": 342.0,
      "protein_g": 12.29,
      "carbs_g": 75.87,
      "fat_g": 1.33,
      "fiber_g": 12.5
    },
    "grams_per_unit": {
      "su bardağı": 118.3,
      "yemek kaşığı": 8.876
    },
    "grams_basis": {
      "su bardağı": "USDA fdc:170688 porsiyonu: 1 cup = 140 g (236.6 ml); hacimle 200 ml'ye ölçeklendi",
      "yemek kaşığı": "USDA fdc:170688 porsiyonu: 1 cup = 140 g (236.6 ml); hacimle 15 ml'ye ölçeklendi"
    }
  },
  "makarna": {
    "source_record_id": "fdc:168927",
    "source_description": "Pasta, dry, unenriched",
    "source_url": "https://fdc.nal.usda.gov/food-details/168927/nutrients",
    "per_100g": {
      "kcal": 371.0,
      "protein_g": 13.04,
      "carbs_g": 74.67,
      "fat_g": 1.51,
      "fiber_g": 3.2
    },
    "grams_per_unit": {},
    "grams_basis": {}
  },
  "spagetti": {
    "source_record_id": "fdc:168927",
    "source_description": "Pasta, dry, unenriched",
    "source_url": "https://fdc.nal.usda.gov/food-details/168927/nutrients",
    "per_100g": {
      "kcal": 371.0,
      "protein_g": 13.04,
      "carbs_g": 74.67,
      "fat_g": 1.51,
      "fiber_g": 3.2
    },
    "grams_per_unit": {},
    "grams_basis": {}
  },
  "penne": {
    "source_record_id": "fdc:168927",
    "source_description": "Pasta, dry, unenriched",
    "source_url": "https://fdc.nal.usda.gov/food-details/168927/nutrients",
    "per_100g": {
      "kcal": 371.0,
      "protein_g": 13.04,
      "carbs_g": 74.67,
      "fat_g": 1.51,
      "fiber_g": 3.2
    },
    "grams_per_unit": {},
    "grams_basis": {}
  },
  "lazanya yapragı": {
    "source_record_id": "fdc:168927",
    "source_description": "Pasta, dry, unenriched",
    "source_url": "https://fdc.nal.usda.gov/food-details/168927/nutrients",
    "per_100g": {
      "kcal": 371.0,
      "protein_g": 13.04,
      "carbs_g": 74.67,
      "fat_g": 1.51,
      "fiber_g": 3.2
    },
    "grams_per_unit": {},
    "grams_basis": {}
  },
  "eriste": {
    "source_record_id": "fdc:169755",
    "source_description": "Noodles, egg, dry, unenriched",
    "source_url": "https://fdc.nal.usda.gov/food-details/169755/nutrients",
    "per_100g": {
      "kcal": 384.0,
      "protein_g": 14.16,
      "carbs_g": 71.27,
      "fat_g": 4.44,
      "fiber_g": 3.3
    },
    "grams_per_unit": {},
    "grams_basis": {}
  },
  "noodle": {
    "source_record_id": "fdc:169755",
    "source_description": "Noodles, egg, dry, unenriched [yakın eşleşme: yumurtalı erişte; ürün tipi (yağda kızartılmış hazır noodle) farklıysa değer değişir]",
    "source_url": "https://fdc.nal.usda.gov/food-details/169755/nutrients",
    "match": "near",
    "per_100g": {
      "kcal": 384.0,
      "protein_g": 14.16,
      "carbs_g": 71.27,
      "fat_g": 4.44,
      "fiber_g": 3.3
    },
    "grams_per_unit": {},
    "grams_basis": {}
  },
  "sehriye": {
    "source_record_id": "fdc:168927",
    "source_description": "Pasta, dry, unenriched [yakın eşleşme: kuru makarna]",
    "source_url": "https://fdc.nal.usda.gov/food-details/168927/nutrients",
    "match": "near",
    "per_100g": {
      "kcal": 371.0,
      "protein_g": 13.04,
      "carbs_g": 74.67,
      "fat_g": 1.51,
      "fiber_g": 3.2
    },
    "grams_per_unit": {
      "su bardağı": 63.12
    },
    "grams_basis": {
      "su bardağı": "Etiket (myfooddiary.com, American Beauty Fideo Cortado = kesik tel şehriye): 3/4 cup = 56 g; hacimle 200 ml'ye ölçeklendi"
    }
  },
  "arpa sehriye": {
    "source_record_id": "fdc:168927",
    "source_description": "Pasta, dry, unenriched [yakın eşleşme: kuru makarna]",
    "source_url": "https://fdc.nal.usda.gov/food-details/168927/nutrients",
    "match": "near",
    "per_100g": {
      "kcal": 371.0,
      "protein_g": 13.04,
      "carbs_g": 74.67,
      "fat_g": 1.51,
      "fiber_g": 3.2
    },
    "grams_per_unit": {},
    "grams_basis": {}
  },
  "kuskus": {
    "source_record_id": "fdc:169699",
    "source_description": "Couscous, dry",
    "source_url": "https://fdc.nal.usda.gov/food-details/169699/nutrients",
    "per_100g": {
      "kcal": 376.0,
      "protein_g": 12.76,
      "carbs_g": 77.43,
      "fat_g": 0.64,
      "fiber_g": 5.0
    },
    "grams_per_unit": {
      "su bardağı": 146.2
    },
    "grams_basis": {
      "su bardağı": "USDA fdc:169699 porsiyonu: 1 cup = 173 g (236.6 ml); hacimle 200 ml'ye ölçeklendi"
    }
  },
  "un": {
    "source_record_id": "fdc:169761",
    "source_description": "Wheat flour, white, all-purpose, unenriched",
    "source_url": "https://fdc.nal.usda.gov/food-details/169761/nutrients",
    "per_100g": {
      "kcal": 364.0,
      "protein_g": 10.33,
      "carbs_g": 76.31,
      "fat_g": 0.98,
      "fiber_g": 2.7
    },
    "grams_per_unit": {
      "su bardağı": 105.7,
      "yemek kaşığı": 7.925
    },
    "grams_basis": {
      "su bardağı": "USDA fdc:169761 porsiyonu: 1 cup = 125 g (236.6 ml); hacimle 200 ml'ye ölçeklendi",
      "yemek kaşığı": "USDA fdc:169761 porsiyonu: 1 cup = 125 g (236.6 ml); hacimle 15 ml'ye ölçeklendi"
    }
  },
  "mısır unu": {
    "source_record_id": "fdc:169697",
    "source_description": "Cornmeal, whole-grain, yellow",
    "source_url": "https://fdc.nal.usda.gov/food-details/169697/nutrients",
    "per_100g": {
      "kcal": 362.0,
      "protein_g": 8.12,
      "carbs_g": 76.89,
      "fat_g": 3.59,
      "fiber_g": 7.3
    },
    "grams_per_unit": {
      "su bardağı": 103.1
    },
    "grams_basis": {
      "su bardağı": "USDA fdc:169697 porsiyonu: 1 cup = 122 g (236.6 ml); hacimle 200 ml'ye ölçeklendi"
    }
  },
  "pirinc unu": {
    "source_record_id": "fdc:169714",
    "source_description": "Rice flour, white, unenriched",
    "source_url": "https://fdc.nal.usda.gov/food-details/169714/nutrients",
    "per_100g": {
      "kcal": 366.0,
      "protein_g": 5.95,
      "carbs_g": 80.13,
      "fat_g": 1.42,
      "fiber_g": 2.4
    },
    "grams_per_unit": {
      "su bardağı": 133.6,
      "yemek kaşığı": 10.02
    },
    "grams_basis": {
      "su bardağı": "USDA fdc:169714 porsiyonu: 1 cup = 158 g (236.6 ml); hacimle 200 ml'ye ölçeklendi",
      "yemek kaşığı": "USDA fdc:169714 porsiyonu: 1 cup = 158 g (236.6 ml); hacimle 15 ml'ye ölçeklendi"
    }
  },
  "irmik": {
    "source_record_id": "fdc:168933",
    "source_description": "Semolina, unenriched",
    "source_url": "https://fdc.nal.usda.gov/food-details/168933/nutrients",
    "per_100g": {
      "kcal": 360.0,
      "protein_g": 12.68,
      "carbs_g": 72.83,
      "fat_g": 1.05,
      "fiber_g": 3.9
    },
    "grams_per_unit": {
      "su bardağı": 141.2
    },
    "grams_basis": {
      "su bardağı": "USDA fdc:168933 porsiyonu: 1 cup = 167 g (236.6 ml); hacimle 200 ml'ye ölçeklendi"
    }
  },
  "nisasta": {
    "source_record_id": "fdc:169698",
    "source_description": "Cornstarch",
    "source_url": "https://fdc.nal.usda.gov/food-details/169698/nutrients",
    "per_100g": {
      "kcal": 381.0,
      "protein_g": 0.26,
      "carbs_g": 91.27,
      "fat_g": 0.05,
      "fiber_g": 0.9
    },
    "grams_per_unit": {
      "su bardağı": 108.2,
      "yemek kaşığı": 8.115
    },
    "grams_basis": {
      "su bardağı": "USDA fdc:169698 porsiyonu: 1 cup = 128 g (236.6 ml); hacimle 200 ml'ye ölçeklendi",
      "yemek kaşığı": "USDA fdc:169698 porsiyonu: 1 cup = 128 g (236.6 ml); hacimle 15 ml'ye ölçeklendi"
    }
  },
  "galeta unu": {
    "source_record_id": "fdc:174928",
    "source_description": "Bread, crumbs, dry, grated, plain",
    "source_url": "https://fdc.nal.usda.gov/food-details/174928/nutrients",
    "per_100g": {
      "kcal": 395.0,
      "protein_g": 13.35,
      "carbs_g": 71.98,
      "fat_g": 5.3,
      "fiber_g": 4.5
    },
    "grams_per_unit": {
      "su bardağı": 91.3,
      "yemek kaşığı": 6.847
    },
    "grams_basis": {
      "su bardağı": "USDA fdc:174928 porsiyonu: 1 cup = 108 g (236.6 ml); hacimle 200 ml'ye ölçeklendi",
      "yemek kaşığı": "USDA fdc:174928 porsiyonu: 1 cup = 108 g (236.6 ml); hacimle 15 ml'ye ölçeklendi"
    }
  },
  "yulaf ezmesi": {
    "source_record_id": "fdc:173904",
    "source_description": "Cereals, oats, regular and quick, not fortified, dry",
    "source_url": "https://fdc.nal.usda.gov/food-details/173904/nutrients",
    "per_100g": {
      "kcal": 379.0,
      "protein_g": 13.15,
      "carbs_g": 67.7,
      "fat_g": 6.52,
      "fiber_g": 10.1
    },
    "grams_per_unit": {
      "su bardağı": 68.47,
      "yemek kaşığı": 5.136
    },
    "grams_basis": {
      "su bardağı": "USDA fdc:173904 porsiyonu: 1 cup = 81 g (236.6 ml); hacimle 200 ml'ye ölçeklendi",
      "yemek kaşığı": "USDA fdc:173904 porsiyonu: 1 cup = 81 g (236.6 ml); hacimle 15 ml'ye ölçeklendi"
    }
  },
  "ceviz": {
    "source_record_id": "fdc:170187",
    "source_description": "Nuts, walnuts, english",
    "source_url": "https://fdc.nal.usda.gov/food-details/170187/nutrients",
    "per_100g": {
      "kcal": 654.0,
      "protein_g": 15.23,
      "carbs_g": 13.71,
      "fat_g": 65.21,
      "fiber_g": 6.7
    },
    "grams_per_unit": {
      "su bardağı": 98.91,
      "adet": 4.0
    },
    "grams_basis": {
      "su bardağı": "USDA fdc:170187 porsiyonu: 1 cup, chopped = 117 g (236.6 ml); hacimle 200 ml'ye ölçeklendi",
      "adet": "USDA fdc:170187 porsiyonu: 1 cup, in shell, edible yield (7 nuts) = 28 g; x0.142857; 7 ceviz = 28 g iç"
    }
  },
  "cam fıstıgı": {
    "source_record_id": "fdc:170591",
    "source_description": "Nuts, pine nuts, dried",
    "source_url": "https://fdc.nal.usda.gov/food-details/170591/nutrients",
    "per_100g": {
      "kcal": 673.0,
      "protein_g": 13.69,
      "carbs_g": 13.08,
      "fat_g": 68.37,
      "fiber_g": 3.7
    },
    "grams_per_unit": {
      "su bardağı": 114.1,
      "yemek kaşığı": 8.559
    },
    "grams_basis": {
      "su bardağı": "USDA fdc:170591 porsiyonu: 1 cup = 135 g (236.6 ml); hacimle 200 ml'ye ölçeklendi",
      "yemek kaşığı": "USDA fdc:170591 porsiyonu: 1 cup = 135 g (236.6 ml); hacimle 15 ml'ye ölçeklendi"
    }
  },
  "kus uzumu": {
    "source_record_id": "fdc:171724",
    "source_description": "Currants, zante, dried",
    "source_url": "https://fdc.nal.usda.gov/food-details/171724/nutrients",
    "per_100g": {
      "kcal": 290.0,
      "protein_g": 3.43,
      "carbs_g": 76.98,
      "fat_g": 0.22,
      "fiber_g": 4.4
    },
    "grams_per_unit": {
      "su bardağı": 121.7,
      "yemek kaşığı": 9.13
    },
    "grams_basis": {
      "su bardağı": "USDA fdc:171724 porsiyonu: 1 cup = 144 g (236.6 ml); hacimle 200 ml'ye ölçeklendi",
      "yemek kaşığı": "USDA fdc:171724 porsiyonu: 1 cup = 144 g (236.6 ml); hacimle 15 ml'ye ölçeklendi"
    }
  },
  "kuru incir": {
    "source_record_id": "fdc:174665",
    "source_description": "Figs, dried, uncooked",
    "source_url": "https://fdc.nal.usda.gov/food-details/174665/nutrients",
    "per_100g": {
      "kcal": 249.0,
      "protein_g": 3.3,
      "carbs_g": 63.87,
      "fat_g": 0.93,
      "fiber_g": 9.8
    },
    "grams_per_unit": {
      "adet": 8.4
    },
    "grams_basis": {
      "adet": "USDA fdc:174665 porsiyonu: 1 fig = 8.4 g; Türk (Sarılop) inciri daha iri olabilir"
    }
  },
  "hurma": {
    "source_record_id": "fdc:168191",
    "source_description": "Dates, medjool",
    "source_url": "https://fdc.nal.usda.gov/food-details/168191/nutrients",
    "per_100g": {
      "kcal": 277.0,
      "protein_g": 1.81,
      "carbs_g": 74.97,
      "fat_g": 0.15,
      "fiber_g": 6.7
    },
    "grams_per_unit": {
      "adet": 24.0
    },
    "grams_basis": {
      "adet": "USDA fdc:168191 porsiyonu: 1 date, pitted = 24 g"
    }
  },
  "ekmek": {
    "source_record_id": "fdc:174924",
    "source_description": "Bread, white, commercially prepared (includes soft bread crumbs)",
    "source_url": "https://fdc.nal.usda.gov/food-details/174924/nutrients",
    "per_100g": {
      "kcal": 266.0,
      "protein_g": 8.85,
      "carbs_g": 49.42,
      "fat_g": 3.33,
      "fiber_g": 2.7
    },
    "grams_per_unit": {
      "dilim": 29.0
    },
    "grams_basis": {
      "dilim": "USDA fdc:174924 porsiyonu: 1 slice = 29 g (aynı kayıtta 25 g dilim de var)"
    }
  },
  "hamburger ekmegi": {
    "source_record_id": "fdc:172796",
    "source_description": "Rolls, hamburger or hotdog, plain",
    "source_url": "https://fdc.nal.usda.gov/food-details/172796/nutrients",
    "per_100g": {
      "kcal": 279.0,
      "protein_g": 9.77,
      "carbs_g": 50.12,
      "fat_g": 3.91,
      "fiber_g": 1.8
    },
    "grams_per_unit": {
      "adet": 44.0
    },
    "grams_basis": {
      "adet": "USDA fdc:172796 porsiyonu: 1 roll 1 serving = 44 g"
    }
  },
  "yufka": {
    "source_record_id": "fdc:172791",
    "source_description": "Phyllo dough [yakın eşleşme: phyllo dough]",
    "source_url": "https://fdc.nal.usda.gov/food-details/172791/nutrients",
    "match": "near",
    "per_100g": {
      "kcal": 299.0,
      "protein_g": 7.1,
      "carbs_g": 52.6,
      "fat_g": 6.0,
      "fiber_g": 1.9
    },
    "grams_per_unit": {
      "adet": 100.0
    },
    "grams_basis": {
      "adet": "migros.com.tr bereket-yufka-5-yaprak-500-g: 500 g / 5 yaprak; phyllo yaprağı (19 g) kullanılmadı"
    }
  },
  "lavas": {
    "source_record_id": "fdc:167535",
    "source_description": "Tortillas, ready-to-bake or -fry, flour, shelf stable [yakın eşleşme: un tortillası; paketli Türk lavaşının etiketi (Uno: 289 kcal, 6.2 g yağ/100 g) buna yakın]",
    "source_url": "https://fdc.nal.usda.gov/food-details/167535/nutrients",
    "match": "near",
    "per_100g": {
      "kcal": 297.0,
      "protein_g": 8.01,
      "carbs_g": 49.27,
      "fat_g": 7.58,
      "fiber_g": 2.4
    },
    "grams_per_unit": {
      "adet": 65.0
    },
    "grams_basis": {
      "adet": "migros.com.tr uno-geleneksel-lavas-25-cm-6li-390-g: 390 g / 6 adet"
    }
  },
  "tortilla": {
    "source_record_id": "fdc:175037",
    "source_description": "Tortillas, ready-to-bake or -fry, flour, refrigerated",
    "source_url": "https://fdc.nal.usda.gov/food-details/175037/nutrients",
    "per_100g": {
      "kcal": 306.0,
      "protein_g": 8.2,
      "carbs_g": 49.38,
      "fat_g": 7.99,
      "fiber_g": 3.5
    },
    "grams_per_unit": {
      "adet": 49.0
    },
    "grams_basis": {
      "adet": "USDA fdc:175037 porsiyonu: 1 tortilla (approx 7-8\" dia) = 49 g"
    }
  },
  "asma yapragı": {
    "source_record_id": "fdc:169393",
    "source_description": "Grape leaves, canned",
    "source_url": "https://fdc.nal.usda.gov/food-details/169393/nutrients",
    "per_100g": {
      "kcal": 69.0,
      "protein_g": 4.27,
      "carbs_g": 11.71,
      "fat_g": 1.97,
      "fiber_g": 9.9
    },
    "grams_per_unit": {
      "adet": 4.0
    },
    "grams_basis": {
      "adet": "USDA fdc:169393 porsiyonu: 1 leaf = 4 g"
    }
  },
  "zeytinyagı": {
    "source_record_id": "fdc:171413",
    "source_description": "Oil, olive, salad or cooking",
    "source_url": "https://fdc.nal.usda.gov/food-details/171413/nutrients",
    "per_100g": {
      "kcal": 884.0,
      "protein_g": 0.0,
      "carbs_g": 0.0,
      "fat_g": 100.0,
      "fiber_g": 0.0
    },
    "grams_per_unit": {
      "yemek kaşığı": 13.69,
      "tatlı kaşığı": 9.13,
      "çay kaşığı": 4.565,
      "su bardağı": 182.6
    },
    "grams_basis": {
      "yemek kaşığı": "USDA fdc:171413 porsiyonu: 1 tablespoon = 13.5 g (14.8 ml); hacimle 15 ml'ye ölçeklendi",
      "tatlı kaşığı": "USDA fdc:171413 porsiyonu: 1 tablespoon = 13.5 g (14.8 ml); hacimle 10 ml'ye ölçeklendi",
      "çay kaşığı": "USDA fdc:171413 porsiyonu: 1 tablespoon = 13.5 g (14.8 ml); hacimle 5 ml'ye ölçeklendi",
      "su bardağı": "USDA fdc:171413 porsiyonu: 1 cup = 216 g (236.6 ml); hacimle 200 ml'ye ölçeklendi"
    }
  },
  "sıvı yag": {
    "source_record_id": "fdc:171017",
    "source_description": "Oil, sunflower, linoleic (less than 60%)",
    "source_url": "https://fdc.nal.usda.gov/food-details/171017/nutrients",
    "per_100g": {
      "kcal": 884.0,
      "protein_g": 0.0,
      "carbs_g": 0.0,
      "fat_g": 100.0,
      "fiber_g": 0.0
    },
    "grams_per_unit": {
      "yemek kaşığı": 13.8,
      "tatlı kaşığı": 9.197,
      "çay kaşığı": 4.599,
      "su bardağı": 184.3
    },
    "grams_basis": {
      "yemek kaşığı": "USDA fdc:171017 porsiyonu: 1 tbsp = 13.6 g (14.8 ml); hacimle 15 ml'ye ölçeklendi",
      "tatlı kaşığı": "USDA fdc:171017 porsiyonu: 1 tbsp = 13.6 g (14.8 ml); hacimle 10 ml'ye ölçeklendi",
      "çay kaşığı": "USDA fdc:171017 porsiyonu: 1 tbsp = 13.6 g (14.8 ml); hacimle 5 ml'ye ölçeklendi",
      "su bardağı": "USDA fdc:171017 porsiyonu: 1 cup = 218 g (236.6 ml); hacimle 200 ml'ye ölçeklendi"
    }
  },
  "salca": {
    "source_record_id": "fdc:170459",
    "source_description": "Tomato products, canned, paste, without salt added (Includes foods for USDA's Food Distribution Program)",
    "source_url": "https://fdc.nal.usda.gov/food-details/170459/nutrients",
    "per_100g": {
      "kcal": 82.0,
      "protein_g": 4.32,
      "carbs_g": 18.91,
      "fat_g": 0.47,
      "fiber_g": 4.1
    },
    "grams_per_unit": {
      "yemek kaşığı": 16.23,
      "tatlı kaşığı": 10.82
    },
    "grams_basis": {
      "yemek kaşığı": "USDA fdc:170459 porsiyonu: 1 tbsp = 16 g (14.8 ml); hacimle 15 ml'ye ölçeklendi",
      "tatlı kaşığı": "USDA fdc:170459 porsiyonu: 1 tbsp = 16 g (14.8 ml); hacimle 10 ml'ye ölçeklendi"
    }
  },
  "tuz": {
    "source_record_id": "fdc:173468",
    "source_description": "Salt, table",
    "source_url": "https://fdc.nal.usda.gov/food-details/173468/nutrients",
    "per_100g": {
      "kcal": 0.0,
      "protein_g": 0.0,
      "carbs_g": 0.0,
      "fat_g": 0.0,
      "fiber_g": 0.0
    },
    "grams_per_unit": {
      "yemek kaşığı": 18.26,
      "tatlı kaşığı": 12.17,
      "çay kaşığı": 6.086,
      "tutam": 0.375
    },
    "grams_basis": {
      "yemek kaşığı": "USDA fdc:173468 porsiyonu: 1 tsp = 6 g (4.9 ml); hacimle 15 ml'ye ölçeklendi",
      "tatlı kaşığı": "USDA fdc:173468 porsiyonu: 1 tsp = 6 g (4.9 ml); hacimle 10 ml'ye ölçeklendi",
      "çay kaşığı": "USDA fdc:173468 porsiyonu: 1 tsp = 6 g (4.9 ml); hacimle 5 ml'ye ölçeklendi",
      "tutam": "USDA fdc:173468 porsiyonu: 1 tsp = 6 g; tutam = 1/16 tsp kabulü (en.wikipedia.org/wiki/Pinch_(unit)), kalori etkisi ihmal edilebilir"
    }
  },
  "su": {
    "source_record_id": "fdc:173647",
    "source_description": "Beverages, water, tap, drinking",
    "source_url": "https://fdc.nal.usda.gov/food-details/173647/nutrients",
    "per_100g": {
      "kcal": 0.0,
      "protein_g": 0.0,
      "carbs_g": 0.0,
      "fat_g": 0.0,
      "fiber_g": 0.0
    },
    "grams_per_unit": {
      "su bardağı": 200.0
    },
    "grams_basis": {
      "su bardağı": "USDA fdc:173647 porsiyonu: 1 liter = 1000 g; 200 ml = 200 g"
    }
  },
  "sıcak su": {
    "source_record_id": "fdc:173647",
    "source_description": "Beverages, water, tap, drinking",
    "source_url": "https://fdc.nal.usda.gov/food-details/173647/nutrients",
    "per_100g": {
      "kcal": 0.0,
      "protein_g": 0.0,
      "carbs_g": 0.0,
      "fat_g": 0.0,
      "fiber_g": 0.0
    },
    "grams_per_unit": {
      "su bardağı": 200.0
    },
    "grams_basis": {
      "su bardağı": "USDA fdc:173647 porsiyonu: 1 liter = 1000 g; 200 ml = 200 g"
    }
  },
  "seker": {
    "source_record_id": "fdc:169655",
    "source_description": "Sugars, granulated",
    "source_url": "https://fdc.nal.usda.gov/food-details/169655/nutrients",
    "per_100g": {
      "kcal": 387.0,
      "protein_g": 0.0,
      "carbs_g": 99.98,
      "fat_g": 0.0,
      "fiber_g": 0.0
    },
    "grams_per_unit": {
      "su bardağı": 169.1,
      "yemek kaşığı": 12.78,
      "tatlı kaşığı": 8.521,
      "çay kaşığı": 4.26
    },
    "grams_basis": {
      "su bardağı": "USDA fdc:169655 porsiyonu: 1 cup = 200 g (236.6 ml); hacimle 200 ml'ye ölçeklendi",
      "yemek kaşığı": "USDA fdc:169655 porsiyonu: 1 tsp = 4.2 g (4.9 ml); hacimle 15 ml'ye ölçeklendi",
      "tatlı kaşığı": "USDA fdc:169655 porsiyonu: 1 tsp = 4.2 g (4.9 ml); hacimle 10 ml'ye ölçeklendi",
      "çay kaşığı": "USDA fdc:169655 porsiyonu: 1 tsp = 4.2 g (4.9 ml); hacimle 5 ml'ye ölçeklendi"
    }
  },
  "pudra sekeri": {
    "source_record_id": "fdc:169656",
    "source_description": "Sugars, powdered",
    "source_url": "https://fdc.nal.usda.gov/food-details/169656/nutrients",
    "per_100g": {
      "kcal": 389.0,
      "protein_g": 0.0,
      "carbs_g": 99.77,
      "fat_g": 0.0,
      "fiber_g": 0.0
    },
    "grams_per_unit": {
      "su bardağı": 101.4,
      "yemek kaşığı": 8.115
    },
    "grams_basis": {
      "su bardağı": "USDA fdc:169656 porsiyonu: 1 cup unsifted = 120 g (236.6 ml); hacimle 200 ml'ye ölçeklendi",
      "yemek kaşığı": "USDA fdc:169656 porsiyonu: 1 tbsp unsifted = 8 g (14.8 ml); hacimle 15 ml'ye ölçeklendi"
    }
  },
  "kekik": {
    "source_record_id": "fdc:170938",
    "source_description": "Spices, thyme, dried",
    "source_url": "https://fdc.nal.usda.gov/food-details/170938/nutrients",
    "per_100g": {
      "kcal": 276.0,
      "protein_g": 9.11,
      "carbs_g": 63.94,
      "fat_g": 7.43,
      "fiber_g": 37.0
    },
    "grams_per_unit": {
      "tatlı kaşığı": 2.029,
      "çay kaşığı": 1.014
    },
    "grams_basis": {
      "tatlı kaşığı": "USDA fdc:170938 porsiyonu: 1 tsp, leaves = 1 g (4.9 ml); hacimle 10 ml'ye ölçeklendi",
      "çay kaşığı": "USDA fdc:170938 porsiyonu: 1 tsp, leaves = 1 g (4.9 ml); hacimle 5 ml'ye ölçeklendi"
    }
  },
  "tarcın": {
    "source_record_id": "fdc:171320",
    "source_description": "Spices, cinnamon, ground",
    "source_url": "https://fdc.nal.usda.gov/food-details/171320/nutrients",
    "per_100g": {
      "kcal": 247.0,
      "protein_g": 3.99,
      "carbs_g": 80.59,
      "fat_g": 1.24,
      "fiber_g": 53.1
    },
    "grams_per_unit": {
      "yemek kaşığı": 7.912,
      "tatlı kaşığı": 5.275,
      "çay kaşığı": 2.637,
      "tutam": 0.1625
    },
    "grams_basis": {
      "yemek kaşığı": "USDA fdc:171320 porsiyonu: 1 tsp = 2.6 g (4.9 ml); hacimle 15 ml'ye ölçeklendi",
      "tatlı kaşığı": "USDA fdc:171320 porsiyonu: 1 tsp = 2.6 g (4.9 ml); hacimle 10 ml'ye ölçeklendi",
      "çay kaşığı": "USDA fdc:171320 porsiyonu: 1 tsp = 2.6 g (4.9 ml); hacimle 5 ml'ye ölçeklendi",
      "tutam": "USDA fdc:171320 porsiyonu: 1 tsp = 2.6 g; tutam = 1/16 tsp kabulü (en.wikipedia.org/wiki/Pinch_(unit)), kalori etkisi ihmal edilebilir"
    }
  },
  "pul biber": {
    "source_record_id": "fdc:170932",
    "source_description": "Spices, pepper, red or cayenne [yakın eşleşme: kırmızı/cayenne biber (toz); pul biber için SR kaydı yok]",
    "source_url": "https://fdc.nal.usda.gov/food-details/170932/nutrients",
    "match": "near",
    "per_100g": {
      "kcal": 318.0,
      "protein_g": 12.01,
      "carbs_g": 56.63,
      "fat_g": 17.27,
      "fiber_g": 27.2
    },
    "grams_per_unit": {
      "tatlı kaşığı": 3.652,
      "çay kaşığı": 1.826
    },
    "grams_basis": {
      "tatlı kaşığı": "USDA fdc:170932 porsiyonu: 1 tsp = 1.8 g (4.9 ml); hacimle 10 ml'ye ölçeklendi",
      "çay kaşığı": "USDA fdc:170932 porsiyonu: 1 tsp = 1.8 g (4.9 ml); hacimle 5 ml'ye ölçeklendi"
    }
  },
  "karabiber": {
    "source_record_id": "fdc:170931",
    "source_description": "Spices, pepper, black",
    "source_url": "https://fdc.nal.usda.gov/food-details/170931/nutrients",
    "per_100g": {
      "kcal": 251.0,
      "protein_g": 10.39,
      "carbs_g": 63.95,
      "fat_g": 3.26,
      "fiber_g": 25.3
    },
    "grams_per_unit": {
      "tatlı kaşığı": 4.666,
      "çay kaşığı": 2.333,
      "tutam": 0.1437
    },
    "grams_basis": {
      "tatlı kaşığı": "USDA fdc:170931 porsiyonu: 1 tsp, ground = 2.3 g (4.9 ml); hacimle 10 ml'ye ölçeklendi",
      "çay kaşığı": "USDA fdc:170931 porsiyonu: 1 tsp, ground = 2.3 g (4.9 ml); hacimle 5 ml'ye ölçeklendi",
      "tutam": "USDA fdc:170931 porsiyonu: 1 tsp, ground = 2.3 g; tutam = 1/16 tsp kabulü (en.wikipedia.org/wiki/Pinch_(unit)), kalori etkisi ihmal edilebilir"
    }
  },
  "kimyon": {
    "source_record_id": "fdc:170923",
    "source_description": "Spices, cumin seed",
    "source_url": "https://fdc.nal.usda.gov/food-details/170923/nutrients",
    "per_100g": {
      "kcal": 375.0,
      "protein_g": 17.81,
      "carbs_g": 44.24,
      "fat_g": 22.27,
      "fiber_g": 10.5
    },
    "grams_per_unit": {
      "tatlı kaşığı": 4.26,
      "çay kaşığı": 2.13
    },
    "grams_basis": {
      "tatlı kaşığı": "USDA fdc:170923 porsiyonu: 1 tsp, whole = 2.1 g (4.9 ml); hacimle 10 ml'ye ölçeklendi; tane kimyon ağırlığı",
      "çay kaşığı": "USDA fdc:170923 porsiyonu: 1 tsp, whole = 2.1 g (4.9 ml); hacimle 5 ml'ye ölçeklendi; tane kimyon ağırlığı"
    }
  },
  "kori": {
    "source_record_id": "fdc:170924",
    "source_description": "Spices, curry powder",
    "source_url": "https://fdc.nal.usda.gov/food-details/170924/nutrients",
    "per_100g": {
      "kcal": 325.0,
      "protein_g": 14.29,
      "carbs_g": 55.83,
      "fat_g": 14.01,
      "fiber_g": 53.2
    },
    "grams_per_unit": {
      "yemek kaşığı": 6.391,
      "tatlı kaşığı": 4.26,
      "çay kaşığı": 2.029
    },
    "grams_basis": {
      "yemek kaşığı": "USDA fdc:170924 porsiyonu: 1 tbsp = 6.3 g (14.8 ml); hacimle 15 ml'ye ölçeklendi",
      "tatlı kaşığı": "USDA fdc:170924 porsiyonu: 1 tbsp = 6.3 g (14.8 ml); hacimle 10 ml'ye ölçeklendi",
      "çay kaşığı": "USDA fdc:170924 porsiyonu: 1 tsp = 2 g (4.9 ml); hacimle 5 ml'ye ölçeklendi"
    }
  },
  "karanfil": {
    "source_record_id": "fdc:171321",
    "source_description": "Spices, cloves, ground",
    "source_url": "https://fdc.nal.usda.gov/food-details/171321/nutrients",
    "per_100g": {
      "kcal": 274.0,
      "protein_g": 5.97,
      "carbs_g": 65.53,
      "fat_g": 13.0,
      "fiber_g": 33.9
    },
    "grams_per_unit": {},
    "grams_basis": {}
  },
  "vanilya": {
    "source_record_id": "fdc:169655",
    "source_description": "Sugars, granulated [yakın eşleşme: şekerli vanilin paketi etikette %97 şeker + %3 vanilin; toz şeker kaydı kullanıldı (vanilya özütü değil)]",
    "source_url": "https://fdc.nal.usda.gov/food-details/169655/nutrients",
    "match": "near",
    "per_100g": {
      "kcal": 387.0,
      "protein_g": 0.0,
      "carbs_g": 99.98,
      "fat_g": 0.0,
      "fiber_g": 0.0
    },
    "grams_per_unit": {
      "paket": 5.0
    },
    "grams_basis": {
      "paket": "migros.com.tr droetker-sekerli-vanilin-10lu-paket-50-g: 50 g / 10 paket"
    }
  },
  "kakao": {
    "source_record_id": "fdc:169593",
    "source_description": "Cocoa, dry powder, unsweetened",
    "source_url": "https://fdc.nal.usda.gov/food-details/169593/nutrients",
    "per_100g": {
      "kcal": 228.0,
      "protein_g": 19.6,
      "carbs_g": 57.9,
      "fat_g": 13.7,
      "fiber_g": 37.0
    },
    "grams_per_unit": {
      "su bardağı": 72.7,
      "yemek kaşığı": 5.478
    },
    "grams_basis": {
      "su bardağı": "USDA fdc:169593 porsiyonu: 1 cup = 86 g (236.6 ml); hacimle 200 ml'ye ölçeklendi",
      "yemek kaşığı": "USDA fdc:169593 porsiyonu: 1 tbsp = 5.4 g (14.8 ml); hacimle 15 ml'ye ölçeklendi"
    }
  },
  "kabartma tozu": {
    "source_record_id": "fdc:172803",
    "source_description": "Leavening agents, baking powder, double-acting, sodium aluminum sulfate",
    "source_url": "https://fdc.nal.usda.gov/food-details/172803/nutrients",
    "per_100g": {
      "kcal": 53.0,
      "protein_g": 0.0,
      "carbs_g": 27.7,
      "fat_g": 0.0,
      "fiber_g": 0.2
    },
    "grams_per_unit": {
      "tatlı kaşığı": 9.333,
      "çay kaşığı": 4.666,
      "paket": 10.0
    },
    "grams_basis": {
      "tatlı kaşığı": "USDA fdc:172803 porsiyonu: 1 tsp = 4.6 g (4.9 ml); hacimle 10 ml'ye ölçeklendi",
      "çay kaşığı": "USDA fdc:172803 porsiyonu: 1 tsp = 4.6 g (4.9 ml); hacimle 5 ml'ye ölçeklendi",
      "paket": "migros.com.tr droetker-hamur-kabartma-tozu-10lu-paket-100-g: 100 g / 10 paket"
    }
  },
  "maya": {
    "source_record_id": "fdc:175043",
    "source_description": "Leavening agents, yeast, baker's, active dry",
    "source_url": "https://fdc.nal.usda.gov/food-details/175043/nutrients",
    "per_100g": {
      "kcal": 325.0,
      "protein_g": 40.44,
      "carbs_g": 41.22,
      "fat_g": 7.61,
      "fiber_g": 26.9
    },
    "grams_per_unit": {
      "paket": 10.0
    },
    "grams_basis": {
      "paket": "pakmaya.com instant-dry-yeast-domestic-10-g: 1 poşet = 10 g"
    }
  },
  "soya sosu": {
    "source_record_id": "fdc:174277",
    "source_description": "Soy sauce made from soy and wheat (shoyu)",
    "source_url": "https://fdc.nal.usda.gov/food-details/174277/nutrients",
    "per_100g": {
      "kcal": 53.0,
      "protein_g": 8.14,
      "carbs_g": 4.93,
      "fat_g": 0.57,
      "fiber_g": 0.8
    },
    "grams_per_unit": {
      "yemek kaşığı": 16.23,
      "tatlı kaşığı": 10.82
    },
    "grams_basis": {
      "yemek kaşığı": "USDA fdc:174277 porsiyonu: 1 tbsp = 16 g (14.8 ml); hacimle 15 ml'ye ölçeklendi",
      "tatlı kaşığı": "USDA fdc:174277 porsiyonu: 1 tbsp = 16 g (14.8 ml); hacimle 10 ml'ye ölçeklendi"
    }
  },
});
