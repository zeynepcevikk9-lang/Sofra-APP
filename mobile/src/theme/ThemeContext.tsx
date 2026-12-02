import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useEffect, useMemo, useState } from 'react';

export type ThemePref = 'system' | 'light' | 'dark';
type Ctx = { pref: ThemePref; setPref: (p: ThemePref) => void };

export const ThemeContext = createContext<Ctx | null>(null);
const KEY = 'sofra.theme.v1';

/** Tema tercihi (Sistem / Açık / Koyu). Yalnızca cihazda saklanır. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [pref, setPrefState] = useState<ThemePref>('system');

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => {
        if (v === 'light' || v === 'dark' || v === 'system') setPrefState(v);
      })
      .catch(() => {});
  }, []);

  const value = useMemo<Ctx>(
    () => ({
      pref,
      setPref: (p) => {
        setPrefState(p);
        AsyncStorage.setItem(KEY, p).catch(() => {});
      },
    }),
    [pref],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
