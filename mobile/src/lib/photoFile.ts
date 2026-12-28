/** Web: seçilen fotoğraf küçültülüp veri adresi olarak saklanır (tarayıcı deposu dar). */
export async function keepPhoto(uri: string, _id: string): Promise<string> {
  const image = new window.Image();
  image.src = uri;
  await image.decode();
  const scale = Math.min(1, 900 / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#fff'; // saydam görseller JPEG'de siyaha dönmesin
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.7);
}

export const photoUri = (stored: string) => stored;
export function dropPhoto(_stored: string) {}
