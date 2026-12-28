/**
 * Kendi tariflerinin fotoğrafları. Ana kayıttan ayrı anahtarlarda durur: yer dolarsa yalnız fotoğraf
 * yazılamaz, tarifler etkilenmez. Yedeğe ve dışa aktarmaya girmez, cihazdan çıkmaz.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useSyncExternalStore } from 'react';

import { isOwnId } from '@/src/engine';
import { dropPhoto, keepPhoto, photoUri } from '@/src/lib/photoFile';

const key = (id: string) => `sofra.photo.${id}`;
const cache = new Map<string, string | null>(); // null: fotoğraf yok
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
const publish = (id: string, stored: string | null) => {
  cache.set(id, stored);
  listeners.forEach((listener) => listener());
};

export function useOwnPhoto(id: string): string | null {
  const own = isOwnId(id);
  const stored = useSyncExternalStore(subscribe, () => (own ? cache.get(id) : null), () => null);
  useEffect(() => {
    if (own && !cache.has(id)) {
      AsyncStorage.getItem(key(id))
        .then((value) => !cache.has(id) && publish(id, value))
        .catch(() => {});
    }
  }, [own, id, stored]);
  return stored ? photoUri(stored) : null;
}

/** `uri` null ise fotoğraf silinir. Yazılamazsa hata fırlatır; eski fotoğraf kalır. */
export async function setOwnPhoto(id: string, uri: string | null): Promise<void> {
  const old = await AsyncStorage.getItem(key(id));
  const next = uri ? await keepPhoto(uri, id) : null;
  if (next) await AsyncStorage.setItem(key(id), next);
  else await AsyncStorage.removeItem(key(id));
  if (old && old !== next) dropPhoto(old);
  publish(id, next);
}

/** "Her şeyi sil" için. */
export async function clearOwnPhotos(): Promise<void> {
  const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith('sofra.photo.'));
  for (const k of keys) await setOwnPhoto(k.slice('sofra.photo.'.length), null);
  cache.clear();
}
