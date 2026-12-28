import { useEffect, useState } from 'react';
import { AppState, Linking, Platform, View } from 'react-native';

import { Segmented, TextButton } from '@/src/components/parts';
import { Block } from '@/src/components/profile/Block';
import { SwitchRow, T } from '@/src/components/ui';
import type { NotifySettings } from '@/src/engine';
import { getPermission, notificationsSupported, Permission, requestPermission } from '@/src/lib/notify';
import { useStore } from '@/src/state/store';

const hours = (list: string[]) => list.map((value) => ({ value, label: value }));
const DINNER = hours(['15:00', '16:00', '17:00', '18:00']);
const PREP = hours(['19:00', '20:00', '21:00', '22:00']);
type Toggle = 'dinner' | 'prep' | 'timer' | 'expiry';

export function NotificationBlock() {
  const { notify, setNotify } = useStore();
  const [permission, setPermission] = useState<Permission | null>(null);
  const [refused, setRefused] = useState(false);

  useEffect(() => {
    if (!notificationsSupported) return;
    const check = () => getPermission().then(setPermission, () => {});
    check();
    const sub = AppState.addEventListener('change', (state) => state === 'active' && check());
    return () => sub.remove();
  }, []);

  if (!notificationsSupported) {
    return (
      <Block title="Bildirimler">
        <T muted>Hatırlatmalar telefon uygulamasında çalışır: akşam yemeği, bir gün önceki hazırlık, zamanlayıcı ve son kullanma tarihi. Tarayıcıdaki Sofra bildirim göndermez.</T>
      </Block>
    );
  }

  // İzin yalnız kullanıcı bir hatırlatmayı açtığında istenir.
  const toggle = async (key: Toggle, on: boolean) => {
    if (on) {
      const granted = await requestPermission().catch(() => false);
      setPermission(granted ? 'granted' : 'denied');
      setRefused(!granted);
      if (!granted) return;
    }
    setNotify({ [key]: on } as Partial<NotifySettings>);
  };
  const any = notify.dinner || notify.prep || notify.timer || notify.expiry;
  const blocked = refused || (any && permission !== null && permission !== 'granted');

  return (
    <Block title="Bildirimler">
      {blocked ? (
        <View>
          <T>Telefonun Sofra bildirimlerine izin vermiyor; hatırlatma gelmez.</T>
          <TextButton icon="settings-outline" label="Telefon ayarlarını aç" onPress={() => void Linking.openSettings()} />
        </View>
      ) : null}
      <View style={{ gap: 8 }}>
        <SwitchRow title="Bu akşam ne pişiyor?" sub="Her gün seçtiğin saatte." value={notify.dinner} onChange={(on) => void toggle('dinner', on)} />
        {notify.dinner ? <Segmented label="Akşam hatırlatma saati" options={DINNER} value={notify.dinnerTime} onChange={(dinnerTime) => setNotify({ dinnerTime })} /> : null}
      </View>
      <View style={{ gap: 8 }}>
        <SwitchRow title="Bir gün önceden hazırlık" sub="Planındaki yemek suya koyma ya da buz çözdürme isterse." value={notify.prep} onChange={(on) => void toggle('prep', on)} />
        {notify.prep ? <Segmented label="Hazırlık hatırlatma saati" options={PREP} value={notify.prepTime} onChange={(prepTime) => setNotify({ prepTime })} /> : null}
      </View>
      <SwitchRow title="Zamanlayıcı dolunca" sub="Sofra arka plandayken de haber verir." value={notify.timer} onChange={(on) => void toggle('timer', on)} />
      <SwitchRow title="Son kullanma tarihi" sub="Dolaba tarih yazdıklarını bir gün önce, 10:00’da hatırlatır." value={notify.expiry} onChange={(on) => void toggle('expiry', on)} />
      <T v="small" muted>
        Hatırlatmalar iki haftalık kurulur ve uygulamayı açtıkça yenilenir.{Platform.OS === 'android' ? ' Pil tasarrufu birkaç dakika geciktirebilir; önemli süreler için saatin alarmını da kur.' : ''}
      </T>
    </Block>
  );
}
