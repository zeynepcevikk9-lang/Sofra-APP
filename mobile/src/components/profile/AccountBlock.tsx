import { useState } from 'react';

import { TextButton } from '@/src/components/parts';
import { Sheet } from '@/src/components/Sheet';
import { Block } from '@/src/components/profile/Block';
import { Button, T } from '@/src/components/ui';
import { dateKey, fromKey, shortDate } from '@/src/lib/dates';
import { useAccount } from '@/src/state/account';

const when = (iso: string) => {
  const date = new Date(iso);
  const key = dateKey(date);
  const time = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  return `${shortDate(key)} ${fromKey(key).getFullYear()}, ${time}`;
};

const CONFIRM = {
  restore: { title: 'Yedek geri yüklensin mi?', text: 'Bu cihazdaki dolap, plan, liste, tarifler ve defter buluttaki yedekle değişir. Geri alınamaz.', ok: 'Yedeği bu cihaza getir' },
  backup: { title: 'Yedeğin üzerine yazılsın mı?', text: 'Buluttaki yedek bu cihazdaki verilerle değişir. Geri alınamaz.', ok: 'Bu cihazdakini yedekle' },
  data: { title: 'Buluttaki yedek silinsin mi?', text: 'Yalnız buluttaki kopya silinir. Cihazındaki veriler ve hesabın kalır; sen yeniden istemeden yedek alınmaz.', ok: 'Yedeği sil' },
  account: { title: 'Hesabın silinsin mi?', text: 'Sofra hesabın ve buluttaki yedeğin kalıcı olarak silinir. Cihazındaki veriler kalır. Google hesabına dokunulmaz.', ok: 'Hesabımı sil' },
};

/** Ortam değişkenleri tanımlı değilse hiç görünmez. */
export function AccountBlock() {
  const account = useAccount();
  const [confirm, setConfirm] = useState<keyof typeof CONFIRM | null>(null);
  if (!account.configured) return null;
  const { user, busy } = account;
  const act = () => {
    if (confirm === 'restore') account.restoreNow();
    if (confirm === 'backup') account.backupNow();
    if (confirm === 'data') account.deleteBackup();
    if (confirm === 'account') account.deleteAccount();
    setConfirm(null);
  };

  return (
    <Block title="Hesap">
      {user ? (
        <>
          <T muted>
            {user.email} ile giriş yaptın.{' '}
            {account.conflict
              ? 'Bulutta, bu cihazdakinden farklı olabilecek bir yedek var. Sen seçene kadar hiçbirine dokunmuyoruz.'
              : account.paused
                ? 'Otomatik yedek duraklatıldı.'
                : account.stamp
                  ? `Son yedek: ${when(account.stamp)}.`
                  : 'Henüz yedek yok.'}
          </T>
          <T v="small" muted>
            Yedekte dolap, plan, liste, fiyatlar, defter, kendi tariflerin (fotoğrafsız), koleksiyonların, tercihlerin, alerji seçimin ve Fit bilgilerin bulunur.
          </T>
          {account.stamp ? <Button label="Yedeği geri yükle" kind="ghost" disabled={busy} onPress={() => setConfirm('restore')} /> : null}
          <Button label={account.paused ? 'Yeniden yedekle' : 'Şimdi yedekle'} kind="soft" disabled={busy} onPress={() => (account.conflict ? setConfirm('backup') : account.backupNow())} />
          <TextButton icon="log-out-outline" label="Çıkış yap" onPress={account.signOut} />
          {account.stamp ? <TextButton icon="cloud-offline-outline" tone="danger" label="Buluttaki yedeğimi sil" onPress={() => setConfirm('data')} /> : null}
          <TextButton icon="person-remove-outline" tone="danger" label="Hesabımı sil" onPress={() => setConfirm('account')} />
        </>
      ) : (
        <>
          <T muted>Giriş yapmadan her şey çalışır. Girersen verilerin yedeklenir; telefon değişince geri alırsın.</T>
          <Button label="Google ile giriş yap" icon="logo-google" kind="ghost" disabled={busy} onPress={account.signIn} />
        </>
      )}
      {account.message ? (
        <T v="small" accessibilityLiveRegion="polite">
          {account.message}
        </T>
      ) : null}
      <Sheet visible={!!confirm} onClose={() => setConfirm(null)} title={confirm ? CONFIRM[confirm].title : ''}>
        {confirm ? (
          <>
            <T>{CONFIRM[confirm].text}</T>
            <Button label={CONFIRM[confirm].ok} kind="accent" onPress={act} style={{ marginTop: 20 }} />
            <Button label="Vazgeç" kind="ghost" onPress={() => setConfirm(null)} style={{ marginTop: 12 }} />
          </>
        ) : null}
      </Sheet>
    </Block>
  );
}
