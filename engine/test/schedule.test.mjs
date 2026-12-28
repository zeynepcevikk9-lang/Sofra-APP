import assert from 'node:assert/strict';
import { test } from 'node:test';

import { cookSchedule, prepActions, recipeTasks, scheduleNow, upcomingPrep } from '../index.mjs';
import * as h from './helpers.mjs';

const dish = (name) => ({ recipe: h.recipe(name) });

test('her tarifin adımları süreli ve elle iş toplamı aşmaz', () => {
  for (const recipe of h.RECIPES) {
    const tasks = recipeTasks(recipe);
    assert.equal(tasks.length, recipe.instructions.length, recipe.id);
    for (const task of tasks) assert.ok(task.minutes >= 1 && task.hands >= 1 && task.hands <= task.minutes, `${recipe.id}/${task.index}`);
  }
});

test('elle yapılan işler çakışmaz, adımlar sırayla, her şey yemek saatinden önce biter', () => {
  const mains = h.RECIPES.filter((recipe) => recipe.role === 'ana');
  const sides = h.RECIPES.filter((recipe) => ['corba', 'yan', 'salata'].includes(recipe.role));
  for (let i = 0; i < mains.length; i += 1) {
    const plan = cookSchedule([{ recipe: mains[i] }, { recipe: sides[i % sides.length] }, { recipe: sides[(i + 7) % sides.length] }], '19:30');
    for (const [a, step] of plan.steps.entries()) {
      assert.ok(step.end <= plan.serve - 5);
      for (const other of plan.steps.slice(a + 1)) {
        assert.ok(step.handsEnd <= other.start || other.handsEnd <= step.start, `${step.title} / ${other.title}`);
        if (step.recipeId === other.recipeId) assert.ok(step.index < other.index && step.end <= other.start, step.title);
      }
    }
  }
});

test('gece ıslatma süreye girmez, pişme sırasında başka iş yapılır', () => {
  const plan = cookSchedule([dish('kuru_fasulye'), dish('sehriyeli_pilav'), dish('cacik')], '19:30');
  assert.ok(plan.serve - plan.start < 130, String(plan.serve - plan.start));
  const simmer = plan.steps.filter((step) => step.recipeId === 'recipe_kuru_fasulye').at(-1);
  assert.ok(plan.steps.some((step) => step.recipeId !== simmer.recipeId && step.start >= simmer.handsEnd && step.start < simmer.end));
});

test('iki farklı fırın derecesi ya ayrılır ya da uyarılır', () => {
  const plan = cookSchedule([dish('karniyarik'), dish('sutlac'), dish('firinda_somon')], '19:30');
  const ovens = plan.steps.filter((step) => step.oven);
  const overlap = ovens.some((a) => ovens.some((b) => a.oven !== b.oven && a.start < b.end && b.start < a.end));
  assert.equal(overlap, plan.warnings.length > 0);
});

test('şimdi: önce, sırasında, sonra; geçersiz saat null', () => {
  const plan = cookSchedule([dish('kuru_fasulye')], '19:30');
  assert.equal(scheduleNow(plan, plan.start - 1).phase, 'before');
  assert.equal(scheduleNow(plan, plan.start).current.index, 0);
  assert.equal(scheduleNow(plan, plan.serve - 10).waiting.length, 1);
  assert.equal(scheduleNow(plan, plan.serve).phase, 'done');
  assert.equal(cookSchedule([dish('cacik')], 'akşam'), null);
  assert.ok(cookSchedule([dish('kuru_fasulye')], '00:30').start < 0);
});

test('akşamdan hazırlık: ıslatma, yalnız donuk et varsa çözdürme, isteğe bağlılar', () => {
  assert.equal(prepActions(h.recipe('kuru_fasulye'))[0].kind, 'islat');
  assert.match(prepActions(h.recipe('kuru_fasulye'), [], 8)[0].title, /4 su bardağı kuru fasulye/);
  assert.equal(prepActions(h.recipe('zeytinyagli_nohut'))[0].kind, 'islat');
  assert.deepEqual(prepActions(h.recipe('nohutlu_salata')), []);
  assert.deepEqual(prepActions(h.recipe('karniyarik'), [h.stock('kıyma')]), []);
  assert.equal(prepActions(h.recipe('karniyarik'), [h.stock('kıyma', { shelf: 'dondurucu' })])[0].kind, 'coz');
  assert.equal(prepActions(h.recipe('tavuk_sis'))[0].optional, true);
  assert.equal(prepActions(h.recipe('kazandibi'))[0].kind, 'sogut');
  assert.deepEqual(prepActions(h.recipe('meyve_salatasi')), []);
});

test('yaklaşan hazırlıklar bir gün öncesine yazılır', () => {
  const list = upcomingPrep({ recipes: h.RECIPES, today: '2026-12-31', plan: { '2026-12-31': { dishes: ['recipe_etli_nohut'] }, '2027-01-01': { dishes: ['recipe_kuru_fasulye'] } } });
  assert.equal(list.length, 1);
  assert.deepEqual([list[0].due, list[0].mealDate, list[0].id], ['2026-12-31', '2027-01-01', '2027-01-01|recipe_kuru_fasulye|islat']);
});
