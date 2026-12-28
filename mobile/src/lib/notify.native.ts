// Yerel (sunucusuz) bildirimler. İmza notify.ts ile aynı olmalı.
/* eslint-disable import/namespace -- enum'lar çalışma anında dışa aktarılır; kural göremiyor. */
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { PlannedNotification } from '@/src/engine';

export const notificationsSupported: boolean = true;
export type Permission = 'granted' | 'denied' | 'undetermined';

// Uygulama açıkken zamanlayıcı zaten titreşip ekranda görünür; ikinci kez afiş çıkmasın.
Notifications.setNotificationHandler({
  handleNotification: async (notification) => {
    const show = notification.request.content.data?.kind !== 'timer';
    return { shouldShowBanner: show, shouldShowList: show, shouldPlaySound: show, shouldSetBadge: false };
  },
});

async function channels() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('hatirlatma', { name: 'Hatırlatmalar', importance: Notifications.AndroidImportance.DEFAULT });
  await Notifications.setNotificationChannelAsync('zamanlayici', { name: 'Pişirme zamanlayıcısı', importance: Notifications.AndroidImportance.HIGH, vibrationPattern: [0, 500, 250, 500] });
}

const read = (status: Notifications.NotificationPermissionsStatus): Permission => {
  const ios = status.ios?.status;
  if (status.granted || ios === Notifications.IosAuthorizationStatus.PROVISIONAL) return 'granted';
  return status.canAskAgain ? 'undetermined' : 'denied';
};

export const getPermission = async (): Promise<Permission> => read(await Notifications.getPermissionsAsync());

/** Yalnız kullanıcı bir hatırlatmayı açtığında çağrılır. */
export async function requestPermission(): Promise<boolean> {
  await channels(); // Android 13+: izin penceresi ancak bir kanal varken çıkar.
  if ((await getPermission()) === 'granted') return true;
  return read(await Notifications.requestPermissionsAsync()) === 'granted';
}

export async function scheduleNotification(item: PlannedNotification): Promise<void> {
  await channels();
  await Notifications.scheduleNotificationAsync({
    identifier: item.id,
    content: { title: item.title, body: item.body, sound: true, data: { path: item.path, kind: item.kind } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(item.at), channelId: item.kind === 'timer' ? 'zamanlayici' : 'hatirlatma' },
  });
}

export const cancelNotification = (id: string) => Notifications.cancelScheduledNotificationAsync(id);

export async function cancelByPrefix(prefix: string): Promise<void> {
  const all = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(all.filter((item) => item.identifier.startsWith(prefix)).map((item) => cancelNotification(item.identifier)));
}

export function listenNotificationTaps(open: (path: string) => void): () => void {
  const handle = (response: Notifications.NotificationResponse | null) => {
    const path = response?.notification.request.content.data?.path;
    if (typeof path === 'string') open(path);
  };
  // Uygulama bildirime dokunularak açıldıysa.
  Notifications.getLastNotificationResponseAsync()
    .then((response) => {
      handle(response);
      return Notifications.clearLastNotificationResponseAsync();
    })
    .catch(() => {});
  const subscription = Notifications.addNotificationResponseReceivedListener(handle);
  return () => subscription.remove();
}
