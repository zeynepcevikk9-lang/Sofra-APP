import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { Field, TextButton } from '@/src/components/parts';
import { Sheet } from '@/src/components/Sheet';
import { Button, Chip, T } from '@/src/components/ui';
import { useStore } from '@/src/state/store';

/** Tarifler ekranında koleksiyon seçimi; seçili listenin adı değiştirilebilir, silinebilir. */
export function CollectionBar({ selected, onSelect }: { selected: string | null; onSelect: (id: string | null) => void }) {
  const s = useStore();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const current = s.collections.find((c) => c.id === selected);
  if (!s.collections.length) return null;
  return (
    <View style={{ marginTop: 8 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
        {s.collections.map((c) => (
          <Chip key={c.id} icon="albums-outline" label={c.name} selected={c.id === selected} onPress={() => onSelect(c.id === selected ? null : c.id)} />
        ))}
      </ScrollView>
      {current ? (
        <TextButton
          icon="create-outline"
          label={`“${current.name}” listesini düzenle`}
          onPress={() => {
            setName(current.name);
            setEditing(true);
          }}
        />
      ) : null}
      <Sheet visible={editing && !!current} onClose={() => setEditing(false)} title="Listeyi düzenle">
        <View style={{ gap: 12 }}>
          <Field label="Liste adı" value={name} onChangeText={setName} maxLength={30} />
          <Button
            label="Adı kaydet"
            disabled={!name.trim()}
            onPress={() => {
              s.renameCollection(current!.id, name);
              setEditing(false);
            }}
          />
          <TextButton
            icon="trash-outline"
            tone="danger"
            label="Listeyi sil"
            onPress={() => {
              setEditing(false);
              s.removeCollection(current!.id);
              onSelect(null);
            }}
          />
          <T v="small" muted>
            Liste silinince tariflerin silinmez.
          </T>
        </View>
      </Sheet>
    </View>
  );
}
