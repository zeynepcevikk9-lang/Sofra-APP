import { useState } from 'react';
import { View } from 'react-native';

import { Field } from '@/src/components/parts';
import { Button, Chip, T } from '@/src/components/ui';
import { useStore } from '@/src/state/store';

/** Tarifi kullanıcının listelerine ekler ya da çıkarır; yeni liste kurar. */
export function CollectionPicker({ recipeId }: { recipeId: string }) {
  const s = useStore();
  const [name, setName] = useState('');
  const create = () => {
    if (s.addCollection(name, recipeId)) setName('');
  };
  return (
    <View style={{ gap: 14 }}>
      {s.collections.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {s.collections.map((c) => (
            <Chip key={c.id} label={c.name} selected={c.recipeIds.includes(recipeId)} onPress={() => s.toggleInCollection(c.id, recipeId)} />
          ))}
        </View>
      ) : (
        <T muted>Henüz listen yok. “Ramazan” ya da “Misafirlik” gibi bir ad ver.</T>
      )}
      <Field label="Yeni liste adı" value={name} onChangeText={setName} maxLength={30} returnKeyType="done" onSubmitEditing={create} />
      <Button label="Listeyi kur ve ekle" kind="soft" disabled={!name.trim()} onPress={create} />
    </View>
  );
}
