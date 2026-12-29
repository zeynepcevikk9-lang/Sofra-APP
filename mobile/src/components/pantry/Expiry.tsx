import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Field } from '@/src/components/parts';
import { QtyEditor } from '@/src/components/QtyEditor';
import { Button, Chip, IconButton, SwitchRow, T } from '@/src/components/ui';
import { fromKey } from '@/src/lib/dates';
import { getPermission, notificationsSupported, requestPermission } from '@/src/lib/notify';
import { expiryText, inDays, parseDate } from '@/src/lib/pantry';
import { capitalize } from '@/src/lib/recipes';
import { useStore } from '@/src/state/store';
import { font, radius, usePalette } from '@/src/theme/tokens';

const EXPIRY = [
  { label: 'Bugün', days: 0 },
  { label: 'Yarın', days: 1 },
  { label: '3 gün', days: 3 },
  { label: '1 hafta', days: 7 },
  { label: '2 hafta', days: 14 },
  { label: '1 ay', days: 30 },
];

/** Son kullanma tarihi: hazır seçenekler ya da elle gün.ay.yıl. */
export function ExpiryPicker({ value, onChange }: { value: string; onChange: (expiry: string) => void }) {
  const [typing, setTyping] = useState(false);
  const [date, setDate] = useState('');
  const parsed = parseDate(date);
  const custom = !!value && !EXPIRY.some((choice) => inDays(choice.days) === value);
  const pick = (expiry: string) => {
    setTyping(false);
    setDate('');
    onChange(expiry);
  };
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {EXPIRY.map((choice) => (
          <Chip key={choice.label} label={choice.label} selected={value === inDays(choice.days)} onPress={() => pick(value === inDays(choice.days) ? '' : inDays(choice.days))} />
        ))}
        <Chip label={custom ? fromKey(value).toLocaleDateString('tr-TR') : 'Tarih gir'} icon="calendar-outline" selected={custom || typing} onPress={() => setTyping(!typing)} />
        {value ? <Chip label="Tarihi kaldır" icon="close" onPress={() => pick('')} /> : null}
      </View>
      {typing ? (
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
          <Field accessibilityLabel="Son kullanma tarihi" value={date} onChangeText={setDate} placeholder="15.01.2027" keyboardType="numbers-and-punctuation" hint={date.length > 4 && !parsed ? 'Gün.ay.yıl olarak yaz' : undefined} onSubmitEditing={() => parsed && pick(parsed)} style={{ flex: 1 }} />
          <Button label="Kaydet" kind="soft" disabled={!parsed} onPress={() => parsed && pick(parsed)} />
        </View>
      ) : null}
    </View>
  );
}

/** Tarih girildiği anda mevcut "son kullanma" bildirimini önerir. Yalnız telefonda. */
export function ExpiryOffer() {
  const { notify, setNotify } = useStore();
  const [granted, setGranted] = useState(false);
  const [refused, setRefused] = useState(false);
  useEffect(() => {
    if (notificationsSupported) getPermission().then((permission) => setGranted(permission === 'granted'), () => {});
  }, []);
  if (!notificationsSupported) return null;
  const toggle = async (on: boolean) => {
    if (on) {
      const ok = await requestPermission().catch(() => false);
      setGranted(ok);
      setRefused(!ok);
      if (!ok) return;
    }
    setNotify({ expiry: on });
  };
  return (
    <View>
      <SwitchRow title="Bir gün önce haber ver" sub="Son kullanma tarihinden önceki gün, 10:00’da." value={notify.expiry && granted} onChange={(on) => void toggle(on)} />
      {refused ? <T v="small">Telefonun bildirimlere izin vermiyor; ayarlardan açabilirsin.</T> : null}
    </View>
  );
}

/** Yeni eklenen ürüne hemen miktar ve tarih yazma kartı; ikisi de isteğe bağlı. */
export function DatePrompt({ name, onClose }: { name: string | null; onClose: () => void }) {
  const p = usePalette();
  const s = useStore();
  const item = s.pantry.find((entry) => entry.name === name);
  if (!item) return null;
  return (
    <View style={{ gap: 10, padding: 14, borderRadius: radius.xl, backgroundColor: p.surface, borderWidth: 1, borderColor: p.line }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <T style={{ fontFamily: font.semi }}>{`${capitalize(item.name)}: ne kadar var?`}</T>
          <T v="small" muted>
            İsteğe bağlı.
          </T>
        </View>
        <IconButton icon="close" label="Ürün kartını kapat" onPress={onClose} />
      </View>
      <QtyEditor key={`q${item.id}`} name={item.name} value={item.quantity} onChange={(quantity) => s.updatePantry(item.id, { quantity })} />
      <T style={{ fontFamily: font.semi }}>Son kullanma tarihi</T>
      <T v="small" muted>
        {item.expiry ? expiryText(item.expiry) : 'İstersen yaz; yaklaşınca hatırlatırız.'}
      </T>
      <ExpiryPicker key={item.id} value={item.expiry} onChange={(expiry) => s.updatePantry(item.id, { expiry })} />
      {item.expiry ? <ExpiryOffer /> : null}
      {item.expiry || item.quantity ? <Button label="Tamam" kind="soft" onPress={onClose} /> : null}
    </View>
  );
}
