import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { calculateFitTarget, COURSES, findIngredient, GUEST_STYLES, NOTIFY_DEFAULTS, parseClock, readNotify, sameIngredient, SHELVES } from '@/src/engine';
import type { FitProfile, FitTarget, GuestDishes, GuestStyle, Menu, MenuContext, NotifySettings, PantryItem, ParsedItem, Plan, Prefs, Price, StockState } from '@/src/engine';
import { recipeById, RECIPES } from '@/src/lib/recipes';
import { useHydrated } from '@/src/theme/tokens';

export type CookLog = { id: string; recipeId: string; date: string; rating: 'iyi' | 'orta' | 'kotu'; minutes: number | null; note: string };
export type ExtraItem = { id: string; name: string; note?: string }; // note: misafir sofrasından gelen miktar
export type Gathering = { id: string; guests: number; time: string; style: GuestStyle; dishes: GuestDishes };

export type Profile = { name: string; avatar: string };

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
  gatherings: Gathering[]; // kaydedilen misafir sofraları
  mealTimes: Record<string, string>; // Sofra Saati: gün → yemek saati
  prepDone: string[]; // işaretlenen akşamdan hazırlık işleri
  notify: NotifySettings; // cihaza özel; buluta yedeklenmez
  profile: Profile;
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
  gatherings: [],
  mealTimes: {},
  prepDone: [],
  notify: NOTIFY_DEFAULTS,
  profile: { name: '', avatar: '' },
};

const KEY = 'sofra.state.v2';
const OLD_KEY = 'sofra.state.v1';
/** Elle yazılan ürün adı ekranı taşırmasın. */
const NAME_MAX = 60;
const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

const isObject = (value: unknown): value is Record<string, any> => !!value && typeof value === 'object' && !Array.isArray(value);
const list = (value: unknown): any[] => (Array.isArray(value) ? value : []);
const text = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';
const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

/** Bozuk ya da yarım kayıt ekranları çökertmesin: biçimi tutmayan alan ve satır atılır, sağlam olan kalır. */
function readState(raw: unknown): AppState {
  const saved: Record<string, any> = isObject(raw) ? raw : {};
  const prefs = { ...EMPTY_STATE.prefs, ...(isObject(saved.prefs) ? saved.prefs : {}) };
  prefs.people = Number.isInteger(prefs.people) && prefs.people >= 1 && prefs.people <= 12 ? prefs.people : EMPTY_STATE.prefs.people;
  prefs.dislikes = list(prefs.dislikes).filter(text);
  // Alerji seçimi asla sessizce düşürülmez; yalnız yazı olmayan değer atılır.
  prefs.allergies = [prefs.allergies].flat().filter(text) as Prefs['allergies'];
  const fit = { ...EMPTY_STATE.fit, ...(isObject(saved.fit) ? saved.fit : {}) };
  for (const key of ['age', 'heightCm', 'weightKg'] as const) fit[key] = String(fit[key] ?? '');
  const plan: Plan = {};
  for (const [day, menu] of Object.entries(isObject(saved.plan) ? saved.plan : {})) {
    const dishes = list((menu as any)?.dishes).filter((id) => recipeById(id));
    if (DAY_KEY.test(day) && dishes.length) plan[day] = { dishes };
  }
  return {
    onboarded: saved.onboarded === true,
    prefs,
    fit,
    plan,
    pantry: list(saved.pantry)
      .filter((item) => isObject(item) && text(item.name))
      .map((item) => ({
        id: text(item.id) ? item.id : uid(),
        name: item.name,
        quantity: typeof item.quantity === 'string' ? item.quantity : '',
        state: ['available', 'low', 'finished'].includes(item.state) ? item.state : 'available',
        expiry: DAY_KEY.test(item.expiry) ? item.expiry : '',
        addedAt: typeof item.addedAt === 'string' ? item.addedAt : '',
        ...(SHELVES.some((shelf) => shelf.key === item.shelf) ? { shelf: item.shelf } : null),
      })),
    saved: list(saved.saved).filter(text),
    cookLog: list(saved.cookLog).filter((log) => isObject(log) && text(log.recipeId) && text(log.date) && ['iyi', 'orta', 'kotu'].includes(log.rating)) as CookLog[],
    checked: list(saved.checked).filter(text),
    extras: list(saved.extras).filter((extra) => isObject(extra) && text(extra.id) && text(extra.name)) as ExtraItem[],
    prices: Object.fromEntries(
      Object.entries(isObject(saved.prices) ? saved.prices : {}).filter(([, price]: [string, any]) => Number.isFinite(price?.price) && price.price > 0 && text(price?.date)),
    ) as Record<string, Price>,
    mealTimes: Object.fromEntries(Object.entries(isObject(saved.mealTimes) ? saved.mealTimes : {}).filter(([day, time]) => DAY_KEY.test(day) && parseClock(time as string) !== null)) as Record<string, string>,
    prepDone: list(saved.prepDone).filter(text),
    notify: readNotify(saved.notify),
    profile: { name: text(saved.profile?.name) ? saved.profile.name.slice(0, NAME_MAX) : '', avatar: text(saved.profile?.avatar) ? saved.profile.avatar : '' },
    gatherings: list(saved.gatherings).flatMap((entry) => {
      if (!isObject(entry) || !text(entry.id)) return [];
      const dishes: GuestDishes = {};
      for (const { key } of COURSES) {
        const id = (entry.dishes as any)?.[key];
        if (recipeById(id)) dishes[key] = id;
      }
      if (!Object.keys(dishes).length) return [];
      const guests = Number.isInteger(entry.guests) && entry.guests >= 2 && entry.guests <= 30 ? entry.guests : 6;
      const style = GUEST_STYLES.some((item) => item.key === entry.style) ? (entry.style as GuestStyle) : 'klasik';
      return [{ id: entry.id, guests, time: typeof entry.time === 'string' ? entry.time : '19:00', style, dishes }];
    }),
  };
}

