import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { calculateFitTarget, COURSES, findIngredient, GUEST_STYLES, normalizeQuantity, NOTIFY_DEFAULTS, parseClock, readNotify, makeTrip, ownToRecipe, readPrices, recordPrice, removePrice, readAmounts, readBudget, readTrips, readOwnRecipe, readOwnRecipes, sameIngredient, SHELVES } from '@/src/engine';
import type { FitProfile, FitTarget, GuestDishes, GuestStyle, Menu, MenuContext, NotifySettings, OwnRecipe, PantryItem, ParsedItem, Plan, Prefs, Price, Prices, StoreKey, Recipe, StockState, Trip } from '@/src/engine';
import { todayKey } from '@/src/lib/dates';
import { RECIPES, setOwnRecipes } from '@/src/lib/recipes';
import { useHydrated } from '@/src/theme/tokens';

export type CookLog = { id: string; recipeId: string; date: string; rating: 'iyi' | 'orta' | 'kotu'; minutes: number | null; note: string };
export type ExtraItem = { id: string; name: string; note?: string }; // note: misafir sofrasından gelen miktar
export type Gathering = { id: string; guests: number; time: string; style: GuestStyle; dishes: GuestDishes };

export type MealMode = 'tek' | 'menu';
export type Collection = { id: string; name: string; recipeIds: string[] };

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
  prices: Prices; // yalnız kullanıcının yazdığı, market başına
  listAmounts: Record<string, string>; // markette elle değiştirilen miktar (ürün adı → yazı)
  trips: Trip[]; // biten alışverişler, en yeni başta
  budget: number; // haftalık market bütçesi (TL); 0 = yok
  gatherings: Gathering[]; // kaydedilen misafir sofraları
  mealTimes: Record<string, string>; // Sofra Saati: gün → yemek saati
  mealPeople: Record<string, number>; // yalnız o akşamın kişi sayısı; yoksa prefs.people
  mealMode: Record<string, MealMode>; // o akşam tek yemek mi, menü mü
  mealStash: Record<string, string[]>; // tek yemeğe dönülen akşamın menüsü; menüye dönünce geri gelir
  prepDone: string[]; // işaretlenen akşamdan hazırlık işleri
  notify: NotifySettings; // cihaza özel; buluta yedeklenmez
  profile: Profile;
  ownRecipes: OwnRecipe[];
  collections: Collection[]; // kullanıcının adlandırdığı tarif listeleri
  recent: string[]; // son bakılan tarifler; cihaza özel, buluta yedeklenmez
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
  listAmounts: {},
  trips: [],
  budget: 0,
  gatherings: [],
  mealTimes: {},
  mealPeople: {},
  mealMode: {},
  mealStash: {},
  prepDone: [],
  notify: NOTIFY_DEFAULTS,
  profile: { name: '', avatar: '' },
  ownRecipes: [],
  collections: [],
  recent: [],
};

const KEY = 'sofra.state.v2';
const OLD_KEY = 'sofra.state.v1';
/** Elle yazılan ürün adı ekranı taşırmasın. */
const NAME_MAX = 60;
const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

