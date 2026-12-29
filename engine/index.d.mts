// Motorun ortak sözleşmesi. Uygulama yalnızca buradaki tiplere ve işlevlere güvenir.
export type Allergen = 'milk' | 'egg' | 'peanut' | 'nuts' | 'fish' | 'shellfish' | 'soy' | 'gluten' | 'sesame';
export type Role = 'ana' | 'corba' | 'yan' | 'salata' | 'kahvalti' | 'tatli' | 'icecek';
export type Base = 'et' | 'kiyma' | 'tavuk' | 'balik' | 'bakliyat' | 'sebze' | 'hamur' | 'yumurta' | 'diger';
export type Nutrition = { kcal: number; protein_g: number; carbs_g: number; fat_g: number; fiber_g: number };
export type Recipe = {
  id: string; title: string; mins: number; servings: number; emoji: string;
  role: Role; base: Base; tags: string[]; fit: boolean; fitGoals: string[];
  ingredients: [string, string][]; // [miktar, ad]
  instructions: string[]; tip: string | null;
  safety: { allergens: Allergen[]; verified: boolean; crossContamination: 'controlled' | 'unknown' };
  /** Porsiyon başına; malzemelerden biri bile kaynaklı değilse null. */
  nutrition: Nutrition | null;
  draft: boolean;
  /** Kullanıcının yazdığı tarif. */
  own?: boolean;
};
export type StockState = 'available' | 'low' | 'finished';
export type Shelf = 'buzdolabi' | 'sebzelik' | 'kiler' | 'dondurucu';
/** `shelf` yalnız kullanıcı rafı elle değiştirdiyse vardır. */
export type PantryItem = { id: string; name: string; quantity: string; state: StockState; expiry: string; addedAt: string; shelf?: Shelf };

export type Prefs = {
  people: number;
  kidAge: null | '12-23ay' | '2-3yas' | '4+';
  weekdayMinutes: number;          // 0 = sınır yok; yalnız ana yemeğin süresi
  dislikes: string[];              // alerji DEĞİL: "sevmiyoruz" listesi. Malzeme adı ya da 'grup:balik' | 'grup:kirmizi-et' | 'grup:tavuk'
  allergies: Allergen[];           // safety.mjs kapısı: doğrulanmamış tarif hiç önerilmez
  fitOn: boolean;
  fitGoal: 'balanced' | 'lose' | 'gain';
};
export type Menu = { dishes: string[] };           // tarif kimlikleri, ilki ana yemek
export type Plan = Record<string, Menu>;           // 'YYYY-MM-DD' → akşam menüsü
export type MenuContext = { recipes: Recipe[]; prefs: Prefs; pantry: PantryItem[]; plan?: Plan; liked?: string[]; disliked?: string[]; seed?: number; now?: Date };
export type Reason = { code: 'expiry' | 'low_stock' | 'pantry' | 'quick' | 'variety' | 'fit' | 'liked' | 'general'; text: string };

/** Taslak JSON kaydını Recipe'e çevirir (rol, ana malzeme türü, besin hesabı dahil). */
export function buildRecipe(draft: unknown): Recipe;
/** Tercih, alerji ve sevmediklere göre önerilebilir tarifler. Alerji seçiliyse yalnız doğrulanmış tarifler kalır. */
export function allowedRecipes(recipes: Recipe[], prefs: Prefs): Recipe[];
/** O günün akşam menüsü: 1 ana yemek + 1-2 uyumlu eşlikçi. Uygun tarif yoksa null. Aynı girdi ve seed → aynı sonuç. */
export function suggestDinner(ctx: MenuContext, dateKey: string): { menu: Menu; reason: Reason } | null;
/** Ana yemeğin yanına 1-2 uyumlu eşlikçinin kimlikleri. */
export function suggestSides(ctx: MenuContext, dateKey: string, mainId: string): string[];
/** Yalnız verilen günleri doldurur; ctx.plan'daki dolu günlere dokunmaz. Çeşit kuralları uygular. */
export function suggestWeek(ctx: MenuContext, dateKeys: string[]): Plan;
/** Menüdeki tek yemeği aynı görevdeki başka biriyle değiştirme seçenekleri (en uygun önce). */
export function swapOptions(ctx: MenuContext, dateKey: string, menu: Menu, dishId: string, limit?: number): Recipe[];
/** "Elindekilerle": dolaba göre sıralı tarifler ve eksikleri (tuz/su sayılmaz). */
export function cookFromPantry(ctx: MenuContext, limit?: number): { recipe: Recipe; have: string[]; missing: string[] }[];
export function searchRecipes(recipes: Recipe[], query: string): Recipe[];

