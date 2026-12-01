// Sofra tasarım belirteçleri — sıcak krem + derin adaçayı + kil/terracotta.
// Fit ekranına mavi/mor tema geri getirilmez (bkz. SOFRA-HANDOFF.md).
import { useColorScheme } from 'react-native';

export type Palette = {
  bg: string;
  surface: string;
  surfaceAlt: string;
  ink: string;
  inkMuted: string;
  line: string;
  brand: string;
  brandInk: string;
  brandSoft: string;
  accent: string;
  accentSoft: string;
  butter: string;
  danger: string;
  ok: string;
  shadow: string;
};

export const light: Palette = {
  bg: '#F6F1E6',
  surface: '#FFFDF8',
  surfaceAlt: '#EFE8D8',
  ink: '#1E2A24',
  inkMuted: '#5E6A62',
  line: '#E3DAC6',
  brand: '#1F4A3A',
  brandInk: '#FFFFFF',
  brandSoft: '#DCE8DF',
  accent: '#D9693F',
  accentSoft: '#F8DDD0',
  butter: '#F3C95C',
  danger: '#B3402F',
  ok: '#2E7D5B',
  shadow: '#3A2E12',
};

export const dark: Palette = {
  bg: '#131C18',
  surface: '#1C2823',
  surfaceAlt: '#25342D',
  ink: '#F2EDE0',
  inkMuted: '#A5B2A9',
  line: '#2F3F37',
  brand: '#8FC7A8',
  brandInk: '#10201A',
  brandSoft: '#23372D',
  accent: '#F08A63',
  accentSoft: '#3B2A22',
  butter: '#F3C95C',
  danger: '#E4786A',
  ok: '#7CCBA0',
  shadow: '#000000',
};

export const font = {
  display: 'Fraunces_700Bold',
  displaySemi: 'Fraunces_600SemiBold',
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semi: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
} as const;

export const radius = { sm: 10, md: 16, lg: 24, xl: 32, pill: 999 } as const;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export function usePalette(): Palette {
  return useColorScheme() === 'dark' ? dark : light;
}
