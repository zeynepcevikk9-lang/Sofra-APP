// Sofra tasarım belirteçleri: sıcak krem zemin, yaprak yeşili, domates, safran, patlıcan moru; Fraunces başlık + DM Sans metin.
// Yazı renkleri (ink*, subtitle, eyebrow, brand, accentInk, saffronInk, plum, danger, chipText) kendi zeminlerinde en az 4.5:1.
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
  saffron: string; // dolgu; üstüne yalnız saffronOn gelir
  saffronOn: string;
  saffronInk: string; // safran renkli yazı
  saffronSoft: string;
  plum: string; // patlıcan moru: yazı ve dolgu
  plumSoft: string;
  danger: string;
  ok: string;
  shadow: string;
  navActive: string;
  navInactive: string;
  navBg: string;
  scrim: string; // alt pencerenin arkası
};

export const light: Palette = {
  bg: '#FFF6E8',
  surface: '#FFFDF8',
  surfaceAlt: '#F9EBD6',
  ink: '#2B2017',
  inkMuted: '#6B5848',
  subtitle: '#655243',
  eyebrow: '#1F6B41',
  line: '#EFE0C8',
  brand: '#1F6B41',
  brandDark: '#14492C',
  brandInk: '#FFFFFF',
  brandSoft: '#E3F0D8',
  brandBorder: '#C9E0BA',
  chipBorder: '#EAD7BA',
  chipText: '#37521F',
  accent: '#E4573B',
  accentInk: '#B5371F',
  accentSoft: '#FCE2D6',
  saffron: '#F4B53F',
  saffronOn: '#2B2017',
  saffronInk: '#7D5100',
  saffronSoft: '#FDEBC0',
  plum: '#672E5C',
  plumSoft: '#F3E0ED',
  danger: '#AD2E1F',
  ok: '#2C7A45',
  shadow: '#4A3522',
  navActive: '#1F6B41',
  navInactive: '#6B5848',
  navBg: '#FFFDF8',
  scrim: 'rgba(43,32,23,0.45)',
};

export const dark: Palette = {
  bg: '#1A1410',
  surface: '#2A211A',
  surfaceAlt: '#332820',
  ink: '#FBF1E0',
  inkMuted: '#CDBBA6',
  subtitle: '#CDBBA6',
  eyebrow: '#8FD3A0',
  line: '#46372B',
  brand: '#8FD3A0',
  brandDark: '#BFE8C6',
  brandInk: '#122116',
  brandSoft: '#22392A',
  brandBorder: '#35533C',
  chipBorder: '#4A3B2F',
  chipText: '#DCE9C4',
  accent: '#F27A5E',
  accentInk: '#FF9F85',
  accentSoft: '#46241B',
  saffron: '#F4B53F',
  saffronOn: '#2B2017',
  saffronInk: '#F7C766',
  saffronSoft: '#43330F',
  plum: '#E2A8D4',
  plumSoft: '#412439',
  danger: '#FF9A8C',
  ok: '#8FD3A0',
  shadow: '#000000',
  navActive: '#8FD3A0',
  navInactive: '#C2AF9A',
  navBg: '#231B15',
  scrim: 'rgba(0,0,0,0.62)',
};

/** Fotoğraf üstündeki yazılar iki temada da aynı: sıcak krem ve safran, arkasında koyu kestane geçiş. */
export const onPhoto = '#FFF8EC';
export const onPhotoSoft = '#F6E8D2';
export const onPhotoAccent = '#FFD27A';
export const shade = (alpha: number) => `rgba(33,18,10,${alpha})`;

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
