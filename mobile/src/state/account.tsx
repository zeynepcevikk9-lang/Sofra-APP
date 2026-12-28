import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useContext, useEffect, useRef, useState } from 'react';

import { backupAction } from '@/src/engine';
import { cloudConfigured, getClient, signInWithGoogle } from '@/src/lib/cloud';
import { AppState, EMPTY_STATE, useStore } from '@/src/state/store';

export type AccountUser = { id: string; email: string; name: string; avatarUrl: string };
// `data`: en son eşitlenen içerik; değişmediyse yeniden yüklenmez (öteki cihaz boşuna uyarı görmesin).
type Meta = { userId: string; stamp: string | null; data?: string; paused?: boolean };
type Account = {
  configured: boolean;
  user: AccountUser | null;
  busy: boolean;
  /** Son yedeğin zamanı (ISO); yedek yoksa null. */
  stamp: string | null;
  /** Buluttaki ve cihazdaki veri farklı olabilir: kullanıcı seçene kadar hiçbiri ezilmez. */
  conflict: boolean;
  /** Yedek silindi: kullanıcı yeniden "Yedekle" demeden otomatik yedek yok. */
  paused: boolean;
  message: string | null;
  signIn: () => void;
  signOut: () => Promise<void>;
  backupNow: () => void;
  restoreNow: () => void;
  deleteBackup: () => void;
  deleteAccount: () => void;
};

const META = 'sofra.cloud';
const TABLE = 'user_state';
const Ctx = createContext<Account | null>(null);

/** Buluta giden alanlar: bildirim ayarları ve son bakılanlar cihaza özeldir. */
const snapshot = (s: AppState) => Object.fromEntries((Object.keys(EMPTY_STATE) as (keyof AppState)[]).filter((key) => key !== 'notify' && key !== 'recent').map((key) => [key, s[key]])) as Omit<AppState, 'notify' | 'recent'>;

const readMeta = async (): Promise<Meta | null> => {
  try {
    return JSON.parse((await AsyncStorage.getItem(META)) ?? 'null');
  } catch {
    return null;
  }
};
const writeMeta = (meta: Meta) => AsyncStorage.setItem(META, JSON.stringify(meta)).catch(() => {});

