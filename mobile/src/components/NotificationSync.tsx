import { Href, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { notificationPlan, timerNotification } from '@/src/engine';
import { cancelByPrefix, cancelNotification, getPermission, listenNotificationTaps, notificationsSupported, scheduleNotification } from '@/src/lib/notify';
import { recipeById } from '@/src/lib/recipes';
import { useStore } from '@/src/state/store';
import { useTimers } from '@/src/state/timers';

/** Ayar ya da veri değiştikçe telefondaki bekleyen bildirimleri yeniden kurar. Ekrana bir şey çizmez. */
export function NotificationSync() {
  const { ready, notify, plan, pantry, prefs, mealPeople, prepDone, recipes } = useStore();
  const { timers } = useTimers();
  const router = useRouter();
  const [wake, setWake] = useState(0);
  const queue = useRef(Promise.resolve());
  const armed = useRef<string[]>([]);
  // Sıra bozulmasın: eski kurulum bitmeden yenisi başlamaz.
  const run = (job: () => Promise<void>) => {
    queue.current = queue.current.then(job).catch(() => {});
  };

  useEffect(() => {
    if (!notificationsSupported) return;
    const stop = listenNotificationTaps((path) => router.push(path as Href));
    const sub = AppState.addEventListener('change', (state) => state === 'active' && setWake((n) => n + 1));
    return () => {
      stop();
      sub.remove();
    };
  }, [router]);

  useEffect(() => {
    if (!ready || !notificationsSupported) return;
    run(async () => {
      await cancelByPrefix('sofra-plan-');
      if ((await getPermission()) !== 'granted') return;
      const list = notificationPlan({ settings: notify, recipes, plan, pantry, people: prefs.people, peopleByDay: mealPeople, prepDone, allergies: prefs.allergies });
      for (const item of list) await scheduleNotification(item);
    });
  }, [ready, notify, plan, pantry, prefs.people, prefs.allergies, mealPeople, prepDone, recipes, wake]);

  // Yalnız bu oturumda kurulup kaldırılanlar iptal edilir: uygulama kapanıp açılırsa bekleyen alarm yine çalsın.
  useEffect(() => {
    if (!ready || !notificationsSupported) return;
    const items = notify.timer ? timers.flatMap((timer) => timerNotification(timer, recipeById(timer.recipeId)?.title) ?? []) : [];
    const ids = items.map((item) => item.id);
    const gone = armed.current.filter((id) => !ids.includes(id));
    armed.current = ids;
    run(async () => {
      for (const id of gone) await cancelNotification(id);
      if (!items.length || (await getPermission()) !== 'granted') return;
      for (const item of items) await scheduleNotification(item);
    });
  }, [ready, notify.timer, timers]);

  return null;
}
