// OTOMATİK KOPYA: engine/notify.mjs. Elle düzenleme; `npm run sync-engine` ile yenile.
/**
 * Yerel bildirim planı: hangi gün, saat kaçta, ne yazacağı. Saf hesap; kurmayı uygulama yapar.
 * Zamanlar cihazın yerel saatine göredir.
 */
import { daysLeft } from './pantry.js';
import { upcomingPrep } from './prep.js';

export const NOTIFY_DEFAULTS = Object.freeze({ dinner: false, dinnerTime: '17:00', prep: false, prepTime: '20:00', timer: false, expiry: false });
/** Son kullanma hatırlatmasının saati. */
export const EXPIRY_TIME = '10:00';
/** iOS en çok 64 bekleyen bildirim tutar; kalan yer zamanlayıcılara. */
const LIMIT = 56;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export function readNotify(raw) {
  const value = raw && typeof raw === 'object' ? raw : {};
  const out = { ...NOTIFY_DEFAULTS };
  for (const key of ['dinner', 'prep', 'timer', 'expiry']) out[key] = value[key] === true;
  for (const key of ['dinnerTime', 'prepTime']) if (TIME.test(value[key])) out[key] = value[key];
  return out;
}

const pad = (n) => String(n).padStart(2, '0');
const keyOf = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const dayFrom = (now, ahead) => keyOf(new Date(now.getFullYear(), now.getMonth(), now.getDate() + ahead, 12));
const at = (day, time) => {
  const [y, m, d] = day.split('-').map(Number);
  const [h, min] = time.split(':').map(Number);
  return new Date(y, m - 1, d, h, min).getTime();
};
const upper = (text) => text.charAt(0).toLocaleUpperCase('tr-TR') + text.slice(1);

export function notificationPlan({ settings, recipes, plan = {}, pantry = [], people, peopleByDay, prepDone = [], allergies = [], now = new Date(), days = 14 }) {
  const list = [];
  const add = (kind, day, time, title, body, path) => {
    const when = at(day, time);
    if (when > now.getTime()) list.push({ id: `sofra-plan-${kind}-${day}`, kind, at: when, title, body, path });
  };
  const window = Array.from({ length: days }, (_, i) => dayFrom(now, i));

  if (settings.dinner) {
    for (const day of window) {
      const names = (plan[day]?.dishes ?? []).map((id) => recipes.find((recipe) => recipe.id === id)?.title).filter(Boolean);
      // Alerji seçiliyken yemek adı bildirimde önerilmez; uyarılar uygulamanın içinde.
      const body = !names.length ? 'Bugün için plan yok. Birlikte bir menü seçelim.' : allergies.length ? 'Planındaki menüyü açıp alerji uyarılarına bak.' : `Planında: ${names.join(', ')}.`;
      add('dinner', day, settings.dinnerTime, 'Bu akşam ne pişiyor?', body, '/');
    }
  }

  if (settings.prep) {
    const byDay = new Map();
    for (const task of upcomingPrep({ recipes, plan, pantry, people, peopleByDay, today: dayFrom(now, 0), days })) {
      if (task.optional || prepDone.includes(task.id)) continue;
      byDay.set(task.due, [...(byDay.get(task.due) ?? []), `${task.title} (${task.dish})`]);
    }
    for (const [day, tasks] of byDay) add('prep', day, settings.prepTime, 'Yarın için hazırlık', `${tasks.join('. ')}.`, '/hafta');
  }

  if (settings.expiry) {
    const byDay = new Map();
    for (const item of pantry) {
      const left = item.state === 'finished' ? null : daysLeft(item, now);
      if (left === null || left < 0) continue;
      // Son günden bir gün önce; süre çoktan daraldıysa son günün kendisi.
      for (const [ahead, word] of [[left - 1, 'Yarın'], [left, 'Bugün']]) {
        if (ahead < 0 || ahead >= days || at(dayFrom(now, ahead), EXPIRY_TIME) <= now.getTime()) continue;
        const key = `${dayFrom(now, ahead)}|${word}`;
        byDay.set(key, [...(byDay.get(key) ?? []), item.name]);
        break;
      }
    }
    const merged = new Map();
    for (const [key, names] of byDay) {
      const [day, word] = key.split('|');
      merged.set(day, [...(merged.get(day) ?? []), `${word} son günü: ${names.join(', ')}.`]);
    }
    for (const [day, lines] of merged) add('expiry', day, EXPIRY_TIME, 'Önce bunları kullan', upper(lines.join(' ')), '/dolap');
  }

  return list.sort((a, b) => a.at - b.at).slice(0, LIMIT);
}

/** Pişirme zamanlayıcısı dolunca gösterilecek bildirim; süre geçmişse null. */
export function timerNotification(timer, dish, now = Date.now()) {
  if (!(timer.endsAt > now)) return null;
  return { id: `sofra-timer-${timer.id}`, kind: 'timer', at: timer.endsAt, title: 'Süre doldu', body: `${dish ? `${dish}, ` : ''}adım ${timer.step + 1} (${timer.label}).`, path: `/pisir?id=${timer.recipeId}` };
}
