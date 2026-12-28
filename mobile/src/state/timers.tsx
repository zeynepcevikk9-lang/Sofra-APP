import { createContext, ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, Vibration } from 'react-native';

import { recipeById } from '@/src/lib/recipes';

/** Zamanlayıcılar uygulama genelinde durur: tarayıcının Geri tuşu ya da başka ekrana geçiş onları silmez. */
export type Timer = { id: string; label: string; recipeId: string; step: number; minutes: number; endsAt: number };
export type Timers = ReturnType<typeof useTimerState>;
export const where = (timer: Timer, current: string) => `${timer.recipeId === current ? '' : `${recipeById(timer.recipeId)?.title}, `}adım ${timer.step + 1}`;

export const clock = (ms: number) => {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const mmss = `${String(Math.floor((total % 3600) / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
  return h ? `${h}:${mmss}` : mmss;
};

/** Web'de tarayıcı ses için önce dokunuş ister; zamanlayıcı başlatılırken hazırlanır. Telefonda titreşim kullanılır. */
let audio: AudioContext | null = null;
function prepareSound() {
  if (Platform.OS !== 'web' || typeof AudioContext === 'undefined') return;
  audio ??= new AudioContext();
  audio.resume().catch(() => {});
}
function alarm() {
  Vibration.vibrate(Platform.OS === 'ios' ? undefined : [0, 500, 250, 500, 250, 500]);
  if (!audio) return;
  for (let i = 0; i < 3; i++) {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    const at = audio.currentTime + i * 0.45;
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.25, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.35);
    osc.connect(gain).connect(audio.destination);
    osc.start(at);
    osc.stop(at + 0.36);
  }
}

function useTimerState() {
  const [timers, setTimers] = useState<Timer[]>([]);
  const [now, setNow] = useState(() => Date.now());
  const rung = useRef(new Set<string>());
  const active = timers.some((timer) => timer.endsAt > now);

  // Web'de sayfayı yenilemek ya da kapatmak zamanlayıcıyı siler; tarayıcı önce sorsun.
  useEffect(() => {
    if (!active || Platform.OS !== 'web') return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [active]);

  useEffect(() => {
    if (!active) return;
    const tick = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(tick);
  }, [active]);

  useEffect(() => {
    for (const timer of timers) {
      if (timer.endsAt > now || rung.current.has(timer.id)) continue;
      rung.current.add(timer.id);
      alarm();
      if (Platform.OS !== 'web') AccessibilityInfo.announceForAccessibility(`Süre doldu: ${timer.label}, ${where(timer, '')}`);
    }
  }, [timers, now]);

  return {
    timers,
    now,
    active,
    start: (recipeId: string, step: number, minutes: number, label: string) => {
      prepareSound();
      const at = Date.now();
      setNow(at);
      setTimers((list) => [...list, { id: `${recipeId}-${step}-${minutes}-${at}`, recipeId, label, step, minutes, endsAt: at + minutes * 60000 }]);
    },
    remove: (id: string) => setTimers((list) => list.filter((timer) => timer.id !== id)),
  };
}

const Ctx = createContext<Timers | null>(null);

export function TimersProvider({ children }: { children: ReactNode }) {
  return <Ctx.Provider value={useTimerState()}>{children}</Ctx.Provider>;
}

export function useTimers(): Timers {
  const value = useContext(Ctx);
  if (!value) throw new Error('TimersProvider eksik');
  return value;
}
