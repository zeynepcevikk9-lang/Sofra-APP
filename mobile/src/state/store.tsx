import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { calculateFitTarget, findIngredient, sameIngredient } from '@/src/engine';
import type { FitProfile, FitTarget, Menu, MenuContext, PantryItem, ParsedItem, Plan, Prefs, Price, StockState } from '@/src/engine';
import { RECIPES } from '@/src/lib/recipes';
import { useHydrated } from '@/src/theme/tokens';

export type CookLog = { id: string; recipeId: string; date: string; rating: 'iyi' | 'orta' | 'kotu'; minutes: number | null; note: string };
export type ExtraItem = { id: string; name: string };

export type AppState = {
  onboarded: boolean;
  prefs: Prefs;
  fit: FitProfile;
  pantry: PantryItem[];
  plan: Plan;
  saved: string[];
  cookLog: CookLog[];
  checked: string[]; // market listesinde alınanlar (malzeme adı)
  extras: ExtraItem[]; // listeye elle eklenenler
  prices: Record<string, Price>;
};

export const EMPTY_STATE: AppState = {
  onboarded: false,
  prefs: { people: 4, kidAge: null, weekdayMinutes: 45, dislikes: [], allergies: [], fitOn: false, fitGoal: 'balanced' },
  fit: { age: '', heightCm: '', weightKg: '', gender: 'unspecified', activityFactor: 1.375, goal: 'balanced' },
  pantry: [],
  plan: {},
  saved: [],
  cookLog: [],
  checked: [],
  extras: [],
  prices: {},
};

const KEY = 'sofra.state.v2';
const OLD_KEY = 'sofra.state.v1';
const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

/** Eski sürümden yalnız anlamı değişmeyen verileri taşır: dolap, kayıtlı tarifler, plan, Fit bilgisi. */
export function migrateV1(old: any): AppState {
  const known = new Set(RECIPES.map((recipe) => recipe.id));
  const plan: Plan = {};
  for (const [day, id] of Object.entries(old?.plan ?? {})) if (typeof id === 'string' && known.has(id)) plan[day] = { dishes: [id] };
  const goal = old?.fit?.goal ?? 'balanced';
  return {
    ...EMPTY_STATE,
    pantry: (old?.pantry ?? []).map((item: any) => ({ id: item.id ?? uid(), name: item.canonical_name ?? item.display_name, quantity: item.quantity ?? '', state: item.stock_state ?? 'available', expiry: item.expiry_date ?? '', addedAt: item.added_at ?? new Date().toISOString() })),
    saved: (old?.saved ?? []).filter((id: string) => known.has(id)),
    fit: { ...EMPTY_STATE.fit, ...(old?.fit ?? {}) },
    prefs: { ...EMPTY_STATE.prefs, fitGoal: goal },
    plan,
  };
}

type Store = AppState & {
  /** Cihazdaki veri okunana kadar false. Kişisel içerik ancak true iken çizilir (statik HTML ile uyuşsun diye). */
  ready: boolean;
  fitTarget: FitTarget;
  menuContext: MenuContext;
  finishOnboarding: () => void;
  setPrefs: (patch: Partial<Prefs>) => void;
  setFit: (patch: Partial<FitProfile>) => void;
  addPantry: (name: string, quantity?: string, expiry?: string) => void;
  updatePantry: (id: string, patch: Partial<Pick<PantryItem, 'quantity' | 'state' | 'expiry'>>) => void;
  removePantry: (id: string) => void;
  applyNote: (items: ParsedItem[]) => void;
  setMenu: (day: string, menu: Menu | null) => void;
  mergePlan: (plan: Plan) => void;
  toggleSaved: (id: string) => void;
  addCookLog: (entry: Omit<CookLog, 'id'>) => void;
  toggleChecked: (name: string) => void;
  /** İşaretlenenleri dolaba "var" olarak ekler, işaretleri ve alınan ek ürünleri temizler. */
  moveCheckedToPantry: () => void;
  addExtra: (name: string) => void;
  removeExtra: (id: string) => void;
  setPrice: (name: string, price: Price | null) => void;
  resetAll: () => void;
};

const Ctx = createContext<Store | null>(null);

