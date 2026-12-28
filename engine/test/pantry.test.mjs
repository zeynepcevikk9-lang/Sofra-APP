import assert from 'node:assert/strict';
import { test } from 'node:test';

import { cookIdeas, daysLeft, rescueIdeas, shelfOf } from '../index.mjs';
import * as h from './helpers.mjs';

const now = new Date(2026, 9, 10, 12);
const item = (name, extra = {}) => ({ id: name, name, quantity: '', state: 'available', expiry: '', addedAt: '', ...extra });
const prefs = { people: 4, kidAge: null, weekdayMinutes: 45, dislikes: [], allergies: [], fitOn: false, fitGoal: 'balanced' };

test('raf tahmini ve elle değiştirme', () => {
  assert.equal(shelfOf({ name: 'yoğurt' }), 'buzdolabi');
  assert.equal(shelfOf({ name: 'domates' }), 'sebzelik');
  assert.equal(shelfOf({ name: 'soğan' }), 'kiler');
  assert.equal(shelfOf({ name: 'donuk bezelye' }), 'dondurucu');
  assert.equal(shelfOf({ name: 'kıyma', shelf: 'dondurucu' }), 'dondurucu');
});

test('tarih yoksa gün uydurulmaz', () => {
  assert.equal(daysLeft(item('süt'), now), null);
  assert.equal(daysLeft(item('süt', { expiry: '2026-10-12' }), now), 2);
});

test('önce kullan: yaklaşan ve azalan gelir, geçmişe tarif önerilmez', () => {
  const recipes = h.RECIPES;
  const pantry = [item('yumurta', { state: 'low' }), item('yoğurt', { expiry: '2026-10-11' }), item('süt', { expiry: '2026-10-01' }), item('pirinç'), item('kıyma', { state: 'finished' })];
  const list = rescueIdeas({ recipes, prefs, pantry, now });
  assert.deepEqual(list.map((entry) => [entry.item.name, entry.kind]), [['yoğurt', 'expiring'], ['süt', 'expired'], ['yumurta', 'low']]);
  assert.ok(list[0].recipes.length);
  assert.equal(list[1].recipes.length, 0);
});

test('ne pişer: hemen yapılır eksiksiz, neredeyse 1-2 eksik; alerjide boş', () => {
  const recipes = h.RECIPES;
  const pantry = ['yumurta', 'domates', 'sivri biber', 'soğan', 'yoğurt', 'salatalık'].map((name) => item(name));
  const ideas = cookIdeas({ recipes, prefs, pantry, now });
  assert.ok(ideas.ready.length && ideas.ready.every((idea) => !idea.missing.length));
  assert.ok(ideas.almost.every((idea) => idea.missing.length >= 1 && idea.missing.length <= 2));
  const picked = cookIdeas({ recipes, prefs, pantry, now }, ['salatalık']);
  assert.ok([...picked.ready, ...picked.almost, ...picked.more].every((idea) => idea.used.includes('salatalık')));
  const none = cookIdeas({ recipes, prefs: { ...prefs, allergies: ['milk'] }, pantry, now });
  assert.equal(none.ready.length + none.almost.length + none.more.length, 0);
});