export type ShoppingItem = {
  name: string; emoji: string; aisle: string;
  amounts: string[];               // ölçeklenmiş ve toplanmış: ["3 adet", "200 g"]
  recipeIds: string[];
  status: 'need' | 'maybe_have' | 'staple'; // dolapta kayıtlı / evde muhtemelen var
  pantryNote: string | null;       // "Dolabında: 2 adet"
};
export type ShoppingSection = { key: string; label: string; emoji: string; items: ShoppingItem[] };
export function buildShoppingList(input: { recipes: Recipe[]; plan: Plan; dateKeys: string[]; pantry: PantryItem[]; people: number; peopleByDay?: Record<string, number> }): { sections: ShoppingSection[]; maybeHave: ShoppingItem[]; staples: ShoppingItem[] };
export type StoreKey = 'migros' | 'a101' | 'sok' | 'bim' | 'file' | 'diger';
/** Kullanıcının kendi girdiği fiyat. `storeName` yalnız "diğer" için; 'feed' ileride izinli veri içindir. */
export type Price = { price: number; packText: string; store: StoreKey; storeName: string; date: string; source: 'user' | 'feed' };
export type Prices = Record<string, Price[]>; // ürün adı → market başına son kayıt, en yeni başta
export const STORES: readonly { key: StoreKey; label: string; at: string }[];
export const STALE_DAYS: number;
export function storeOf(text: string): { store: StoreKey; storeName: string };
export function priceKey(record: Pick<Price, 'store' | 'storeName'>): string;
export function storeLabel(record: Pick<Price, 'store' | 'storeName'>): string;
export function readPrices(raw: unknown): Prices;
export function pricesFor(prices: Prices, name: string): Price[];
export function recordPrice(prices: Prices, name: string, record: Price): Prices;
export function removePrice(prices: Prices, name: string, key: string): Prices;
export function priceAge(date: string, now?: Date): number;
export function isStale(date: string, now?: Date): boolean;
export function packSize(text: string): { unit: 'kg' | 'L' | 'adet'; size: number } | null;
export function costFor(record: Price, base: Price): number | null;
export type Cheaper = { record: Price; days: number; stale: boolean; oldOther: boolean; unit: { name: 'kg' | 'L' | 'adet'; price: number } | null; sizeUnknown: boolean };
export function cheaperAt(records: Price[] | undefined, now?: Date): Cheaper | null;
export type StoreTotal = { key: string; store: StoreKey; label: string; total: number; known: number; stale: number };
export type StoreComparison = { count: number; stores: StoreTotal[]; common: { names: string[]; unsized: number; totals: { key: string; label: string; total: number; stale: number }[] } | null };
export function packsFor(packText: string, amounts: string[], name: string): number | null;
export function compareStores(lines: (string | { name: string; amounts?: string[] })[], prices: Prices, now?: Date): StoreComparison;
/** Bilinmeyen fiyat 0 sayılmaz; kaç ürünün fiyatı bilindiği ayrıca döner. 45 günden eski fiyat 'stale'. */
export function estimateBasket(items: (string | { name: string; amounts?: string[] })[], prices: Prices, now?: Date): { total: number; known: number; count: number; single: number; stale: string[] };
export type MarketLine = { name: string; aisle: string; amounts: string[]; planAmounts: string[]; edited: boolean; recipeIds: string[]; extraId?: string; pantryNote?: string };
export function marketList(input: { list: ReturnType<typeof buildShoppingList>; other?: ReturnType<typeof buildShoppingList>; extras?: { id: string; name: string; note?: string }[]; checked?: string[]; amounts?: Record<string, string> }): { sections: { key: string; label: string; items: MarketLine[] }[]; have: ShoppingItem[] };
export function suggestBuys(input: { pantry?: PantryItem[]; trips?: Trip[]; exclude?: string[]; limit?: number }): { low: string[]; frequent: string[]; recent: string[] };
export type Trip = { id: string; date: string; items: { name: string; amount: string; price?: number }[]; total: number; known: number; store?: StoreKey };
export function makeTrip(input: { id: string; date: string; items: { name: string; amount?: string; price?: number }[]; prices?: Prices; store?: StoreKey }): Trip;
export function readTrips(raw: unknown): Trip[];
export function readAmounts(raw: unknown): Record<string, string>;
export function readBudget(raw: unknown): number;
export function spentOn(trips: Trip[], dateKeys: string[]): number;

