// Sofra tasarım belirteçleri: yumuşak adaçayı + krem + kil, Fraunces başlık + DM Sans metin.
// Yazı renkleri (ink*, subtitle, eyebrow, brand, accentInk, danger, chipText) kendi zeminlerinde en az 4.5:1.
import { useContext, useSyncExternalStore } from 'react';
import { useColorScheme } from 'react-native';

import { ThemeContext } from '@/src/theme/ThemeContext';

export type Palette = {
  bg: string;
  surface: string; // kart / "paper"
  surfaceAlt: string; // chip zemini
  ink: string;
  inkMuted: string;
  subtitle: string;
  eyebrow: string;
  line: string;
  brand: string; // adaçayı
  brandDark: string;
  brandInk: string; // brand üstündeki yazı
  brandSoft: string; // bilgi kartı / sekme zemini
  brandBorder: string;
  chipBorder: string;
  chipText: string;
  accent: string; // kil, yalnız süs: üstüne/içine yazı gelmez
  accentInk: string; // kil renkli yazı ve dolgu düğme
  accentSoft: string;
  danger: string;
  ok: string;
  shadow: string;
  navActive: string;
  navInactive: string;
  navBg: string;
  heroA: string;
  heroB: string;
  heroC: string;
  scrim: string; // alt pencerenin arkası
};

export const light: Palette = {
  bg: '#FAF8F4',
  surface: '#FFFEFA',
  surfaceAlt: '#F3F5F0',
  ink: '#28312B',
  inkMuted: '#666D66',
  subtitle: '#5F665F',
  eyebrow: '#5F7263',
  line: '#EAE8E1',
  brand: '#587260',
  brandDark: '#395B42',
  brandInk: '#FFFFFF',
  brandSoft: '#EEF4EB',
  brandBorder: '#E0EADE',
  chipBorder: '#E4E8DF',
  chipText: '#4F6655',
  accent: '#D48C75',
  accentInk: '#9C5540',
  accentSoft: '#FAECE2',
  danger: '#B3402F',
  ok: '#4F7D59',
  shadow: '#443E31',
  navActive: '#536F58',
  navInactive: '#6B716A',
  navBg: '#FFFEFA',
  heroA: '#6B4A3B',
  heroB: '#BA7654',
  heroC: '#D19C6A',
  scrim: 'rgba(40,49,43,0.45)',
};

export const dark: Palette = {
  bg: '#171D19',
  surface: '#242D27',
  surfaceAlt: '#1D261F',
  ink: '#F5F1E9',
  inkMuted: '#B4C0B6',
  subtitle: '#B4C0B6',
  eyebrow: '#9FB0A4',
  line: '#3A493F',
  brand: '#9DBCA1',
  brandDark: '#C6DCC8',
  brandInk: '#10201A',
  brandSoft: '#304237',
  brandBorder: '#3A493F',
  chipBorder: '#3A493F',
  chipText: '#C6DCC8',
  accent: '#D4947D',
  accentInk: '#E0A48F',
  accentSoft: '#3B2A22',
  danger: '#EE8C7F',
  ok: '#7CCBA0',
  shadow: '#000000',
  navActive: '#C6DCC8',
  navInactive: '#9FB0A4',
  navBg: '#1D261F',
  heroA: '#4A3328',
  heroB: '#8C5A40',
  heroC: '#A87B52',
  scrim: 'rgba(0,0,0,0.62)',
};

export const font = {
  display: 'Fraunces_600SemiBold',
  displayBold: 'Fraunces_700Bold',
  regular: 'DMSans_400Regular',
  medium: 'DMSans_500Medium',
  semi: 'DMSans_600SemiBold',
  bold: 'DMSans_700Bold',
  heavy: 'DMSans_800ExtraBold',
} as const;

export const radius = { sm: 10, md: 14, lg: 18, xl: 21, pill: 999 } as const;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

const never = () => () => {};
/** Statik HTML açık temayla üretilir; ilk çizim onunla aynı olsun diye tarayıcıda hydration bitene kadar false. Telefonda hep true. */
export const useHydrated = () => useSyncExternalStore(never, () => true, () => false);

export function useScheme(): 'light' | 'dark' {
  const system = useColorScheme();
  const ctx = useContext(ThemeContext);
  const hydrated = useHydrated();
  const pref = ctx?.pref ?? 'system';
  if (!hydrated) return 'light';
  return pref === 'system' ? (system === 'dark' ? 'dark' : 'light') : pref;
}

export function usePalette(): Palette {
  return useScheme() === 'dark' ? dark : light;
}