function upsert(pantry: PantryItem[], name: string, patch: Partial<PantryItem>): PantryItem[] {
  const canonical = findIngredient(name)?.name ?? name.trim().toLocaleLowerCase('tr-TR');
  const at = pantry.findIndex((item) => item.name === canonical);
  if (at >= 0) return pantry.map((item, i) => (i === at ? { ...item, ...patch, name: canonical, addedAt: new Date().toISOString() } : item));
  return [{ id: uid(), quantity: '', state: 'available' as StockState, expiry: '', addedAt: new Date().toISOString(), ...patch, name: canonical }, ...pantry];
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(EMPTY_STATE);
  const [ready, setReady] = useState(false);
  const loaded = useRef(false);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) {
          const saved = JSON.parse(raw);
          setState({ ...EMPTY_STATE, ...saved, prefs: { ...EMPTY_STATE.prefs, ...saved.prefs }, fit: { ...EMPTY_STATE.fit, ...saved.fit } });
        } else {
          const old = await AsyncStorage.getItem(OLD_KEY);
          if (old) setState(migrateV1(JSON.parse(old)));
        }
      } catch {
        // Okunamayan kayıt uygulamayı kilitlemesin; boş durumla açılır.
      }
      loaded.current = true;
      setReady(true);
    })();
  }, []);

  useEffect(() => {
    if (loaded.current) AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
  }, [state]);

  const edit = useCallback((change: (s: AppState) => Partial<AppState>) => setState((s) => ({ ...s, ...change(s) })), []);

  const fitTarget = useMemo(() => calculateFitTarget(state.fit), [state.fit]);
  const menuContext = useMemo<MenuContext>(
    () => ({
      recipes: RECIPES,
      prefs: state.prefs,
      pantry: state.pantry,
      plan: state.plan,
      liked: [...state.saved, ...state.cookLog.filter((log) => log.rating === 'iyi').map((log) => log.recipeId)],
      disliked: state.cookLog.filter((log) => log.rating === 'kotu').map((log) => log.recipeId),
    }),
    [state.prefs, state.pantry, state.plan, state.saved, state.cookLog],
  );

  const value: Store = {
    ...state,
    ready,
    fitTarget,
    menuContext,
    finishOnboarding: () => edit(() => ({ onboarded: true })),
    setPrefs: (patch) => edit((s) => ({ prefs: { ...s.prefs, ...patch }, fit: patch.fitGoal ? { ...s.fit, goal: patch.fitGoal } : s.fit })),
    setFit: (patch) => edit((s) => ({ fit: { ...s.fit, ...patch }, prefs: patch.goal ? { ...s.prefs, fitGoal: patch.goal } : s.prefs })),
    addPantry: (name, quantity = '', expiry = '') => {
      if (name.trim()) edit((s) => ({ pantry: upsert(s.pantry, name, { quantity: quantity.trim(), expiry, state: 'available' }) }));
    },
    updatePantry: (id, patch) => edit((s) => ({ pantry: s.pantry.map((item) => (item.id === id ? { ...item, ...patch } : item)) })),
    removePantry: (id) => edit((s) => ({ pantry: s.pantry.filter((item) => item.id !== id) })),
    applyNote: (items) =>
      edit((s) => ({ pantry: items.reduce((pantry, item) => upsert(pantry, item.canonical_name, { state: item.stock_state, ...(item.quantity_text ? { quantity: item.quantity_text } : {}) }), s.pantry) })),
    setMenu: (day, menu) =>
      edit((s) => {
        const plan = { ...s.plan };
        if (menu?.dishes.length) plan[day] = menu;
        else delete plan[day];
        return { plan };
      }),
    mergePlan: (plan) => edit((s) => ({ plan: { ...s.plan, ...plan } })),
    toggleSaved: (id) => edit((s) => ({ saved: s.saved.includes(id) ? s.saved.filter((x) => x !== id) : [id, ...s.saved] })),
    addCookLog: (entry) => edit((s) => ({ cookLog: [{ ...entry, id: uid() }, ...s.cookLog] })),
    toggleChecked: (name) => edit((s) => ({ checked: s.checked.includes(name) ? s.checked.filter((x) => x !== name) : [...s.checked, name] })),
    moveCheckedToPantry: () =>
      edit((s) => ({
        pantry: s.checked.reduce((pantry, name) => upsert(pantry, name, { state: 'available' }), s.pantry),
        extras: s.extras.filter((extra) => !s.checked.includes(extra.name)),
        checked: [],
      })),
    addExtra: (name) =>
      edit((s) => {
        const clean = findIngredient(name)?.name ?? name.trim().toLocaleLowerCase('tr-TR');
        if (!clean || s.extras.some((extra) => sameIngredient(extra.name, clean))) return {};
        return { extras: [...s.extras, { id: uid(), name: clean }] };
      }),
    removeExtra: (id) => edit((s) => ({ extras: s.extras.filter((extra) => extra.id !== id) })),
    setPrice: (name, price) =>
      edit((s) => {
        const prices = { ...s.prices };
        if (price) prices[name] = price;
        else delete prices[name];
        return { prices };
      }),
    resetAll: () => setState({ ...EMPTY_STATE }),
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const value = useContext(Ctx);
  const hydrated = useHydrated();
  if (!value) throw new Error('StoreProvider eksik');
  // Web'de sayfa parçaları sonradan hydrate olur; o ilk çizim, veri okunmuş olsa bile statik HTML ile aynı kalmalı (React #418).
  return hydrated ? value : { ...value, ...EMPTY_STATE, ready: false };
}
