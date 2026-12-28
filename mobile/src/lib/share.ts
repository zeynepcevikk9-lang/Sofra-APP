import { Platform, Share } from 'react-native';

export type ShareResult = 'shared' | 'copied' | 'cancelled' | 'failed';

/** Metni paylaşır: telefonda paylaşım menüsü, web'de varsa tarayıcının menüsü, yoksa pano. */
export async function shareText(message: string, title: string): Promise<ShareResult> {
  if (Platform.OS !== 'web') {
    try {
      const result = await Share.share({ message, title });
      return result.action === Share.dismissedAction ? 'cancelled' : 'shared';
    } catch {
      return 'failed';
    }
  }
  try {
    if (typeof navigator.share === 'function') {
      await navigator.share({ title, text: message });
      return 'shared';
    }
  } catch (error) {
    if ((error as Error)?.name === 'AbortError') return 'cancelled';
  }
  try {
    await navigator.clipboard.writeText(message);
    return 'copied';
  } catch {
    return 'failed';
  }
}

export const shareFeedback = (result: ShareResult): string | null =>
  result === 'copied' ? 'Metin panoya kopyalandı.' : result === 'failed' ? 'Paylaşılamadı; cihazın buna izin vermedi.' : null;
