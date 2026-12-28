import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

type Recognition = {
  lang: string;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  start: () => void;
  abort: () => void;
};

const engine = (): (new () => Recognition) | null => {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};

/** Yalnız web'de ve tarayıcı destekliyorsa sesle yazma. Desteklenmiyorsa `available` false kalır. */
const never = () => () => {};

export function useSpeech(onText: (text: string) => void, onFail: (message: string) => void) {
  // İlk çizim statik HTML ile aynı olsun diye sunucu görüntüsü "yok"tur.
  const available = useSyncExternalStore(never, () => !!engine(), () => false);
  const [listening, setListening] = useState(false);
  const active = useRef<Recognition | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  const toggle = () => {
    if (active.current) return active.current.abort();
    const Speech = engine();
    if (!Speech) return;
    const recognition = new Speech();
    recognition.lang = 'tr-TR';
    recognition.interimResults = false;
    recognition.onresult = (event) => onText(Array.from(event.results, (result) => result[0].transcript).join(' '));
    recognition.onerror = (event) => {
      if (event.error !== 'aborted') onFail(event.error === 'not-allowed' ? 'Mikrofon izni verilmedi; yazarak ekleyebilirsin.' : 'Ses anlaşılamadı; yazarak ekleyebilirsin.');
    };
    recognition.onend = () => {
      active.current = null;
      setListening(false);
    };
    try {
      recognition.start();
      active.current = recognition;
      setListening(true);
    } catch {
      onFail('Mikrofon açılamadı; yazarak ekleyebilirsin.');
    }
  };
  return { available, listening, toggle };
}
