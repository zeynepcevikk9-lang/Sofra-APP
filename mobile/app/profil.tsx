import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { ReactNode, useCallback, useContext, useState } from 'react';
import { Pressable, View } from 'react-native';

import { DishRow } from '@/src/components/MenuCard';
import { Collapse, Notice, SearchField, Segmented, TextButton, Toast } from '@/src/components/parts';
import type { ToastState } from '@/src/components/parts';
import { Screen } from '@/src/components/Screen';
import { AccountBlock } from '@/src/components/profile/AccountBlock';
import { Block } from '@/src/components/profile/Block';
import { NotificationBlock } from '@/src/components/profile/NotificationBlock';
import { ProfileCard } from '@/src/components/profile/ProfileCard';
import { Sheet } from '@/src/components/Sheet';
import { BackLink, Button, Chip, SectionRow, Skeleton, Stepper, T } from '@/src/components/ui';
import { findIngredient } from '@/src/engine';
import type { Allergen, Prefs } from '@/src/engine';
import { fromKey, shortDate } from '@/src/lib/dates';
import { clearOwnPhotos } from '@/src/lib/ownPhotos';
import { suggestIngredients } from '@/src/lib/pantry';
import { ALLERGEN_LABEL, capitalize, recipeById } from '@/src/lib/recipes';
import { shareFeedback, shareText } from '@/src/lib/share';
import { appScreenMetadata } from '@/src/seo/config';
import { useAccount } from '@/src/state/account';
import { useTimers } from '@/src/state/timers';
import { EMPTY_STATE, useStore } from '@/src/state/store';
import type { CookLog } from '@/src/state/store';
import { ThemeContext } from '@/src/theme/ThemeContext';
import { font, usePalette } from '@/src/theme/tokens';

export function generateMetadata() {
  return appScreenMetadata('Profil', 'Ev halkı, tercihler ve mutfak defterin.');
}

const KID: { value: Prefs['kidAge']; label: string }[] = [
  { value: null, label: 'Yok' },
  { value: '12-23ay', label: '12-23 aylık' },
  { value: '2-3yas', label: '2-3 yaş' },
  { value: '4+', label: '4 yaş ve üstü' },
];
const MINUTES = [
  { value: 30, label: '30 dk' },
  { value: 45, label: '45 dk' },
  { value: 60, label: '1 saat' },
  { value: 0, label: 'Sınırsız' },
];
const GROUPS: Record<string, string> = { 'grup:balik': 'Balık', 'grup:kirmizi-et': 'Kırmızı et', 'grup:tavuk': 'Tavuk' };
const THEMES = [
  { value: 'system', label: 'Telefonla aynı' },
  { value: 'light', label: 'Açık' },
  { value: 'dark', label: 'Koyu' },
] as const;
const RATING: Record<CookLog['rating'], string> = { iyi: 'Güzel oldu', orta: 'İdare eder', kotu: 'Olmadı' };
const logDate = (date: string) => {
  const key = date.slice(0, 10);
  return `${shortDate(key)} ${fromKey(key).getFullYear()}`;
};

export default function Profile() {
  const { ready } = useStore();
  const router = useRouter();
  const p = usePalette();
  const [toast, setToast] = useState<ToastState>(null);
  const hideToast = useCallback(() => setToast(null), []);
  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <Screen>
        <BackLink label="Geri" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        <T v="title" accessibilityRole="header" style={{ marginBottom: 16 }}>
          Profil
        </T>
        {ready ? <ProfileBody notify={(text) => setToast({ text })} /> : <Skeleton heights={[60, 60, 24, 120, 120]} />}
      </Screen>
      <Toast toast={toast} onHide={hideToast} />
    </View>
  );
}

