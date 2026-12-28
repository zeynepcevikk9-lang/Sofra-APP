import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { Notice } from '@/src/components/parts';
import { Screen } from '@/src/components/Screen';
import { BackLink, SectionRow, T } from '@/src/components/ui';
import { appScreenMetadata } from '@/src/seo/config';

export function generateMetadata() {
  return appScreenMetadata('Gizlilik', 'Sofra neyi saklar, neyi gönderir.');
}

// Uygulamanın davranışı değişirse (yeni kayıt alanı, ağ isteği, dış bağlantı) bu metin de güncellenir.
const SECTIONS: { title: string; items: string[] }[] = [
  {
    title: 'Cihazında saklananlar',
    items: [
      'Ev halkı ve tercihler: kişi sayısı, çocuk yaş grubu, süre tercihi, sevmediklerin, alerji seçimin.',
      'Fit bilgilerin: yaş, boy, kilo, cinsiyet, hareket düzeyi ve hedef.',
      'Dolap, haftalık plan, market listesi, yazdığın fiyatlar ve market adları, misafir sofraları, yemek saatleri, işaretlediğin hazırlıklar.',
      'Kaydettiklerin, koleksiyonların, son baktığın tarifler, kendi tariflerin ve fotoğrafları, mutfak defterin ve notların.',
      'Profil adın ve simgen, tema ve bildirim ayarların, açılış ekranını gördüğün bilgisi.',
      'Google ile giriş yaptıysan oturum anahtarın ve son yedeğin zamanı.',
      'Okunamayan bozuk bir kayıt olursa onun bir kopyası ve eski sürümden kalan kayıt.',
      'Bunlar telefonda uygulamanın deposunda, webde tarayıcının yerel deposunda durur. Sofra bunları şifrelemez; cihazı ya da tarayıcıyı kullanabilen biri görebilir. Cihazının kendi yedeklemesi (ör. iCloud, Google) uygulama verisini de kopyalayabilir.',
    ],
  },
  {
    title: 'Kendiliğinden gönderilenler',
    items: [
      'Google ile giriş yapmadıkça uygulama yazdıklarını hiçbir sunucuya göndermez. Reklam, izleme ya da kullanım ölçümü aracı yoktur.',
      'Yazı tipleri, simgeler ve yemek fotoğrafları uygulamanın içinde gelir; başka siteden yüklenmez.',
      'Web sürümünü açtığında, sayfayı sunan sunucu her web sitesinde olduğu gibi IP adresini ve tarayıcı bilgini görebilir.',
      'Hatırlatmalar cihazın kendi bildirimleridir; bildirim sunucusu kullanılmaz.',
    ],
  },
  {
    title: 'İsteğe bağlı: Google ile giriş ve yedek',
    items: [
      'Bu özellik yalnız kurulu olduğu sürümlerde görünür. Giriş Google üzerinden, hesap ve yedek Supabase üzerinden yürür. Hesapta e-posta adresin, adın ve profil resminin adresi tutulur; profil resmi Google’dan yüklenir.',
      'Giriş yaptığında yukarıdaki verilerin çoğu Supabase’e yedeklenir ve değiştikçe güncellenir. Buna alerji seçimin, çocuk yaş grubu, boy, kilo, yaş ve cinsiyet, kendi tariflerin ve defter notların da dahildir.',
      'Yedeğe girmeyenler: tarif fotoğrafları, bildirim ayarları, son baktıkların ve tema.',
      'Yedeğe uygulama içinden yalnız sen erişirsin; ancak uçtan uca şifreli değildir, hizmeti işleten kişi veritabanında görebilir.',
      'Profilden çıkış yapabilir, buluttaki yedeği ya da hesabını silebilirsin. Cihazdaki veriler ayrıca “Her şeyi sil” ile silinir.',
    ],
  },
  {
    title: 'Senin dokununca olanlar',
    items: [
      'A101’de ara: ürün adı a101.com.tr adresine gider. Fiyat karşılaştırma: marketfiyati.org.tr açılır. Fotoğraf kaynağı ve lisans bağlantıları kendi sitelerini açar. Bu sitelerin kendi gizlilik kuralları geçerlidir.',
      'Paylaş ve dışa aktar: metin, seçtiğin uygulamaya ya da panoya gider.',
      'Sesle not (yalnız bazı tarayıcılarda): sesi tarayıcının konuşma tanıma hizmeti işler; tarayıcı sesi kendi sunucusuna gönderebilir.',
      'Fotoğraf ekleme: yalnız seçtiğin fotoğraf alınır ve cihazda kalır.',
    ],
  },
];

export default function Privacy() {
  const router = useRouter();
  return (
    <Screen>
      <BackLink label="Geri" onPress={() => (router.canGoBack() ? router.back() : router.replace('/profil'))} />
      <T v="title" accessibilityRole="header" style={{ marginBottom: 16 }}>
        Gizlilik
      </T>
      <Notice icon="document-text-outline" tone="warm">
        Bu metin bir taslaktır. Yayımlanmadan önce uygulamanın sahibi ve bir hukukçu (KVKK) tarafından kontrol edilmelidir. Veri sorumlusu, iletişim adresi ve saklama süreleri henüz yazılmadı.
      </Notice>
      {SECTIONS.map((section) => (
        <View key={section.title}>
          <SectionRow title={section.title} />
          <View style={{ gap: 10 }}>
            {section.items.map((item) => (
              <T key={item}>{item}</T>
            ))}
          </View>
        </View>
      ))}
    </Screen>
  );
}