export function AccountProvider({ children }: { children: ReactNode }) {
  const store = useStore();
  const [user, setUser] = useState<AccountUser | null>(null);
  const [busy, setBusy] = useState(false);
  const [stamp, setStamp] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const [paused, setPaused] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const local = store.ready ? JSON.stringify(snapshot(store)) : '';
  const latest = useRef({ store, local });
  useEffect(() => {
    latest.current = { store, local };
  });
  const uploaded = useRef('');
  const queue = useRef(Promise.resolve());
  const adopt = useRef(false); // geri yüklenen içerik buluttakiyle aynıdır

  /** Bulut işleri sırayla yürür; hata kullanıcıya söylenir, uygulama çalışmaya devam eder. */
  const run = (job: () => Promise<void>, failure: string, visible = true) => {
    queue.current = queue.current.then(async () => {
      if (visible) {
        setBusy(true);
        setMessage(null);
      }
      try {
        await job();
      } catch {
        setMessage(failure);
      }
      if (visible) setBusy(false);
    });
    return queue.current;
  };

  useEffect(() => {
    if (!cloudConfigured) return;
    let stop = () => {};
    let gone = false;
    getClient()
      .then((supabase) => {
        if (gone) return;
        const { data } = supabase.auth.onAuthStateChange((_event, session) => {
          const u = session?.user;
          setUser(u ? { id: u.id, email: u.email ?? '', name: String(u.user_metadata?.full_name ?? u.user_metadata?.name ?? ''), avatarUrl: String(u.user_metadata?.avatar_url ?? '') } : null);
          if (!u) {
            setStamp(null);
            setConflict(false);
            setPaused(false);
            uploaded.current = '';
          }
        });
        stop = () => data.subscription.unsubscribe();
      })
      .catch(() => setMessage('Hesap hizmetine ulaşılamadı.'));
    return () => {
      gone = true;
      stop();
    };
  }, []);

  const upload = async (userId: string) => {
    const supabase = await getClient();
    const text = latest.current.local;
    const { data, error } = await supabase.from(TABLE).upsert({ user_id: userId, state: JSON.parse(text), updated_at: new Date().toISOString() }).select('updated_at').single();
    if (error) throw error;
    uploaded.current = text;
    setStamp(data.updated_at);
    setConflict(false);
    setPaused(false);
    await writeMeta({ userId, stamp: data.updated_at, data: text });
  };

  const restore = async (userId: string) => {
    const supabase = await getClient();
    const { data, error } = await supabase.from(TABLE).select('state, updated_at').eq('user_id', userId).single();
    if (error) throw error;
    adopt.current = true;
    latest.current.store.replaceState(data.state);
    setStamp(data.updated_at);
    setConflict(false);
    setPaused(false);
    await writeMeta({ userId, stamp: data.updated_at });
  };

  const reconcile = async (userId: string) => {
    const meta = await readMeta();
    const mine = meta?.userId === userId ? meta : null;
    if (mine?.paused) {
      setPaused(true);
      return;
    }
    const supabase = await getClient();
    const { data, error } = await supabase.from(TABLE).select('updated_at').eq('user_id', userId).maybeSingle();
    if (error) throw error;
    const remote = data?.updated_at ?? null;
    setStamp(remote);
    const action = backupAction({ local: JSON.parse(latest.current.local), remoteStamp: remote, lastStamp: mine?.stamp ?? null });
    if (action === 'upload' && mine?.data === latest.current.local) uploaded.current = latest.current.local;
    else if (action === 'upload') await upload(userId);
    else if (action === 'restore') await restore(userId);
    else if (action === 'paused') {
      setPaused(true);
      await writeMeta({ userId, stamp: null, paused: true });
    }
    setConflict(action === 'ask');
  };

  // Girişte bir kez eşitle; sonra her değişiklikten birkaç saniye sonra yedekle.
  const userId = user?.id;
  useEffect(() => {
    if (!userId || !local || conflict || local === uploaded.current) return;
    if (adopt.current) {
      adopt.current = false;
      uploaded.current = local;
      void readMeta().then((meta) => meta && writeMeta({ ...meta, data: local }));
      return;
    }
    const wait = setTimeout(() => run(() => reconcile(userId), 'Yedekleme yapılamadı. Bağlantını kontrol et; verilerin cihazda duruyor.', false), uploaded.current ? 4000 : 0);
    return () => clearTimeout(wait);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- bilerek yalnız bu tetikleyiciler
  }, [userId, local, conflict]);

  const signOut = () =>
    run(async () => {
      const supabase = await getClient();
      await supabase.auth.signOut({ scope: 'local' });
      await AsyncStorage.removeItem(META);
    }, 'Çıkış yapılamadı.');

  const value: Account = {
    configured: cloudConfigured,
    user,
    busy,
    stamp,
    conflict,
    paused,
    message,
    signIn: () => void run(signInWithGoogle, 'Google ile giriş yapılamadı. Uygulamayı girişsiz kullanmaya devam edebilirsin.'),
    signOut,
    backupNow: () => userId && void run(() => upload(userId), 'Yedeklenemedi. Bağlantını kontrol et.'),
    restoreNow: () => userId && void run(() => restore(userId), 'Yedek alınamadı. Cihazdaki verilerin değişmedi.'),
    deleteBackup: () =>
      userId &&
      void run(async () => {
        const supabase = await getClient();
        const { error } = await supabase.from(TABLE).delete().eq('user_id', userId);
        if (error) throw error;
        setStamp(null);
        setConflict(false);
        setPaused(true);
        await writeMeta({ userId, stamp: null, paused: true });
      }, 'Yedek silinemedi. Bağlantını kontrol et.'),
    deleteAccount: () =>
      void run(async () => {
        const supabase = await getClient();
        const { error } = await supabase.functions.invoke('delete-account', { method: 'POST' });
        if (error) throw error;
        await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
        await AsyncStorage.removeItem(META);
        setMessage('Hesabın ve buluttaki yedeğin silindi. Cihazdaki verilerin duruyor.');
      }, 'Hesap silinemedi; hesabın ve yedeğin duruyor. Biraz sonra yeniden dene.'),
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAccount(): Account {
  const value = useContext(Ctx);
  if (!value) throw new Error('AccountProvider eksik');
  return value;
}