function ProfileBody({ notify }: { notify: (text: string) => void }) {
  const p = usePalette();
  const router = useRouter();
  const s = useStore();
  const account = useAccount();
  const timers = useTimers();
  const theme = useContext(ThemeContext);
  const [open, setOpen] = useState<'saved' | 'own' | 'collections' | 'recent' | 'log' | 'about' | null>(null);
  const [disliked, setDisliked] = useState('');
  const [deleting, setDeleting] = useState(false);
  const { prefs } = s;
  const toggleOpen = (key: NonNullable<typeof open>) => () => setOpen(open === key ? null : key);

  const toggleDislike = (key: string) => {
    s.setPrefs({ dislikes: prefs.dislikes.includes(key) ? prefs.dislikes.filter((x) => x !== key) : [...prefs.dislikes, key] });
    setDisliked('');
  };
  const toggleAllergy = (key: Allergen) => s.setPrefs({ allergies: prefs.allergies.includes(key) ? prefs.allergies.filter((x) => x !== key) : [...prefs.allergies, key] });

  const share = async (text: string, title: string) => {
    const feedback = shareFeedback(await shareText(text, title));
    if (feedback) notify(feedback);
  };
  const shareLog = () =>
    share(
      ['Sofra mutfak defterim', ...s.cookLog.map((log) => [`${recipeById(log.recipeId)?.title ?? log.recipeId} (${logDate(log.date)})`, `Sonuç: ${RATING[log.rating]}`, log.minutes ? `Gerçek süre: ${log.minutes} dk (tarifte ${recipeById(log.recipeId)?.mins ?? '?'} dk)` : null, log.note ? `Not: ${log.note}` : null].filter(Boolean).join('\n'))].join('\n\n'),
      'Mutfak defterim',
    );
  const exportData = () => share(JSON.stringify(Object.fromEntries((Object.keys(EMPTY_STATE) as (keyof typeof EMPTY_STATE)[]).map((key) => [key, s[key]])), null, 2), 'Sofra verilerim');
  const deleteAll = async () => {
    setDeleting(false);
    // Önce çıkış: boşalan cihaz buluttaki yedeğin üzerine yazmasın.
    if (account.user) await account.signOut();
    for (const timer of timers.timers) timers.remove(timer.id);
    s.resetAll();
    await clearOwnPhotos().catch(() => {});
    theme?.setPref('system');
    // Eski sürüm kaydı ve ekranların kendi küçük kayıtları da silinsin; ana kaydı mağaza boş olarak yazar.
    const keys = await AsyncStorage.getAllKeys().catch(() => [] as readonly string[]);
    await AsyncStorage.multiRemove(keys.filter((key) => key.startsWith('sofra.') && key !== 'sofra.state.v2')).catch(() => {});
    router.replace('/');
  };

  const saved = s.saved.flatMap((id) => recipeById(id) ?? []);
  const own = s.recipes.filter((recipe) => recipe.own);
  const recent = s.recent.flatMap((id) => recipeById(id) ?? []);

  return (
    <>
      <ProfileCard />
      <AccountBlock />

      <SectionRow title="Mutfağım" />
      <Collapse title={`Kaydettiğim tarifler (${saved.length})`} open={open === 'saved'} onToggle={toggleOpen('saved')}>
        {saved.length ? saved.map((recipe) => <DishRow key={recipe.id} recipe={recipe} onPress={() => router.push(`/recipe/${recipe.id}`)} />) : <T muted>Bir tarifin sayfasındaki kalbe dokununca burada birikir.</T>}
      </Collapse>
      <Collapse title={`Kendi tariflerim (${own.length})`} open={open === 'own'} onToggle={toggleOpen('own')}>
        {own.map((recipe) => (
          <DishRow key={recipe.id} recipe={recipe} onPress={() => router.push(`/recipe/${recipe.id}`)} />
        ))}
        <TextButton icon="add" label="Kendi tarifini ekle" onPress={() => router.push('/tarif-yaz')} />
      </Collapse>
      <Collapse title={`Koleksiyonlarım (${s.collections.length})`} open={open === 'collections'} onToggle={toggleOpen('collections')}>
        {s.collections.length ? (
          s.collections.map((c) => <TextButton key={c.id} icon="albums-outline" label={`${c.name} (${c.recipeIds.length})`} onPress={() => router.push({ pathname: '/tarifler', params: { liste: c.id } })} style={{ alignSelf: 'stretch' }} />)
        ) : (
          <T muted>Bir tarifin sayfasında “Koleksiyon”a dokunup “Ramazan” ya da “Misafirlik” gibi listeler kurabilirsin.</T>
        )}
      </Collapse>
      <Collapse title={`Son baktıklarım (${recent.length})`} open={open === 'recent'} onToggle={toggleOpen('recent')}>
        {recent.length ? recent.map((recipe) => <DishRow key={recipe.id} recipe={recipe} onPress={() => router.push(`/recipe/${recipe.id}`)} />) : <T muted>Açtığın tarifler burada görünür.</T>}
      </Collapse>
      <Collapse title={`Mutfak defterim (${s.cookLog.length})`} open={open === 'log'} onToggle={toggleOpen('log')}>
        {s.cookLog.length ? (
          <View style={{ gap: 18 }}>
            {s.cookLog.map((log) => (
              <Pressable key={log.id} accessibilityRole="link" onPress={() => router.push(`/recipe/${log.recipeId}`)} style={({ pressed }) => ({ minHeight: 44, opacity: pressed ? 0.6 : 1 })}>
                <T style={{ fontFamily: font.semi }}>{recipeById(log.recipeId)?.title ?? 'Kaldırılmış tarif'}</T>
                <T v="small" muted>
                  {[logDate(log.date), RATING[log.rating], log.minutes ? `${log.minutes} dk sürdü` : null].filter(Boolean).join(' · ')}
                </T>
                {log.note ? <T style={{ marginTop: 4 }}>{log.note}</T> : null}
              </Pressable>
            ))}
            <View>
              <TextButton icon="share-outline" label="Defterimi metin olarak paylaş" onPress={shareLog} />
              <T v="small" muted>
                Taslak tarifler bu notlarla düzeltilir.
              </T>
            </View>
          </View>
        ) : (
          <T muted>Bir yemeği pişirip bitirdiğinde nasıl olduğunu sorarız; yanıtların burada durur.</T>
        )}
      </Collapse>
      <Pressable onPress={() => router.push('/fit')} accessibilityRole="link" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', minHeight: 60, borderTopWidth: 1, borderBottomWidth: 1, borderColor: p.line, opacity: pressed ? 0.6 : 1 })}>
        <T style={{ flex: 1, fontFamily: font.semi, lineHeight: 22 }}>Fit: kalori ve hedef</T>
        <Ionicons name="chevron-forward" size={20} color={p.inkMuted} />
      </Pressable>

      <Block title="Ev halkı">
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <T>Sofrada kaç kişi?</T>
          <Stepper label="Kişi sayısı" value={prefs.people} min={1} max={12} onChange={(people) => s.setPrefs({ people })} />
        </View>
        <Group label="Küçük çocuk var mı?" note="Tariflere yaşına göre hazırlama notu ekleriz.">
          {KID.map((item) => (
            <Chip key={item.label} label={item.label} selected={prefs.kidAge === item.value} onPress={() => s.setPrefs({ kidAge: item.value })} />
          ))}
        </Group>
      </Block>

      <Block title="Yemek tercihleri">
        <View style={{ gap: 10 }}>
          <T>Hafta içi ana yemek en çok ne kadar sürsün?</T>
          <Segmented label="Hafta içi süre" options={MINUTES} value={prefs.weekdayMinutes} onChange={(weekdayMinutes) => s.setPrefs({ weekdayMinutes })} />
        </View>
        <Group label="Sevmediklerimiz" note="Önerilere girmez. Alerji için bunu kullanma, aşağıdan seç.">
          {Object.entries(GROUPS).map(([key, label]) => (
            <Chip key={key} label={label} selected={prefs.dislikes.includes(key)} onPress={() => toggleDislike(key)} />
          ))}
          {prefs.dislikes
            .filter((key) => !GROUPS[key])
            .map((key) => (
              <Chip key={key} label={capitalize(key)} selected onPress={() => toggleDislike(key)} />
            ))}
        </Group>
        <View style={{ marginTop: -12 }}>
          <SearchField icon="add" value={disliked} onChangeText={setDisliked} placeholder="Başka bir malzeme" />
          {disliked.trim() ? (
            <View style={{ marginTop: 4 }}>
              {suggestIngredients(disliked, 4)
                .filter((item) => !prefs.dislikes.includes(item.name))
                .map((item) => (
                  <TextButton key={item.name} icon="add" label={capitalize(item.name)} onPress={() => toggleDislike(item.name)} style={{ alignSelf: 'stretch', paddingLeft: 16 }} />
                ))}
              {!suggestIngredients(disliked, 1).length && !findIngredient(disliked) ? (
                <T v="small" muted style={{ padding: 12 }}>
                  Tariflerimizde böyle bir malzeme yok.
                </T>
              ) : null}
            </View>
          ) : null}
        </View>
      </Block>

      <NotificationBlock />

      <SectionRow title="Alerji" />
      <Notice icon="shield-outline" tone="warm" style={{ marginBottom: 14 }}>
        <T style={{ fontSize: 15, lineHeight: 22 }}>Alerjen bilgisi doğrulanmış tarifimiz henüz yok. Bir alerji seçersen öneriler boş kalır; yanlış güven vermek istemiyoruz.</T>
        <T style={{ fontSize: 15, lineHeight: 22 }}>Sofra çölyak için uygun değildir.</T>
      </Notice>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {(Object.keys(ALLERGEN_LABEL) as Allergen[]).map((key) => (
          <Chip key={key} label={ALLERGEN_LABEL[key]} selected={prefs.allergies.includes(key)} onPress={() => toggleAllergy(key)} />
        ))}
      </View>

      <SectionRow title="Görünüm" />
      <Segmented label="Tema" options={THEMES} value={theme?.pref ?? 'system'} onChange={(pref) => theme?.setPref(pref)} />

      <SectionRow title="Verilerin" />
      <T muted>{account.user ? 'Yazdıkların bu cihazda durur ve hesabına yedeklenir.' : 'Yazdıkların yalnız bu cihazda durur.'}</T>
      <T v="small" muted>
        Dışa aktarmaya ve yedeğe tariflerinin fotoğrafları girmez.
      </T>
      <View style={{ marginTop: 6 }}>
        <TextButton icon="lock-closed-outline" label="Gizlilik: neler saklanır, neler gönderilir" onPress={() => router.push('/gizlilik')} />
        <TextButton icon="download-outline" label="Verilerimi metin olarak dışa aktar" onPress={exportData} />
        <TextButton icon="trash-outline" tone="danger" label="Her şeyi sil" onPress={() => setDeleting(true)} />
      </View>

      <View style={{ marginTop: 24 }}>
        <Collapse title="Hakkında ve kaynaklar" open={open === 'about'} onToggle={toggleOpen('about')}>
          <View style={{ gap: 12 }}>
            <T>Uygulamadaki tarifleri kendimiz yazdık. Hepsi taslak: mutfakta denenip düzeltildikçe bu işaret kalkacak.</T>
            <T>Besin değerleri USDA FoodData Central verileriyle malzemelerden hesaplanır ve yaklaşıktır. Pişirme kaybı ve marka farkı dahil değildir.</T>
            <T>Market fiyatları yalnız senin yazdıklarındır. Sofra’nın hiçbir marketle ortaklığı yoktur.</T>
            <T>Sofra tıbbi ya da beslenme danışmanlığı vermez.</T>
            <T v="small" muted>
              Sürüm {Constants.expoConfig?.version ?? '2.0.0'}
            </T>
          </View>
        </Collapse>
      </View>

      <Sheet visible={deleting} onClose={() => setDeleting(false)} title="Her şey silinsin mi?">
        <View style={{ gap: 12 }}>
          <T>Dolabın, planın, listen, fiyatların, kendi tariflerin ve fotoğrafları, koleksiyonların, kaydettiğin tarifler ve mutfak defterin bu cihazdan silinir. Geri alınamaz.{account.user ? ' Hesabından çıkış yapılır; buluttaki yedek silinmez, onu Hesap bölümünden silebilirsin.' : ''}</T>
          <Button label="Evet, hepsini sil" kind="accent" onPress={deleteAll} style={{ marginTop: 8 }} />
          <Button label="Vazgeç" kind="ghost" onPress={() => setDeleting(false)} />
        </View>
      </Sheet>
    </>
  );
}

function Group({ label, note, children }: { label: string; note?: string; children: ReactNode }) {
  return (
    <View>
      <T>{label}</T>
      {note ? (
        <T v="small" muted>
          {note}
        </T>
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>{children}</View>
    </View>
  );
}
