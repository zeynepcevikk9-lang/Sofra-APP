import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { todayKey } from '@/src/lib/dates';

/** Bugünün anahtarı; uygulama gece yarısından sonra yeniden öne gelince güncellenir. Yalnız `store.ready` iken çizime kat. */
export function useToday(): string {
  const [today, setToday] = useState(todayKey);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => state === 'active' && setToday(todayKey()));
    return () => sub.remove();
  }, []);
  return today;
}