/** Menünün kişi başı besin toplamı. Bir yemeğin değeri yoksa complete=false ve missing dolu; toplam yalnız bilinenlerdir. */
export function menuNutrition(recipes: Recipe[], menu: Menu): { total: Nutrition; complete: boolean; missing: string[] };
export type KidNote = { kind: 'ayir' | 'doku' | 'dikkat' | 'verme'; text: string };
/** Yaşa göre hazırlama notları. Genel bilgidir, tıbbi tavsiye değildir. */
export function kidNotes(recipe: Recipe, age: NonNullable<Prefs['kidAge']>): KidNote[];
/** "yaklaşık 25 dakika pişir" → [{ minutes: 25, label: '25 dk' }]; aralıkta (8-10) alt sınır. */
export function stepTimers(text: string): { minutes: number; label: string }[];
/** "1/2 su bardağı" × çarpan, okunur Türkçe miktar. Çözülemezse aynen döner. */
export function scaleQuantity(text: string, factor: number): string;

export type FitProfile = { age: string; heightCm: string; weightKg: string; gender: 'female' | 'male' | 'unspecified'; activityFactor: number; goal: Prefs['fitGoal'] };
export type FitTarget = { ready: boolean; targetKcal: number | null; proteinTargetG: number | null; warning: string };
export function calculateFitTarget(input: FitProfile): FitTarget;

export type ParsedItem = { canonical_name: string; display_name: string; emoji: string; quantity_text: string | null; stock_state: StockState; shelf?: Shelf };
export function parsePantryNote(text: string): { items: ParsedItem[]; unparsed_text: string };
export type Ingredient = { name: string; emoji: string; aisle: string; group: string; staple: boolean; hidden: boolean };
export const INGREDIENTS: readonly Ingredient[];
export const AISLES: readonly { key: string; label: string; emoji: string }[];
export function findIngredient(value: string): Ingredient | null;
export function sameIngredient(a: string, b: string): boolean;
export function foldText(value: string): string;

export const SHELVES: readonly { key: Shelf; label: string; emoji: string }[];
export function shelfOf(item: Pick<PantryItem, 'name' | 'shelf'>): Shelf;
/** Kullanıcının girdiği son güne kalan gün; tarih yoksa null. */
export function daysLeft(item: Pick<PantryItem, 'expiry'>, now?: Date): number | null;
export type CookIdea = { recipe: Recipe; have: string[]; missing: string[]; used: string[] };
/** `missing` temel malzemeleri (yağ, baharat…) içermez. `selected` verilirse onlardan en az birini kullananlar. */
export function cookIdeas(ctx: MenuContext, selected?: string[]): { ready: CookIdea[]; almost: CookIdea[]; more: CookIdea[] };
export type Rescue = { item: PantryItem; kind: 'expiring' | 'expired' | 'low'; days: number | null; recipes: CookIdea[] };
export function rescueIdeas(ctx: MenuContext, limit?: number): Rescue[];

export type Course = 'corba' | 'ana' | 'pilav' | 'zeytinyagli' | 'salata' | 'tatli';
export type GuestStyle = 'klasik' | 'ozenli' | 'hafif' | 'pratik';
export const COURSES: readonly { key: Course; label: string }[];
export const GUEST_STYLES: readonly { key: GuestStyle; label: string; hint: string }[];
export type GuestDishes = Partial<Record<Course, string>>;
export type GuestInput = MenuContext & { style?: GuestStyle };
export function guestMenu(input: GuestInput): { dishes: GuestDishes; missing: Course[] };
export function guestOptions(input: GuestInput, dishes: GuestDishes, course: Course, limit?: number): Recipe[];
/** `day` -1 = bir gün önce. `start` ve `ready` "HH:MM"; bir gün önce yapılanlarda boş. */
export type GuestStep = { recipeId: string | null; title: string; day: -1 | 0; start: string; ready: string; note: string };
export function guestTimeline(recipes: Recipe[], dishes: GuestDishes, serveAt: string, guests?: number): GuestStep[];

