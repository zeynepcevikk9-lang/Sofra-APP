import { DMSans_400Regular, DMSans_500Medium, DMSans_600SemiBold, DMSans_700Bold, DMSans_800ExtraBold } from '@expo-google-fonts/dm-sans';
import { Fraunces_600SemiBold, Fraunces_700Bold } from '@expo-google-fonts/fraunces';
import { Ionicons } from '@expo/vector-icons';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { NotificationSync } from '@/src/components/NotificationSync';
import { TimerPill } from '@/src/components/TimerPill';
import { AccountProvider } from '@/src/state/account';
import { StoreProvider, useStore } from '@/src/state/store';
import { TimersProvider } from '@/src/state/timers';
import { ThemeProvider } from '@/src/theme/ThemeContext';
import { dark, light, useScheme } from '@/src/theme/tokens';

export { ErrorBoundary } from 'expo-router';

SplashScreen.preventAutoHideAsync().catch(() => {});

function Shell() {
  const scheme = useScheme();
  const { ready } = useStore();
  const p = scheme === 'dark' ? dark : light;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  useEffect(() => {
    if (Platform.OS === 'web') document.body.style.backgroundColor = p.bg;
  }, [p.bg]);

  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ contentStyle: { backgroundColor: p.bg }, headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="hosgeldin" options={{ gestureEnabled: false, animation: 'fade' }} />
        <Stack.Screen name="pisir" options={{ gestureEnabled: false, animation: 'slide_from_bottom' }} />
      </Stack>
      <TimerPill />
      <NotificationSync />
    </>
  );
}

export default function RootLayout() {
  const [loaded, error] = useFonts({
    Fraunces_600SemiBold,
    Fraunces_700Bold,
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_600SemiBold,
    DMSans_700Bold,
    DMSans_800ExtraBold,
    ...Ionicons.font, // simgeler de statik HTML'e girsin; yoksa hydration sırasında uyuşmazlık çıkar
  });

  // Web'de beklenmez: HTML yazılarla önceden üretilir, burada boş dönmek hydration'ı bozar (React #418).
  if (Platform.OS !== 'web' && !loaded && !error) return null;

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <StoreProvider>
          <AccountProvider>
            <TimersProvider>
              <Shell />
            </TimersProvider>
          </AccountProvider>
        </StoreProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
