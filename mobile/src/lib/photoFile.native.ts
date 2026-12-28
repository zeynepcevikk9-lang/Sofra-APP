import { File, Paths } from 'expo-file-system';

/** Telefon: fotoğraf uygulamanın belge klasörüne kopyalanır; yalnız dosya adı saklanır (klasör yolu güncellemede değişebilir). */
export async function keepPhoto(uri: string, id: string): Promise<string> {
  const name = `${id}-${Date.now()}.jpg`;
  await new File(uri).copy(new File(Paths.document, name));
  return name;
}

export const photoUri = (stored: string) => new File(Paths.document, stored).uri;

export function dropPhoto(stored: string) {
  try {
    new File(Paths.document, stored).delete();
  } catch {
    // zaten yok
  }
}
