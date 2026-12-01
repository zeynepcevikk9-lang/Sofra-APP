// Sofra tasarım belirteçleri — ESKİ prototipten (outputs/sofra-motoru-home-v43.html) taşındı:
// yumuşak adaçayı + krem + kil, Fraunces başlık + DM Sans metin.
// Fit ekranına mavi/mor tema geri getirilmez (bkz. SOFRA-HANDOFF.md).
import { useContext } from 'react';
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
  accent: string; // kil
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
};

export const light: Palette = {
  bg: '#FAF8F4',
  surface: '#FFFEFA',
  surfaceAlt: '#F3F5F0',
  ink: '#28312B',
  inkMuted: '#7C827B',
  subtitle: '#777E76',
  eyebrow: '#839083',
  line: '#EAE8E1',
  brand: '#607B65',
  brandDark: '#395B42',
  brandInk: '#FFFFFF',
  brandSoft: '#EEF4EB',
  brandBorder: '#E0EADE',
  chipBorder: '#E4E8DF',
  chipText: '#5C7261',
  accent: '#D48C75',
  accentSoft: '#FFF1EB',
  danger: '#B3402F',
  ok: '#4F7D59',
  shadow: '#443E31',
  navActive: '#536F58',
  navInactive: '#9A9F96',
  navBg: 'rgba(255,254,250,0.93)',
  heroA: '#6B4A3B',
  heroB: '#BA7654',
  heroC: '#D19C6A',
};

export const dark: Palette = {
  bg: '#171D19',
  surface: '#242D27',
  surfaceAlt: '#1D261F',
  ink: '#F5F1E9',
  inkMuted: '#B4C0B6',
  subtitle: '#B4C0B6',
  eyebrow: '#8FA095',
  line: '#3A493F',
  brand: '#87A88C',
  brandDark: '#C6DCC8',
  brandInk: '#10201A',
  brandSoft: '#304237',
  brandBorder: '#3A493F',
  chipBorder: '#3A493F',
  chipText: '#C6DCC8',
  accent: '#D4947D',
  accentSoft: '#3B2A22',
  danger: '#E4786A',
  ok: '#7CCBA0',
  shadow: '#000000',
  navActive: '#C6DCC8',
  navInactive: '#7F8C83',
  navBg: 'rgba(36,45,39,0.95)',
  heroA: '#4A3328',
  heroB: '#8C5A40',
  heroC: '#A87B52',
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

export function useScheme(): 'light' | 'dark' {
  const system = useColorScheme();
  const ctx = useContext(ThemeContext);
  const pref = ctx?.pref ?? 'system';
  return pref === 'system' ? (system === 'dark' ? 'dark' : 'light') : pref;
}

export function usePalette(): Palette {
  return useScheme() === 'dark' ? dark : light;
}
