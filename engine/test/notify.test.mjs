import assert from 'node:assert/strict';
import { test } from 'node:test';

import { backupAction, NOTIFY_DEFAULTS, notificationPlan, readNotify, timerNotification } from '../index.mjs';
import * as h from './helpers.mjs';

const now = new Date(2026, 9, 10, 12, 0);
const off = { ...NOTIFY_DEFAULTS };
const base = { recipes: h.RECIPES, now };
const local = (entry) => { const d = new Date(entry.at); return [d.getDate(), d.getHours(), d.getMinutes()]; };

test('hepsi kapalıyken bildirim yok', () => {
  assert.deepEqual(notificationPlan({ ...base, settings: off, pantry: [h.stock('süt', { expiry: '2026-10-12' })] }), []);
});

test('akşam hatırlatması seçilen saatte, planlı yemeği yazar; geçmiş saat kurulmaz', () => {
  const plan = { '2026-10-11': { dishes: ['recipe_karniyarik'] } };
  const list = notificationPlan({ ...base, settings: { ...off, dinner: true, dinnerTime: '11:30' }, plan });
  assert.equal(list.length, 13);
  assert.deepEqual(local(list[0]), [11, 11, 30]);
  assert.match(list[0].body, /Karnıyarık/);
  assert.match(list[1].body, /plan yok/);
});

test('alerji seçiliyken yemek adı yazılmaz', () => {
  const plan = { '2026-10-10': { dishes: ['recipe_karniyarik'] } };
  const [first] = notificationPlan({ ...base, settings: { ...off, dinner: true, dinnerTime: '18:00' }, plan, allergies: ['milk'] });
  assert.doesNotMatch(first.body, /Karnıyarık/);
});

test('son kullanma: bir gün önce, geç kaldıysa o gün; biten ve geçen yazılmaz', () => {
  const pantry = [
    h.stock('süt', { expiry: '2026-10-13' }),
    h.stock('yoğurt', { expiry: '2026-10-11' }),
    h.stock('kıyma', { expiry: '2026-10-09' }),
    h.stock('tavuk göğsü', { expiry: '2026-10-13', state: 'finished' }),
  ];
  const list = notificationPlan({ ...base, settings: { ...off, expiry: true }, pantry });
  assert.deepEqual(list.map(local), [[11, 10, 0], [12, 10, 0]]);
  assert.equal(list[0].body, 'Bugün son günü: yoğurt.');
  assert.equal(list[1].body, 'Yarın son günü: süt.');
});

test('akşamdan hazırlık bir gün önce; işaretlenen iş hatırlatılmaz', () => {
  const soaked = h.RECIPES.find((r) => r.instructions.some((text) => /bir gece|geceden/i.test(text)) && r.ingredients.some(([, name]) => /nohut|fasulye/.test(name)));
  const plan = { '2026-10-12': { dishes: [soaked.id] } };
  const settings = { ...off, prep: true };
  const list = notificationPlan({ ...base, settings, plan });
  assert.deepEqual(list.map(local), [[11, 20, 0]]);
  assert.match(list[0].body, /Suya koy/);
  assert.deepEqual(notificationPlan({ ...base, settings, plan, prepDone: [`2026-10-12|${soaked.id}|islat`] }), []);
});

test('iOS sınırı aşılmaz, kimlikler tekildir', () => {
  const pantry = Array.from({ length: 14 }, (_, i) => h.stock(`ürün ${i}`, { expiry: `2026-10-${11 + i}` }));
  const plan = Object.fromEntries(h.days('2026-10-11', 14).map((day) => [day, { dishes: ['recipe_karniyarik'] }]));
  const list = notificationPlan({ ...base, settings: { ...off, dinner: true, prep: true, expiry: true }, pantry, plan });
  assert.ok(list.length <= 56);
  assert.equal(new Set(list.map((n) => n.id)).size, list.length);
});

test('zamanlayıcı bildirimi yalnız gelecekteki süre için', () => {
  const timer = { id: 'a', recipeId: 'recipe_karniyarik', step: 1, label: '25 dk', endsAt: 1000 };
  assert.equal(timerNotification(timer, 'Karnıyarık', 2000), null);
  assert.equal(timerNotification(timer, 'Karnıyarık', 0).body, 'Karnıyarık, adım 2 (25 dk).');
});

test('bozuk ayar varsayılana döner', () => {
  assert.deepEqual(readNotify({ dinner: 'evet', dinnerTime: '99:00' }), NOTIFY_DEFAULTS);
});

test('yedek hiçbir tarafı sormadan ezmez', () => {
  const full = { onboarded: true };
  const empty = { onboarded: false, pantry: [] };
  assert.equal(backupAction({ local: full, remoteStamp: null, lastStamp: null }), 'upload');
  assert.equal(backupAction({ local: empty, remoteStamp: null, lastStamp: null }), 'none');
  assert.equal(backupAction({ local: empty, remoteStamp: 't1', lastStamp: null }), 'restore');
  assert.equal(backupAction({ local: full, remoteStamp: 't1', lastStamp: null }), 'ask');
  assert.equal(backupAction({ local: full, remoteStamp: 't1', lastStamp: 't1' }), 'upload');
  assert.equal(backupAction({ local: full, remoteStamp: 't2', lastStamp: 't1' }), 'ask');
  assert.equal(backupAction({ local: empty, remoteStamp: 't1', lastStamp: 't1' }), 'ask');
  // Başka cihazdan silinen yedek kendiliğinden yeniden yüklenmez.
  assert.equal(backupAction({ local: full, remoteStamp: null, lastStamp: 't1' }), 'paused');
  // Yalnız alerji ya da Fit bilgisi girilmiş cihaz da boş sayılmaz.
  assert.equal(backupAction({ local: { prefs: { allergies: ['milk'] } }, remoteStamp: 't1', lastStamp: null }), 'ask');
  assert.equal(backupAction({ local: { fit: { weightKg: '60' } }, remoteStamp: 't1', lastStamp: null }), 'ask');
});
