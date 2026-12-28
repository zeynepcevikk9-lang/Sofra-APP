# Google ile giriş ve bulut yedeği: kurulum

Durum: kod hazır, **gerçek anahtarlarla hiç denenmedi** (yalnız sahte bir yerel sunucuyla web'de denendi). Anahtar verilmezse giriş düğmesi görünmez, uygulama girişsiz çalışır.

Sofra için **yeni** bir Supabase projesi aç; başka bir uygulamanın projesini kullanma.

## 1. Supabase projesi

1. <https://supabase.com/dashboard> > **New project**. Bölge olarak Avrupa'yı seç.
2. **SQL Editor** aç, `supabase/schema.sql` içeriğini yapıştır, **Run**.
3. **Connect** penceresinden (ya da **Settings > API Keys**) iki değeri al: **Project URL** ve **Publishable key** (`sb_publishable_...`). `secret` / `service_role` anahtarını uygulamaya asla koyma. Eski `anon` anahtarları kullanımdan kaldırılıyor; publishable anahtarı kullan.

## 2. Google Cloud (Google Auth Platform)

1. <https://console.cloud.google.com> > yeni proje.
2. **Google Auth Platform > Branding**: uygulama adı (Sofra), destek e-postası, gizlilik politikası adresi.
3. **Audience**: External. Denerken kendini **Test users** listesine ekle; herkese açmadan önce **Publish app**.
4. **Data Access**: `openid`, `userinfo.email`, `userinfo.profile`. Başka izin ekleme.
5. **Clients > Create client > Web application** (telefon için de bu kullanılır, çünkü giriş tarayıcı üzerinden yapılır):
   - Authorized redirect URIs: Supabase'deki Google sağlayıcı sayfasında yazan adres (`https://<proje>.supabase.co/auth/v1/callback`).
   - Client ID ve Client Secret'ı kaydet.

## 3. Supabase'de Google'ı aç

1. **Authentication > Sign In / Providers > Google**: aç, Client ID ve Client Secret'ı yapıştır.
2. **Authentication > URL Configuration**:
   - Site URL: web adresin.
   - Redirect URLs: `sofra://profil`, `http://localhost:8081/profil`, `https://<web-adresin>/profil`.

## 4. Uygulamaya anahtarlar

`mobile/.env.local` dosyası (git'e girmez):

```
EXPO_PUBLIC_SUPABASE_URL=https://<proje>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_...
```

Sonra `npx expo start --clear`. Web yayını ve EAS derlemesi için aynı iki değişkeni oranın ortam ayarlarına da ekle (EAS: `eas env:create`).

**Telefonda:** `sofra://` adresi Expo Go'da çalışmaz; geliştirme derlemesi gerekir (`eas build --profile development` ya da `npx expo run:android`). Derlemeden önce `app.json` içine `ios.bundleIdentifier` ve `android.package` yazılmalı.

## 5. Hesap silme işlevi

Depo kök dizininde:

```
npx supabase login
npx supabase link --project-ref <proje-ref>
npx supabase functions deploy delete-account
```

`supabase/config.toml` bu işlev için `verify_jwt = false` der; kimlik işlevin içinde doğrulanır. Gizli anahtarı Supabase işleve kendisi verir, bir yere yazman gerekmez. İşlev yayınlanmazsa "Hesabımı sil" hata verir ve bunu kullanıcıya söyler.

## 6. Denemeden "çalışıyor" deme

- [ ] Web'de giriş yap, `user_state` tablosunda tek satır oluştu mu?
- [ ] Telefonda giriş yap, uygulamaya geri dönüyor mu?
- [ ] İkinci bir Google hesabı ilkinin verisini göremiyor mu?
- [ ] Başka cihazda giriş yap, "Yedeği geri yükle" veriyi getiriyor mu?
- [ ] "Buluttaki yedeğimi sil" satırı siliyor mu?
- [ ] "Hesabımı sil" sonrası **Authentication > Users** listesinde hesap gitti mi?

## Mağazaya çıkmadan

- Gizlilik politikası ve KVKK aydınlatma metni gerekli: yedekte alerji seçimi ve Fit bilgileri (yaş, boy, kilo) de var; bunlar hassas veri sayılabilir, açık rıza için bir hukukçuya danış.
- **App Store:** Google girişi sunan iOS uygulamasından Apple genellikle eşdeğer bir seçenek (Sign in with Apple) ister (İnceleme kuralı 4.8). Henüz eklenmedi.
- **Google Play:** hesap açtıran uygulamalardan, uygulama dışından da ulaşılabilen bir hesap silme sayfası istenir. Henüz yok.