const isObject = (value: unknown): value is Record<string, any> => !!value && typeof value === 'object' && !Array.isArray(value);
const list = (value: unknown): any[] => (Array.isArray(value) ? value : []);
const text = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';
const RECENT_MAX = 12;
const COLLECTION_NAME_MAX = 30;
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
  const ownRecipes = readOwnRecipes(saved.ownRecipes);
  const ownIds = new Set(ownRecipes.map((recipe) => recipe.id));
  const known = (id: string) => ownIds.has(id) || RECIPES.some((recipe) => recipe.id === id);
  const plan: Plan = {};
  for (const [day, menu] of Object.entries(isObject(saved.plan) ? saved.plan : {})) {
    const dishes = list((menu as any)?.dishes).filter(known);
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
        quantity: typeof item.quantity === 'string' ? normalizeQuantity(item.quantity) : '',
        state: ['available', 'low', 'finished'].includes(item.state) ? item.state : 'available',
        expiry: DAY_KEY.test(item.expiry) ? item.expiry : '',
        addedAt: typeof item.addedAt === 'string' ? item.addedAt : '',
        ...(SHELVES.some((shelf) => shelf.key === item.shelf) ? { shelf: item.shelf } : null),
      })),
    saved: list(saved.saved).filter(text),
    cookLog: list(saved.cookLog).filter((log) => isObject(log) && text(log.recipeId) && text(log.date) && ['iyi', 'orta', 'kotu'].includes(log.rating)) as CookLog[],
    checked: list(saved.checked).filter(text),
    extras: list(saved.extras).filter((extra) => isObject(extra) && text(extra.id) && text(extra.name)) as ExtraItem[],
    prices: readPrices(saved.prices),
    listAmounts: Object.fromEntries(Object.entries(readAmounts(saved.listAmounts)).map(([name, amount]) => [name, normalizeQuantity(amount)])),
    trips: readTrips(saved.trips),
    budget: readBudget(saved.budget),
    mealTimes: Object.fromEntries(Object.entries(isObject(saved.mealTimes) ? saved.mealTimes : {}).filter(([day, time]) => DAY_KEY.test(day) && parseClock(time as string) !== null)) as Record<string, string>,
    mealPeople: Object.fromEntries(Object.entries(isObject(saved.mealPeople) ? saved.mealPeople : {}).filter(([day, n]) => DAY_KEY.test(day) && Number.isInteger(n) && (n as number) >= 1 && (n as number) <= 12)) as Record<string, number>,
    mealMode: Object.fromEntries(Object.entries(isObject(saved.mealMode) ? saved.mealMode : {}).filter(([day, mode]) => DAY_KEY.test(day) && (mode === 'tek' || mode === 'menu'))) as Record<string, MealMode>,
    mealStash: Object.fromEntries(Object.entries(isObject(saved.mealStash) ? saved.mealStash : {}).filter(([day, ids]) => DAY_KEY.test(day) && Array.isArray(ids) && ids.every((id) => typeof id === 'string'))) as Record<string, string[]>,
    prepDone: list(saved.prepDone).filter(text),
    notify: readNotify(saved.notify),
    ownRecipes,
    collections: list(saved.collections)
      .filter((entry) => isObject(entry) && text(entry.id) && text(entry.name))
      .map((entry) => ({ id: entry.id, name: entry.name.slice(0, COLLECTION_NAME_MAX), recipeIds: list(entry.recipeIds).filter(known) })),
    recent: list(saved.recent).filter(known).slice(0, RECENT_MAX),
    profile: { name: text(saved.profile?.name) ? saved.profile.name.slice(0, NAME_MAX) : '', avatar: text(saved.profile?.avatar) ? saved.profile.avatar : '' },
    gatherings: list(saved.gatherings).flatMap((entry) => {
      if (!isObject(entry) || !text(entry.id)) return [];
      const dishes: GuestDishes = {};
      for (const { key } of COURSES) {
        const id = (entry.dishes as any)?.[key];
        if (known(id)) dishes[key] = id;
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

export type ShoppingSnapshot = Pick<AppState, 'pantry' | 'extras' | 'checked' | 'listAmounts' | 'trips' | 'prices'>;

type Store = AppState & {
  /** Cihazdaki veri okunana kadar false. Kişisel içerik ancak true iken çizilir (statik HTML ile uyuşsun diye). */
  ready: boolean;
  /** Uygulamanın tarifleri ve kullanıcınınkiler. */
  recipes: Recipe[];
  /** Ekler ya da aynı kimlikli olanı değiştirir; eksik kayıtta false. */
  saveOwnRecipe: (recipe: OwnRecipe) => boolean;
  removeOwnRecipe: (id: string) => void;
  addRecent: (id: string) => void;
  addCollection: (name: string, recipeId?: string) => string | null;
  renameCollection: (id: string, name: string) => void;
  removeCollection: (id: string) => void;
  toggleInCollection: (id: string, recipeId: string) => void;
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
  /** Alışverişi bitirir: işaretlenenler dolaba "var" olarak girer, geçmişe yazılır. Dönen kayıt "Geri al" içindir. */
  finishShopping: (items: { name: string; amount: string; quantity?: string; price?: Price }[], expiries: Record<string, string>, store?: StoreKey) => ShoppingSnapshot;
  restoreShopping: (snapshot: ShoppingSnapshot) => void;
  setListAmount: (name: string, amount: string) => void;
  setBudget: (budget: number) => void;
  /** "Geri al" için dolabı ya da elle eklenenleri önceki haline döndürür. */
  restorePantry: (pantry: PantryItem[]) => void;
  restoreExtras: (extras: ExtraItem[]) => void;
  saveGathering: (entry: Omit<Gathering, 'id'>) => void;
  removeGathering: (id: string) => void;
  addExtra: (name: string, note?: string) => void;
  removeExtra: (id: string) => void;
  /** Aynı marketin önceki kaydının yerine geçer. */
  setPrice: (name: string, price: Price) => void;
  deletePrice: (name: string, key: string) => void;
  setMealTime: (day: string, time: string) => void;
  togglePrep: (id: string) => void;
  setMealPeople: (day: string, people: number) => void;
  setMealMode: (day: string, mode: MealMode) => void;
  stashMeal: (day: string, dishes: string[]) => void;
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
  const recipes = useMemo(() => {
    const own = state.ownRecipes.map(ownToRecipe);
    setOwnRecipes(own); // çocuklar çizilmeden önce
    return own.length ? [...RECIPES, ...own] : RECIPES;
  }, [state.ownRecipes]);
  const menuContext = useMemo<MenuContext>(
    () => ({
      recipes,
      prefs: state.prefs,
      pantry: state.pantry,
      plan: state.plan,
      liked: [...state.saved, ...state.cookLog.filter((log) => log.rating === 'iyi').map((log) => log.recipeId)],
      disliked: state.cookLog.filter((log) => log.rating === 'kotu').map((log) => log.recipeId),
    }),
    [recipes, state.prefs, state.pantry, state.plan, state.saved, state.cookLog],
  );

  const value: Store = {
    ...state,
    ready,
    recipes,
    saveOwnRecipe: (recipe) => {
      const clean = readOwnRecipe(recipe);
      if (!clean) return false;
      edit((s) => ({ ownRecipes: s.ownRecipes.some((r) => r.id === clean.id) ? s.ownRecipes.map((r) => (r.id === clean.id ? clean : r)) : [clean, ...s.ownRecipes] }));
      return true;
    },
    removeOwnRecipe: (id) =>
      edit((s) => {
        const keep = (x: string) => x !== id;
        const plan: Plan = {};
        for (const [day, menu] of Object.entries(s.plan)) {
          const dishes = menu.dishes.filter(keep);
          if (dishes.length) plan[day] = { dishes };
        }
        return {
          ownRecipes: s.ownRecipes.filter((r) => r.id !== id),
          plan,
          saved: s.saved.filter(keep),
          recent: s.recent.filter(keep),
          collections: s.collections.map((c) => ({ ...c, recipeIds: c.recipeIds.filter(keep) })),
          gatherings: s.gatherings
            .map((g) => ({ ...g, dishes: Object.fromEntries(Object.entries(g.dishes).filter(([, dish]) => dish !== id)) as GuestDishes }))
            .filter((g) => Object.keys(g.dishes).length),
        };
      }),
    addRecent: (id) => setState((s) => (s.recent[0] === id ? s : { ...s, recent: [id, ...s.recent.filter((x) => x !== id)].slice(0, RECENT_MAX) })),
    addCollection: (name, recipeId) => {
      const clean = name.trim().slice(0, COLLECTION_NAME_MAX).trim();
      if (!clean) return null;
      const old = state.collections.find((c) => c.name.toLocaleLowerCase('tr-TR') === clean.toLocaleLowerCase('tr-TR'));
      const id = old?.id ?? uid();
      edit((s) => ({
        collections: old
          ? s.collections.map((c) => (c.id === id && recipeId && !c.recipeIds.includes(recipeId) ? { ...c, recipeIds: [recipeId, ...c.recipeIds] } : c))
          : [...s.collections, { id, name: clean, recipeIds: recipeId ? [recipeId] : [] }],
      }));
      return id;
    },
    renameCollection: (id, name) => {
      const clean = name.trim().slice(0, COLLECTION_NAME_MAX).trim();
      if (clean) edit((s) => ({ collections: s.collections.map((c) => (c.id === id ? { ...c, name: clean } : c)) }));
    },
    removeCollection: (id) => edit((s) => ({ collections: s.collections.filter((c) => c.id !== id) })),
    toggleInCollection: (id, recipeId) =>
      edit((s) => ({ collections: s.collections.map((c) => (c.id === id ? { ...c, recipeIds: c.recipeIds.includes(recipeId) ? c.recipeIds.filter((x) => x !== recipeId) : [recipeId, ...c.recipeIds] } : c)) })),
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
      edit((s) => ({ pantry: items.reduce((pantry, item) => upsert(pantry, item.canonical_name, { state: item.stock_state, ...(item.shelf ? { shelf: item.shelf } : {}), ...(item.quantity_text ? { quantity: item.quantity_text } : {}) }), s.pantry) })),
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
    finishShopping: (items, expiries, store) => {
      const before: ShoppingSnapshot = { pantry: state.pantry, extras: state.extras, checked: state.checked, listAmounts: state.listAmounts, trips: state.trips, prices: state.prices };
      const names = items.map((item) => item.name);
      if (!names.length) return before;
      const id = uid();
      edit((s) => ({
        // Yeni alınan ürüne eski paketin miktarı ve tarihi kalmasın; miktar yalnız kullanıcı yazdıysa gelir.
        pantry: items.reduce((pantry, { name, quantity }) => upsert(pantry, name, { state: 'available', quantity: (quantity ?? s.listAmounts[name] ?? '').trim(), expiry: expiries[name] ?? '' }), s.pantry),
        extras: s.extras.filter((extra) => !names.includes(extra.name)),
        checked: s.checked.filter((name) => !names.includes(name)),
        listAmounts: Object.fromEntries(Object.entries(s.listAmounts).filter(([name]) => !names.includes(name))),
        prices: items.reduce((prices, { name, price }) => (price ? recordPrice(prices, name, price) : prices), s.prices),
        trips: readTrips([makeTrip({ id, date: todayKey(), items: items.map((item) => ({ ...item, price: item.price?.price })), prices: s.prices, store }), ...s.trips]),
      }));
      return before;
    },
    restoreShopping: (snapshot) => edit(() => ({ ...snapshot })),
    setListAmount: (name, amount) =>
      edit((s) => {
        const listAmounts = { ...s.listAmounts };
        if (amount.trim()) listAmounts[name] = amount.trim().slice(0, NAME_MAX);
        else delete listAmounts[name];
        return { listAmounts };
      }),
    setBudget: (budget) => edit(() => ({ budget: readBudget(budget) })),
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
    removeExtra: (id) =>
      edit((s) => {
        const listAmounts = { ...s.listAmounts };
        delete listAmounts[s.extras.find((extra) => extra.id === id)?.name ?? ''];
        return { extras: s.extras.filter((extra) => extra.id !== id), listAmounts };
      }),
    setPrice: (name, price) => edit((s) => ({ prices: recordPrice(s.prices, name, price) })),
    deletePrice: (name, key) => edit((s) => ({ prices: removePrice(s.prices, name, key) })),
    setMealTime: (day, time) => edit((s) => ({ mealTimes: { ...s.mealTimes, [day]: time } })),
    setMealPeople: (day, people) => edit((s) => ({ mealPeople: { ...s.mealPeople, [day]: people } })),
    setMealMode: (day, mode) => edit((s) => ({ mealMode: { ...s.mealMode, [day]: mode } })),
    stashMeal: (day, dishes) => edit((s) => ({ mealStash: { ...s.mealStash, [day]: dishes } })),
    togglePrep: (id) => edit((s) => ({ prepDone: s.prepDone.includes(id) ? s.prepDone.filter((x) => x !== id) : [...s.prepDone, id].slice(-100) })),
    setNotify: (patch) => edit((s) => ({ notify: { ...s.notify, ...patch } })),
    setProfile: (patch) => edit((s) => ({ profile: { ...s.profile, ...patch } })),
    replaceState: (raw) => setState((s) => ({ ...readState(raw), notify: s.notify, recent: s.recent })),
    resetAll: () => setState({ ...EMPTY_STATE }),
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const value = useContext(Ctx);
  const hydrated = useHydrated();
  if (!value) throw new Error('StoreProvider eksik');
  // Web'de sayfa parçaları sonradan hydrate olur; o ilk çizim, veri okunmuş olsa bile statik HTML ile aynı kalmalı (React #418).
  return hydrated ? value : { ...value, ...EMPTY_STATE, recipes: RECIPES, ready: false };
}
