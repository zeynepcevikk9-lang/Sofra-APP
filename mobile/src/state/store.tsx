import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { calculateFitTarget } from '@/src/engine/fit';
import { recommend } from '@/src/engine/algorithm';
import { DEMO_PANTRY, Mode, newItem, PantryItem, StockState } from '@/src/lib/recipes';

export type NoteItem = { canonical_name: string; display_name: string; quantity_text: string | null; stock_state: 'available' | 'low' | 'finished' };
export type FitProfile = { age: string; heightCm: string; weightKg: string; gender: string; activityFactor: number; goal: 'balanced' | 'lose' | 'gain' };
type Feedback = { recipe_id: string; value: 'helpful' | 'not_helpful' };

type Persisted = {
  mode: Mode;
  maxMinutes: number;
  pantry: PantryItem[];
  plan: Record<string, string>; // 'YYYY-MM-DD' → recipeId
  feedback: Feedback[];
  recent: string[];
  checked: Record<string, boolean>;
  saved: string[]; // kaydedilen tarif kimlikleri
  fit: FitProfile;
};

const initial: Persisted = {
  mode: 'sofra',
  maxMinutes: 0,
  pantry: [], // Yeni kullanıcı: dolap boş. Eklenmeyen ürün "yok" sayılmaz.
  plan: {},
  feedback: [],
  recent: [],
  checked: {},
  saved: [],
  fit: { age: '', heightCm: '', weightKg: '', gender: 'unspecified', activityFactor: 1.375, goal: 'balanced' },
};

const KEY = 'sofra.state.v1';

type Store = Persisted & {
  ready: boolean;
  ranked: any[];
  fitTarget: ReturnType<typeof calculateFitTarget>;
  setMode: (m: Mode) => void;
  setMaxMinutes: (n: number) => void;
  addItem: (name: string, qty?: string, expiry?: string) => void;
  applyNote: (items: NoteItem[]) => void;
  cycleStock: (id: string) => void;
  removeItem: (id: string) => void;
  loadDemoPantry: () => void;
  clearPantry: () => void;
  rate: (recipeId: string, value: Feedback['value']) => void;
  seen: (recipeId: string) => void;
  planDay: (dateKey: string, recipeId: string | null) => void;
  toggleChecked: (key: string) => void;
  toggleSaved: (recipeId: string) => void;
  setFit: (p: Partial<FitProfile>) => void;
};

const Ctx = createContext<Store | null>(null);

const NEXT: Record<StockState, StockState> = { available: 'low', low: 'finished', finished: 'available' };

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Persisted>(initial);
  const [ready, setReady] = useState(false);
  const loaded = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) setState({ ...initial, ...JSON.parse(raw) });
      })
      .catch(() => {})
      .finally(() => {
        loaded.current = true;
        setReady(true);
      });
  }, []);

  useEffect(() => {
    if (loaded.current) AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
  }, [state]);

  const patch = useCallback((p: Partial<Persisted>) => setState((s) => ({ ...s, ...p })), []);

  const ranked = useMemo(
    () =>
      recommend({
        mode: state.mode,
        maxMinutes: state.maxMinutes,
        inventory: state.pantry,
        feedback: state.feedback,
        recentRecipeIds: state.recent,
        fitGoal: state.mode === 'fit' ? state.fit.goal : null,
      }),
    [state.mode, state.maxMinutes, state.pantry, state.feedback, state.recent, state.fit.goal],
  );

  const fitTarget = useMemo(
    () => calculateFitTarget({ age: state.fit.age, heightCm: state.fit.heightCm, weightKg: state.fit.weightKg, gender: state.fit.gender, activityFactor: state.fit.activityFactor, goal: state.fit.goal }),
    [state.fit],
  );

  const value: Store = {
    ...state,
    ready,
    ranked,
    fitTarget,
    setMode: (mode) => patch({ mode }),
    setMaxMinutes: (maxMinutes) => patch({ maxMinutes }),
    addItem: (name, qty, expiry) => {
      if (!name.trim()) return;
      setState((s) => ({ ...s, pantry: [newItem(name, qty, expiry), ...s.pantry] }));
    },
    // Onaylanmış doğal cümle önizlemesini dolaba uygular: aynı ürün varsa günceller, yoksa ekler.
    applyNote: (items) =>
      setState((st) => {
        let pantry = [...st.pantry];
        for (const it of items) {
          const i = pantry.findIndex((p) => p.canonical_name === it.canonical_name.toLocaleLowerCase('tr-TR'));
          if (i >= 0) pantry[i] = { ...pantry[i], stock_state: it.stock_state, quantity: it.quantity_text ?? pantry[i].quantity };
          else pantry = [{ ...newItem(it.display_name, it.quantity_text ?? ''), stock_state: it.stock_state }, ...pantry];
        }
        return { ...st, pantry };
      }),
    cycleStock: (id) => setState((s) => ({ ...s, pantry: s.pantry.map((i) => (i.id === id ? { ...i, stock_state: NEXT[i.stock_state] } : i)) })),
    removeItem: (id) => setState((s) => ({ ...s, pantry: s.pantry.filter((i) => i.id !== id) })),
    loadDemoPantry: () => setState((s) => ({ ...s, pantry: DEMO_PANTRY.map(([n, q]) => newItem(n, q)) })),
    clearPantry: () => patch({ pantry: [] }),
    rate: (recipe_id, v) => setState((s) => ({ ...s, feedback: [...s.feedback, { recipe_id, value: v }].slice(-40) })),
    seen: (id) => setState((s) => (s.recent[0] === id ? s : { ...s, recent: [id, ...s.recent.filter((r) => r !== id)].slice(0, 6) })),
    planDay: (dateKey, recipeId) =>
      setState((s) => {
        const plan = { ...s.plan };
        if (recipeId) plan[dateKey] = recipeId;
        else delete plan[dateKey];
        return { ...s, plan };
      }),
    toggleSaved: (id) => setState((s) => ({ ...s, saved: s.saved.includes(id) ? s.saved.filter((x) => x !== id) : [id, ...s.saved] })),
    toggleChecked: (key) => setState((s) => ({ ...s, checked: { ...s.checked, [key]: !s.checked[key] } })),
    setFit: (p) => setState((s) => ({ ...s, fit: { ...s.fit, ...p } })),
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const v = useContext(Ctx);
  if (!v) throw new Error('StoreProvider eksik');
  return v;
}
