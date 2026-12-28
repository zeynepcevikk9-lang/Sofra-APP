import assert from 'node:assert/strict';
import { test } from 'node:test';

import { COURSES, GUEST_STYLES, guestMenu, guestOptions, guestTimeline, meatKind } from '../index.mjs';
import * as h from './helpers.mjs';

const prefs = { people: 4, kidAge: null, weekdayMinutes: 45, dislikes: [], allergies: [], fitOn: false, fitGoal: 'balanced' };
const now = new Date(2026, 9, 10, 12);

test('her tarzda tam sofra, aynı girdi aynı sonuç', () => {
  const recipes = h.RECIPES;
  for (const { key } of GUEST_STYLES) {
    for (let seed = 0; seed < 25; seed += 1) {
      const input = { recipes, prefs, pantry: [], style: key, seed, now };
      const menu = guestMenu(input);
      assert.deepEqual(menu.missing, [], `${key}/${seed}`);
      assert.equal(new Set(Object.values(menu.dishes)).size, COURSES.length);
      assert.deepEqual(guestMenu(input), menu);
    }
  }
});

test('sevmediklerim ve alerji kapısı aşılmaz', () => {
  const recipes = h.RECIPES;
  const input = { recipes, prefs: { ...prefs, dislikes: ['grup:kirmizi-et'] }, pantry: [], now };
  const menu = guestMenu(input);
  for (const id of [...Object.values(menu.dishes), ...guestOptions(input, menu.dishes, 'ana', 50).map((recipe) => recipe.id)]) {
    assert.ok(!recipes.find((recipe) => recipe.id === id).ingredients.some(([, name]) => ['et', 'kiyma'].includes(meatKind(name))), id);
  }
  const blocked = guestMenu({ ...input, prefs: { ...prefs, allergies: ['egg'] } });
  assert.deepEqual(blocked.dishes, {});
  assert.equal(blocked.missing.length, COURSES.length);
});

test('hazırlık planı servis saatinden geriye kurulur', () => {
  const recipes = h.RECIPES;
  const dishes = { corba: 'recipe_kirmizi_mercimek_corbasi', ana: 'recipe_kuru_fasulye', tatli: 'recipe_sutlac' };
  const steps = guestTimeline(recipes, dishes, '19:00', 12);
  assert.equal(steps[0].recipeId, 'recipe_sutlac');
  assert.equal(steps[0].day, -1);
  const soup = steps.find((step) => step.recipeId === dishes.corba);
  assert.equal(soup.ready, '18:50');
  assert.equal(soup.start, '18:13'); // 35 dk + fasulyeyle elde çakışmasın diye 2 dk erken
  assert.equal(steps.at(-1).title, 'Servis');
  assert.deepEqual(guestTimeline(recipes, dishes, 'akşam'), []);
  assert.deepEqual(guestTimeline(recipes, {}, '19:00'), []);
});