/** Eski sürümden yalnız anlamı değişmeyen verileri taşır: dolap, kayıtlı tarifler, plan, Fit bilgisi. */
export function migrateV1(old: any): AppState {
  const known = new Set(RECIPES.map((recipe) => recipe.id));
  const plan: Plan = {};
  for (const [day, id] of Object.entries(isObject(old?.plan) ? old.plan : {})) if (typeof id === 'string' && known.has(id)) plan[day] = { dishes: [id] };
  const goal = old?.fit?.goal ?? 'balanced';
  return readState({
    pantry: list(old?.pantry).filter(isObject).map((item: any) => ({ id: item.id, name: item.canonical_name ?? item.display_name, quantity: item.quantity ?? '', state: item.stock_state ?? 'available', expiry: item.expiry_date ?? '', addedAt: item.added_at ?? new Date().toISOString() })),
    saved: list(old?.saved).filter((id: string) => known.has(id)),
    fit: isObject(old?.fit) ? old.fit : {},
    prefs: { fitGoal: goal },
    plan,
  });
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
  updatePantry: (id: string, patch: Partial<Pick<PantryItem, 'quantity' | 'state' | 'expiry' | 'shelf'>>) => void;
  removePantry: (id: string) => void;
  applyNote: (items: ParsedItem[]) => void;
  setMenu: (day: string, menu: Menu | null) => void;
  mergePlan: (plan: Plan) => void;
  toggleSaved: (id: string) => void;
  addCookLog: (entry: Omit<CookLog, 'id'>) => void;
  toggleChecked: (name: string) => void;
  /** İşaretlenenleri dolaba "var" olarak ekler, işaretleri ve alınan ek ürünleri temizler. */
  moveCheckedToPantry: () => void;
  /** "Geri al" için dolabı ya da elle eklenenleri önceki haline döndürür. */
  restorePantry: (pantry: PantryItem[]) => void;
  restoreExtras: (extras: ExtraItem[]) => void;
  saveGathering: (entry: Omit<Gathering, 'id'>) => void;
  removeGathering: (id: string) => void;
  addExtra: (name: string, note?: string) => void;
  removeExtra: (id: string) => void;
  setPrice: (name: string, price: Price | null) => void;
  setMealTime: (day: string, time: string) => void;
  togglePrep: (id: string) => void;
  setNotify: (patch: Partial<NotifySettings>) => void;
  setProfile: (patch: Partial<Profile>) => void;
  /** Bulut yedeğini yükler; bu cihazın bildirim ayarları kalır. */
  replaceState: (raw: unknown) => void;
  resetAll: () => void;
};

const Ctx = createContext<Store | null>(null);

function upsert(pantry: PantryItem[], name: string, patch: Partial<PantryItem>): PantryItem[] {
  const canonical = findIngredient(name)?.name ?? name.trim().slice(0, NAME_MAX).trim().toLocaleLowerCase('tr-TR');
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
      let raw: string | null = null;
      try {
        raw = await AsyncStorage.getItem(KEY);
        if (raw) setState(readState(JSON.parse(raw)));
        else {
          const old = await AsyncStorage.getItem(OLD_KEY);
          if (old) setState(migrateV1(JSON.parse(old)));
        }
      } catch {
        // Okunamayan kayıt uygulamayı kilitlemesin; boş durumla açılır, eski hali yedeklenir.
        if (raw) await AsyncStorage.setItem(`${KEY}.bozuk`, raw).catch(() => {});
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
    restorePantry: (pantry) => edit(() => ({ pantry })),
    restoreExtras: (extras) => edit(() => ({ extras })),
    saveGathering: (entry) => edit((s) => ({ gatherings: [{ ...entry, id: uid() }, ...s.gatherings].slice(0, 20) })),
    removeGathering: (id) => edit((s) => ({ gatherings: s.gatherings.filter((entry) => entry.id !== id) })),
    addExtra: (name, note) =>
      edit((s) => {
        const clean = findIngredient(name)?.name ?? name.trim().slice(0, NAME_MAX).trim().toLocaleLowerCase('tr-TR');
        if (!clean) return {};
        const old = s.extras.find((extra) => sameIngredient(extra.name, clean));
        if (old) return note ? { extras: s.extras.map((extra) => (extra === old ? { ...extra, note } : extra)) } : {};
        return { extras: [...s.extras, { id: uid(), name: clean, ...(note ? { note } : null) }] };
      }),
    removeExtra: (id) => edit((s) => ({ extras: s.extras.filter((extra) => extra.id !== id) })),
    setPrice: (name, price) =>
      edit((s) => {
        const prices = { ...s.prices };
        if (price) prices[name] = price;
        else delete prices[name];
        return { prices };
      }),
    setMealTime: (day, time) => edit((s) => ({ mealTimes: { ...s.mealTimes, [day]: time } })),
    togglePrep: (id) => edit((s) => ({ prepDone: s.prepDone.includes(id) ? s.prepDone.filter((x) => x !== id) : [...s.prepDone, id].slice(-100) })),
    setNotify: (patch) => edit((s) => ({ notify: { ...s.notify, ...patch } })),
    setProfile: (patch) => edit((s) => ({ profile: { ...s.profile, ...patch } })),
    replaceState: (raw) => setState((s) => ({ ...readState(raw), notify: s.notify })),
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
