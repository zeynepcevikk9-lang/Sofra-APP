// Sofra tasarım belirteçleri: beyaza yakın zemin, tek ana renk (yaprak yeşili), tek vurgu (domates), gerisi nötr.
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
  brand: string; // yaprak yeşili
  brandDark: string;
  brandInk: string; // brand / accentInk / plum dolgu üstündeki yazı
  brandSoft: string; // bilgi kartı / sekme zemini
  brandBorder: string;
  chipBorder: string;
  chipText: string;
  accent: string; // domates, yalnız süs: üstüne/içine yazı gelmez
  accentInk: string; // domates renkli yazı ve dolgu düğme
  accentSoft: string;
  danger: string;
  ok: string;
  shadow: string;
  navActive: string;
  navInactive: string;
  navBg: string;
  scrim: string; // alt pencerenin arkası
};

export const light: Palette = {
  bg: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceAlt: '#F3F3F1',
  ink: '#1B1B19',
  inkMuted: '#5E5D58',
  subtitle: '#5E5D58',
  eyebrow: '#5E5D58',
  line: '#E7E6E2',
  brand: '#1D5C3D',
  brandDark: '#14422C',
  brandInk: '#FFFFFF',
  brandSoft: '#EEF3F0',
  brandBorder: '#D5E2DA',
  chipBorder: '#DEDDD8',
  chipText: '#1B1B19',
  accent: '#C8452C',
  accentInk: '#B03A22',
  accentSoft: '#FBEFEC',
  danger: '#A52A1C',
  ok: '#1D5C3D',
  shadow: '#000000',
  navActive: '#1D5C3D',
  navInactive: '#5E5D58',
  navBg: '#FFFFFF',
  scrim: 'rgba(20,20,18,0.45)',
};

export const dark: Palette = {
  bg: '#121211',
  surface: '#1B1B19',
  surfaceAlt: '#262623',
  ink: '#F3F2EE',
  inkMuted: '#B3B1AA',
  subtitle: '#B3B1AA',
  eyebrow: '#B3B1AA',
  line: '#32312D',
  brand: '#8FCBA8',
  brandDark: '#B5DEC6',
  brandInk: '#0F1F17',
  brandSoft: '#1D2A23',
  brandBorder: '#2F473A',
  chipBorder: '#3A3934',
  chipText: '#F3F2EE',
  accent: '#F27A5E',
  accentInk: '#FF9F85',
  accentSoft: '#35211C',
  danger: '#FF9A8C',
  ok: '#8FCBA8',
  shadow: '#000000',
  navActive: '#8FCBA8',
  navInactive: '#A5A39C',
  navBg: '#121211',
  scrim: 'rgba(0,0,0,0.65)',
};

/** Fotoğraf üstündeki yazılar iki temada da aynı: beyaz, arkasında koyu geçiş. */
export const onPhoto = '#FFFFFF';
export const onPhotoSoft = '#EDEBE6';
export const shade = (alpha: number) => `rgba(16,14,12,${alpha})`;

export const font = {
  display: 'Fraunces_600SemiBold',
  displayBold: 'Fraunces_700Bold',
  regular: 'DMSans_400Regular',
  medium: 'DMSans_500Medium',
  semi: 'DMSans_600SemiBold',
  bold: 'DMSans_700Bold',
  heavy: 'DMSans_800ExtraBold',
} as const;

export const radius = { sm: 8, md: 10, lg: 12, xl: 16, pill: 999 } as const;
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