/** "19:30" → gece yarısından dakika; okunamazsa null. */
export function parseClock(value: string): number | null;
export function formatClock(minutes: number): string;
export function isOvernight(text: string): boolean;
/** Bir tarif adımı: `minutes` toplam, `hands` baştaki elle çalışılan bölüm, `oven` fırın derecesi. */
export type CookTask = { index: number; text: string; minutes: number; hands: number; oven: number | null };
export function recipeTasks(recipe: Recipe): CookTask[];
/** Dakikalar yemek gününün gece yarısına göredir (eksi = bir gün önce). */
export type ScheduleStep = { recipeId: string; title: string; index: number; text: string; start: number; handsEnd: number; end: number; oven: number | null };
export type CookSchedule = { serve: number; start: number; steps: ScheduleStep[]; dishes: { recipeId: string; title: string; start: number; ready: number }[]; warnings: string[] };
/** Tek kişilik mutfak: elle işler çakışmaz, pişme ve dinlenme çakışabilir. Saat okunamazsa ya da yemek yoksa null. */
export function cookSchedule(dishes: { recipe: Recipe; readyBefore?: number }[], serveAt: string): CookSchedule | null;
export function scheduleNow(schedule: CookSchedule, now: number): { phase: 'before' | 'cooking' | 'done'; current: ScheduleStep | null; waiting: ScheduleStep[]; next: ScheduleStep | null };
export function guestSchedule(recipes: Recipe[], dishes: GuestDishes, serveAt: string): CookSchedule | null;

export type PrepKind = 'islat' | 'coz' | 'marine' | 'onceden' | 'sogut';
export type PrepAction = { kind: PrepKind; recipeId: string; dish: string; title: string; note: string; optional: boolean };
export function prepActions(recipe: Recipe, pantry?: PantryItem[], people?: number): PrepAction[];
/** `due` işin yapılacağı akşam; `id` işaretleme anahtarı. */
export type PrepTask = PrepAction & { id: string; mealDate: string; due: string };
export function upcomingPrep(input: { recipes: Recipe[]; plan: Plan; pantry?: PantryItem[]; today: string; days?: number; people?: number; peopleByDay?: Record<string, number> }): PrepTask[];

export type NotifySettings = { dinner: boolean; dinnerTime: string; prep: boolean; prepTime: string; timer: boolean; expiry: boolean };
export const NOTIFY_DEFAULTS: NotifySettings;
export const EXPIRY_TIME: string;
export function readNotify(raw: unknown): NotifySettings;
/** `at` yerel zamana göre epoch ms; `path` dokununca açılacak ekran. */
export type PlannedNotification = { id: string; kind: 'dinner' | 'prep' | 'expiry' | 'timer'; at: number; title: string; body: string; path: string };
export function notificationPlan(input: { settings: NotifySettings; recipes: Recipe[]; plan?: Plan; pantry?: PantryItem[]; people?: number; peopleByDay?: Record<string, number>; prepDone?: string[]; allergies?: Allergen[]; now?: Date; days?: number }): PlannedNotification[];
export function timerNotification(timer: { id: string; recipeId: string; step: number; label: string; endsAt: number }, dish?: string, now?: number): PlannedNotification | null;
export function hasUserData(state: object | null | undefined): boolean;
export function backupAction(input: { local: object; remoteStamp: string | null; lastStamp: string | null }): 'upload' | 'restore' | 'none' | 'ask' | 'paused';

export type OwnRecipe = { id: string; title: string; role: Role; servings: number; mins: number; ingredients: [string, string][]; instructions: string[] };
export const OWN_ROLES: readonly Role[];
export function isOwnId(id: unknown): boolean;
export function readOwnRecipe(raw: unknown): OwnRecipe | null;
export function readOwnRecipes(raw: unknown): OwnRecipe[];
export function ownToRecipe(own: OwnRecipe): Recipe;
export function splitIngredient(value: string): [string, string] | null;
export type SplitRecipe = { title: string; servings: number | null; mins: number | null; ingredients: [string, string][]; instructions: string[]; skipped: string[] };
export function splitRecipeText(value: string): SplitRecipe;

export const UNITS: readonly string[];
export function unitStep(unit: string): number;
export function parseQty(text: string): { value: number; unit: string } | null;
export function formatNumber(value: number): string;
export function formatQty(value: number, unit: string): string;
export function parseNumber(text: string): number | null;
export function normalizeQuantity(text: string): string;
export function convertQty(value: number, from: string, to: string): number | null;
export function stepQty(text: string, direction: 1 | -1, unit: string): string;
/** Eldeki miktar aynı ölçüde kesin olarak az mı? Birim uymuyorsa false. */
export function isShort(have: string, needs: string[]): boolean;
export function isBuyAmount(text: string): boolean;
export function buyLine(line: { amounts: string[]; edited: boolean }): { buy: string; recipe: string };
export const PER_KILO: Record<string, number>;
export function defaultUnit(name: string): string;
export function unitChoices(name: string, current?: string): string[];
