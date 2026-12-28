// OTOMATİK KOPYA: engine/schedule.mjs. Elle düzenleme; `npm run sync-engine` ile yenile.
/**
 * Sofra Saati: yemek saatinden geriye pişirme akışı. Misafir sofrası da bunu kullanır.
 * Varsayım: mutfakta tek kişi. Elle yapılan işler üst üste binmez; kaynama, fırın ve dinlenme üst üste binebilir.
 * Süreler tariften tahmin edilir, yaklaşıktır.
 */
import { stepTimers } from './amounts.js';
import { foldText } from './ingredients.js';

/** "19:30" → 1170; okunamazsa null. */
export function parseClock(value) {
  const match = /^([01]?\d|2[0-3])[:.]([0-5]\d)$/.exec(String(value ?? '').trim());
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

export function formatClock(minutes) {
  const value = ((Math.round(minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;
}

/** Bir gece önce başlaması gereken adım; pişirme süresine sayılmaz. */
export const isOvernight = (text) => /bir gece|geceden|aksamdan|en az ([6-9]|1\d) saat/.test(foldText(text)) && !/istersen|bekletirsen/.test(foldText(text));

const PASSIVE = /beklet|dinlendir|demlen|firin|kisik ates|hasla|kaynat|sogut|dondur|kaynar su/;
const HANDS = /karistirarak|cevirerek|yogur|kavur/;
const LEAD = 3;

/** Tarif adımlarını süreli iş parçalarına çevirir: `minutes` toplam, `hands` baştaki elle çalışılan bölüm. */
export function recipeTasks(recipe) {
  let preheated = null;
  const tasks = recipe.instructions.map((text, index) => {
    const folded = foldText(text);
    const own = /(\d{3}) ?(derece|°)/.exec(text);
    const heats = own && /firin/.test(folded);
    const inOven = !heats && preheated && /pisir|kizart/.test(folded) && !/ates|tava|ocak|tencere/.test(folded);
    const oven = heats ? Number(own[1]) : inOven ? preheated : null;
    if (/firini .*isit/.test(folded)) {
      preheated = oven;
      return { index, text, minutes: 10, hands: 2, oven, fixed: true };
    }
    if (isOvernight(text)) return { index, text: 'Akşamdan hazırladığını süz, yıka.', minutes: LEAD, hands: LEAD, oven: null, fixed: true };
    // "2 saat içinde buzdolabına al" bir son süredir, iş süresi değil.
    const timed = stepTimers(text.replace(/\d+ saat içinde/g, '')).reduce((sum, timer) => sum + timer.minutes, 0);
    const passive = PASSIVE.test(folded) || !!oven;
    if (timed) {
      // Süresi yazan ama başında durmak gereken iş (10 dakika kavur) elden sayılır.
      if (!passive && HANDS.test(folded)) return { index, text, minutes: timed, hands: timed, oven, fixed: true };
      const lead = /yogur( |$)|doldur|(^| )sar(ip|in)( |$)/.test(folded) ? 10 : LEAD;
      return { index, text, minutes: timed + lead, hands: lead, oven, fixed: true };
    }
    const waits = passive && /yumusayana|suyunu cekene|kizarana/.test(folded);
    return { index, text, minutes: LEAD, hands: LEAD, oven, fixed: false, waits };
  });
  // Tarifin toplam süresinden artan dakikalar süresi yazmayan adımlara dağıtılır.
  const open = tasks.filter((task) => !task.fixed);
  const spare = recipe.mins - tasks.reduce((sum, task) => sum + task.minutes, 0);
  if (spare > 0 && open.length) {
    const weight = open.reduce((sum, task) => sum + (task.waits ? 3 : 1), 0);
    const waiting = open.some((task) => task.waits);
    for (const task of open) {
      const extra = Math.round((spare * (task.waits ? 3 : 1)) / weight);
      task.minutes += waiting && !task.waits ? Math.min(extra, 12) : extra;
      task.hands = task.waits ? LEAD : task.minutes;
    }
  }
  return tasks.map(({ index, text, minutes, hands, oven }) => ({ index, text, minutes, hands, oven }));
}

/** Fırın dolu diye bir işi en çok bu kadar erkene alırız; daha fazlası yemeği bekletir. */
const OVEN_SHIFT = 30;

/**
 * `dishes`: [{ recipe, readyBefore }] — readyBefore, yemek saatinden kaç dakika önce hazır olacağı.
 * Dönen dakikalar yemek gününün gece yarısına göredir (eksi = bir gün önce).
 */
export function cookSchedule(dishes, serveAt) {
  const serve = parseClock(serveAt);
  if (serve === null || !dishes.length) return null;
  const queue = dishes.map(({ recipe, readyBefore = 5 }) => ({ recipe, tasks: recipeTasks(recipe), cursor: serve - readyBefore }));
  const busy = [];
  const ovens = [];
  const steps = [];
  const warnings = [];

  const place = (dish) => {
    const task = dish.tasks[dish.tasks.length - 1];
    const free = (from) => {
      let start = from;
      for (;;) {
        const hit = busy.find((other) => start < other.end && other.start < start + task.hands);
        if (!hit) return start;
        start = hit.start - task.hands;
      }
    };
    const clashAt = (start) => ovens.find((other) => task.oven && other.oven !== task.oven && start < other.end && other.start < start + task.minutes);
    const first = free(dish.cursor - task.minutes);
    let start = first;
    while (clashAt(start) && first - start <= OVEN_SHIFT) start = free(clashAt(start).start - task.minutes);
    const crowded = clashAt(start);
    if (crowded && first - start > OVEN_SHIFT) return { start: first, crowded: clashAt(first) };
    return { start, crowded };
  };

  while (queue.some((dish) => dish.tasks.length)) {
    const open = queue.filter((dish) => dish.tasks.length).map((dish) => ({ dish, ...place(dish), left: dish.tasks.reduce((sum, task) => sum + task.minutes, 0) }));
    open.sort((a, b) => b.start - a.start || b.left - a.left);
    const { dish, start, crowded } = open[0];
    const task = dish.tasks.pop();
    const { recipe } = dish;
    if (crowded) warnings.push(`Fırın aynı anda hem ${Math.min(task.oven, crowded.oven)} hem ${Math.max(task.oven, crowded.oven)} derece isteniyor (${recipe.title}, ${crowded.title}). Tek fırında birini önce pişir.`);
    busy.push({ start, end: start + task.hands });
    if (task.oven) ovens.push({ start, end: start + task.minutes, oven: task.oven, title: recipe.title });
    steps.push({ recipeId: recipe.id, title: recipe.title, index: task.index, text: task.text, start, handsEnd: start + task.hands, end: start + task.minutes, oven: task.oven });
    dish.cursor = start;
  }

  steps.sort((a, b) => a.start - b.start || a.index - b.index);
  const summary = queue.map(({ recipe }) => {
    const own = steps.filter((step) => step.recipeId === recipe.id);
    return { recipeId: recipe.id, title: recipe.title, start: own[0]?.start ?? serve, ready: Math.max(...own.map((step) => step.end)) };
  });
  return { serve, start: steps[0]?.start ?? serve, steps, dishes: summary, warnings: [...new Set(warnings)] };
}

/**
 * Şu an ne oluyor? `now` yemek gününün gece yarısından dakika.
 * `current` elindeki iş, `waiting` kendi kendine pişenler, `next` sıradaki iş.
 */
export function scheduleNow(schedule, now) {
  const running = schedule.steps.filter((step) => step.start <= now && now < step.end);
  const current = running.find((step) => now < step.handsEnd) ?? null;
  const waiting = running.filter((step) => step !== current);
  const next = schedule.steps.find((step) => step.start > now) ?? null;
  const phase = now < schedule.start ? 'before' : now >= schedule.serve ? 'done' : 'cooking';
  return { phase, current, waiting, next };
}
