/**
 * İsteğe bağlı Google girişi ve bulut yedeği (Supabase). Yalnız iki ortam değişkeniyle açılır;
 * tanımlı değilse hiçbir ağ isteği yapılmaz. Kurulum: docs/google-giris-kurulum.md
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SupabaseClient } from '@supabase/supabase-js';
import { makeRedirectUri } from 'expo-auth-session';
import * as Crypto from 'expo-crypto';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';

// Expo yalnız bu biçimdeki (tam adıyla yazılan) erişimleri derlemeye gömer.
const URL_ = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';
export const cloudConfigured = !!(URL_ && KEY);

/** Telefonda `crypto.subtle` yoktur; PKCE'nin S256 ile çalışması için expo-crypto bağlanır. */
function polyfillCrypto() {
  if (Platform.OS === 'web') return;
  const g = globalThis as any;
  g.crypto ??= {};
  g.crypto.getRandomValues ??= Crypto.getRandomValues;
  g.crypto.subtle ??= { digest: (_algorithm: string, data: BufferSource) => Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256, data) };
}

let client: Promise<SupabaseClient> | null = null;
export function getClient(): Promise<SupabaseClient> {
  client ??= import('@supabase/supabase-js').then(({ createClient }) => {
    polyfillCrypto();
    return createClient(URL_, KEY, {
      auth: { storage: AsyncStorage, storageKey: 'sofra.auth', flowType: 'pkce', autoRefreshToken: true, persistSession: true, detectSessionInUrl: Platform.OS === 'web' },
    });
  });
  return client;
}

/** Web'de sayfa Google'a gider ve geri döner; telefonda uygulama içi tarayıcı açılır. */
export async function signInWithGoogle(): Promise<void> {
  const supabase = await getClient();
  const web = Platform.OS === 'web';
  const redirectTo = web ? `${window.location.origin}/profil` : makeRedirectUri({ scheme: 'sofra', path: 'profil' });
  const { data, error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo, skipBrowserRedirect: !web } });
  if (error) throw error;
  if (web) return;
  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type !== 'success') return; // kullanıcı vazgeçti
  const code = new URL(result.url).searchParams.get('code');
  if (!code) throw new Error('Giriş yanıtı eksik');
  const exchange = await supabase.auth.exchangeCodeForSession(code);
  if (exchange.error) throw exchange.error;
}
