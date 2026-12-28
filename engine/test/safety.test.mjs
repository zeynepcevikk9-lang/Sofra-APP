import assert from 'node:assert/strict';
import { test } from 'node:test';
import { allowedRecipes, buildRecipe, suggestDinner, suggestWeek } from '../index.mjs';
import { assessRecipeSafety, inspectIngredientSafety, normalizeSafetyProfile, recipeSafetyProvenance, validateSafetySourceRecord, SAFETY_KEYS } from '../safety.mjs';
import { DRAFTS, PREFS, RECIPES } from './helpers.mjs';

test('Güvenlik kapısı sözleşmesi', () => {
  const profile = normalizeSafetyProfile({ selected: ['gluten', 'gluten', 'not-a-real-key'] });
  assert.deepEqual(profile.selected, ['gluten']);
  assert.deepEqual(SAFETY_KEYS.length, 8);
  const ingredientChecks = inspectIngredientSafety([['200 g', 'makarna'], ['50 g', 'peynir'], ['2 adet', 'domates']]);
  assert.deepEqual(ingredientChecks[0].potential_allergens, ['gluten']);
  assert.deepEqual(ingredientChecks[1].potential_allergens, ['milk']);
  assert.equal(ingredientChecks[2].evidence_status, 'unmapped');
  assert.equal(ingredientChecks.every((item) => item.label_check_required), true);

  const pizza = { safety: { allergens: ['egg', 'milk', 'gluten'], verified: false, crossContamination: 'unknown' } };
  assert.equal(assessRecipeSafety(pizza, {}).status, 'not_requested');
  assert.equal(assessRecipeSafety(pizza, { selected: ['gluten'] }).status, 'blocked');
  assert.deepEqual(assessRecipeSafety(pizza, { selected: ['gluten'] }).conflicts, ['gluten']);

  const bowl = { safety: { allergens: [], verified: false, crossContamination: 'unknown' } };
  const bowlReview = assessRecipeSafety(bowl, { selected: ['gluten'] });
  assert.equal(bowlReview.status, 'review_required', 'doğrulamasız tarif çölyak için uygun sayılmamalı');
  assert.equal(bowlReview.blocked, true);

  const verifiedRecipe = {
    safety: { allergens: [], verified: true, crossContamination: 'controlled' },
  };
  assert.equal(assessRecipeSafety(verifiedRecipe, { selected: ['gluten'] }).status, 'eligible');
  assert.equal(assessRecipeSafety({ safety: { allergens: [], verified: true, crossContamination: 'unknown' } }, { selected: ['gluten'] }).reason, 'cross_contamination_unknown');

  const verifiedSource = validateSafetySourceRecord({
    source_id: 'safety-partner-001',
    source_type: 'licensed_partner',
    source_url: 'https://partner.example/safety/001',
    attribution: 'Demo safety partner',
    license: 'licensed_partner',
    license_url: 'https://partner.example/license',
    revision_id: 'safety-001-r2',
    last_verified_at: '2026-10-19T10:00:00Z',
    verified: true,
    cross_contamination: 'controlled',
    ingredients: [
      { canonical_name: 'domates', allergens: [], evidence_status: 'verified', label_check_required: true, cross_contamination: 'controlled' },
      { canonical_name: 'zeytinyagi', allergens: [], evidence_status: 'verified', label_check_required: true, cross_contamination: 'controlled' },
    ],
  });
  assert.equal(verifiedSource.status, 'verified');
  assert.equal(verifiedSource.safety_provenance.cross_contamination, 'controlled');
  assert.equal(recipeSafetyProvenance({ safety_source: { source_id: 'missing' } }), null);
  const incompleteSource = validateSafetySourceRecord({
    source_id: 'safety-bad',
    source_type: 'licensed_partner',
    source_url: 'https://partner.example/safety/bad',
    attribution: 'Demo',
    license: 'licensed_partner',
    license_url: 'https://partner.example/license',
    revision_id: 'r1',
    last_verified_at: '2026-10-19T10:00:00Z',
    verified: true,
    cross_contamination: 'controlled',
    ingredients: [{ canonical_name: 'domates', allergens: [], evidence_status: 'candidate', label_check_required: true, cross_contamination: 'unknown' }],
  });
  assert.equal(incompleteSource.status, 'rejected');
  assert.ok(incompleteSource.errors.includes('ingredient_0_verification_required'));
  assert.ok(incompleteSource.errors.includes('cross_contamination_coverage_incomplete'));
});

test('alerji seçiliyse doğrulanmamış hiçbir tarif önerilmez', () => {
  assert.equal(allowedRecipes(RECIPES, PREFS).length, RECIPES.length);
  for (const key of SAFETY_KEYS) {
    const ctx = { recipes: RECIPES, prefs: { ...PREFS, allergies: [key] }, pantry: [], seed: 1 };
    assert.equal(allowedRecipes(RECIPES, ctx.prefs).length, 0, `${key} seçiliyken taslak tarif geçmemeli`);
    assert.equal(suggestDinner(ctx, '2026-12-28'), null);
    assert.deepEqual(suggestWeek(ctx, ['2026-12-28', '2026-12-29']), {});
  }
});

test('taslaktaki "verified" beyanı kaynak kaydı olmadan geçmez', () => {
  const claimed = buildRecipe({ ...DRAFTS[0], safety: { allergens: [], verified: true, crossContamination: 'controlled' } });
  assert.equal(claimed.safety.verified, false);
  assert.equal(claimed.safety.crossContamination, 'unknown');
  assert.equal(claimed.draft, true);
  const verified = { ...RECIPES[0], safety: { allergens: ['egg'], verified: true, crossContamination: 'unknown' } };
  const allowed = (key) => allowedRecipes([verified], { ...PREFS, allergies: [key] }).length;
  assert.equal(allowed('milk'), 1);
  assert.equal(allowed('egg'), 0);
  assert.equal(allowed('gluten'), 0, 'çapraz bulaşma bilinmiyorsa gluten için uygun sayılmaz');
});
